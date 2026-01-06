"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DashboardHeader from "@/components/DashboardHeader";
import TwoFactorSetup from "@/components/auth/TwoFactorSetup";
import SessionsList from "@/components/auth/SessionsList";
import AuditLog from "@/components/auth/AuditLog";
import SSOProviders from "@/components/auth/SSOProviders";

interface TwoFactorStatus {
  enabled: boolean;
  totp: { enabled: boolean };
  sms: { enabled: boolean; phoneNumber: string | null };
  backupCodes: { count: number };
  trustedDevices: { count: number };
}

export default function SecuritySettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [workspace, setWorkspace] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [twoFactorStatus, setTwoFactorStatus] = useState<TwoFactorStatus | null>(null);
  const [showSetup2FA, setShowSetup2FA] = useState(false);
  const [showDisable2FA, setShowDisable2FA] = useState(false);
  const [disableCode, setDisableCode] = useState("");
  const [disabling2FA, setDisabling2FA] = useState(false);
  const [disableError, setDisableError] = useState<string | null>(null);
  const [showBackupCodes, setShowBackupCodes] = useState(false);
  const [regeneratingCodes, setRegeneratingCodes] = useState(false);
  const [regenerateCode, setRegenerateCode] = useState("");
  const [newBackupCodes, setNewBackupCodes] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"security" | "sessions" | "audit">("security");

  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    setUser(user);

    const { data: workspace } = await supabase
      .from("workspaces")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (workspace) {
      setWorkspace(workspace);
    }

    // Fetch 2FA status
    await fetch2FAStatus();

    setLoading(false);
  }

  async function fetch2FAStatus() {
    try {
      const response = await fetch("/api/auth/2fa/status");
      const data = await response.json();
      if (response.ok) {
        setTwoFactorStatus(data);
      }
    } catch (error) {
      console.error("Error fetching 2FA status:", error);
    }
  }

  const handleSetupComplete = (backupCodes: string[]) => {
    setShowSetup2FA(false);
    setNewBackupCodes(backupCodes);
    fetch2FAStatus();
  };

  const handleDisable2FA = async () => {
    if (!disableCode) {
      setDisableError("Entrez votre code 2FA");
      return;
    }

    setDisabling2FA(true);
    setDisableError(null);

    try {
      const response = await fetch("/api/auth/2fa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: disableCode }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors de la désactivation");
      }

      setShowDisable2FA(false);
      setDisableCode("");
      fetch2FAStatus();
    } catch (err) {
      setDisableError(err instanceof Error ? err.message : "Une erreur est survenue");
    } finally {
      setDisabling2FA(false);
    }
  };

  const handleRegenerateBackupCodes = async () => {
    if (!regenerateCode) {
      return;
    }

    setRegeneratingCodes(true);

    try {
      const response = await fetch("/api/auth/2fa/backup-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: regenerateCode }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors de la régénération");
      }

      setNewBackupCodes(data.backupCodes);
      setShowBackupCodes(false);
      setRegenerateCode("");
      fetch2FAStatus();
    } catch {
      // Handle silently
    } finally {
      setRegeneratingCodes(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (showSetup2FA) {
    return (
      <div className="min-h-screen bg-bg">
        <DashboardHeader
          workspaceName={workspace?.name || "Mon espace"}
          workspaceInitial={workspace?.name?.charAt(0).toUpperCase() || "M"}
        />
        <main className="max-w-xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <button
            onClick={() => setShowSetup2FA(false)}
            className="flex items-center gap-2 text-text-secondary hover:text-text-primary transition-colors mb-6"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 12L6 8l4-4" />
            </svg>
            Retour
          </button>
          <TwoFactorSetup
            onComplete={handleSetupComplete}
            onCancel={() => setShowSetup2FA(false)}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <DashboardHeader
        workspaceName={workspace?.name || "Mon espace"}
        workspaceInitial={workspace?.name?.charAt(0).toUpperCase() || "M"}
      />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-text-secondary mb-6">
          <Link href="/settings" className="hover:text-text-primary">
            Parametres
          </Link>
          <span>/</span>
          <span className="text-text-primary">Securite</span>
        </div>

        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-headline mb-2">Securite</h1>
          <p className="text-body text-text-secondary">
            Protege ton compte avec la double authentification et gere tes sessions
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-bg-elevated rounded-xl mb-8">
          <button
            onClick={() => setActiveTab("security")}
            className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "security"
                ? "bg-bg text-text-primary shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            Authentification
          </button>
          <button
            onClick={() => setActiveTab("sessions")}
            className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "sessions"
                ? "bg-bg text-text-primary shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            Sessions
          </button>
          <button
            onClick={() => setActiveTab("audit")}
            className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "audit"
                ? "bg-bg text-text-primary shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            Activite
          </button>
        </div>

        {/* Tab content */}
        {activeTab === "security" && (
          <div className="space-y-6">
            {/* 2FA Section */}
            <div className="card p-5 sm:p-8">
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-orange-muted flex items-center justify-center flex-shrink-0">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-title mb-1">Double authentification (2FA)</h2>
                    <p className="text-caption text-text-secondary">
                      Ajoute une couche de sécurité supplémentaire à ton compte
                    </p>
                  </div>
                </div>
                {twoFactorStatus?.enabled ? (
                  <span className="badge badge-success">Activé</span>
                ) : (
                  <span className="badge badge-muted">Désactivé</span>
                )}
              </div>

              {twoFactorStatus?.enabled ? (
                <div className="space-y-4">
                  {/* TOTP Status */}
                  <div className="flex items-center justify-between p-4 bg-bg-elevated rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="var(--success)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M16.667 5L7.5 14.167 3.333 10" />
                        </svg>
                      </div>
                      <div>
                        <span className="font-medium">Application d&apos;authentification</span>
                        <p className="text-xs text-text-muted">
                          TOTP actif
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Backup codes status */}
                  <div className="flex items-center justify-between p-4 bg-bg-elevated rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        (twoFactorStatus.backupCodes.count || 0) > 3
                          ? "bg-success/10"
                          : "bg-warning/10"
                      }`}>
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke={
                          (twoFactorStatus.backupCodes.count || 0) > 3
                            ? "var(--success)"
                            : "var(--warning)"
                        } strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="2" width="14" height="16" rx="2" />
                          <path d="M7 6h6M7 10h6M7 14h4" />
                        </svg>
                      </div>
                      <div>
                        <span className="font-medium">Codes de secours</span>
                        <p className="text-xs text-text-muted">
                          {twoFactorStatus.backupCodes.count} codes restants
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowBackupCodes(true)}
                      className="text-sm text-orange hover:underline"
                    >
                      Régénérer
                    </button>
                  </div>

                  {/* Disable 2FA */}
                  <button
                    onClick={() => setShowDisable2FA(true)}
                    className="text-sm text-error hover:underline"
                  >
                    Désactiver la 2FA
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowSetup2FA(true)}
                  className="btn btn-primary"
                >
                  Activer la 2FA
                </button>
              )}
            </div>

            {/* SSO Section */}
            <div className="card p-5 sm:p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="w-12 h-12 rounded-xl bg-orange-muted flex items-center justify-center flex-shrink-0">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                    <polyline points="10 17 15 12 10 7" />
                    <line x1="15" y1="12" x2="3" y2="12" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-title mb-1">Connexion sociale</h2>
                  <p className="text-caption text-text-secondary">
                    Connecte-toi plus rapidement avec Google ou Microsoft
                  </p>
                </div>
              </div>

              <SSOProviders />
            </div>

            {/* Account email */}
            <div className="card p-5 sm:p-8">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-bg-elevated flex items-center justify-center flex-shrink-0">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h2 className="text-title mb-1">Email du compte</h2>
                  <p className="text-text-secondary">{user?.email}</p>
                  <Link
                    href="/settings"
                    className="text-sm text-orange hover:underline mt-2 inline-block"
                  >
                    Modifier l&apos;email
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "sessions" && (
          <div className="card p-5 sm:p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-orange-muted flex items-center justify-center flex-shrink-0">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="3" width="20" height="14" rx="2" />
                  <path d="M8 21h8M12 17v4" />
                </svg>
              </div>
              <div>
                <h2 className="text-title mb-1">Sessions actives</h2>
                <p className="text-caption text-text-secondary">
                  Gère tes connexions sur différents appareils
                </p>
              </div>
            </div>

            <SessionsList />
          </div>
        )}

        {activeTab === "audit" && (
          <div className="card p-5 sm:p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-orange-muted flex items-center justify-center flex-shrink-0">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
                  <path d="M12 6v6l4 2" />
                </svg>
              </div>
              <div>
                <h2 className="text-title mb-1">Journal d&apos;activité</h2>
                <p className="text-caption text-text-secondary">
                  Historique des connexions et modifications de sécurité
                </p>
              </div>
            </div>

            <AuditLog />
          </div>
        )}
      </main>

      {/* Disable 2FA Modal */}
      {showDisable2FA && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="card p-6 max-w-md w-full">
            <h3 className="text-title mb-2">Désactiver la 2FA</h3>
            <p className="text-sm text-text-secondary mb-6">
              Entre ton code 2FA actuel pour désactiver la double authentification.
              Ton compte sera moins sécurisé.
            </p>

            <input
              type="text"
              value={disableCode}
              onChange={(e) => {
                setDisableCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                setDisableError(null);
              }}
              className="input mb-4"
              placeholder="Code à 6 chiffres"
              maxLength={6}
            />

            {disableError && (
              <div className="p-3 rounded-lg bg-error/10 border border-error/20 mb-4">
                <p className="text-error text-sm">{disableError}</p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowDisable2FA(false);
                  setDisableCode("");
                  setDisableError(null);
                }}
                className="btn btn-secondary flex-1"
              >
                Annuler
              </button>
              <button
                onClick={handleDisable2FA}
                disabled={disabling2FA || disableCode.length !== 6}
                className="btn bg-error hover:bg-error/90 text-white flex-1"
              >
                {disabling2FA ? "..." : "Désactiver"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Regenerate Backup Codes Modal */}
      {showBackupCodes && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="card p-6 max-w-md w-full">
            <h3 className="text-title mb-2">Régénérer les codes de secours</h3>
            <p className="text-sm text-text-secondary mb-6">
              Les anciens codes seront invalidés. Entre ton code 2FA pour continuer.
            </p>

            <input
              type="text"
              value={regenerateCode}
              onChange={(e) => setRegenerateCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="input mb-4"
              placeholder="Code à 6 chiffres"
              maxLength={6}
            />

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowBackupCodes(false);
                  setRegenerateCode("");
                }}
                className="btn btn-secondary flex-1"
              >
                Annuler
              </button>
              <button
                onClick={handleRegenerateBackupCodes}
                disabled={regeneratingCodes || regenerateCode.length !== 6}
                className="btn btn-primary flex-1"
              >
                {regeneratingCodes ? "..." : "Régénérer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Backup Codes Modal */}
      {newBackupCodes.length > 0 && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="card p-6 max-w-md w-full">
            <div className="text-center mb-6">
              <div className="w-16 h-16 rounded-2xl bg-success/10 flex items-center justify-center mx-auto mb-4">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </div>
              <h3 className="text-title mb-2">Nouveaux codes de secours</h3>
              <p className="text-sm text-text-secondary">
                Sauvegarde ces codes dans un endroit sûr
              </p>
            </div>

            <div className="bg-bg-elevated rounded-xl p-4 mb-6">
              <div className="grid grid-cols-2 gap-2">
                {newBackupCodes.map((code, index) => (
                  <code
                    key={index}
                    className="text-sm font-mono text-text-primary bg-bg p-2 rounded-lg text-center"
                  >
                    {code}
                  </code>
                ))}
              </div>
            </div>

            <button
              onClick={() => setNewBackupCodes([])}
              className="btn btn-primary w-full"
            >
              J&apos;ai sauvegardé mes codes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
