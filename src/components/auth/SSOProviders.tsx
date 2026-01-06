"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

interface Provider {
  id: string;
  name: string;
  linked: boolean;
  email?: string;
  linkedAt?: string;
}

interface SSOProvidersProps {
  onProviderLinked?: () => void;
  onProviderUnlinked?: () => void;
}

export default function SSOProviders({
  onProviderLinked,
  onProviderUnlinked,
}: SSOProvidersProps) {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [linkingProvider, setLinkingProvider] = useState<string | null>(null);
  const [unlinkingProvider, setUnlinkingProvider] = useState<string | null>(null);

  const supabase = createClient();

  useEffect(() => {
    fetchProviders();
  }, []);

  const fetchProviders = async () => {
    try {
      const response = await fetch("/api/auth/sso/providers");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors du chargement");
      }

      setProviders(data.available);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

  const linkProvider = async (providerId: string) => {
    setLinkingProvider(providerId);
    setError(null);

    try {
      const provider = providerId === "microsoft" ? "azure" : providerId;

      const { error } = await supabase.auth.linkIdentity({
        provider: provider as "google" | "azure",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?action=link&redirect=${encodeURIComponent("/settings/security")}`,
        },
      });

      if (error) {
        throw error;
      }

      // The page will redirect, but just in case
      onProviderLinked?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la liaison");
      setLinkingProvider(null);
    }
  };

  const unlinkProvider = async (providerId: string) => {
    setUnlinkingProvider(providerId);
    setError(null);

    try {
      const response = await fetch(`/api/auth/sso/${providerId}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors de la suppression");
      }

      // Update local state
      setProviders(
        providers.map((p) =>
          p.id === providerId ? { ...p, linked: false, email: undefined } : p
        )
      );

      onProviderUnlinked?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
    } finally {
      setUnlinkingProvider(null);
    }
  };

  const getProviderIcon = (providerId: string) => {
    switch (providerId) {
      case "google":
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path
              d="M18.171 8.368h-.838V8.333H10v3.333h4.71A5 5 0 1 1 10 5c1.26 0 2.41.47 3.29 1.24l2.357-2.357A8.32 8.32 0 0 0 10 1.667a8.333 8.333 0 1 0 8.171 6.701z"
              fill="#FFC107"
            />
            <path
              d="M2.628 6.121l2.736 2.006A5 5 0 0 1 10 5c1.26 0 2.41.47 3.29 1.24l2.357-2.357A8.32 8.32 0 0 0 10 1.667 8.329 8.329 0 0 0 2.628 6.12z"
              fill="#FF3D00"
            />
            <path
              d="M10 18.333a8.32 8.32 0 0 0 5.587-2.151l-2.58-2.182A4.967 4.967 0 0 1 10 15a5 5 0 0 1-4.701-3.318L2.571 13.82A8.329 8.329 0 0 0 10 18.333z"
              fill="#4CAF50"
            />
            <path
              d="M18.171 8.368h-.838V8.333H10v3.333h4.71a5.017 5.017 0 0 1-1.703 2.318l2.58 2.182c-.182.166 2.746-2 2.746-6.167 0-.558-.057-1.104-.163-1.631z"
              fill="#1976D2"
            />
          </svg>
        );
      case "microsoft":
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <rect x="1" y="1" width="8.5" height="8.5" fill="#F25022" />
            <rect x="10.5" y="1" width="8.5" height="8.5" fill="#7FBA00" />
            <rect x="1" y="10.5" width="8.5" height="8.5" fill="#00A4EF" />
            <rect x="10.5" y="10.5" width="8.5" height="8.5" fill="#FFB900" />
          </svg>
        );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="flex items-center justify-between p-4 bg-bg-elevated rounded-xl animate-pulse"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-bg-hover" />
              <div className="h-4 bg-bg-hover rounded w-24" />
            </div>
            <div className="h-8 bg-bg-hover rounded w-20" />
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

      <div className="space-y-3">
        {providers.map((provider) => (
          <div
            key={provider.id}
            className="flex items-center justify-between p-4 bg-bg-elevated rounded-xl"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-bg flex items-center justify-center">
                {getProviderIcon(provider.id)}
              </div>
              <div>
                <span className="font-medium">{provider.name}</span>
                {provider.linked && provider.email && (
                  <p className="text-xs text-text-muted">{provider.email}</p>
                )}
              </div>
            </div>

            {provider.linked ? (
              <button
                onClick={() => unlinkProvider(provider.id)}
                disabled={unlinkingProvider === provider.id}
                className="btn btn-secondary text-sm py-2 px-4"
              >
                {unlinkingProvider === provider.id ? "..." : "Délier"}
              </button>
            ) : (
              <button
                onClick={() => linkProvider(provider.id)}
                disabled={linkingProvider === provider.id}
                className="btn btn-primary text-sm py-2 px-4"
              >
                {linkingProvider === provider.id ? "..." : "Connecter"}
              </button>
            )}
          </div>
        ))}
      </div>

      <p className="text-xs text-text-muted mt-4">
        Liez vos comptes pour vous connecter plus rapidement. Vous pourrez
        toujours utiliser votre email et mot de passe.
      </p>
    </div>
  );
}
