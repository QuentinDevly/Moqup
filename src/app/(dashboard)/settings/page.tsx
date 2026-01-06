"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DashboardHeader from "@/components/DashboardHeader";
import DomainSettings from "@/components/DomainSettings";

export default function SettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [workspace, setWorkspace] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Form states
  const [workspaceName, setWorkspaceName] = useState("");
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState("");

  // UI states
  const [savingWorkspace, setSavingWorkspace] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [workspaceSuccess, setWorkspaceSuccess] = useState(false);
  const [emailSuccess, setEmailSuccess] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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
      setEmail(user.email || "");

      const { data: workspace } = await supabase
        .from("workspaces")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (workspace) {
        setWorkspace(workspace);
        setWorkspaceName(workspace.name || "");
      }
      setLoading(false);
    }
    loadData();
  }, [router, supabase]);

  const handleUpdateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingWorkspace(true);
    setWorkspaceError(null);
    setWorkspaceSuccess(false);

    const { error } = await supabase
      .from("workspaces")
      .update({ name: workspaceName })
      .eq("id", workspace.id);

    if (error) {
      setWorkspaceError(error.message);
    } else {
      setWorkspaceSuccess(true);
      setWorkspace({ ...workspace, name: workspaceName });
      setTimeout(() => setWorkspaceSuccess(false), 3000);
    }
    setSavingWorkspace(false);
  };

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEmail(true);
    setEmailError(null);
    setEmailSuccess(false);

    const { error } = await supabase.auth.updateUser({ email });

    if (error) {
      setEmailError(error.message);
    } else {
      setEmailSuccess(true);
      setTimeout(() => setEmailSuccess(false), 5000);
    }
    setSavingEmail(false);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    setPasswordError(null);
    setPasswordSuccess(false);

    if (newPassword !== confirmPassword) {
      setPasswordError("Les mots de passe ne correspondent pas");
      setSavingPassword(false);
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError("Le mot de passe doit contenir au moins 6 caractères");
      setSavingPassword(false);
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      setPasswordError(error.message);
    } else {
      setPasswordSuccess(true);
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordSuccess(false), 3000);
    }
    setSavingPassword(false);
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirm !== "SUPPRIMER") {
      setDeleteError("Tape SUPPRIMER pour confirmer");
      return;
    }

    setDeleting(true);
    setDeleteError(null);

    // Delete workspace and related data
    if (workspace) {
      await supabase.from("workspaces").delete().eq("id", workspace.id);
    }

    // Sign out the user
    const { error } = await supabase.auth.signOut();

    if (error) {
      setDeleteError(error.message);
      setDeleting(false);
    } else {
      router.push("/");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <main className="max-w-3xl mx-auto px-6 py-10">
        {/* Page header */}
        <div className="mb-10">
          <h1 className="text-2xl font-semibold mb-2">Parametres</h1>
          <p className="text-text-secondary">Gere ton compte et ton espace de travail</p>
        </div>

        <div className="space-y-6 sm:space-y-8">
          {/* Workspace Settings */}
          <div className="card p-5 sm:p-6">
            <h2 className="font-medium mb-1">Espace de travail</h2>
            <p className="text-sm text-text-muted mb-5">
              Ce nom sera affiche a tes clients
            </p>

            <form onSubmit={handleUpdateWorkspace} className="space-y-4">
              <div>
                <label className="label">Nom du studio / agence</label>
                <input
                  type="text"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  className="input"
                  placeholder="Mon Studio Créatif"
                  required
                />
              </div>

              {workspaceError && (
                <div className="p-4 rounded-xl bg-error/10 border border-error/20">
                  <p className="text-error text-sm">{workspaceError}</p>
                </div>
              )}

              {workspaceSuccess && (
                <div className="p-4 rounded-xl bg-success/10 border border-success/20">
                  <p className="text-success text-sm">Nom mis à jour avec succès</p>
                </div>
              )}

              <button
                type="submit"
                disabled={savingWorkspace}
                className="btn btn-primary"
              >
                {savingWorkspace ? "Enregistrement..." : "Enregistrer"}
              </button>
            </form>
          </div>

          {/* Email Settings */}
          <div className="card p-5 sm:p-6">
            <h2 className="font-medium mb-1">Adresse email</h2>
            <p className="text-sm text-text-muted mb-5">
              Ton adresse de connexion
            </p>

            <form onSubmit={handleUpdateEmail} className="space-y-4">
              <div>
                <label className="label">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input"
                  placeholder="ton@email.com"
                  required
                />
                <p className="text-text-muted text-xs mt-2">
                  Un email de vérification sera envoyé à la nouvelle adresse
                </p>
              </div>

              {emailError && (
                <div className="p-4 rounded-xl bg-error/10 border border-error/20">
                  <p className="text-error text-sm">{emailError}</p>
                </div>
              )}

              {emailSuccess && (
                <div className="p-4 rounded-xl bg-success/10 border border-success/20">
                  <p className="text-success text-sm">
                    Un email de vérification a été envoyé à {email}
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={savingEmail || email === user?.email}
                className="btn btn-primary"
              >
                {savingEmail ? "Envoi en cours..." : "Modifier l'email"}
              </button>
            </form>
          </div>

          {/* Password Settings */}
          <div className="card p-5 sm:p-6">
            <h2 className="font-medium mb-1">Mot de passe</h2>
            <p className="text-sm text-text-muted mb-5">
              Change ton mot de passe
            </p>

            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label className="label">Nouveau mot de passe</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input"
                  placeholder="••••••••"
                  minLength={6}
                  required
                />
                <p className="text-text-muted text-xs mt-2">
                  Minimum 6 caractères
                </p>
              </div>

              <div>
                <label className="label">Confirmer le mot de passe</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input"
                  placeholder="••••••••"
                  minLength={6}
                  required
                />
              </div>

              {passwordError && (
                <div className="p-4 rounded-xl bg-error/10 border border-error/20">
                  <p className="text-error text-sm">{passwordError}</p>
                </div>
              )}

              {passwordSuccess && (
                <div className="p-4 rounded-xl bg-success/10 border border-success/20">
                  <p className="text-success text-sm">Mot de passe mis à jour avec succès</p>
                </div>
              )}

              <button
                type="submit"
                disabled={savingPassword || !newPassword || !confirmPassword}
                className="btn btn-primary"
              >
                {savingPassword ? "Modification..." : "Changer le mot de passe"}
              </button>
            </form>
          </div>

          {/* Domain Settings */}
          {workspace && (
            <DomainSettings
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
            />
          )}

          {/* Settings Links */}
          <div className="space-y-3">
            <Link href="/settings/branding" className="card card-interactive p-5 flex items-center justify-between">
              <div>
                <p className="font-semibold mb-1">Branding</p>
                <p className="text-sm text-text-muted">Personnalise l'apparence aux couleurs de ton agence</p>
              </div>
              <div className="flex items-center gap-3">
                {workspace?.plan === "free" && (
                  <span className="text-xs text-text-muted bg-bg-subtle px-2 py-1 rounded-full">Pro</span>
                )}
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-muted">
                  <path d="M7 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </Link>

            <Link href="/settings/domain" className="card card-interactive p-5 flex items-center justify-between">
              <div>
                <p className="font-semibold mb-1">Domaine personnalise</p>
                <p className="text-sm text-text-muted">Configure un sous-domaine ou ton propre domaine</p>
              </div>
              <div className="flex items-center gap-3">
                {workspace?.custom_domain && workspace?.domain_verified && (
                  <span className="text-xs text-success bg-success/10 px-2 py-1 rounded-full">Actif</span>
                )}
                {workspace?.custom_domain && !workspace?.domain_verified && (
                  <span className="text-xs text-warning bg-warning/10 px-2 py-1 rounded-full">En attente</span>
                )}
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-muted">
                  <path d="M7 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </Link>

            <Link href="/settings/security" className="card card-interactive p-5 flex items-center justify-between">
              <div>
                <p className="font-semibold mb-1">Securite</p>
                <p className="text-sm text-text-muted">2FA, sessions actives et connexions</p>
              </div>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-muted">
                <path d="M7 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>

            <Link href="/settings/billing" className="card card-interactive p-5 flex items-center justify-between">
              <div>
                <p className="font-semibold mb-1">Facturation</p>
                <p className="text-sm text-text-muted">Gere ton abonnement et consulte tes factures</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs bg-bg-subtle px-2 py-1 rounded-full">
                  {workspace?.plan === "free" ? "Gratuit" :
                   workspace?.plan === "solo" ? "Solo" : "Team"}
                </span>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-muted">
                  <path d="M7 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </Link>

            <Link href="/settings/notifications" className="card card-interactive p-5 flex items-center justify-between">
              <div>
                <p className="font-semibold mb-1">Notifications</p>
                <p className="text-sm text-text-muted">Gere tes preferences de notifications email</p>
              </div>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-muted">
                <path d="M7 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>

            <Link href="/settings/integrations" className="card card-interactive p-5 flex items-center justify-between">
              <div>
                <p className="font-semibold mb-1">Integrations</p>
                <p className="text-sm text-text-muted">Connecte Slack ou Discord pour les notifications</p>
              </div>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-muted">
                <path d="M7 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>

            <Link href="/settings/api" className="card card-interactive p-5 flex items-center justify-between">
              <div>
                <p className="font-semibold mb-1">API</p>
                <p className="text-sm text-text-muted">Gere tes cles API pour l'integration REST</p>
              </div>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-muted">
                <path d="M7 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>

            <Link href="/settings/webhooks" className="card card-interactive p-5 flex items-center justify-between">
              <div>
                <p className="font-semibold mb-1">Webhooks</p>
                <p className="text-sm text-text-muted">Configure les webhooks pour tes automatisations</p>
              </div>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-muted">
                <path d="M7 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>

            <Link href="/settings/workflows" className="card card-interactive p-5 flex items-center justify-between">
              <div>
                <p className="font-semibold mb-1">Workflows</p>
                <p className="text-sm text-text-muted">Configure les workflows d'approbation</p>
              </div>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-muted">
                <path d="M7 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>

          {/* Danger Zone */}
          <div className="card p-6 border-error/20 mt-8">
            <h2 className="font-semibold text-error mb-2">Zone de danger</h2>
            <p className="text-sm text-text-muted mb-6">
              Supprimer ton compte effacera toutes tes donnees. Cette action est irreversible.
            </p>

            <form onSubmit={handleDeleteAccount} className="space-y-4">
              <div>
                <label className="label">Tape SUPPRIMER pour confirmer</label>
                <input
                  type="text"
                  value={deleteConfirm}
                  onChange={(e) => setDeleteConfirm(e.target.value)}
                  className="input"
                  placeholder="SUPPRIMER"
                />
              </div>

              {deleteError && (
                <p className="text-error text-sm">{deleteError}</p>
              )}

              <button
                type="submit"
                disabled={deleting || deleteConfirm !== "SUPPRIMER"}
                className="btn bg-error text-white"
              >
                {deleting ? "Suppression..." : "Supprimer"}
              </button>
            </form>
          </div>
        </div>
    </main>
  );
}
