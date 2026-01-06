"use client";

import { useState } from "react";
import type { Integration, IntegrationType, IntegrationEventType } from "@/types/database";
import { getAllEventTypes } from "@/lib/webhooks";

interface IntegrationConfig {
  webhook_url: string;
  channel_name: string;
  enabled: boolean;
  events: IntegrationEventType[];
}

interface IntegrationCardProps {
  type: IntegrationType;
  config: Integration | null;
  onSave: (config: IntegrationConfig) => Promise<void>;
  onTest: () => Promise<{ success: boolean; error?: string }>;
  onDelete?: () => Promise<void>;
}

// Slack SVG Logo
function SlackLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 54 54" className={className}>
      <path d="M19.712.133a5.381 5.381 0 0 0-5.376 5.387 5.381 5.381 0 0 0 5.376 5.386h5.376V5.52A5.381 5.381 0 0 0 19.712.133m0 14.365H5.376A5.381 5.381 0 0 0 0 19.884a5.381 5.381 0 0 0 5.376 5.387h14.336a5.381 5.381 0 0 0 5.376-5.387 5.381 5.381 0 0 0-5.376-5.386" fill="#36C5F0"/>
      <path d="M53.76 19.884a5.381 5.381 0 0 0-5.376-5.386 5.381 5.381 0 0 0-5.376 5.386v5.387h5.376a5.381 5.381 0 0 0 5.376-5.387m-14.336 0V5.52A5.381 5.381 0 0 0 34.048.133a5.381 5.381 0 0 0-5.376 5.387v14.364a5.381 5.381 0 0 0 5.376 5.387 5.381 5.381 0 0 0 5.376-5.387" fill="#2EB67D"/>
      <path d="M34.048 54a5.381 5.381 0 0 0 5.376-5.387 5.381 5.381 0 0 0-5.376-5.386h-5.376v5.386A5.381 5.381 0 0 0 34.048 54m0-14.365h14.336a5.381 5.381 0 0 0 5.376-5.386 5.381 5.381 0 0 0-5.376-5.387H34.048a5.381 5.381 0 0 0-5.376 5.387 5.381 5.381 0 0 0 5.376 5.386" fill="#ECB22E"/>
      <path d="M0 34.249a5.381 5.381 0 0 0 5.376 5.386 5.381 5.381 0 0 0 5.376-5.386v-5.387H5.376A5.381 5.381 0 0 0 0 34.25m14.336-.001v14.364A5.381 5.381 0 0 0 19.712 54a5.381 5.381 0 0 0 5.376-5.387V34.25a5.381 5.381 0 0 0-5.376-5.387 5.381 5.381 0 0 0-5.376 5.387" fill="#E01E5A"/>
    </svg>
  );
}

// Discord SVG Logo
function DiscordLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 71 55" className={className}>
      <path d="M60.1045 4.8978C55.5792 2.8214 50.7265 1.2916 45.6527 0.41542C45.5603 0.39851 45.468 0.440769 45.4204 0.525289C44.7963 1.6353 44.105 3.0834 43.6209 4.2216C38.1637 3.4046 32.7345 3.4046 27.3892 4.2216C26.905 3.0581 26.1886 1.6353 25.5617 0.525289C25.5141 0.443589 25.4218 0.40133 25.3294 0.41542C20.2584 1.2888 15.4057 2.8186 10.8776 4.8978C10.8384 4.9147 10.8048 4.9429 10.7825 4.9795C1.57795 18.7309 -0.943561 32.1443 0.293408 45.3914C0.299005 45.4562 0.335386 45.5182 0.385761 45.5576C6.45866 50.0174 12.3413 52.7249 18.1147 54.5195C18.2071 54.5477 18.305 54.5139 18.3638 54.4378C19.7295 52.5728 20.9469 50.6063 21.9907 48.5383C22.0523 48.4172 21.9935 48.2735 21.8676 48.2256C19.9366 47.4931 18.0979 46.6 16.3292 45.5858C16.1893 45.5041 16.1781 45.304 16.3068 45.2082C16.679 44.9293 17.0513 44.6391 17.4067 44.3461C17.471 44.2926 17.5606 44.2813 17.6362 44.3151C29.2558 49.6202 41.8354 49.6202 53.3179 44.3151C53.3## 44.2785 53.4831 44.2898 53.5502 44.3433C53.9057 44.6363 54.2779 44.9293 54.6529 45.2082C54.7816 45.304 54.7732 45.5041 54.6333 45.5858C52.8646 46.6197 51.0259 47.4931 49.0921 48.2228C48.9662 48.2707 48.9102 48.4172 48.9718 48.5383C50.0155 50.6034 51.2329 52.5699 52.5765 54.435C52.6324 54.5139 52.7331 54.5477 52.8255 54.5195C58.6241 52.7249 64.5068 50.0174 70.5797 45.5576C70.6329 45.5182 70.6665 45.459 70.6721 45.3942C72.1535 30.0791 68.1742 16.7757 60.1968 4.9823C60.1772 4.9429 60.1437 4.9147 60.1045 4.8978ZM23.7259 37.3253C20.2276 37.3253 17.3451 34.1136 17.3451 30.1693C17.3451 26.225 20.1717 23.0133 23.7259 23.0133C27.308 23.0133 30.1626 26.2532 30.1066 30.1693C30.1066 34.1136 27.28 37.3253 23.7259 37.3253ZM47.3178 37.3253C43.8196 37.3253 40.9371 34.1136 40.9371 30.1693C40.9371 26.225 43.7680 23.0133 47.3178 23.0133C50.9045 23.0133 53.7549 26.2532 53.6989 30.1693C53.6989 34.1136 50.9045 37.3253 47.3178 37.3253Z" fill="#5865F2"/>
    </svg>
  );
}

export default function IntegrationCard({
  type,
  config,
  onSave,
  onTest,
  onDelete,
}: IntegrationCardProps) {
  const [isEditing, setIsEditing] = useState(!config);
  const [webhookUrl, setWebhookUrl] = useState(config?.webhook_url || "");
  const [channelName, setChannelName] = useState(config?.channel_name || "");
  const [enabled, setEnabled] = useState(config?.enabled ?? true);
  const [events, setEvents] = useState<IntegrationEventType[]>(
    config?.events || ["new_annotation", "annotation_reply", "file_uploaded", "status_changed"]
  );
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; error?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isSlack = type === "slack";
  const allEvents = getAllEventTypes();

  const handleEventToggle = (eventType: IntegrationEventType) => {
    setEvents((prev) =>
      prev.includes(eventType)
        ? prev.filter((e) => e !== eventType)
        : [...prev, eventType]
    );
  };

  const handleSave = async () => {
    if (!webhookUrl.trim()) {
      setError("L'URL du webhook est requise");
      return;
    }

    // Validate Slack webhook URL format
    if (isSlack && !webhookUrl.startsWith("https://hooks.slack.com/")) {
      setError("L'URL doit commencer par https://hooks.slack.com/");
      return;
    }

    // Validate Discord webhook URL format
    if (!isSlack && !webhookUrl.startsWith("https://discord.com/api/webhooks/")) {
      setError("L'URL doit commencer par https://discord.com/api/webhooks/");
      return;
    }

    if (events.length === 0) {
      setError("Selectionnez au moins un evenement");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await onSave({
        webhook_url: webhookUrl,
        channel_name: channelName,
        enabled,
        events,
      });
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);

    try {
      const result = await onTest();
      setTestResult(result);
    } catch (err) {
      setTestResult({
        success: false,
        error: err instanceof Error ? err.message : "Erreur lors du test",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;

    setDeleting(true);
    try {
      await onDelete();
      setShowDeleteConfirm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la suppression");
    } finally {
      setDeleting(false);
    }
  };

  const handleCancel = () => {
    if (config) {
      setWebhookUrl(config.webhook_url);
      setChannelName(config.channel_name || "");
      setEnabled(config.enabled);
      setEvents(config.events);
      setIsEditing(false);
    }
    setError(null);
  };

  return (
    <div className="card p-6 relative overflow-hidden">
      {/* Background gradient */}
      <div className={`absolute -top-20 -right-20 w-40 h-40 rounded-full blur-[80px] pointer-events-none ${
        isSlack ? "bg-[#36C5F0]/10" : "bg-[#5865F2]/10"
      }`} />

      {/* Header */}
      <div className="flex items-start justify-between mb-6 relative">
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
            isSlack ? "bg-[#4A154B]/10" : "bg-[#5865F2]/10"
          }`}>
            {isSlack ? (
              <SlackLogo className="w-8 h-8" />
            ) : (
              <DiscordLogo className="w-8 h-8" />
            )}
          </div>
          <div>
            <h3 className="text-subtitle">{isSlack ? "Slack" : "Discord"}</h3>
            <p className="text-sm text-text-muted">
              {config ? (
                config.enabled ? (
                  <span className="text-success">Connecte</span>
                ) : (
                  <span className="text-text-muted">Desactive</span>
                )
              ) : (
                "Non configure"
              )}
            </p>
          </div>
        </div>

        {config && !isEditing && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsEditing(true)}
              className="p-2 rounded-lg hover:bg-bg-subtle transition-colors text-text-muted hover:text-text"
              title="Modifier"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* Configuration form */}
      {isEditing ? (
        <div className="space-y-5">
          {/* Webhook URL */}
          <div>
            <label className="label">URL du Webhook</label>
            <input
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              className="input"
              placeholder={
                isSlack
                  ? "https://hooks.slack.com/services/..."
                  : "https://discord.com/api/webhooks/..."
              }
            />
            <p className="text-xs text-text-muted mt-2">
              {isSlack ? (
                <>
                  Cree un webhook dans Slack :{" "}
                  <a
                    href="https://api.slack.com/messaging/webhooks"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-orange hover:underline"
                  >
                    Guide Slack
                  </a>
                </>
              ) : (
                <>
                  Cree un webhook dans Discord :{" "}
                  <a
                    href="https://support.discord.com/hc/en-us/articles/228383668-Intro-to-Webhooks"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-orange hover:underline"
                  >
                    Guide Discord
                  </a>
                </>
              )}
            </p>
          </div>

          {/* Channel name (optional) */}
          <div>
            <label className="label">Nom du channel (optionnel)</label>
            <input
              type="text"
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              className="input"
              placeholder={isSlack ? "#general" : "#notifications"}
            />
            <p className="text-xs text-text-muted mt-2">
              Pour reference uniquement, ne modifie pas la destination
            </p>
          </div>

          {/* Events to notify */}
          <div>
            <label className="label mb-3">Evenements a notifier</label>
            <div className="space-y-2">
              {allEvents.map((event) => (
                <label
                  key={event.value}
                  className="flex items-center gap-3 p-3 rounded-xl bg-bg-subtle hover:bg-bg-elevated cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={events.includes(event.value)}
                    onChange={() => handleEventToggle(event.value)}
                    className="w-4 h-4 rounded border-border text-orange focus:ring-orange focus:ring-offset-0 bg-bg-elevated"
                  />
                  <span className="text-sm">{event.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Enable/Disable toggle */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-bg-subtle">
            <div>
              <p className="font-medium text-sm">Integration active</p>
              <p className="text-xs text-text-muted">
                Recevoir les notifications dans {isSlack ? "Slack" : "Discord"}
              </p>
            </div>
            <button
              onClick={() => setEnabled(!enabled)}
              className={`relative w-12 h-7 rounded-full transition-colors ${
                enabled ? "bg-orange" : "bg-border"
              }`}
            >
              <span
                className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  enabled ? "left-6" : "left-1"
                }`}
              />
            </button>
          </div>

          {/* Error message */}
          {error && (
            <div className="p-4 rounded-xl bg-error/10 border border-error/20">
              <p className="text-error text-sm">{error}</p>
            </div>
          )}

          {/* Test result */}
          {testResult && (
            <div
              className={`p-4 rounded-xl ${
                testResult.success
                  ? "bg-success/10 border border-success/20"
                  : "bg-error/10 border border-error/20"
              }`}
            >
              <p className={testResult.success ? "text-success text-sm" : "text-error text-sm"}>
                {testResult.success
                  ? "Test reussi! Le message a ete envoye."
                  : `Erreur: ${testResult.error}`}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn btn-primary flex-1 sm:flex-none"
            >
              {saving ? "Sauvegarde..." : "Sauvegarder"}
            </button>
            <button
              onClick={handleTest}
              disabled={testing || !webhookUrl}
              className="btn btn-secondary flex-1 sm:flex-none"
            >
              {testing ? "Envoi..." : "Tester la connexion"}
            </button>
            {config && (
              <button
                onClick={handleCancel}
                className="btn text-text-muted hover:text-text flex-1 sm:flex-none"
              >
                Annuler
              </button>
            )}
          </div>

          {/* Delete option */}
          {config && onDelete && (
            <div className="pt-4 border-t border-border">
              {showDeleteConfirm ? (
                <div className="flex items-center gap-3">
                  <p className="text-sm text-text-muted flex-1">Confirmer la suppression?</p>
                  <button
                    onClick={handleDelete}
                    disabled={deleting}
                    className="px-4 py-2 text-sm rounded-lg bg-error text-white hover:bg-error/90 transition-colors"
                  >
                    {deleting ? "..." : "Oui, supprimer"}
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="px-4 py-2 text-sm rounded-lg hover:bg-bg-subtle transition-colors"
                  >
                    Non
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="text-sm text-text-muted hover:text-error transition-colors"
                >
                  Supprimer l'integration
                </button>
              )}
            </div>
          )}
        </div>
      ) : config ? (
        /* Display connected state */
        <div className="space-y-4">
          {/* Channel info */}
          {config.channel_name && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-text-muted">Channel:</span>
              <span className="font-medium">{config.channel_name}</span>
            </div>
          )}

          {/* Active events */}
          <div>
            <p className="text-sm text-text-muted mb-2">Evenements actifs:</p>
            <div className="flex flex-wrap gap-2">
              {config.events.map((event) => (
                <span
                  key={event}
                  className="px-3 py-1 text-xs rounded-full bg-orange-muted text-orange font-medium"
                >
                  {allEvents.find((e) => e.value === event)?.label || event}
                </span>
              ))}
            </div>
          </div>

          {/* Last notification info */}
          {config.last_notification_at && (
            <p className="text-xs text-text-muted">
              Derniere notification:{" "}
              {new Date(config.last_notification_at).toLocaleDateString("fr-FR", {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          )}

          {/* Error indicator */}
          {config.last_error && config.error_count > 0 && (
            <div className="p-3 rounded-lg bg-error/10 border border-error/20">
              <p className="text-xs text-error">
                Derniere erreur: {config.last_error}
                {config.error_count > 1 && ` (${config.error_count} erreurs)`}
              </p>
            </div>
          )}
        </div>
      ) : (
        /* Display not configured state */
        <div className="text-center py-4">
          <p className="text-text-muted mb-4">
            Connecte {isSlack ? "Slack" : "Discord"} pour recevoir des notifications en temps reel
          </p>
          <button onClick={() => setIsEditing(true)} className="btn btn-primary">
            Configurer {isSlack ? "Slack" : "Discord"}
          </button>
        </div>
      )}
    </div>
  );
}
