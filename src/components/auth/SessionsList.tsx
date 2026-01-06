"use client";

import { useState, useEffect } from "react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";

interface Session {
  id: string;
  deviceName: string | null;
  deviceType: string;
  browser: string | null;
  os: string | null;
  city: string | null;
  country: string | null;
  isCurrent: boolean;
  isTrusted: boolean;
  lastActiveAt: string;
  createdAt: string;
}

interface SessionsListProps {
  onSessionRevoked?: () => void;
}

export default function SessionsList({ onSessionRevoked }: SessionsListProps) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [showRevokeAllConfirm, setShowRevokeAllConfirm] = useState(false);
  const [revokingAll, setRevokingAll] = useState(false);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const response = await fetch("/api/auth/sessions");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors du chargement");
      }

      setSessions(data.sessions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

  const revokeSession = async (sessionId: string) => {
    setRevokingId(sessionId);
    setError(null);

    try {
      const response = await fetch("/api/auth/sessions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors de la révocation");
      }

      setSessions(sessions.filter((s) => s.id !== sessionId));
      onSessionRevoked?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
    } finally {
      setRevokingId(null);
    }
  };

  const revokeAllSessions = async () => {
    setRevokingAll(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/sessions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revokeAll: true, keepCurrent: true }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors de la révocation");
      }

      // Keep only current session
      setSessions(sessions.filter((s) => s.isCurrent));
      setShowRevokeAllConfirm(false);
      onSessionRevoked?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
    } finally {
      setRevokingAll(false);
    }
  };

  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType) {
      case "mobile":
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="5" y="2" width="10" height="16" rx="2" />
            <path d="M10 15h.01" />
          </svg>
        );
      case "tablet":
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="2" width="14" height="16" rx="2" />
            <path d="M10 15h.01" />
          </svg>
        );
      default: // desktop
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="3" width="16" height="10" rx="2" />
            <path d="M6 16h8M10 13v3" />
          </svg>
        );
    }
  };

  const getLocationDisplay = (session: Session) => {
    if (session.city && session.country) {
      return `${session.city}, ${session.country}`;
    }
    if (session.country) {
      return session.country;
    }
    return "Localisation inconnue";
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-bg-elevated rounded-xl p-4 animate-pulse">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-bg-hover" />
              <div className="flex-1">
                <div className="h-4 bg-bg-hover rounded w-32 mb-2" />
                <div className="h-3 bg-bg-hover rounded w-48" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      {error && (
        <div className="p-4 rounded-xl bg-error/10 border border-error/20 mb-4">
          <p className="text-error text-sm">{error}</p>
        </div>
      )}

      {sessions.length === 0 ? (
        <div className="text-center py-8 text-text-secondary">
          <p>Aucune session active</p>
        </div>
      ) : (
        <>
          <div className="space-y-3 mb-6">
            {sessions.map((session) => (
              <div
                key={session.id}
                className={`bg-bg-elevated rounded-xl p-4 ${
                  session.isCurrent ? "ring-1 ring-orange/30" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        session.isCurrent
                          ? "bg-orange-muted text-orange"
                          : "bg-bg-hover text-text-muted"
                      }`}
                    >
                      {getDeviceIcon(session.deviceType)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {session.deviceName || `${session.browser || "Navigateur inconnu"} sur ${session.os || "Appareil inconnu"}`}
                        </span>
                        {session.isCurrent && (
                          <span className="badge badge-orange text-xs">
                            Session actuelle
                          </span>
                        )}
                        {session.isTrusted && !session.isCurrent && (
                          <span className="badge badge-success text-xs">
                            Appareil de confiance
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-text-secondary mt-1">
                        <span>{getLocationDisplay(session)}</span>
                        <span className="mx-2">-</span>
                        <span>
                          Dernière activité{" "}
                          {formatDistanceToNow(new Date(session.lastActiveAt), {
                            addSuffix: true,
                            locale: fr,
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {!session.isCurrent && (
                    <button
                      onClick={() => revokeSession(session.id)}
                      disabled={revokingId === session.id}
                      className="text-sm text-error hover:underline disabled:opacity-50"
                    >
                      {revokingId === session.id ? "..." : "Révoquer"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {sessions.length > 1 && (
            <>
              {showRevokeAllConfirm ? (
                <div className="p-4 rounded-xl bg-error/10 border border-error/20">
                  <p className="text-sm mb-4">
                    Es-tu sûr de vouloir déconnecter tous les autres appareils ?
                  </p>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowRevokeAllConfirm(false)}
                      className="btn btn-secondary flex-1"
                      disabled={revokingAll}
                    >
                      Annuler
                    </button>
                    <button
                      onClick={revokeAllSessions}
                      disabled={revokingAll}
                      className="btn bg-error hover:bg-error/90 text-white flex-1"
                    >
                      {revokingAll ? "Déconnexion..." : "Confirmer"}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowRevokeAllConfirm(true)}
                  className="btn btn-secondary w-full"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
                    <path d="M6 2H3a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3M11 12l3-3-3-3M14 9H6" />
                  </svg>
                  Déconnecter tous les autres appareils
                </button>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
