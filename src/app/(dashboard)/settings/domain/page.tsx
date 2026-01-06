"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DashboardHeader from "@/components/DashboardHeader";
import CopyButton from "@/components/CopyButton";
import {
  type DomainRecord,
  type DnsInstruction,
  isValidDomain,
  isSubdomain as checkIsSubdomain,
  generateDnsInstructions,
  CNAME_TARGET,
  DNS_PROVIDER_INSTRUCTIONS,
} from "@/lib/custom-domain-client";
import { getWhiteLabelFeatures, isValidSubdomain, RESERVED_SUBDOMAINS } from "@/lib/branding-client";

export default function DomainSettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [workspace, setWorkspace] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [features, setFeatures] = useState<any>(null);

  // Subdomain state
  const [subdomain, setSubdomain] = useState("");
  const [subdomainAvailable, setSubdomainAvailable] = useState<boolean | null>(null);
  const [checkingSubdomain, setCheckingSubdomain] = useState(false);
  const [savingSubdomain, setSavingSubdomain] = useState(false);
  const [subdomainError, setSubdomainError] = useState<string | null>(null);
  const [subdomainSuccess, setSubdomainSuccess] = useState(false);

  // Custom domain state
  const [customDomain, setCustomDomain] = useState("");
  const [domainVerified, setDomainVerified] = useState(false);
  const [verifyingDomain, setVerifyingDomain] = useState(false);
  const [savingDomain, setSavingDomain] = useState(false);
  const [domainError, setDomainError] = useState<string | null>(null);
  const [domainSuccess, setDomainSuccess] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<"pending" | "verified" | "error" | null>(null);
  const [dnsInstructions, setDnsInstructions] = useState<DnsInstruction[]>([]);

  // Selected DNS provider
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);

  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setUser(user);

      // Load workspace with branding
      const { data: workspace, error } = await supabase
        .from("workspaces")
        .select(`
          *,
          workspace_branding:workspace_branding(*)
        `)
        .eq("user_id", user.id)
        .single();

      if (error || !workspace) {
        setLoading(false);
        return;
      }

      setWorkspace(workspace);
      setFeatures(getWhiteLabelFeatures(workspace.plan));

      // Set initial values
      const branding = workspace.workspace_branding?.[0];
      setSubdomain(branding?.subdomain || workspace.subdomain || "");
      setCustomDomain(branding?.custom_domain || workspace.custom_domain || "");
      setDomainVerified(branding?.domain_verified || workspace.domain_verified || false);
      setVerificationStatus(
        workspace.custom_domain
          ? workspace.domain_verified
            ? "verified"
            : "pending"
          : null
      );

      if (workspace.custom_domain) {
        setDnsInstructions(generateDnsInstructions(workspace.custom_domain));
      }

      setLoading(false);
    }
    loadData();
  }, [router, supabase]);

  // Check subdomain availability
  const checkSubdomainAvailability = useCallback(async (value: string) => {
    if (!value || !isValidSubdomain(value)) {
      setSubdomainAvailable(null);
      return;
    }

    if (RESERVED_SUBDOMAINS.includes(value.toLowerCase())) {
      setSubdomainAvailable(false);
      setSubdomainError("Ce sous-domaine est reserve");
      return;
    }

    setCheckingSubdomain(true);
    setSubdomainError(null);

    try {
      const { data, error } = await supabase
        .from("workspaces")
        .select("id")
        .eq("subdomain", value)
        .neq("id", workspace?.id || "")
        .single();

      if (error && error.code === "PGRST116") {
        // No rows returned - subdomain is available
        setSubdomainAvailable(true);
      } else if (data) {
        setSubdomainAvailable(false);
      } else {
        setSubdomainAvailable(true);
      }
    } catch (error) {
      setSubdomainError("Erreur lors de la verification");
      setSubdomainAvailable(null);
    } finally {
      setCheckingSubdomain(false);
    }
  }, [supabase, workspace?.id]);

  // Save subdomain
  const handleSaveSubdomain = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isValidSubdomain(subdomain)) {
      setSubdomainError("Format invalide. 3-63 caracteres, lettres minuscules, chiffres et tirets.");
      return;
    }

    if (RESERVED_SUBDOMAINS.includes(subdomain.toLowerCase())) {
      setSubdomainError("Ce sous-domaine est reserve");
      return;
    }

    if (subdomainAvailable === false) {
      setSubdomainError("Ce sous-domaine est deja pris");
      return;
    }

    setSavingSubdomain(true);
    setSubdomainError(null);
    setSubdomainSuccess(false);

    try {
      // Update workspace
      const { error: wsError } = await supabase
        .from("workspaces")
        .update({ subdomain })
        .eq("id", workspace.id);

      if (wsError) throw wsError;

      // Update or create branding record
      const { data: existingBranding } = await supabase
        .from("workspace_branding")
        .select("id")
        .eq("workspace_id", workspace.id)
        .single();

      if (existingBranding) {
        await supabase
          .from("workspace_branding")
          .update({ subdomain })
          .eq("workspace_id", workspace.id);
      } else {
        await supabase
          .from("workspace_branding")
          .insert({ workspace_id: workspace.id, subdomain });
      }

      setSubdomainSuccess(true);
      setWorkspace({ ...workspace, subdomain });
      setTimeout(() => setSubdomainSuccess(false), 3000);
    } catch (error: any) {
      setSubdomainError(error.message || "Une erreur est survenue");
    } finally {
      setSavingSubdomain(false);
    }
  };

  // Save custom domain
  const handleSaveCustomDomain = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customDomain.trim()) {
      setDomainError("Veuillez entrer un domaine");
      return;
    }

    if (!isValidDomain(customDomain)) {
      setDomainError("Format de domaine invalide");
      return;
    }

    setSavingDomain(true);
    setDomainError(null);
    setDomainSuccess(false);

    try {
      // Update workspace
      const { error: wsError } = await supabase
        .from("workspaces")
        .update({
          custom_domain: customDomain,
          domain_verified: false,
        })
        .eq("id", workspace.id);

      if (wsError) throw wsError;

      // Update or create branding record
      const { data: existingBranding } = await supabase
        .from("workspace_branding")
        .select("id")
        .eq("workspace_id", workspace.id)
        .single();

      if (existingBranding) {
        await supabase
          .from("workspace_branding")
          .update({
            custom_domain: customDomain,
            domain_verified: false,
            domain_ssl_status: "pending",
          })
          .eq("workspace_id", workspace.id);
      } else {
        await supabase
          .from("workspace_branding")
          .insert({
            workspace_id: workspace.id,
            custom_domain: customDomain,
            domain_verified: false,
            domain_ssl_status: "pending",
          });
      }

      // Create verification record
      await supabase
        .from("domain_verifications")
        .upsert({
          workspace_id: workspace.id,
          domain: customDomain,
          verification_type: "cname",
          verification_value: CNAME_TARGET,
          status: "pending",
        }, {
          onConflict: "workspace_id,domain",
        });

      setDomainSuccess(true);
      setDomainVerified(false);
      setVerificationStatus("pending");
      setDnsInstructions(generateDnsInstructions(customDomain));
      setWorkspace({ ...workspace, custom_domain: customDomain, domain_verified: false });
      setTimeout(() => setDomainSuccess(false), 3000);
    } catch (error: any) {
      setDomainError(error.message || "Une erreur est survenue");
    } finally {
      setSavingDomain(false);
    }
  };

  // Verify domain
  const handleVerifyDomain = async () => {
    if (!customDomain) return;

    setVerifyingDomain(true);
    setDomainError(null);

    try {
      const response = await fetch("/api/domains/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: customDomain }),
      });

      const data = await response.json();

      if (data.verified) {
        setDomainVerified(true);
        setVerificationStatus("verified");
        setWorkspace({ ...workspace, domain_verified: true });
      } else {
        setVerificationStatus("error");
        setDomainError(data.message || "La verification a echoue");
      }
    } catch (error) {
      setVerificationStatus("error");
      setDomainError("Erreur lors de la verification");
    } finally {
      setVerifyingDomain(false);
    }
  };

  // Remove custom domain
  const handleRemoveCustomDomain = async () => {
    if (!window.confirm("Supprimer ce domaine personnalise ?")) return;

    setSavingDomain(true);

    try {
      // Delete verification record
      await supabase
        .from("domain_verifications")
        .delete()
        .eq("workspace_id", workspace.id)
        .eq("domain", customDomain);

      // Update workspace
      const { error } = await supabase
        .from("workspaces")
        .update({
          custom_domain: null,
          domain_verified: false,
        })
        .eq("id", workspace.id);

      if (error) throw error;

      // Update branding
      await supabase
        .from("workspace_branding")
        .update({
          custom_domain: null,
          domain_verified: false,
          domain_ssl_status: null,
        })
        .eq("workspace_id", workspace.id);

      setCustomDomain("");
      setDomainVerified(false);
      setVerificationStatus(null);
      setDnsInstructions([]);
      setWorkspace({ ...workspace, custom_domain: null, domain_verified: false });
    } catch (error: any) {
      setDomainError(error.message || "Erreur lors de la suppression");
    } finally {
      setSavingDomain(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const canUseCustomDomain = features?.hasCustomDomain;
  const canUseSubdomain = features?.hasSubdomain;

  return (
    <div className="min-h-screen bg-bg">
      <DashboardHeader
        workspaceName={workspace?.name || "Mon espace"}
        workspaceInitial={workspace?.name?.charAt(0).toUpperCase() || "M"}
      />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-text-muted mb-6">
          <Link href="/settings" className="hover:text-text transition-colors">
            Parametres
          </Link>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-text">Domaine personnalise</span>
        </div>

        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-headline mb-2">Domaine personnalise</h1>
          <p className="text-body text-text-secondary">
            Configure un sous-domaine Moqup ou ton propre domaine
          </p>
        </div>

        <div className="space-y-6">
          {/* Subdomain Section */}
          <div className="card p-6">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2 className="text-title mb-1">Sous-domaine Moqup</h2>
                <p className="text-caption text-text-secondary">
                  URL gratuite et rapide a configurer
                </p>
              </div>
              {!canUseSubdomain && (
                <Link href="/settings/billing" className="badge badge-orange">
                  Plan Solo+
                </Link>
              )}
            </div>

            {!canUseSubdomain ? (
              <div className="p-4 bg-bg-subtle rounded-xl text-center">
                <p className="text-text-secondary text-sm">
                  Disponible a partir du plan Solo
                </p>
                <Link href="/settings/billing" className="text-orange text-sm hover:underline">
                  Voir les plans
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSaveSubdomain} className="space-y-4">
                <div>
                  <label className="label">Sous-domaine</label>
                  <div className="flex items-center gap-0">
                    <input
                      type="text"
                      value={subdomain}
                      onChange={(e) => {
                        const value = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
                        setSubdomain(value);
                        setSubdomainAvailable(null);
                        setSubdomainError(null);
                      }}
                      onBlur={() => checkSubdomainAvailability(subdomain)}
                      className="input rounded-r-none border-r-0 flex-1"
                      placeholder="mon-agence"
                      minLength={3}
                      maxLength={63}
                    />
                    <div className="px-4 py-4 bg-bg-subtle border border-border rounded-r-xl text-text-secondary text-sm font-medium">
                      .moqup.io
                    </div>
                  </div>

                  {/* Availability indicator */}
                  <div className="mt-2 min-h-[20px]">
                    {checkingSubdomain && (
                      <p className="text-text-muted text-xs flex items-center gap-2">
                        <span className="w-3 h-3 border border-text-muted border-t-transparent rounded-full animate-spin" />
                        Verification...
                      </p>
                    )}
                    {!checkingSubdomain && subdomainAvailable === true && subdomain && (
                      <p className="text-success text-xs flex items-center gap-1">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                          <path d="M3 7l2.5 2.5L11 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        Disponible
                      </p>
                    )}
                    {!checkingSubdomain && subdomainAvailable === false && (
                      <p className="text-error text-xs flex items-center gap-1">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                          <path d="M10 4L4 10M4 4l6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                        Deja pris
                      </p>
                    )}
                  </div>

                  {/* Preview URL */}
                  {subdomain && isValidSubdomain(subdomain) && (
                    <div className="mt-3 p-3 bg-bg-subtle rounded-xl flex items-center justify-between">
                      <div>
                        <p className="text-xs text-text-muted mb-1">URL de partage :</p>
                        <p className="text-sm text-orange font-medium">
                          https://{subdomain}.moqup.io
                        </p>
                      </div>
                      <CopyButton url={`https://${subdomain}.moqup.io`} label="Copier" />
                    </div>
                  )}
                </div>

                {subdomainError && (
                  <div className="p-4 rounded-xl bg-error/10 border border-error/20">
                    <p className="text-error text-sm">{subdomainError}</p>
                  </div>
                )}

                {subdomainSuccess && (
                  <div className="p-4 rounded-xl bg-success/10 border border-success/20">
                    <p className="text-success text-sm">Sous-domaine enregistre avec succes</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingSubdomain || !subdomain || subdomainAvailable === false || !isValidSubdomain(subdomain)}
                  className="btn btn-primary"
                >
                  {savingSubdomain ? "Enregistrement..." : "Enregistrer le sous-domaine"}
                </button>
              </form>
            )}
          </div>

          {/* Custom Domain Section */}
          <div className="card p-6">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2 className="text-title mb-1">Domaine personnalise</h2>
                <p className="text-caption text-text-secondary">
                  Utilise ton propre domaine (ex: review.monagence.com)
                </p>
              </div>
              {!canUseCustomDomain && (
                <Link href="/settings/billing" className="badge badge-orange">
                  Plan Solo+
                </Link>
              )}
            </div>

            {!canUseCustomDomain ? (
              <div className="p-4 bg-bg-subtle rounded-xl text-center">
                <p className="text-text-secondary text-sm">
                  Disponible a partir du plan Solo
                </p>
                <Link href="/settings/billing" className="text-orange text-sm hover:underline">
                  Voir les plans
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                <form onSubmit={handleSaveCustomDomain} className="space-y-4">
                  <div>
                    <label className="label">Domaine</label>
                    <input
                      type="text"
                      value={customDomain}
                      onChange={(e) => {
                        setCustomDomain(e.target.value.toLowerCase());
                        setVerificationStatus(null);
                        setDomainError(null);
                      }}
                      className="input"
                      placeholder="review.monagence.com"
                    />
                  </div>

                  {/* Status Badge */}
                  {verificationStatus && (
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-text-secondary">Statut :</span>
                      {verificationStatus === "pending" && (
                        <span className="badge badge-warning">
                          <span className="w-2 h-2 rounded-full bg-warning mr-2" />
                          En attente de verification
                        </span>
                      )}
                      {verificationStatus === "verified" && (
                        <span className="badge badge-success">
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="mr-1">
                            <path d="M2.5 6l2.5 2.5L9.5 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          Verifie - SSL actif
                        </span>
                      )}
                      {verificationStatus === "error" && (
                        <span className="badge badge-error">
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="mr-1">
                            <path d="M8 4L4 8M4 4l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                          </svg>
                          Echec
                        </span>
                      )}
                    </div>
                  )}

                  {domainError && (
                    <div className="p-4 rounded-xl bg-error/10 border border-error/20">
                      <p className="text-error text-sm">{domainError}</p>
                    </div>
                  )}

                  {domainSuccess && (
                    <div className="p-4 rounded-xl bg-success/10 border border-success/20">
                      <p className="text-success text-sm">Domaine enregistre avec succes</p>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={savingDomain || !customDomain}
                      className="btn btn-primary"
                    >
                      {savingDomain ? "Enregistrement..." : "Enregistrer le domaine"}
                    </button>

                    {customDomain && workspace?.custom_domain === customDomain && (
                      <>
                        <button
                          type="button"
                          onClick={handleVerifyDomain}
                          disabled={verifyingDomain || domainVerified}
                          className="btn btn-secondary"
                        >
                          {verifyingDomain ? (
                            <>
                              <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                              Verification...
                            </>
                          ) : domainVerified ? (
                            <>
                              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <path d="M3 8l3.5 3.5L13 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                              Verifie
                            </>
                          ) : (
                            "Verifier le domaine"
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleRemoveCustomDomain}
                          disabled={savingDomain}
                          className="btn btn-ghost text-error hover:bg-error/10"
                        >
                          Supprimer
                        </button>
                      </>
                    )}
                  </div>
                </form>

                {/* DNS Instructions */}
                {customDomain && dnsInstructions.length > 0 && !domainVerified && (
                  <div className="p-5 rounded-xl bg-bg-subtle border border-border">
                    <div className="flex items-start gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-orange/10 flex items-center justify-center flex-shrink-0">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="var(--orange)" strokeWidth="1.5">
                          <circle cx="10" cy="10" r="8" />
                          <path d="M10 6v4M10 14h.01" strokeLinecap="round" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="font-semibold text-text mb-1">Configuration DNS requise</h3>
                        <p className="text-sm text-text-secondary">
                          Ajoute cet enregistrement DNS chez ton registrar pour activer le domaine
                        </p>
                      </div>
                    </div>

                    {/* DNS Provider selector */}
                    <div className="mb-4">
                      <p className="text-xs text-text-muted mb-2">Instructions pour :</p>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(DNS_PROVIDER_INSTRUCTIONS).map(([key, provider]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setSelectedProvider(selectedProvider === key ? null : key)}
                            className={`text-xs px-3 py-1.5 rounded-full transition-colors ${
                              selectedProvider === key
                                ? "bg-orange text-black"
                                : "bg-bg-card border border-border hover:border-border-light"
                            }`}
                          >
                            {provider.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Provider-specific instructions */}
                    {selectedProvider && DNS_PROVIDER_INSTRUCTIONS[selectedProvider] && (
                      <div className="mb-4 p-4 bg-bg-card rounded-lg border border-border">
                        <h4 className="font-medium text-sm mb-2">
                          {DNS_PROVIDER_INSTRUCTIONS[selectedProvider].name}
                        </h4>
                        <ol className="list-decimal list-inside text-sm text-text-secondary space-y-1">
                          {DNS_PROVIDER_INSTRUCTIONS[selectedProvider].steps.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                        <a
                          href={DNS_PROVIDER_INSTRUCTIONS[selectedProvider].docsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-orange text-sm hover:underline mt-2 inline-block"
                        >
                          Documentation officielle
                        </a>
                      </div>
                    )}

                    {/* DNS Records */}
                    <div className="space-y-3">
                      {dnsInstructions.map((record, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-4 p-4 bg-bg-card rounded-xl border border-border"
                        >
                          <div className="flex-1 grid grid-cols-3 gap-4">
                            <div>
                              <p className="text-xs text-text-muted mb-1">Type</p>
                              <p className="text-sm font-mono font-semibold text-text">{record.type}</p>
                            </div>
                            <div>
                              <p className="text-xs text-text-muted mb-1">Nom</p>
                              <p className="text-sm font-mono font-semibold text-text">{record.name}</p>
                            </div>
                            <div>
                              <p className="text-xs text-text-muted mb-1">Valeur</p>
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-mono font-semibold text-orange truncate">
                                  {record.value}
                                </p>
                                <CopyButton url={record.value} label="Copier" />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <p className="text-xs text-text-muted mt-4">
                      La propagation DNS peut prendre jusqu'a 48h. Une fois configure, clique sur "Verifier le domaine".
                    </p>
                  </div>
                )}

                {/* Success state */}
                {domainVerified && (
                  <div className="p-5 rounded-xl bg-success/10 border border-success/20">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-success/20 flex items-center justify-center flex-shrink-0">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="var(--success)" strokeWidth="2">
                          <path d="M4 10l4 4 8-8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="font-semibold text-success mb-1">Domaine verifie et actif</h3>
                        <p className="text-sm text-text-secondary mb-3">
                          Ton domaine est configure et le certificat SSL est actif.
                        </p>
                        <div className="flex items-center gap-2 p-3 bg-bg-card rounded-lg">
                          <span className="text-sm font-mono text-text">https://{customDomain}</span>
                          <CopyButton url={`https://${customDomain}`} label="Copier" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Info Section */}
          <div className="card p-6">
            <h3 className="text-title mb-4">Fonctionnement</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="p-4 bg-bg-subtle rounded-xl">
                <div className="w-10 h-10 rounded-xl bg-orange/10 flex items-center justify-center mb-3">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="var(--orange)" strokeWidth="1.5">
                    <circle cx="10" cy="10" r="8" />
                    <path d="M10 6v8M6 10h8" strokeLinecap="round" />
                  </svg>
                </div>
                <h4 className="font-semibold text-sm mb-1">Sous-domaine Moqup</h4>
                <p className="text-text-secondary text-sm">
                  URL gratuite type agence.moqup.io. Configuration instantanee, pas de DNS a configurer.
                </p>
              </div>
              <div className="p-4 bg-bg-subtle rounded-xl">
                <div className="w-10 h-10 rounded-xl bg-orange/10 flex items-center justify-center mb-3">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="var(--orange)" strokeWidth="1.5">
                    <path d="M10 2L2 6l8 4 8-4-8-4z" />
                    <path d="M2 14l8 4 8-4" />
                    <path d="M2 10l8 4 8-4" />
                  </svg>
                </div>
                <h4 className="font-semibold text-sm mb-1">Domaine personnalise</h4>
                <p className="text-text-secondary text-sm">
                  Utilise ton propre domaine avec SSL automatique. Configuration DNS requise.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
