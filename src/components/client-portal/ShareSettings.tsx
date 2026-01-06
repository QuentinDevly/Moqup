"use client";

import { useState } from "react";

interface ShareSettingsProps {
  projectId: string;
  shareToken: string;
  shareUrl: string;
  currentPassword: string | null;
  clientEmail: string | null;
  notifyOnUpload: boolean;
  brandColor?: string;
  onUpdate: (data: {
    password?: string | null;
    clientEmail?: string | null;
    notifyOnUpload?: boolean;
  }) => Promise<void>;
}

export default function ShareSettings({
  projectId,
  shareToken,
  shareUrl,
  currentPassword,
  clientEmail: initialClientEmail,
  notifyOnUpload: initialNotifyOnUpload,
  brandColor = "#ff6600",
  onUpdate,
}: ShareSettingsProps) {
  const [isPasswordEnabled, setIsPasswordEnabled] = useState(!!currentPassword);
  const [password, setPassword] = useState(currentPassword || "");
  const [showPassword, setShowPassword] = useState(false);
  const [clientEmail, setClientEmail] = useState(initialClientEmail || "");
  const [notifyOnUpload, setNotifyOnUpload] = useState(initialNotifyOnUpload);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [sendingReminder, setSendingReminder] = useState(false);
  const [reminderSent, setReminderSent] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    setSaveSuccess(false);
    try {
      await onUpdate({
        password: isPasswordEnabled ? password : null,
        clientEmail: clientEmail || null,
        notifyOnUpload,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error("Save error:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleSendReminder = async () => {
    if (!clientEmail) return;
    setSendingReminder(true);
    setReminderSent(false);
    try {
      const response = await fetch("/api/share/send-reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          clientEmail,
        }),
      });
      const data = await response.json();
      if (data.success) {
        setReminderSent(true);
        setTimeout(() => setReminderSent(false), 5000);
      }
    } catch (error) {
      console.error("Send reminder error:", error);
    } finally {
      setSendingReminder(false);
    }
  };

  const generatePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    let result = "";
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(result);
    setIsPasswordEnabled(true);
  };

  return (
    <div className="space-y-6">
      {/* Share Link */}
      <div className="card p-5 sm:p-6">
        <h3 className="font-semibold text-text mb-4 flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ color: brandColor }}>
            <path
              d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          Lien de partage
        </h3>
        <div className="bg-bg-subtle rounded-xl p-4 flex items-center gap-3">
          <code className="flex-1 text-sm text-text-secondary truncate">{shareUrl}</code>
          <button
            onClick={() => {
              navigator.clipboard.writeText(shareUrl);
            }}
            className="shrink-0 px-4 py-2 text-sm font-medium rounded-lg transition-colors text-black"
            style={{ backgroundColor: brandColor }}
          >
            Copier
          </button>
        </div>
      </div>

      {/* Password Protection */}
      <div className="card p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-text flex items-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ color: brandColor }}>
              <rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" strokeWidth="2" />
              <path d="M7 11V7a5 5 0 0110 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Protection par mot de passe
          </h3>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={isPasswordEnabled}
              onChange={(e) => setIsPasswordEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div
              className="w-11 h-6 bg-bg-subtle rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-text-muted after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:bg-white"
              style={{
                backgroundColor: isPasswordEnabled ? brandColor : undefined,
              }}
            />
          </label>
        </div>

        {isPasswordEnabled && (
          <div className="space-y-4">
            <div>
              <label className="label">Mot de passe</label>
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Definir un mot de passe"
                    className="input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
                  >
                    {showPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                        <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" strokeWidth="2" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
                          stroke="currentColor"
                          strokeWidth="2"
                        />
                        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
                      </svg>
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={generatePassword}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-border hover:bg-bg-subtle transition-colors"
                >
                  Generer
                </button>
              </div>
              <p className="text-xs text-text-muted mt-2">
                Le client devra entrer ce mot de passe pour acceder au projet
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Client Email & Notifications */}
      <div className="card p-5 sm:p-6">
        <h3 className="font-semibold text-text mb-4 flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ color: brandColor }}>
            <path
              d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"
              stroke="currentColor"
              strokeWidth="2"
            />
            <polyline points="22,6 12,13 2,6" stroke="currentColor" strokeWidth="2" />
          </svg>
          Notifications client
        </h3>

        <div className="space-y-4">
          <div>
            <label className="label">Email du client</label>
            <input
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="client@example.com"
              className="input"
            />
            <p className="text-xs text-text-muted mt-2">
              Le client recevra des notifications par email
            </p>
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={notifyOnUpload}
              onChange={(e) => setNotifyOnUpload(e.target.checked)}
              className="sr-only peer"
            />
            <div
              className="w-5 h-5 border-2 rounded flex items-center justify-center peer-checked:border-transparent transition-colors"
              style={{
                borderColor: notifyOnUpload ? brandColor : "var(--border)",
                backgroundColor: notifyOnUpload ? brandColor : "transparent",
              }}
            >
              {notifyOnUpload && (
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M2 6l3 3 5-5" stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
            <span className="text-sm text-text">
              Notifier le client lors de l'ajout de nouveaux fichiers
            </span>
          </label>

          {clientEmail && (
            <div className="pt-4 border-t border-border">
              <button
                onClick={handleSendReminder}
                disabled={sendingReminder || reminderSent}
                className="w-full py-3 px-4 rounded-xl font-medium text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                style={{
                  backgroundColor: reminderSent ? "rgba(0, 210, 106, 0.15)" : `${brandColor}15`,
                  color: reminderSent ? "#00d26a" : brandColor,
                }}
              >
                {reminderSent ? (
                  <>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M13 4L6 11l-3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                    Rappel envoye
                  </>
                ) : sendingReminder ? (
                  <>
                    <svg className="animate-spin" width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="2" strokeDasharray="32" strokeDashoffset="12" />
                    </svg>
                    Envoi en cours...
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" stroke="currentColor" strokeWidth="2" />
                      <path d="M13.73 21a2 2 0 01-3.46 0" stroke="currentColor" strokeWidth="2" />
                    </svg>
                    Envoyer un rappel au client
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Save Button */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-3 rounded-xl font-medium text-black transition-all disabled:opacity-50"
          style={{
            backgroundColor: brandColor,
            boxShadow: `0 4px 20px ${brandColor}40`,
          }}
        >
          {saving ? "Enregistrement..." : "Enregistrer les modifications"}
        </button>
        {saveSuccess && (
          <span className="text-success text-sm flex items-center gap-1.5">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M13 4L6 11l-3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Modifications enregistrees
          </span>
        )}
      </div>
    </div>
  );
}
