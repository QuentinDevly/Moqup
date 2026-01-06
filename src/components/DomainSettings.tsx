"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";

interface DomainSettingsProps {
  workspace: {
    id: string;
    subdomain?: string;
    custom_domain?: string;
    domain_verified?: boolean;
  };
  onWorkspaceUpdate?: (workspace: any) => void;
}

export default function DomainSettings({ workspace, onWorkspaceUpdate }: DomainSettingsProps) {
  const supabase = createClient();

  // Subdomain state
  const [subdomain, setSubdomain] = useState(workspace.subdomain || "");
  const [subdomainAvailable, setSubdomainAvailable] = useState<boolean | null>(null);
  const [checkingSubdomain, setCheckingSubdomain] = useState(false);
  const [savingSubdomain, setSavingSubdomain] = useState(false);
  const [subdomainError, setSubdomainError] = useState<string | null>(null);
  const [subdomainSuccess, setSubdomainSuccess] = useState(false);

  // Custom domain state
  const [customDomain, setCustomDomain] = useState(workspace.custom_domain || "");
  const [domainVerified, setDomainVerified] = useState(workspace.domain_verified || false);
  const [verifyingDomain, setVerifyingDomain] = useState(false);
  const [savingDomain, setSavingDomain] = useState(false);
  const [domainError, setDomainError] = useState<string | null>(null);
  const [domainSuccess, setDomainSuccess] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<'pending' | 'verified' | 'error' | null>(
    workspace.custom_domain ? (workspace.domain_verified ? 'verified' : 'pending') : null
  );

  // Validate subdomain format
  const validateSubdomain = (value: string): boolean => {
    const regex = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
    return regex.test(value) && value.length >= 3 && value.length <= 63;
  };

  // Check subdomain availability
  const checkSubdomainAvailability = useCallback(async (value: string) => {
    if (!value || !validateSubdomain(value)) {
      setSubdomainAvailable(null);
      return;
    }

    setCheckingSubdomain(true);
    setSubdomainError(null);

    try {
      const { data, error } = await supabase
        .from('workspaces')
        .select('id')
        .eq('subdomain', value)
        .neq('id', workspace.id)
        .single();

      if (error && error.code === 'PGRST116') {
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
  }, [supabase, workspace.id]);

  // Handle subdomain save
  const handleSaveSubdomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateSubdomain(subdomain)) {
      setSubdomainError("Sous-domaine invalide. Utilise uniquement des lettres minuscules, chiffres et tirets (3-63 caracteres).");
      return;
    }

    if (subdomainAvailable === false) {
      setSubdomainError("Ce sous-domaine est deja pris.");
      return;
    }

    setSavingSubdomain(true);
    setSubdomainError(null);
    setSubdomainSuccess(false);

    try {
      const { error } = await supabase
        .from('workspaces')
        .update({ subdomain })
        .eq('id', workspace.id);

      if (error) {
        setSubdomainError(error.message);
      } else {
        setSubdomainSuccess(true);
        onWorkspaceUpdate?.({ ...workspace, subdomain });
        setTimeout(() => setSubdomainSuccess(false), 3000);
      }
    } catch (error) {
      setSubdomainError("Une erreur est survenue");
    } finally {
      setSavingSubdomain(false);
    }
  };

  // Handle custom domain save
  const handleSaveCustomDomain = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customDomain.trim()) {
      setDomainError("Veuillez entrer un domaine");
      return;
    }

    // Basic domain validation
    const domainRegex = /^([a-z0-9]+(-[a-z0-9]+)*\.)+[a-z]{2,}$/i;
    if (!domainRegex.test(customDomain)) {
      setDomainError("Format de domaine invalide");
      return;
    }

    setSavingDomain(true);
    setDomainError(null);
    setDomainSuccess(false);

    try {
      const { error } = await supabase
        .from('workspaces')
        .update({
          custom_domain: customDomain,
          domain_verified: false
        })
        .eq('id', workspace.id);

      if (error) {
        setDomainError(error.message);
      } else {
        setDomainSuccess(true);
        setDomainVerified(false);
        setVerificationStatus('pending');
        onWorkspaceUpdate?.({ ...workspace, custom_domain: customDomain, domain_verified: false });
        setTimeout(() => setDomainSuccess(false), 3000);
      }
    } catch (error) {
      setDomainError("Une erreur est survenue");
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
      const response = await fetch('/api/verify-domain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: customDomain })
      });

      const data = await response.json();

      if (data.verified) {
        setDomainVerified(true);
        setVerificationStatus('verified');
        onWorkspaceUpdate?.({ ...workspace, custom_domain: customDomain, domain_verified: true });
      } else {
        setVerificationStatus('error');
        setDomainError(data.message || "La verification a echoue");
      }
    } catch (error) {
      setVerificationStatus('error');
      setDomainError("Erreur lors de la verification");
    } finally {
      setVerifyingDomain(false);
    }
  };

  // Remove custom domain
  const handleRemoveCustomDomain = async () => {
    setSavingDomain(true);

    try {
      const { error } = await supabase
        .from('workspaces')
        .update({
          custom_domain: null,
          domain_verified: false
        })
        .eq('id', workspace.id);

      if (!error) {
        setCustomDomain("");
        setDomainVerified(false);
        setVerificationStatus(null);
        onWorkspaceUpdate?.({ ...workspace, custom_domain: null, domain_verified: false });
      }
    } catch (error) {
      setDomainError("Erreur lors de la suppression");
    } finally {
      setSavingDomain(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Subdomain Section */}
      <div className="card p-5 sm:p-8">
        <h2 className="text-title mb-1">Sous-domaine</h2>
        <p className="text-caption text-text-secondary mb-6">
          Personnalise l'URL de ton espace de travail
        </p>

        <form onSubmit={handleSaveSubdomain} className="space-y-4">
          <div>
            <label className="label">Sous-domaine</label>
            <div className="flex items-center gap-0">
              <input
                type="text"
                value={subdomain}
                onChange={(e) => {
                  const value = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
                  setSubdomain(value);
                  setSubdomainAvailable(null);
                  setSubdomainError(null);
                }}
                onBlur={() => checkSubdomainAvailability(subdomain)}
                className="input rounded-r-none border-r-0 flex-1"
                placeholder="mon-studio"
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
            {subdomain && validateSubdomain(subdomain) && (
              <div className="mt-3 p-3 bg-bg-subtle rounded-xl">
                <p className="text-xs text-text-muted mb-1">URL de partage :</p>
                <p className="text-sm text-orange font-medium">
                  https://{subdomain}.moqup.io
                </p>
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
              <p className="text-success text-sm">Sous-domaine mis a jour avec succes</p>
            </div>
          )}

          <button
            type="submit"
            disabled={savingSubdomain || !subdomain || subdomainAvailable === false || !validateSubdomain(subdomain)}
            className="btn btn-primary"
          >
            {savingSubdomain ? "Enregistrement..." : "Enregistrer le sous-domaine"}
          </button>
        </form>
      </div>

      {/* Custom Domain Section */}
      <div className="card p-5 sm:p-8">
        <h2 className="text-title mb-1">Domaine personnalise</h2>
        <p className="text-caption text-text-secondary mb-6">
          Utilise ton propre domaine pour tes pages de retour client
        </p>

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

          {/* DNS Instructions Card */}
          {customDomain && (
            <div className="p-4 rounded-xl bg-bg-subtle border border-border">
              <div className="flex items-start gap-3 mb-4">
                <div className="w-8 h-8 rounded-lg bg-orange-subtle flex items-center justify-center flex-shrink-0">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="var(--orange)" strokeWidth="1.5">
                    <circle cx="8" cy="8" r="6" />
                    <path d="M8 5v3M8 10.5v.5" strokeLinecap="round" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-text mb-1">Configuration DNS requise</h3>
                  <p className="text-xs text-text-secondary">
                    Ajoute cet enregistrement DNS chez ton registrar
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-4 p-3 bg-bg-card rounded-lg">
                  <div className="flex-1">
                    <p className="text-xs text-text-muted mb-1">Type</p>
                    <p className="text-sm font-mono font-semibold text-text">CNAME</p>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-text-muted mb-1">Nom</p>
                    <p className="text-sm font-mono font-semibold text-text">
                      {customDomain.split('.')[0] === customDomain ? '@' : customDomain.split('.')[0]}
                    </p>
                  </div>
                  <div className="flex-[2]">
                    <p className="text-xs text-text-muted mb-1">Valeur</p>
                    <p className="text-sm font-mono font-semibold text-orange">cname.moqup.io</p>
                  </div>
                </div>

                <p className="text-xs text-text-muted">
                  La propagation DNS peut prendre jusqu'a 48h. Une fois configure, clique sur "Verifier le domaine".
                </p>
              </div>
            </div>
          )}

          {/* Status Badge */}
          {verificationStatus && (
            <div className="flex items-center gap-3">
              <span className="text-sm text-text-secondary">Statut :</span>
              {verificationStatus === 'pending' && (
                <span className="badge badge-warning">
                  <span className="w-2 h-2 rounded-full bg-warning mr-2" />
                  En attente
                </span>
              )}
              {verificationStatus === 'verified' && (
                <span className="badge badge-success">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="mr-1">
                    <path d="M2.5 6l2.5 2.5L9.5 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Verifie
                </span>
              )}
              {verificationStatus === 'error' && (
                <span className="badge badge-error">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="mr-1">
                    <path d="M8 4L4 8M4 4l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  Erreur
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

            {customDomain && workspace.custom_domain === customDomain && (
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
      </div>
    </div>
  );
}
