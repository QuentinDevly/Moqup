"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DashboardHeader from "@/components/DashboardHeader";
import {
  PlanType,
  PLAN_LIMITS,
  PLAN_DETAILS,
  formatStorageSize,
  calculateStoragePercentage,
  BillingHistoryRecord,
} from "@/types/billing";
import { openBillingPortal, createCheckoutAndRedirect } from "@/lib/stripe-client";

interface UsageData {
  projectsUsed: number;
  projectsLimit: number;
  filesUsed: number;
  filesLimit: number;
  storageUsed: number;
  storageLimit: number;
  membersUsed: number;
  membersLimit: number;
}

export default function BillingPage() {
  const [user, setUser] = useState<any>(null);
  const [workspace, setWorkspace] = useState<any>(null);
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [billingHistory, setBillingHistory] = useState<BillingHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function loadData() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setUser(user);

      // Get workspace
      const { data: workspace } = await supabase
        .from("workspaces")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (!workspace) {
        router.push("/dashboard");
        return;
      }
      setWorkspace(workspace);

      // Calculate usage
      const plan = (workspace.plan as PlanType) || "free";
      const limits = PLAN_LIMITS[plan];

      // Count projects
      const { count: projectCount } = await supabase
        .from("projects")
        .select("*", { count: "exact", head: true })
        .eq("workspace_id", workspace.id)
        .eq("status", "active");

      // Count members
      const { count: memberCount } = await supabase
        .from("team_members")
        .select("*", { count: "exact", head: true })
        .eq("workspace_id", workspace.id)
        .eq("status", "active");

      // Get storage usage and file count from files
      const { data: projects } = await supabase
        .from("projects")
        .select("id")
        .eq("workspace_id", workspace.id);

      const projectIds = projects?.map((p) => p.id) || [];

      let storageUsed = 0;
      let filesUsed = 0;
      if (projectIds.length > 0) {
        const { data: files, count: fileCount } = await supabase
          .from("files")
          .select("size", { count: "exact" })
          .in("project_id", projectIds);

        storageUsed = files?.reduce((sum, f) => sum + (f.size || 0), 0) || 0;
        filesUsed = fileCount || 0;
      }

      setUsage({
        projectsUsed: projectCount || 0,
        projectsLimit: limits.maxProjects,
        filesUsed,
        filesLimit: limits.maxFilesPerProject,
        storageUsed,
        storageLimit: limits.maxStorageBytes,
        membersUsed: (memberCount || 0) + 1,
        membersLimit: limits.maxMembers,
      });

      // Get billing history
      const { data: history } = await supabase
        .from("billing_history")
        .select("*")
        .eq("workspace_id", workspace.id)
        .order("created_at", { ascending: false })
        .limit(10);

      setBillingHistory((history as BillingHistoryRecord[]) || []);

      setLoading(false);
    }

    loadData();
  }, [router, supabase]);

  const handleManageSubscription = async () => {
    if (!workspace?.stripe_customer_id) return;

    setActionLoading("portal");
    try {
      await openBillingPortal(workspace.id);
    } catch (error) {
      console.error("Portal error:", error);
      alert("Erreur lors de l'ouverture du portail de facturation");
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpgrade = async (plan: "pro" | "team") => {
    setActionLoading(plan);
    try {
      await createCheckoutAndRedirect({
        workspaceId: workspace.id,
        plan,
        interval: "monthly",
      });
    } catch (error) {
      console.error("Upgrade error:", error);
      alert("Erreur lors de la mise a niveau");
    } finally {
      setActionLoading(null);
    }
  };

  const currentPlan = PLAN_DETAILS.find((p) => p.id === workspace?.plan) || PLAN_DETAILS[0];

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const formatAmount = (cents: number, currency = "eur") => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(cents / 100);
  };

  const formatLimitValue = (value: number, singular: string, plural: string) => {
    if (value < 0) return "Illimite";
    if (value === 1) return `1 ${singular}`;
    return `${value} ${plural}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <DashboardHeader
        workspaceName={workspace?.name || "Mon espace"}
        workspaceInitial={workspace?.name?.charAt(0).toUpperCase() || "M"}
      />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Page header */}
        <div className="mb-8 sm:mb-10">
          <div className="flex items-center gap-2 text-sm text-text-muted mb-4">
            <Link href="/settings" className="hover:text-orange transition-colors">
              Parametres
            </Link>
            <span>/</span>
            <span>Facturation</span>
          </div>
          <h1 className="text-headline mb-2">Facturation</h1>
          <p className="text-body text-text-secondary">
            Gere ton abonnement et consulte ton historique de paiements
          </p>
        </div>

        <div className="space-y-6 sm:space-y-8">
          {/* Current Plan */}
          <div className="card p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-title">Plan actuel</h2>
                  <span
                    className={`badge ${
                      workspace?.plan === "free"
                        ? "badge-muted"
                        : workspace?.plan === "pro"
                        ? "badge-orange"
                        : "badge-success"
                    }`}
                  >
                    {currentPlan.name}
                  </span>
                </div>
                <p className="text-caption text-text-secondary">{currentPlan.description}</p>
              </div>

              <div className="text-right">
                <p className="text-2xl font-bold">
                  {currentPlan.monthlyPrice}€
                  <span className="text-sm font-normal text-text-muted">/mois</span>
                </p>
                {workspace?.plan_expires_at && (
                  <p className="text-sm text-warning mt-1">
                    Expire le {formatDate(workspace.plan_expires_at)}
                  </p>
                )}
              </div>
            </div>

            {/* Plan Features Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-bg-elevated mb-6">
              <div className="text-center">
                <p className="text-2xl font-bold text-orange">
                  {PLAN_LIMITS[workspace?.plan as PlanType || "free"].maxProjects < 0
                    ? "∞"
                    : PLAN_LIMITS[workspace?.plan as PlanType || "free"].maxProjects}
                </p>
                <p className="text-xs text-text-muted">Projets</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-orange">
                  {PLAN_LIMITS[workspace?.plan as PlanType || "free"].maxFilesPerProject < 0
                    ? "∞"
                    : PLAN_LIMITS[workspace?.plan as PlanType || "free"].maxFilesPerProject}
                </p>
                <p className="text-xs text-text-muted">Fichiers/projet</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-orange">
                  {PLAN_LIMITS[workspace?.plan as PlanType || "free"].maxMembers < 0
                    ? "∞"
                    : PLAN_LIMITS[workspace?.plan as PlanType || "free"].maxMembers}
                </p>
                <p className="text-xs text-text-muted">Utilisateurs</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-orange">
                  {PLAN_LIMITS[workspace?.plan as PlanType || "free"].maxStorageBytes < 0
                    ? "∞"
                    : formatStorageSize(PLAN_LIMITS[workspace?.plan as PlanType || "free"].maxStorageBytes).replace(" ", "")}
                </p>
                <p className="text-xs text-text-muted">Stockage</p>
              </div>
            </div>

            {/* Upgrade buttons */}
            {workspace?.plan !== "team" && (
              <div className="flex flex-wrap gap-3">
                {workspace?.plan === "free" && (
                  <>
                    <button
                      onClick={() => handleUpgrade("pro")}
                      disabled={actionLoading === "pro"}
                      className="btn btn-primary"
                    >
                      {actionLoading === "pro" ? "Chargement..." : "Passer a Pro - 12€/mois"}
                    </button>
                    <button
                      onClick={() => handleUpgrade("team")}
                      disabled={actionLoading === "team"}
                      className="btn btn-secondary"
                    >
                      {actionLoading === "team" ? "Chargement..." : "Passer a Team - 29€/mois"}
                    </button>
                  </>
                )}
                {workspace?.plan === "pro" && (
                  <button
                    onClick={() => handleUpgrade("team")}
                    disabled={actionLoading === "team"}
                    className="btn btn-primary"
                  >
                    {actionLoading === "team" ? "Chargement..." : "Passer a Team - 29€/mois"}
                  </button>
                )}
              </div>
            )}

            {/* Manage subscription button */}
            {workspace?.stripe_customer_id && (
              <div className="mt-4 pt-4 border-t border-border">
                <button
                  onClick={handleManageSubscription}
                  disabled={actionLoading === "portal"}
                  className="btn btn-ghost text-sm"
                >
                  {actionLoading === "portal" ? (
                    "Ouverture..."
                  ) : (
                    <>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="mr-2">
                        <path
                          d="M13.5 8.5v4a1 1 0 01-1 1h-9a1 1 0 01-1-1v-9a1 1 0 011-1h4"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                        <path
                          d="M10 2.5h4v4M14 2l-6 6"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      Gerer l'abonnement sur Stripe
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Usage */}
          {usage && (
            <div className="card p-6 sm:p-8">
              <h2 className="text-title mb-6">Utilisation</h2>

              <div className="space-y-6">
                {/* Projects */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Projets</span>
                    <span className="text-sm text-text-muted">
                      {usage.projectsUsed} / {usage.projectsLimit < 0 ? "illimite" : usage.projectsLimit}
                    </span>
                  </div>
                  {usage.projectsLimit > 0 && (
                    <div className="h-2 bg-bg-elevated rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          usage.projectsUsed >= usage.projectsLimit
                            ? "bg-error"
                            : usage.projectsUsed >= usage.projectsLimit * 0.8
                            ? "bg-warning"
                            : "bg-orange"
                        }`}
                        style={{
                          width: `${Math.min(100, (usage.projectsUsed / usage.projectsLimit) * 100)}%`,
                        }}
                      />
                    </div>
                  )}
                  {usage.projectsLimit < 0 && (
                    <div className="h-2 bg-success/20 rounded-full" />
                  )}
                </div>

                {/* Storage */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Stockage</span>
                    <span className="text-sm text-text-muted">
                      {formatStorageSize(usage.storageUsed)} / {usage.storageLimit < 0 ? "illimite" : formatStorageSize(usage.storageLimit)}
                    </span>
                  </div>
                  {usage.storageLimit > 0 && (
                    <div className="h-2 bg-bg-elevated rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          calculateStoragePercentage(usage.storageUsed, usage.storageLimit) >= 100
                            ? "bg-error"
                            : calculateStoragePercentage(usage.storageUsed, usage.storageLimit) >= 80
                            ? "bg-warning"
                            : "bg-orange"
                        }`}
                        style={{
                          width: `${calculateStoragePercentage(usage.storageUsed, usage.storageLimit)}%`,
                        }}
                      />
                    </div>
                  )}
                  {usage.storageLimit < 0 && (
                    <div className="h-2 bg-success/20 rounded-full" />
                  )}
                </div>

                {/* Members */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Utilisateurs</span>
                    <span className="text-sm text-text-muted">
                      {usage.membersUsed} / {usage.membersLimit < 0 ? "illimite" : usage.membersLimit}
                    </span>
                  </div>
                  {usage.membersLimit > 0 && (
                    <div className="h-2 bg-bg-elevated rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          usage.membersUsed >= usage.membersLimit
                            ? "bg-error"
                            : usage.membersUsed >= usage.membersLimit * 0.8
                            ? "bg-warning"
                            : "bg-orange"
                        }`}
                        style={{
                          width: `${Math.min(100, (usage.membersUsed / usage.membersLimit) * 100)}%`,
                        }}
                      />
                    </div>
                  )}
                  {usage.membersLimit < 0 && (
                    <div className="h-2 bg-success/20 rounded-full" />
                  )}
                </div>
              </div>

              {/* Upgrade CTA if near limits */}
              {workspace?.plan !== "team" &&
                ((usage.projectsLimit > 0 && usage.projectsUsed >= usage.projectsLimit * 0.8) ||
                 (usage.storageLimit > 0 && usage.storageUsed >= usage.storageLimit * 0.8) ||
                 (usage.membersLimit > 0 && usage.membersUsed >= usage.membersLimit * 0.8)) && (
                <div className="mt-6 p-4 rounded-xl bg-orange-subtle border border-orange/30">
                  <p className="text-sm font-medium text-orange mb-2">
                    Tu approches de tes limites
                  </p>
                  <p className="text-sm text-text-secondary mb-3">
                    Passe au plan superieur pour continuer a creer sans limites.
                  </p>
                  <button
                    onClick={() => handleUpgrade(workspace?.plan === "free" ? "pro" : "team")}
                    className="btn btn-primary btn-sm"
                  >
                    Voir les plans
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Next Invoice (for paying customers) */}
          {workspace?.stripe_subscription_id && (
            <div className="card p-6 sm:p-8">
              <h2 className="text-title mb-4">Prochaine facture</h2>
              <div className="flex items-center justify-between p-4 rounded-xl bg-bg-elevated">
                <div>
                  <p className="font-medium">Abonnement {currentPlan.name}</p>
                  <p className="text-sm text-text-muted">
                    Renouvellement automatique
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold">{currentPlan.monthlyPrice}€</p>
                  <p className="text-sm text-text-muted">
                    Prochain paiement dans ~30 jours
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Billing History */}
          <div className="card p-6 sm:p-8">
            <h2 className="text-title mb-6">Historique de facturation</h2>

            {billingHistory.length > 0 ? (
              <div className="space-y-3">
                {billingHistory.map((record) => (
                  <div
                    key={record.id}
                    className="flex items-center justify-between p-4 rounded-xl bg-bg-elevated"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          record.status === "paid"
                            ? "bg-success/10"
                            : record.status === "failed"
                            ? "bg-error/10"
                            : "bg-bg-subtle"
                        }`}
                      >
                        {record.status === "paid" ? (
                          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                            <path
                              d="M6 10l3 3 5-6"
                              stroke="var(--success)"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : record.status === "failed" ? (
                          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                            <path
                              d="M6 14l8-8M6 6l8 8"
                              stroke="var(--error)"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                          </svg>
                        ) : (
                          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                            <circle
                              cx="10"
                              cy="10"
                              r="6"
                              stroke="var(--text-muted)"
                              strokeWidth="2"
                            />
                          </svg>
                        )}
                      </div>
                      <div>
                        <p className="font-medium">{record.description || "Abonnement"}</p>
                        <p className="text-sm text-text-muted">{formatDate(record.created_at)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span
                        className={`font-semibold ${
                          record.status === "paid"
                            ? "text-success"
                            : record.status === "failed"
                            ? "text-error"
                            : "text-text-muted"
                        }`}
                      >
                        {formatAmount(record.amount, record.currency)}
                      </span>
                      {record.invoice_pdf_url && (
                        <a
                          href={record.invoice_pdf_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-ghost text-xs py-2"
                        >
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="mr-1">
                            <path
                              d="M4 14h8a1 1 0 001-1V6l-4-4H4a1 1 0 00-1 1v10a1 1 0 001 1z"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M9 2v4h4"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          PDF
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 rounded-2xl bg-bg-elevated flex items-center justify-center mx-auto mb-4">
                  <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                    <rect
                      x="3"
                      y="6"
                      width="22"
                      height="16"
                      rx="2"
                      stroke="var(--text-muted)"
                      strokeWidth="2"
                    />
                    <path d="M3 12h22" stroke="var(--text-muted)" strokeWidth="2" />
                    <path d="M7 18h4" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
                <p className="text-text-muted">Aucun historique de paiement</p>
                <p className="text-sm text-text-muted mt-1">
                  Ton historique de facturation apparaitra ici apres ton premier paiement.
                </p>
              </div>
            )}
          </div>

          {/* Compare Plans Link */}
          <div className="text-center">
            <Link href="/pricing" className="text-orange hover:underline">
              Comparer tous les plans
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
