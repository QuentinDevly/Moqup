// =====================================================
// CUSTOM DOMAIN LIBRARY
// Domain verification and management utilities
// =====================================================

import { createClient } from "@/lib/supabase/server";

// Domain verification status
export type DomainStatus = "pending" | "verifying" | "verified" | "failed" | "error";

// SSL status
export type SslStatus = "pending" | "provisioning" | "active" | "error";

// Domain verification type
export type VerificationType = "cname" | "txt" | "http";

// Domain record interface
export interface DomainRecord {
  id: string;
  workspaceId: string;
  domain: string;
  verificationType: VerificationType;
  verificationToken: string;
  verificationValue: string;
  status: DomainStatus;
  sslStatus?: SslStatus;
  lastCheckAt?: string;
  verifiedAt?: string;
  errorMessage?: string;
  createdAt: string;
}

// DNS record instructions
export interface DnsInstruction {
  type: "CNAME" | "TXT" | "A";
  name: string;
  value: string;
  ttl?: number;
  priority?: number;
}

// Domain verification result
export interface VerificationResult {
  verified: boolean;
  status: DomainStatus;
  sslStatus?: SslStatus;
  error?: string;
  dnsRecords?: DnsInstruction[];
}

// CNAME target for custom domains
export const CNAME_TARGET = "cname.moqup.io";

// A record IP for apex domains (if supported)
export const A_RECORD_IP = "76.76.21.21"; // Vercel's IP, adjust as needed

// Generate DNS instructions for a domain
export function generateDnsInstructions(domain: string, verificationType: VerificationType = "cname"): DnsInstruction[] {
  const parts = domain.split(".");
  const isSubdomain = parts.length > 2;
  const subdomain = isSubdomain ? parts.slice(0, -2).join(".") : "@";

  const instructions: DnsInstruction[] = [];

  if (verificationType === "cname") {
    instructions.push({
      type: "CNAME",
      name: subdomain,
      value: CNAME_TARGET,
      ttl: 3600,
    });
  } else if (verificationType === "txt") {
    instructions.push({
      type: "TXT",
      name: `_moqup-verification.${subdomain === "@" ? "" : subdomain + "."}`,
      value: `moqup-verify=`, // Will be appended with token
      ttl: 3600,
    });
  }

  // For apex domains, also suggest A record
  if (!isSubdomain) {
    instructions.push({
      type: "A",
      name: "@",
      value: A_RECORD_IP,
      ttl: 3600,
    });
  }

  return instructions;
}

// Validate domain format
export function isValidDomain(domain: string): boolean {
  // Basic domain regex
  const domainRegex = /^([a-z0-9]+(-[a-z0-9]+)*\.)+[a-z]{2,}$/i;

  if (!domainRegex.test(domain)) return false;

  // Check length
  if (domain.length > 253) return false;

  // Check each label
  const labels = domain.split(".");
  for (const label of labels) {
    if (label.length > 63 || label.length === 0) return false;
  }

  return true;
}

// Check if domain is a subdomain
export function isSubdomain(domain: string): boolean {
  const parts = domain.split(".");
  return parts.length > 2;
}

// Extract root domain from full domain
export function getRootDomain(domain: string): string {
  const parts = domain.split(".");
  return parts.slice(-2).join(".");
}

// Verify domain via DNS lookup
export async function verifyDomainDns(domain: string): Promise<VerificationResult> {
  try {
    // Use Google DNS API for CNAME lookup
    const response = await fetch(
      `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=CNAME`,
      { next: { revalidate: 0 } }
    );

    if (!response.ok) {
      return {
        verified: false,
        status: "error",
        error: "Impossible de verifier les DNS",
      };
    }

    const data = await response.json();

    // Check if CNAME points to our target
    const hasCname = data.Answer?.some(
      (record: any) =>
        record.type === 5 && // CNAME record type
        (record.data?.toLowerCase().includes(CNAME_TARGET.toLowerCase()) ||
          record.data?.toLowerCase().includes("vercel-dns.com"))
    );

    if (hasCname) {
      return {
        verified: true,
        status: "verified",
        sslStatus: "provisioning", // SSL will be provisioned after verification
      };
    }

    // Check for A record (apex domains)
    const aResponse = await fetch(
      `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=A`,
      { next: { revalidate: 0 } }
    );

    if (aResponse.ok) {
      const aData = await aResponse.json();
      const hasARecord = aData.Answer?.some(
        (record: any) =>
          record.type === 1 && // A record type
          record.data === A_RECORD_IP
      );

      if (hasARecord) {
        return {
          verified: true,
          status: "verified",
          sslStatus: "provisioning",
        };
      }
    }

    return {
      verified: false,
      status: "pending",
      error: "Enregistrement DNS non trouve. Configurez un CNAME pointant vers " + CNAME_TARGET,
      dnsRecords: generateDnsInstructions(domain),
    };
  } catch (error) {
    return {
      verified: false,
      status: "error",
      error: "Erreur lors de la verification DNS",
    };
  }
}

// Save domain configuration
export async function saveDomainConfig(
  workspaceId: string,
  domain: string,
  type: "subdomain" | "custom"
): Promise<{ success: boolean; error?: string; record?: DomainRecord }> {
  const supabase = await createClient();

  if (type === "subdomain") {
    // Validate subdomain format
    const subdomainRegex = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
    if (!subdomainRegex.test(domain)) {
      return {
        success: false,
        error: "Format de sous-domaine invalide",
      };
    }

    // Check if subdomain is available
    const { data: existing } = await supabase
      .from("workspaces")
      .select("id")
      .eq("subdomain", domain)
      .neq("id", workspaceId)
      .single();

    if (existing) {
      return {
        success: false,
        error: "Ce sous-domaine est deja utilise",
      };
    }

    // Update workspace subdomain
    const { error } = await supabase
      .from("workspaces")
      .update({ subdomain: domain })
      .eq("id", workspaceId);

    if (error) {
      return { success: false, error: error.message };
    }

    // Also update branding table
    const { data: brandingExists } = await supabase
      .from("workspace_branding")
      .select("id")
      .eq("workspace_id", workspaceId)
      .single();

    if (brandingExists) {
      await supabase
        .from("workspace_branding")
        .update({ subdomain: domain })
        .eq("workspace_id", workspaceId);
    } else {
      await supabase
        .from("workspace_branding")
        .insert({ workspace_id: workspaceId, subdomain: domain });
    }

    return { success: true };
  }

  // Custom domain
  if (!isValidDomain(domain)) {
    return {
      success: false,
      error: "Format de domaine invalide",
    };
  }

  // Generate verification token
  const verificationToken = generateVerificationToken();

  // Check if domain is already in use
  const { data: existingDomain } = await supabase
    .from("domain_verifications")
    .select("id, workspace_id")
    .eq("domain", domain)
    .single();

  if (existingDomain && existingDomain.workspace_id !== workspaceId) {
    return {
      success: false,
      error: "Ce domaine est deja associe a un autre workspace",
    };
  }

  // Create or update domain verification record
  const domainData = {
    workspace_id: workspaceId,
    domain,
    verification_type: "cname" as VerificationType,
    verification_token: verificationToken,
    verification_value: CNAME_TARGET,
    status: "pending" as DomainStatus,
  };

  let result;
  if (existingDomain) {
    result = await supabase
      .from("domain_verifications")
      .update(domainData)
      .eq("id", existingDomain.id)
      .select()
      .single();
  } else {
    result = await supabase
      .from("domain_verifications")
      .insert(domainData)
      .select()
      .single();
  }

  if (result.error) {
    return { success: false, error: result.error.message };
  }

  // Update workspace custom_domain
  await supabase
    .from("workspaces")
    .update({
      custom_domain: domain,
      domain_verified: false,
    })
    .eq("id", workspaceId);

  // Update branding table
  const { data: brandingExists } = await supabase
    .from("workspace_branding")
    .select("id")
    .eq("workspace_id", workspaceId)
    .single();

  if (brandingExists) {
    await supabase
      .from("workspace_branding")
      .update({
        custom_domain: domain,
        domain_verified: false,
        domain_verification_token: verificationToken,
      })
      .eq("workspace_id", workspaceId);
  } else {
    await supabase.from("workspace_branding").insert({
      workspace_id: workspaceId,
      custom_domain: domain,
      domain_verified: false,
      domain_verification_token: verificationToken,
    });
  }

  return {
    success: true,
    record: {
      id: result.data.id,
      workspaceId,
      domain,
      verificationType: "cname",
      verificationToken,
      verificationValue: CNAME_TARGET,
      status: "pending",
      createdAt: result.data.created_at,
    },
  };
}

// Verify and update domain status
export async function verifyAndUpdateDomain(
  workspaceId: string,
  domain: string
): Promise<VerificationResult> {
  const supabase = await createClient();

  // Perform DNS verification
  const result = await verifyDomainDns(domain);

  // Update verification record
  await supabase
    .from("domain_verifications")
    .update({
      status: result.status,
      last_check_at: new Date().toISOString(),
      verified_at: result.verified ? new Date().toISOString() : null,
      error_message: result.error || null,
    })
    .eq("workspace_id", workspaceId)
    .eq("domain", domain);

  // Update workspace if verified
  if (result.verified) {
    await supabase
      .from("workspaces")
      .update({ domain_verified: true })
      .eq("id", workspaceId);

    await supabase
      .from("workspace_branding")
      .update({
        domain_verified: true,
        domain_ssl_status: "provisioning",
      })
      .eq("workspace_id", workspaceId);
  }

  return result;
}

// Remove custom domain
export async function removeCustomDomain(workspaceId: string): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  // Get current domain
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("custom_domain")
    .eq("id", workspaceId)
    .single();

  if (!workspace?.custom_domain) {
    return { success: true };
  }

  // Delete verification record
  await supabase
    .from("domain_verifications")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("domain", workspace.custom_domain);

  // Update workspace
  const { error } = await supabase
    .from("workspaces")
    .update({
      custom_domain: null,
      domain_verified: false,
    })
    .eq("id", workspaceId);

  if (error) {
    return { success: false, error: error.message };
  }

  // Update branding
  await supabase
    .from("workspace_branding")
    .update({
      custom_domain: null,
      domain_verified: false,
      domain_ssl_status: null,
      domain_verification_token: null,
    })
    .eq("workspace_id", workspaceId);

  return { success: true };
}

// Get domain configuration for workspace
export async function getDomainConfig(workspaceId: string): Promise<{
  subdomain: string | null;
  customDomain: string | null;
  domainVerified: boolean;
  sslStatus: SslStatus;
  verificationRecord: DomainRecord | null;
} | null> {
  const supabase = await createClient();

  const { data: workspace, error } = await supabase
    .from("workspaces")
    .select(`
      subdomain,
      custom_domain,
      domain_verified,
      workspace_branding:workspace_branding(
        subdomain,
        custom_domain,
        domain_verified,
        domain_ssl_status,
        domain_verification_token
      )
    `)
    .eq("id", workspaceId)
    .single();

  if (error || !workspace) return null;

  const branding = workspace.workspace_branding?.[0];

  // Get verification record if custom domain exists
  let verificationRecord: DomainRecord | null = null;
  const customDomain = branding?.custom_domain || workspace.custom_domain;

  if (customDomain) {
    const { data: verification } = await supabase
      .from("domain_verifications")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("domain", customDomain)
      .single();

    if (verification) {
      verificationRecord = {
        id: verification.id,
        workspaceId: verification.workspace_id,
        domain: verification.domain,
        verificationType: verification.verification_type,
        verificationToken: verification.verification_token,
        verificationValue: verification.verification_value,
        status: verification.status,
        lastCheckAt: verification.last_check_at,
        verifiedAt: verification.verified_at,
        errorMessage: verification.error_message,
        createdAt: verification.created_at,
      };
    }
  }

  return {
    subdomain: branding?.subdomain || workspace.subdomain,
    customDomain,
    domainVerified: branding?.domain_verified || workspace.domain_verified || false,
    sslStatus: branding?.domain_ssl_status || "pending",
    verificationRecord,
  };
}

// Generate verification token
function generateVerificationToken(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let token = "";
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

// Get workspace by domain (for routing)
export async function getWorkspaceByDomain(domain: string): Promise<{
  workspaceId: string;
  workspaceName: string;
  branding: any;
} | null> {
  const supabase = await createClient();

  // Try custom domain first
  const { data: byCustomDomain } = await supabase
    .rpc("get_workspace_by_domain", { p_domain: domain });

  if (byCustomDomain && byCustomDomain.length > 0) {
    return {
      workspaceId: byCustomDomain[0].workspace_id,
      workspaceName: byCustomDomain[0].workspace_name,
      branding: byCustomDomain[0].branding,
    };
  }

  return null;
}

// Get workspace by subdomain (for routing)
export async function getWorkspaceBySubdomain(subdomain: string): Promise<{
  workspaceId: string;
  workspaceName: string;
  branding: any;
} | null> {
  const supabase = await createClient();

  const { data } = await supabase
    .rpc("get_workspace_by_subdomain", { p_subdomain: subdomain });

  if (data && data.length > 0) {
    return {
      workspaceId: data[0].workspace_id,
      workspaceName: data[0].workspace_name,
      branding: data[0].branding,
    };
  }

  return null;
}

// Common domain providers and their DNS instructions
export const DNS_PROVIDER_INSTRUCTIONS: Record<string, {
  name: string;
  docsUrl: string;
  steps: string[];
}> = {
  cloudflare: {
    name: "Cloudflare",
    docsUrl: "https://developers.cloudflare.com/dns/manage-dns-records/how-to/create-dns-records/",
    steps: [
      "Connectez-vous a Cloudflare et selectionnez votre domaine",
      "Allez dans DNS > Records",
      "Cliquez sur 'Add record'",
      "Selectionnez le type CNAME",
      "Entrez le nom et la valeur ci-dessous",
      "Desactivez le proxy (icone nuage gris)",
      "Cliquez sur 'Save'",
    ],
  },
  godaddy: {
    name: "GoDaddy",
    docsUrl: "https://www.godaddy.com/help/add-a-cname-record-19236",
    steps: [
      "Connectez-vous a GoDaddy",
      "Allez dans 'My Products' > DNS",
      "Cliquez sur 'Add' sous DNS Records",
      "Selectionnez CNAME comme type",
      "Remplissez les champs avec les valeurs ci-dessous",
      "Cliquez sur 'Save'",
    ],
  },
  namecheap: {
    name: "Namecheap",
    docsUrl: "https://www.namecheap.com/support/knowledgebase/article.aspx/9646/2237/how-to-create-a-cname-record-for-your-domain/",
    steps: [
      "Connectez-vous a Namecheap",
      "Allez dans Domain List > Manage",
      "Cliquez sur 'Advanced DNS'",
      "Cliquez sur 'Add New Record'",
      "Selectionnez CNAME Record",
      "Entrez les valeurs ci-dessous",
      "Cliquez sur le checkmark pour sauvegarder",
    ],
  },
  ovh: {
    name: "OVH",
    docsUrl: "https://docs.ovh.com/fr/domains/editer-ma-zone-dns/",
    steps: [
      "Connectez-vous a l'espace client OVH",
      "Allez dans Domaines > Zone DNS",
      "Cliquez sur 'Ajouter une entree'",
      "Selectionnez CNAME",
      "Remplissez les champs avec les valeurs ci-dessous",
      "Validez l'ajout",
    ],
  },
  gandi: {
    name: "Gandi",
    docsUrl: "https://docs.gandi.net/en/domain_names/common_operations/dns_records.html",
    steps: [
      "Connectez-vous a Gandi",
      "Allez dans Domaines > [votre domaine] > DNS Records",
      "Cliquez sur 'Add Record'",
      "Selectionnez CNAME",
      "Entrez les valeurs ci-dessous",
      "Cliquez sur 'Create'",
    ],
  },
};
