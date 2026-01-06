"use client";

import { useState } from "react";
import { TeamRole } from "@/types/database";
import { getAssignableRoles, getRoleDisplayName, getRoleDescription } from "@/lib/permissions";

interface InviteTeamModalProps {
  workspaceId: string;
  userRole: TeamRole;
  onClose: () => void;
  onSuccess: () => void;
}

export default function InviteTeamModal({
  workspaceId,
  userRole,
  onClose,
  onSuccess,
}: InviteTeamModalProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("editor");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const assignableRoles = getAssignableRoles(userRole);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Adresse email invalide");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          email: email.toLowerCase().trim(),
          role,
          message: message.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors de l'envoi de l'invitation");
      }

      onSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-md bg-bg-card border border-border rounded-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div>
            <h2 className="text-title">Inviter un membre</h2>
            <p className="text-caption text-text-secondary mt-1">
              Envoie une invitation par email
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-text-muted hover:text-text hover:bg-bg-subtle rounded-lg transition-colors"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M15 5L5 15M5 5l10 10" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Email */}
          <div>
            <label className="label">Adresse email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              placeholder="collaborateur@exemple.com"
              required
              autoFocus
            />
          </div>

          {/* Role */}
          <div>
            <label className="label">Role</label>
            <div className="space-y-2">
              {assignableRoles.map((r) => (
                <label
                  key={r}
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    role === r
                      ? "border-orange bg-orange-subtle"
                      : "border-border hover:border-orange/50 hover:bg-bg-subtle"
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={r}
                    checked={role === r}
                    onChange={() => setRole(r)}
                    className="sr-only"
                  />
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center mt-0.5 flex-shrink-0 ${
                      role === r ? "border-orange" : "border-text-muted"
                    }`}
                  >
                    {role === r && (
                      <div className="w-2 h-2 rounded-full bg-orange" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{getRoleDisplayName(r)}</p>
                    <p className="text-xs text-text-secondary mt-0.5">
                      {getRoleDescription(r)}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Personal message */}
          <div>
            <label className="label">
              Message personnalise{" "}
              <span className="text-text-muted font-normal">(optionnel)</span>
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="input min-h-[80px] resize-none"
              placeholder="Ajoute un message pour ton collaborateur..."
              maxLength={500}
            />
            <p className="text-xs text-text-muted mt-1">
              {message.length}/500 caracteres
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="p-4 rounded-xl bg-error/10 border border-error/20">
              <p className="text-error text-sm">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary flex-1"
              disabled={loading}
            >
              Annuler
            </button>
            <button
              type="submit"
              className="btn btn-primary flex-1"
              disabled={loading || !email}
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                  Envoi...
                </>
              ) : (
                <>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="mr-1"
                  >
                    <path
                      d="M14.5 1.5l-6 13-2-5-5-2 13-6z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Envoyer l&apos;invitation
                </>
              )}
            </button>
          </div>
        </form>

        {/* Footer info */}
        <div className="px-6 pb-6">
          <div className="p-3 rounded-xl bg-bg-subtle">
            <div className="flex items-start gap-2">
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                className="text-text-muted mt-0.5 flex-shrink-0"
              >
                <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
                <path
                  d="M8 5v3M8 10h.01"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              <p className="text-xs text-text-muted">
                L&apos;invitation expirera dans 7 jours. Le membre recevra un email
                avec un lien pour rejoindre le workspace.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
