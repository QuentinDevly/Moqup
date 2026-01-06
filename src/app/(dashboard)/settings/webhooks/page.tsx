"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DashboardHeader from "@/components/DashboardHeader";

interface WebhookEndpoint {
  id: string;
  name: string;
  url: string;
  events: string[];
  enabled: boolean;
  last_triggered_at: string | null;
  last_response_code: number | null;
  last_error: string | null;
  failure_count: number;
  created_at: string;
}

interface WebhookLog {
  id: string;
  event_type: string;
  status: string;
  response_code: number | null;
  error_message: string | null;
  created_at: string;
}

const AVAILABLE_EVENTS = [
  { value: "project.created", label: "Projet cree" },
  { value: "project.updated", label: "Projet modifie" },
  { value: "project.deleted", label: "Projet supprime" },
  { value: "file.uploaded", label: "Fichier uploade" },
  { value: "file.status_changed", label: "Statut de fichier modifie" },
  { value: "file.deleted", label: "Fichier supprime" },
  { value: "annotation.created", label: "Annotation ajoutee" },
  { value: "annotation.resolved", label: "Annotation resolue" },
  { value: "client.created", label: "Client cree" },
];

export default function WebhooksSettingsPage() {
  const [workspace, setWorkspace] = useState<any>(null);
  const [webhooks, setWebhooks] = useState<WebhookEndpoint[]>([]);
  const [loading, setLoading] = useState(true);

  // New webhook form
  const [showNewWebhookForm, setShowNewWebhookForm] = useState(false);
  const [newWebhookName, setNewWebhookName] = useState("");
  const [newWebhookUrl, setNewWebhookUrl] = useState("");
  const [newWebhookEvents, setNewWebhookEvents] = useState<string[]>([]);
  const [creatingWebhook, setCreatingWebhook] = useState(false);
  const [newWebhookSecret, setNewWebhookSecret] = useState<string | null>(null);
  const [secretCopied, setSecretCopied] = useState(false);

  // Edit modal
  const [webhookToEdit, setWebhookToEdit] = useState<WebhookEndpoint | null>(null);
  const [editEvents, setEditEvents] = useState<string[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete modal
  const [webhookToDelete, setWebhookToDelete] = useState<WebhookEndpoint | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Logs modal
  const [webhookLogs, setWebhookLogs] = useState<WebhookLog[]>([]);
  const [showLogsFor, setShowLogsFor] = useState<WebhookEndpoint | null>(null);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Test
  const [testing, setTesting] = useState<string | null>(null);

  const router = useRouter();
  const supabase = createClient();

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const { data: ws } = await supabase
      .from("workspaces")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (ws) {
      setWorkspace(ws);

      const { data: hooks } = await supabase
        .from("webhook_endpoints")
        .select("*")
        .eq("workspace_id", ws.id)
        .order("created_at", { ascending: false });

      setWebhooks(hooks || []);
    }
    setLoading(false);
  }, [router, supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingWebhook(true);

    try {
      const response = await fetch("/api/settings/webhooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newWebhookName,
          url: newWebhookUrl,
          events: newWebhookEvents,
          workspace_id: workspace.id,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setNewWebhookSecret(data.secret);
        setNewWebhookName("");
        setNewWebhookUrl("");
        setNewWebhookEvents([]);
        setShowNewWebhookForm(false);
        await loadData();
      } else {
        alert(data.error || "Erreur lors de la creation");
      }
    } catch {
      alert("Erreur lors de la creation");
    }

    setCreatingWebhook(false);
  };

  const handleToggleEnabled = async (webhook: WebhookEndpoint) => {
    const { error } = await supabase
      .from("webhook_endpoints")
      .update({ enabled: !webhook.enabled })
      .eq("id", webhook.id);

    if (!error) {
      await loadData();
    }
  };

  const handleUpdateWebhook = async () => {
    if (!webhookToEdit) return;
    setSavingEdit(true);

    const { error } = await supabase
      .from("webhook_endpoints")
      .update({ events: editEvents })
      .eq("id", webhookToEdit.id);

    if (!error) {
      await loadData();
    }

    setWebhookToEdit(null);
    setSavingEdit(false);
  };

  const handleDeleteWebhook = async () => {
    if (!webhookToDelete) return;
    setDeleting(true);

    const { error } = await supabase
      .from("webhook_endpoints")
      .delete()
      .eq("id", webhookToDelete.id);

    if (!error) {
      await loadData();
    }

    setWebhookToDelete(null);
    setDeleting(false);
  };

  const handleTestWebhook = async (webhook: WebhookEndpoint) => {
    setTesting(webhook.id);

    try {
      const response = await fetch("/api/settings/webhooks/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webhook_id: webhook.id }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        alert("Test envoye avec succes !");
      } else {
        alert(`Erreur: ${data.error || "Echec du test"}`);
      }
    } catch {
      alert("Erreur lors du test");
    }

    setTesting(null);
  };

  const handleLoadLogs = async (webhook: WebhookEndpoint) => {
    setShowLogsFor(webhook);
    setLoadingLogs(true);

    const { data: logs } = await supabase
      .from("api_webhook_logs")
      .select("*")
      .eq("webhook_endpoint_id", webhook.id)
      .order("created_at", { ascending: false })
      .limit(20);

    setWebhookLogs(logs || []);
    setLoadingLogs(false);
  };

  const copySecretToClipboard = async (secret: string) => {
    await navigator.clipboard.writeText(secret);
    setSecretCopied(true);
    setTimeout(() => setSecretCopied(false), 2000);
  };

  const toggleEvent = (event: string, list: string[], setList: (v: string[]) => void) => {
    if (list.includes(event)) {
      setList(list.filter((e) => e !== event));
    } else {
      setList([...list, event]);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Jamais";
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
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
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-text-secondary mb-6">
          <Link href="/settings" className="hover:text-text">
            Parametres
          </Link>
          <span>/</span>
          <span className="text-text">Webhooks</span>
        </div>

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-headline mb-2">Webhooks</h1>
            <p className="text-body text-text-secondary">
              Configure des webhooks pour recevoir des notifications en temps reel
            </p>
          </div>
          <button
            onClick={() => setShowNewWebhookForm(true)}
            className="btn btn-primary"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="mr-2">
              <path d="M10 4v12M4 10h12" strokeLinecap="round" />
            </svg>
            Nouveau webhook
          </button>
        </div>

        {/* New webhook secret alert */}
        {newWebhookSecret && (
          <div className="card p-5 mb-6 border-success/30 bg-success/5">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center flex-shrink-0">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="var(--success)" strokeWidth="2">
                  <path d="M16.67 5L7.5 14.17 3.33 10" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="text-title text-success mb-2">Webhook cree avec succes !</h3>
                <p className="text-caption text-text-secondary mb-4">
                  Copie ce secret pour verifier les signatures. Il ne sera plus affiche apres.
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-4 py-3 bg-bg-secondary rounded-lg font-mono text-sm break-all">
                    {newWebhookSecret}
                  </code>
                  <button
                    onClick={() => copySecretToClipboard(newWebhookSecret)}
                    className="btn btn-secondary flex-shrink-0"
                  >
                    {secretCopied ? "Copie !" : "Copier"}
                  </button>
                </div>
              </div>
              <button
                onClick={() => setNewWebhookSecret(null)}
                className="text-text-muted hover:text-text"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* New webhook form modal */}
        {showNewWebhookForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="card p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
              <h2 className="text-title mb-6">Nouveau webhook</h2>
              <form onSubmit={handleCreateWebhook} className="space-y-4">
                <div>
                  <label className="label">Nom</label>
                  <input
                    type="text"
                    value={newWebhookName}
                    onChange={(e) => setNewWebhookName(e.target.value)}
                    className="input"
                    placeholder="ex: Zapier, n8n, Mon serveur"
                    required
                  />
                </div>

                <div>
                  <label className="label">URL du webhook</label>
                  <input
                    type="url"
                    value={newWebhookUrl}
                    onChange={(e) => setNewWebhookUrl(e.target.value)}
                    className="input"
                    placeholder="https://exemple.com/webhook"
                    required
                  />
                </div>

                <div>
                  <label className="label">Evenements</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {AVAILABLE_EVENTS.map((event) => (
                      <label
                        key={event.value}
                        className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-orange/50 cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={newWebhookEvents.includes(event.value)}
                          onChange={() => toggleEvent(event.value, newWebhookEvents, setNewWebhookEvents)}
                          className="w-4 h-4 rounded border-border text-orange focus:ring-orange"
                        />
                        <span className="text-sm">{event.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowNewWebhookForm(false)}
                    className="btn btn-secondary flex-1"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={creatingWebhook || !newWebhookName || !newWebhookUrl || newWebhookEvents.length === 0}
                    className="btn btn-primary flex-1"
                  >
                    {creatingWebhook ? "Creation..." : "Creer"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Webhooks list */}
        <div className="space-y-4">
          {webhooks.length === 0 ? (
            <div className="card p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-bg-secondary flex items-center justify-center">
                <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
                  <path d="M10 16l6-6 6 6M16 10v16" strokeLinecap="round" strokeLinejoin="round" />
                  <rect x="4" y="4" width="24" height="24" rx="4" />
                </svg>
              </div>
              <h3 className="text-title mb-2">Aucun webhook</h3>
              <p className="text-body text-text-secondary mb-6">
                Configure des webhooks pour recevoir des evenements en temps reel
              </p>
              <button
                onClick={() => setShowNewWebhookForm(true)}
                className="btn btn-primary"
              >
                Creer un webhook
              </button>
            </div>
          ) : (
            webhooks.map((webhook) => (
              <div key={webhook.id} className="card p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      webhook.enabled ? "bg-success/10" : "bg-bg-secondary"
                    }`}>
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke={webhook.enabled ? "var(--success)" : "var(--text-muted)"} strokeWidth="1.5">
                        <path d="M6.67 10l6.66-6.67M13.33 3.33L16.67 10M6.67 10L10 16.67" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-title">{webhook.name}</h3>
                        <span className={`badge ${webhook.enabled ? "badge-success" : "badge-muted"}`}>
                          {webhook.enabled ? "Actif" : "Desactive"}
                        </span>
                        {webhook.failure_count > 0 && (
                          <span className="badge badge-error">
                            {webhook.failure_count} echec{webhook.failure_count > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                      <p className="text-caption text-text-muted break-all">{webhook.url}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleEnabled(webhook)}
                      className="btn btn-secondary btn-sm"
                    >
                      {webhook.enabled ? "Desactiver" : "Activer"}
                    </button>
                    <button
                      onClick={() => handleTestWebhook(webhook)}
                      disabled={testing === webhook.id}
                      className="btn btn-secondary btn-sm"
                    >
                      {testing === webhook.id ? "..." : "Tester"}
                    </button>
                  </div>
                </div>

                {/* Events */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {webhook.events.map((event) => (
                    <span key={event} className="badge badge-muted text-xs">
                      {AVAILABLE_EVENTS.find((e) => e.value === event)?.label || event}
                    </span>
                  ))}
                </div>

                {/* Status */}
                <div className="flex items-center justify-between text-caption text-text-muted pt-4 border-t border-border">
                  <div className="flex items-center gap-4">
                    <span>Dernier appel: {formatDate(webhook.last_triggered_at)}</span>
                    {webhook.last_response_code && (
                      <span className={webhook.last_response_code < 300 ? "text-success" : "text-error"}>
                        HTTP {webhook.last_response_code}
                      </span>
                    )}
                    {webhook.last_error && (
                      <span className="text-error" title={webhook.last_error}>
                        Erreur
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleLoadLogs(webhook)}
                      className="text-text-secondary hover:text-text text-sm"
                    >
                      Logs
                    </button>
                    <button
                      onClick={() => {
                        setWebhookToEdit(webhook);
                        setEditEvents(webhook.events);
                      }}
                      className="text-text-secondary hover:text-text text-sm"
                    >
                      Modifier
                    </button>
                    <button
                      onClick={() => setWebhookToDelete(webhook)}
                      className="text-error hover:text-error/80 text-sm"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Edit modal */}
        {webhookToEdit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="card p-6 w-full max-w-lg mx-4">
              <h2 className="text-title mb-6">Modifier {webhookToEdit.name}</h2>
              <div className="space-y-4">
                <div>
                  <label className="label">Evenements</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {AVAILABLE_EVENTS.map((event) => (
                      <label
                        key={event.value}
                        className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-orange/50 cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={editEvents.includes(event.value)}
                          onChange={() => toggleEvent(event.value, editEvents, setEditEvents)}
                          className="w-4 h-4 rounded border-border text-orange focus:ring-orange"
                        />
                        <span className="text-sm">{event.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setWebhookToEdit(null)}
                    className="btn btn-secondary flex-1"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleUpdateWebhook}
                    disabled={savingEdit || editEvents.length === 0}
                    className="btn btn-primary flex-1"
                  >
                    {savingEdit ? "Enregistrement..." : "Enregistrer"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete modal */}
        {webhookToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="card p-6 w-full max-w-md mx-4">
              <div className="flex items-start gap-4 mb-6">
                <div className="w-10 h-10 rounded-xl bg-error/10 flex items-center justify-center flex-shrink-0">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path
                      d="M10 6v4M10 14h.01M8.57 2.72L1.51 14.94c-.7 1.21.17 2.72 1.57 2.72h14.1c1.4 0 2.27-1.51 1.57-2.72L11.43 2.72c-.7-1.21-2.46-1.21-3.16 0z"
                      stroke="var(--error)"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div>
                  <h2 className="text-title text-error mb-1">Supprimer ce webhook ?</h2>
                  <p className="text-caption text-text-secondary">
                    Le webhook <strong>{webhookToDelete.name}</strong> sera supprime definitivement.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setWebhookToDelete(null)}
                  className="btn btn-secondary flex-1"
                >
                  Annuler
                </button>
                <button
                  onClick={handleDeleteWebhook}
                  disabled={deleting}
                  className="btn bg-error hover:bg-error/90 text-white flex-1"
                >
                  {deleting ? "Suppression..." : "Supprimer"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Logs modal */}
        {showLogsFor && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="card p-6 w-full max-w-2xl mx-4 max-h-[80vh] flex flex-col">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-title">Logs de {showLogsFor.name}</h2>
                <button
                  onClick={() => setShowLogsFor(null)}
                  className="text-text-muted hover:text-text"
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {loadingLogs ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-6 h-6 border-2 border-orange border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : webhookLogs.length === 0 ? (
                  <p className="text-center text-text-muted py-8">Aucun log</p>
                ) : (
                  <div className="space-y-2">
                    {webhookLogs.map((log) => (
                      <div key={log.id} className="p-3 rounded-lg bg-bg-secondary">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium">{log.event_type}</span>
                          <span className={`badge ${
                            log.status === "success" ? "badge-success" :
                            log.status === "failed" ? "badge-error" : "badge-muted"
                          }`}>
                            {log.status === "success" ? "Succes" :
                             log.status === "failed" ? "Echec" : "En attente"}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-text-muted">
                          <span>{formatDate(log.created_at)}</span>
                          {log.response_code && <span>HTTP {log.response_code}</span>}
                          {log.error_message && (
                            <span className="text-error truncate">{log.error_message}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Documentation Link */}
        <div className="mt-8 card p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#3b82f6" strokeWidth="1.5">
                  <path d="M3.33 5.83v8.34c0 .92.75 1.66 1.67 1.66h10c.92 0 1.67-.74 1.67-1.66V5.83c0-.92-.75-1.66-1.67-1.66H5c-.92 0-1.67.74-1.67 1.66z" />
                  <path d="M6.67 8.33h6.66M6.67 11.67h4.16" strokeLinecap="round" />
                </svg>
              </div>
              <div>
                <h3 className="text-title mb-1">Documentation Webhooks</h3>
                <p className="text-caption text-text-secondary">
                  Decouvre comment verifier les signatures et traiter les evenements
                </p>
              </div>
            </div>
            <Link href="/developers#webhooks" className="btn btn-secondary">
              Voir la doc
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
