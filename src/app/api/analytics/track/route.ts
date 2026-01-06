import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { hashIP } from "@/lib/analytics";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { projectId, fileId } = body;

    if (!projectId) {
      return NextResponse.json(
        { error: "Project ID is required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Get project to find workspace
    const { data: project } = await supabase
      .from("projects")
      .select("workspace_id")
      .eq("id", projectId)
      .single();

    if (!project) {
      return NextResponse.json(
        { error: "Project not found" },
        { status: 404 }
      );
    }

    // Get visitor info from headers
    const forwarded = request.headers.get("x-forwarded-for");
    const ip = forwarded ? forwarded.split(",")[0].trim() : "unknown";
    const userAgent = request.headers.get("user-agent") || null;
    const referrer = request.headers.get("referer") || null;

    // Try to get country from various headers (set by CDN/proxy)
    const country =
      request.headers.get("cf-ipcountry") || // Cloudflare
      request.headers.get("x-vercel-ip-country") || // Vercel
      request.headers.get("x-country") ||
      null;

    // Hash IP for privacy
    const ipHash = hashIP(ip);

    // Insert page view
    const { error } = await supabase.from("page_views").insert({
      workspace_id: project.workspace_id,
      project_id: projectId,
      file_id: fileId || null,
      viewer_ip_hash: ipHash,
      user_agent: userAgent,
      country: country,
      referrer: referrer,
    });

    if (error) {
      console.error("Failed to track page view:", error);
      return NextResponse.json(
        { error: "Failed to track view" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Track error:", error);
    return NextResponse.json(
      { error: "Failed to track view" },
      { status: 500 }
    );
  }
}
