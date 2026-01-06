"use client";

import { useState } from "react";

interface FigmaIntegration {
  id: string;
  connected: boolean;
  figma_email: string | null;
  figma_handle: string | null;
  figma_avatar_url: string | null;
  last_synced_at: string | null;
  created_at: string;
}

interface FigmaIntegrationCardProps {
  integration: FigmaIntegration | null;
  onRefresh: () => void;
}

// Figma Logo SVG
function FigmaLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 38 57" className={className}>
      <path fill="#1abcfe" d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0z"/>
      <path fill="#0acf83" d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0z"/>
      <path fill="#ff7262" d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19z"/>
      <path fill="#f24e1e" d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5z"/>
      <path fill="#a259ff" d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5z"/>
    </svg>
  );
}

export default function FigmaIntegrationCard({
  integration,
  onRefresh,
}: FigmaIntegrationCardProps) {
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [showDisconnectConfirm, setShowDisconnectConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isConnected = integration?.connected ?? false;

  const handleConnect = async () => {
    try {
      setConnecting(true);
      setError(null);

      const response = await fetch("/api/integrations/figma/auth");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur de connexion");
      }

      // Redirect to Figma OAuth
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      setDisconnecting(true);
      setError(null);

      const response = await fetch("/api/integrations/figma/disconnect", {
        method: "POST",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Erreur lors de la deconnexion");
      }

      setShowDisconnectConfirm(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setDisconnecting(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="card p-6 relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full blur-[80px] pointer-events-none bg-gradient-to-br from-[#f24e1e]/10 via-[#a259ff]/10 to-[#0acf83]/10" />

      {/* Header */}
      <div className="flex items-start justify-between mb-6 relative">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#f24e1e]/10 via-[#a259ff]/10 to-[#0acf83]/10 flex items-center justify-center">
            <FigmaLogo className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-subtitle">Figma</h3>
            <p className="text-sm text-text-muted">
              {isConnected ? (
                <span className="text-success">Connecte</span>
              ) : (
                "Non configure"
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="mb-4 p-4 rounded-xl bg-error/10 border border-error/20">
          <p className="text-error text-sm">{error}</p>
        </div>
      )}

      {/* Connected state */}
      {isConnected && integration && (
        <div className="space-y-4">
          {/* User info */}
          <div className="flex items-center gap-3 p-4 rounded-xl bg-bg-subtle">
            {integration.figma_avatar_url ? (
              <img
                src={integration.figma_avatar_url}
                alt={integration.figma_handle || "Figma user"}
                className="w-10 h-10 rounded-full"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-bg-elevated flex items-center justify-center">
                <FigmaLogo className="w-5 h-5" />
              </div>
            )}
            <div>
              <p className="font-medium text-sm">
                {integration.figma_handle || "Utilisateur Figma"}
              </p>
              {integration.figma_email && (
                <p className="text-xs text-text-muted">{integration.figma_email}</p>
              )}
            </div>
          </div>

          {/* Last sync info */}
          {integration.last_synced_at && (
            <p className="text-xs text-text-muted">
              Derniere synchronisation: {formatDate(integration.last_synced_at)}
            </p>
          )}

          {/* Features list */}
          <div className="space-y-2">
            <p className="text-sm text-text-muted">Fonctionnalites disponibles:</p>
            <div className="flex flex-wrap gap-2">
              {["Import de frames", "Sync auto", "Prototypes"].map((feature) => (
                <span
                  key={feature}
                  className="px-3 py-1 text-xs rounded-full bg-orange-muted text-orange font-medium"
                >
                  {feature}
                </span>
              ))}
            </div>
          </div>

          {/* Disconnect button */}
          <div className="pt-4 border-t border-border">
            {showDisconnectConfirm ? (
              <div className="flex items-center gap-3">
                <p className="text-sm text-text-muted flex-1">
                  Deconnecter Figma?
                </p>
                <button
                  onClick={handleDisconnect}
                  disabled={disconnecting}
                  className="px-4 py-2 text-sm rounded-lg bg-error text-white hover:bg-error/90 transition-colors"
                >
                  {disconnecting ? "..." : "Oui"}
                </button>
                <button
                  onClick={() => setShowDisconnectConfirm(false)}
                  className="px-4 py-2 text-sm rounded-lg hover:bg-bg-subtle transition-colors"
                >
                  Non
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowDisconnectConfirm(true)}
                className="text-sm text-text-muted hover:text-error transition-colors"
              >
                Deconnecter Figma
              </button>
            )}
          </div>
        </div>
      )}

      {/* Not connected state */}
      {!isConnected && (
        <div className="text-center py-4">
          <p className="text-text-muted mb-4">
            Connecte Figma pour importer tes designs directement dans Moqup
          </p>
          <ul className="text-sm text-text-muted mb-6 space-y-2 text-left max-w-xs mx-auto">
            <li className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-success shrink-0">
                <path d="M5 12l5 5L20 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span>Importer des frames comme images</span>
            </li>
            <li className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-success shrink-0">
                <path d="M5 12l5 5L20 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span>Choisir la resolution (1x, 2x, 3x)</span>
            </li>
            <li className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-success shrink-0">
                <path d="M5 12l5 5L20 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span>Synchronisation automatique</span>
            </li>
            <li className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-success shrink-0">
                <path d="M5 12l5 5L20 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span>Lien direct vers Figma</span>
            </li>
          </ul>
          <button
            onClick={handleConnect}
            disabled={connecting}
            className="btn btn-primary flex items-center gap-2 mx-auto"
          >
            {connecting ? (
              <>
                <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                Connexion...
              </>
            ) : (
              <>
                <FigmaLogo className="w-5 h-5" />
                Connecter Figma
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
