"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import DashboardHeader from "@/components/DashboardHeader";
import IntegrationCard from "@/components/IntegrationCard";
import FigmaIntegrationCard from "@/components/FigmaIntegrationCard";
import type { Integration, IntegrationType, IntegrationEventType } from "@/types/database";

interface IntegrationConfig {
  webhook_url: string;
  channel_name: string;
  enabled: boolean;
  events: IntegrationEventType[];
}

interface FigmaIntegration {
  id: string;
  connected: boolean;
  figma_email: string | null;
  figma_handle: string | null;
  figma_avatar_url: string | null;
  last_synced_at: string | null;
  created_at: string;
}

export default function IntegrationsPage() {
  return (
    <Suspense fallback={<IntegrationsPageLoading />}>
      <IntegrationsPageContent />
    </Suspense>
  );
}

function IntegrationsPageLoading() {
  return (
    <div className="min-h-screen bg-bg">
      <DashboardHeader />
      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-bg-elevated rounded-lg" />
          <div className="h-32 bg-bg-elevated rounded-xl" />
          <div className="h-32 bg-bg-elevated rounded-xl" />
          <div className="h-32 bg-bg-elevated rounded-xl" />
        </div>
      </main>
    </div>
  );
}

function IntegrationsPageContent() {
  const [user, setUser] = useState<any>(null);
  const [workspace, setWorkspace] = useState<any>(null);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [figmaIntegration, setFigmaIntegration] = useState<FigmaIntegration | null>(null);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  // Check for URL params (OAuth callbacks)
  useEffect(() => {
    const success = searchParams.get("success");
    const error = searchParams.get("error");

    if (success === "figma_connected") {
      setNotification({ type: "success", message: "Figma connecte avec succes!" });
      // Clear URL params
      router.replace("/settings/integrations");
    } else if (error) {
      const errorMessages: Record<string, string> = {
        figma_auth_denied: "Connexion Figma refusee",
        figma_missing_params: "Parametres manquants",
        figma_session_expired: "Session expiree, veuillez reessayer",
        figma_state_mismatch: "Erreur de securite, veuillez reessayer",
        figma_save_failed: "Erreur lors de la sauvegarde",
        figma_callback_failed: "Erreur lors de la connexion",
      };
      setNotification({
        type: "error",
        message: errorMessages[error] || "Une erreur est survenue",
      });
      router.replace("/settings/integrations");
    }
  }, [searchParams, router]);

  // Auto-hide notification
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const loadData = useCallback(async () => {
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

      // Load integrations
      const { data: integrationsData } = await supabase
        .from("integrations")
        .select("*")
        .eq("workspace_id", workspace.id);

      if (integrationsData) {
        setIntegrations(integrationsData);
      }

      // Load Figma integration
      const { data: figmaData } = await supabase
        .from("figma_integrations")
        .select("id, connected, figma_email, figma_handle, figma_avatar_url, last_synced_at, created_at")
        .eq("workspace_id", workspace.id)
        .single();

      if (figmaData) {
        setFigmaIntegration(figmaData);
      }
    }
    setLoading(false);
  }, [router, supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getIntegration = (type: IntegrationType): Integration | null => {
    return integrations.find((i) => i.type === type) || null;
  };

  const handleSave = async (type: IntegrationType, config: IntegrationConfig) => {
    const existing = getIntegration(type);

    if (existing) {
      // Update existing integration
      const { error } = await supabase
        .from("integrations")
        .update({
          webhook_url: config.webhook_url,
          channel_name: config.channel_name || null,
          enabled: config.enabled,
          events: config.events,
        })
        .eq("id", existing.id);

      if (error) throw new Error(error.message);
    } else {
      // Create new integration
      const { error } = await supabase.from("integrations").insert({
        workspace_id: workspace.id,
        type,
        webhook_url: config.webhook_url,
        channel_name: config.channel_name || null,
        enabled: config.enabled,
        events: config.events,
      });

      if (error) throw new Error(error.message);
    }

    // Reload integrations
    await loadData();
  };

  const handleTest = async (type: IntegrationType): Promise<{ success: boolean; error?: string }> => {
    const integration = getIntegration(type);
    if (!integration) {
      return { success: false, error: "Integration non configuree" };
    }

    try {
      const response = await fetch("/api/integrations/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          integration_id: integration.id,
        }),
      });

      const result = await response.json();
      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Erreur lors du test",
      };
    }
  };

  const handleDelete = async (type: IntegrationType) => {
    const integration = getIntegration(type);
    if (!integration) return;

    const { error } = await supabase
      .from("integrations")
      .delete()
      .eq("id", integration.id);

    if (error) throw new Error(error.message);

    // Reload integrations
    await loadData();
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

      {/* Main */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Breadcrumb */}
        <div className="mb-6">
          <Link
            href="/settings"
            className="inline-flex items-center gap-2 text-sm text-text-muted hover:text-orange transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M15 18l-6-6 6-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Retour aux parametres
          </Link>
        </div>

        {/* Page header */}
        <div className="mb-8 sm:mb-10">
          <h1 className="text-headline mb-2">Integrations</h1>
          <p className="text-body text-text-secondary">
            Connecte tes outils favoris pour un workflow plus fluide
          </p>
        </div>

        {/* Notification toast */}
        {notification && (
          <div
            className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${
              notification.type === "success"
                ? "bg-success/10 border border-success/20"
                : "bg-error/10 border border-error/20"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                notification.type === "success" ? "bg-success/20" : "bg-error/20"
              }`}
            >
              {notification.type === "success" ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M5 12l5 5L20 7"
                    stroke="var(--success)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M6 18L18 6M6 6l12 12"
                    stroke="var(--error)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </div>
            <p className={notification.type === "success" ? "text-success" : "text-error"}>
              {notification.message}
            </p>
            <button
              onClick={() => setNotification(null)}
              className="ml-auto text-text-muted hover:text-text"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path
                  d="M6 18L18 6M6 6l12 12"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        )}

        {/* Design Tools Section */}
        <div className="mb-10">
          <h2 className="text-title mb-4 flex items-center gap-2">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-text-muted">
              <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
              <path d="M3 9h18M9 21V9" stroke="currentColor" strokeWidth="2"/>
            </svg>
            Outils de design
          </h2>
          <div className="space-y-6">
            <FigmaIntegrationCard
              integration={figmaIntegration}
              onRefresh={loadData}
            />
          </div>
        </div>

        {/* Notifications Section */}
        <div className="mb-10">
          <h2 className="text-title mb-4 flex items-center gap-2">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-text-muted">
              <path
                d="M18 8A6 6 0 106 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Notifications
          </h2>

          {/* Info banner */}
          <div className="card p-5 mb-8 bg-gradient-to-r from-orange/5 to-transparent border-orange/20">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-orange/10 flex items-center justify-center shrink-0">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    stroke="var(--orange)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-sm mb-1">Comment ca marche?</h3>
                <p className="text-sm text-text-secondary">
                  Cree un webhook dans Slack ou Discord, puis colle l'URL ici. Tu recevras instantanement
                  des notifications quand tes clients laissent des retours ou uploadent des fichiers.
                </p>
              </div>
            </div>
          </div>

          {/* Integration cards */}
          <div className="space-y-6">
            {/* Slack */}
            <IntegrationCard
              type="slack"
              config={getIntegration("slack")}
              onSave={(config) => handleSave("slack", config)}
              onTest={() => handleTest("slack")}
              onDelete={() => handleDelete("slack")}
            />

            {/* Discord */}
            <IntegrationCard
              type="discord"
              config={getIntegration("discord")}
              onSave={(config) => handleSave("discord", config)}
              onTest={() => handleTest("discord")}
              onDelete={() => handleDelete("discord")}
            />
          </div>
        </div>

        {/* Webhook logs section */}
        {integrations.length > 0 && (
          <div className="mt-10">
            <h2 className="text-title mb-4">Historique des notifications</h2>
            <WebhookLogs workspaceId={workspace.id} />
          </div>
        )}
      </main>
    </div>
  );
}

// Webhook logs component
function WebhookLogs({ workspaceId }: { workspaceId: string }) {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    async function loadLogs() {
      const { data } = await supabase
        .from("webhook_logs")
        .select(`
          *,
          integration:integrations(type)
        `)
        .order("created_at", { ascending: false })
        .limit(20);

      if (data) {
        setLogs(data);
      }
      setLoading(false);
    }
    loadLogs();
  }, [supabase, workspaceId]);

  if (loading) {
    return (
      <div className="card p-6 text-center">
        <div className="w-6 h-6 border-2 border-orange border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="card p-6 text-center">
        <p className="text-text-muted text-sm">Aucune notification envoyee pour le moment</p>
      </div>
    );
  }

  return (
    <div className="card divide-y divide-border overflow-hidden">
      {logs.map((log) => (
        <div key={log.id} className="p-4 flex items-center gap-4">
          {/* Status indicator */}
          <div
            className={`w-2 h-2 rounded-full shrink-0 ${
              log.status === "success"
                ? "bg-success"
                : log.status === "failed"
                ? "bg-error"
                : "bg-warning"
            }`}
          />

          {/* Integration type icon */}
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              log.integration?.type === "slack"
                ? "bg-[#4A154B]/10"
                : "bg-[#5865F2]/10"
            }`}
          >
            <span className="text-xs font-medium">
              {log.integration?.type === "slack" ? "S" : "D"}
            </span>
          </div>

          {/* Event info */}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{log.event_type}</p>
            {log.error_message && (
              <p className="text-xs text-error truncate">{log.error_message}</p>
            )}
          </div>

          {/* Timestamp */}
          <p className="text-xs text-text-muted shrink-0">
            {new Date(log.created_at).toLocaleDateString("fr-FR", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
      ))}
    </div>
  );
}
