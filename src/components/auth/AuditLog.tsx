"use client";

import { useState, useEffect } from "react";
import { formatDistanceToNow, format } from "date-fns";
import { fr } from "date-fns/locale";

interface AuditEvent {
  id: string;
  type: string;
  status: string;
  description: string;
  metadata: Record<string, unknown>;
  ipAddress: string | null;
  location: string | null;
  userAgent: string | null;
  createdAt: string;
}

export default function AuditLog() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [exporting, setExporting] = useState(false);

  const LIMIT = 20;

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async (loadMore = false) => {
    if (loadMore) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const currentOffset = loadMore ? offset + LIMIT : 0;
      const response = await fetch(
        `/api/auth/audit-log?limit=${LIMIT}&offset=${currentOffset}`
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors du chargement");
      }

      if (loadMore) {
        setEvents([...events, ...data.events]);
      } else {
        setEvents(data.events);
      }
      setHasMore(data.hasMore);
      setOffset(currentOffset);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const exportCSV = async () => {
    setExporting(true);

    try {
      const response = await fetch("/api/auth/audit-log?export=csv");

      if (!response.ok) {
        throw new Error("Erreur lors de l'export");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `security-audit-log-${format(new Date(), "yyyy-MM-dd")}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setError("Erreur lors de l'export CSV");
    } finally {
      setExporting(false);
    }
  };

  const getEventIcon = (type: string, status: string) => {
    const iconColor =
      status === "failed" || status === "blocked"
        ? "var(--error)"
        : type.includes("2fa") || type.includes("password")
        ? "var(--orange)"
        : "var(--success)";

    if (type.includes("login") || type.includes("session")) {
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={iconColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 2H3a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3M11 12l3-3-3-3M14 9H6" />
        </svg>
      );
    }

    if (type.includes("2fa")) {
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={iconColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="12" height="7" rx="1" />
          <path d="M5 7V4a3 3 0 0 1 6 0v3" />
        </svg>
      );
    }

    if (type.includes("password")) {
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={iconColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 5.5a5.5 5.5 0 1 0-4.75 5.45" />
          <path d="M14 10l-2 2m0-2l2 2" />
        </svg>
      );
    }

    if (type.includes("sso")) {
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={iconColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 14a4 4 0 0 1 8 0M10 5a3 3 0 1 1 0 6M12 14a4 4 0 0 1 4 0" />
        </svg>
      );
    }

    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={iconColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="8" cy="8" r="6" />
        <path d="M8 5v3l2 2" />
      </svg>
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "failed":
        return <span className="badge badge-error text-xs">Échoué</span>;
      case "blocked":
        return <span className="badge badge-error text-xs">Bloqué</span>;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-start gap-3 p-3 animate-pulse">
            <div className="w-8 h-8 rounded-lg bg-bg-elevated" />
            <div className="flex-1">
              <div className="h-4 bg-bg-elevated rounded w-48 mb-2" />
              <div className="h-3 bg-bg-elevated rounded w-32" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-text-muted">
          Journal de sécurité
        </h3>
        <button
          onClick={exportCSV}
          disabled={exporting || events.length === 0}
          className="text-sm text-orange hover:underline disabled:opacity-50 flex items-center gap-1"
        >
          {exporting ? (
            "Export..."
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 2v8M4 7l3 3 3-3M2 12h10" />
              </svg>
              Export CSV
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-error/10 border border-error/20 mb-4">
          <p className="text-error text-sm">{error}</p>
        </div>
      )}

      {events.length === 0 ? (
        <div className="text-center py-8 text-text-secondary">
          <p>Aucune activité enregistrée</p>
        </div>
      ) : (
        <>
          <div className="space-y-1">
            {events.map((event, index) => {
              // Check if we need to show a date separator
              const showDateSeparator =
                index === 0 ||
                format(new Date(event.createdAt), "yyyy-MM-dd") !==
                  format(new Date(events[index - 1].createdAt), "yyyy-MM-dd");

              return (
                <div key={event.id}>
                  {showDateSeparator && (
                    <div className="text-xs text-text-muted py-2 mt-2 first:mt-0">
                      {format(new Date(event.createdAt), "EEEE d MMMM yyyy", {
                        locale: fr,
                      })}
                    </div>
                  )}
                  <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-bg-elevated transition-colors group">
                    <div className="w-8 h-8 rounded-lg bg-bg-elevated flex items-center justify-center flex-shrink-0">
                      {getEventIcon(event.type, event.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          {event.description}
                        </span>
                        {getStatusBadge(event.status)}
                      </div>
                      <div className="text-xs text-text-muted mt-1 flex items-center gap-2 flex-wrap">
                        <span>
                          {format(new Date(event.createdAt), "HH:mm", {
                            locale: fr,
                          })}
                        </span>
                        {event.ipAddress && (
                          <>
                            <span>-</span>
                            <span>{event.ipAddress}</span>
                          </>
                        )}
                        {event.location && (
                          <>
                            <span>-</span>
                            <span>{event.location}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <span className="text-xs text-text-muted opacity-0 group-hover:opacity-100 transition-opacity">
                      {formatDistanceToNow(new Date(event.createdAt), {
                        addSuffix: true,
                        locale: fr,
                      })}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {hasMore && (
            <button
              onClick={() => fetchEvents(true)}
              disabled={loadingMore}
              className="btn btn-secondary w-full mt-4"
            >
              {loadingMore ? "Chargement..." : "Charger plus"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
