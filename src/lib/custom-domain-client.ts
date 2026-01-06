// =====================================================
// CUSTOM DOMAIN LIBRARY - CLIENT SAFE
// Domain utilities without server imports
// =====================================================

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
  const isDomainSubdomain = parts.length > 2;
  const subdomain = isDomainSubdomain ? parts.slice(0, -2).join(".") : "@";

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
  if (!isDomainSubdomain) {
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
