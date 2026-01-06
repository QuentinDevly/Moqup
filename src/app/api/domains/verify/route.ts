import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { CNAME_TARGET } from "@/lib/custom-domain";

// DNS record types
const DNS_TYPE_A = 1;
const DNS_TYPE_CNAME = 5;

// Target domains that are valid for verification
const VALID_TARGETS = [
  "cname.moqup.io",
  "cname.vercel-dns.com",
  "alias.vercel-dns.com",
];

// Vercel IP addresses
const VERCEL_IPS = ["76.76.21.21", "76.223.126.88"];

export async function POST(request: Request) {
  try {
    const { domain } = await request.json();

    if (!domain) {
      return NextResponse.json(
        { error: "Domain is required", verified: false },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Get current user
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized", verified: false },
        { status: 401 }
      );
    }

    // Get workspace
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id, custom_domain")
      .eq("user_id", user.id)
      .single();

    if (!workspace) {
      return NextResponse.json(
        { error: "Workspace not found", verified: false },
        { status: 404 }
      );
    }

    if (workspace.custom_domain !== domain) {
      return NextResponse.json(
        { error: "Domain not found in workspace", verified: false },
        { status: 404 }
      );
    }

    // Verify DNS - check for CNAME
    let cnameVerified = false;
    let aRecordVerified = false;
    let dnsError = null;

    try {
      // Check CNAME record
      const cnameResponse = await fetch(
        `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=CNAME`,
        { next: { revalidate: 0 } }
      );

      if (cnameResponse.ok) {
        const cnameData = await cnameResponse.json();

        cnameVerified = cnameData.Answer?.some((record: any) => {
          if (record.type !== DNS_TYPE_CNAME) return false;
          const target = record.data?.toLowerCase().replace(/\.$/, "");
          return VALID_TARGETS.some((validTarget) =>
            target?.includes(validTarget)
          );
        });
      }
    } catch (error) {
      dnsError = "Erreur lors de la verification CNAME";
    }

    // If no CNAME, check for A record (apex domains)
    if (!cnameVerified) {
      try {
        const aResponse = await fetch(
          `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=A`,
          { next: { revalidate: 0 } }
        );

        if (aResponse.ok) {
          const aData = await aResponse.json();

          aRecordVerified = aData.Answer?.some((record: any) => {
            if (record.type !== DNS_TYPE_A) return false;
            return VERCEL_IPS.includes(record.data);
          });
        }
      } catch (error) {
        if (!dnsError) {
          dnsError = "Erreur lors de la verification A record";
        }
      }
    }

    const verified = cnameVerified || aRecordVerified;

    // Update verification status in database
    const now = new Date().toISOString();

    // Update domain_verifications table
    await supabase
      .from("domain_verifications")
      .update({
        status: verified ? "verified" : "pending",
        last_check_at: now,
        verified_at: verified ? now : null,
        error_message: verified ? null : dnsError || "DNS non configure",
      })
      .eq("workspace_id", workspace.id)
      .eq("domain", domain);

    // Update workspace if verified
    if (verified) {
      await supabase
        .from("workspaces")
        .update({ domain_verified: true })
        .eq("id", workspace.id);

      await supabase
        .from("workspace_branding")
        .update({
          domain_verified: true,
          domain_ssl_status: "provisioning",
        })
        .eq("workspace_id", workspace.id);
    }

    if (verified) {
      return NextResponse.json({
        verified: true,
        message: "Domaine verifie avec succes. SSL en cours de provisionnement.",
        type: cnameVerified ? "CNAME" : "A",
      });
    }

    // Return helpful error message
    return NextResponse.json({
      verified: false,
      message: `Enregistrement DNS non trouve. Ajoute un ${
        domain.split(".").length > 2 ? "CNAME" : "A record ou CNAME"
      } pointant vers ${CNAME_TARGET}`,
      instructions: {
        type: domain.split(".").length > 2 ? "CNAME" : "CNAME ou A",
        name: domain.split(".").length > 2 ? domain.split(".")[0] : "@",
        value: CNAME_TARGET,
      },
    });
  } catch (error) {
    console.error("Domain verification error:", error);
    return NextResponse.json(
      {
        verified: false,
        message: "Erreur lors de la verification DNS",
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}

// GET endpoint to check verification status
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const domain = searchParams.get("domain");

  if (!domain) {
    return NextResponse.json(
      { error: "Domain parameter required" },
      { status: 400 }
    );
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get verification record
  const { data: verification } = await supabase
    .from("domain_verifications")
    .select("*")
    .eq("domain", domain)
    .single();

  if (!verification) {
    return NextResponse.json(
      { error: "Domain not found" },
      { status: 404 }
    );
  }

  // Check if user owns this domain's workspace
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("id", verification.workspace_id)
    .eq("user_id", user.id)
    .single();

  if (!workspace) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    domain: verification.domain,
    status: verification.status,
    verified: verification.status === "verified",
    lastCheckAt: verification.last_check_at,
    verifiedAt: verification.verified_at,
    errorMessage: verification.error_message,
    instructions: {
      type: verification.verification_type.toUpperCase(),
      value: verification.verification_value,
    },
  });
}
