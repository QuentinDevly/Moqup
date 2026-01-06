"use client";

import { useState } from "react";
import Link from "next/link";
import { PlanType } from "@/types/billing";
import { createCheckoutAndRedirect } from "@/lib/stripe-client";

type LimitType = "projects" | "files" | "storage" | "members" | "feature";

interface UpgradePromptProps {
  workspaceId: string;
  currentPlan: PlanType;
  limitType: LimitType;
  onClose?: () => void;
  variant?: "modal" | "banner" | "inline";
}

const LIMIT_MESSAGES: Record<LimitType, { title: string; description: string }> = {
  projects: {
    title: "Limite de projets atteinte",
    description:
      "Tu as atteint le nombre maximum de projets pour ton plan actuel. Passe au plan superieur pour creer plus de projets.",
  },
  files: {
    title: "Limite de fichiers atteinte",
    description:
      "Tu as atteint le nombre maximum de fichiers par projet. Passe au plan superieur pour ajouter plus de fichiers.",
  },
  storage: {
    title: "Espace de stockage insuffisant",
    description:
      "Tu as atteint ta limite de stockage. Passe au plan superieur pour obtenir plus d'espace.",
  },
  members: {
    title: "Limite d'utilisateurs atteinte",
    description:
      "Tu as atteint le nombre maximum de membres pour ton plan. Passe au plan superieur pour ajouter plus de collaborateurs.",
  },
  feature: {
    title: "Fonctionnalite premium",
    description:
      "Cette fonctionnalite est reservee aux plans payants. Passe au plan superieur pour y acceder.",
  },
};

const UPGRADE_OPTIONS: Record<
  PlanType,
  { targetPlan: "pro" | "team"; label: string; price: string }[]
> = {
  free: [
    { targetPlan: "pro", label: "Pro", price: "12€/mois" },
    { targetPlan: "team", label: "Team", price: "29€/mois" },
  ],
  pro: [{ targetPlan: "team", label: "Team", price: "29€/mois" }],
  team: [],
};

export default function UpgradePrompt({
  workspaceId,
  currentPlan,
  limitType,
  onClose,
  variant = "modal",
}: UpgradePromptProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const message = LIMIT_MESSAGES[limitType];
  const options = UPGRADE_OPTIONS[currentPlan];

  const handleUpgrade = async (targetPlan: "pro" | "team") => {
    setLoading(targetPlan);
    try {
      await createCheckoutAndRedirect({
        workspaceId,
        plan: targetPlan,
        interval: "monthly",
      });
    } catch (error) {
      console.error("Upgrade error:", error);
      alert("Erreur lors de la mise a niveau. Veuillez reessayer.");
    } finally {
      setLoading(null);
    }
  };

  if (variant === "banner") {
    return (
      <div className="bg-orange-subtle border border-orange/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1">
          <p className="font-medium text-sm">{message.title}</p>
          <p className="text-sm text-text-secondary mt-1">{message.description}</p>
        </div>
        <div className="flex items-center gap-2">
          {options.map((option) => (
            <button
              key={option.targetPlan}
              onClick={() => handleUpgrade(option.targetPlan)}
              disabled={loading === option.targetPlan}
              className="btn btn-primary text-sm py-2 px-4"
            >
              {loading === option.targetPlan ? "..." : `${option.label}`}
            </button>
          ))}
          {onClose && (
            <button
              onClick={onClose}
              className="btn btn-ghost text-sm py-2 px-3"
            >
              Plus tard
            </button>
          )}
        </div>
      </div>
    );
  }

  if (variant === "inline") {
    return (
      <div className="text-center py-8">
        <div className="w-16 h-16 rounded-2xl bg-orange-muted flex items-center justify-center mx-auto mb-4 shadow-[0_4px_20px_rgba(255,102,0,0.15)]">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path
              d="M14 4L17.5 11.5L26 12.5L20 18L21.5 26L14 22L6.5 26L8 18L2 12.5L10.5 11.5L14 4Z"
              stroke="var(--orange)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h3 className="text-title mb-2">{message.title}</h3>
        <p className="text-body text-text-secondary mb-6 max-w-sm mx-auto">
          {message.description}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          {options.map((option) => (
            <button
              key={option.targetPlan}
              onClick={() => handleUpgrade(option.targetPlan)}
              disabled={loading === option.targetPlan}
              className="btn btn-primary"
            >
              {loading === option.targetPlan
                ? "Chargement..."
                : `Passer a ${option.label} - ${option.price}`}
            </button>
          ))}
          <Link href="/pricing" className="btn btn-ghost">
            Voir tous les plans
          </Link>
        </div>
      </div>
    );
  }

  // Modal variant (default)
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-md bg-bg-card rounded-2xl border border-border shadow-2xl overflow-hidden">
        {/* Glow effect */}
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-64 bg-orange/20 rounded-full blur-[80px] pointer-events-none" />

        <div className="relative p-6 sm:p-8">
          {/* Close button */}
          {onClose && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-lg hover:bg-bg-elevated transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path
                  d="M5 5l10 10M5 15L15 5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}

          {/* Icon */}
          <div className="w-16 h-16 rounded-2xl bg-orange-muted flex items-center justify-center mx-auto mb-6 shadow-[0_8px_30px_rgba(255,102,0,0.2)]">
            {limitType === "projects" ? (
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <rect
                  x="3"
                  y="5"
                  width="22"
                  height="18"
                  rx="2"
                  stroke="var(--orange)"
                  strokeWidth="2"
                />
                <path d="M3 10h22" stroke="var(--orange)" strokeWidth="2" />
                <path
                  d="M14 14v6M11 17h6"
                  stroke="var(--orange)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ) : limitType === "files" ? (
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <path
                  d="M16 4H8a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V10l-6-6z"
                  stroke="var(--orange)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M16 4v6h6"
                  stroke="var(--orange)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M14 14v6M11 17h6"
                  stroke="var(--orange)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ) : limitType === "storage" ? (
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <path
                  d="M4 8a4 4 0 014-4h12a4 4 0 014 4v12a4 4 0 01-4 4H8a4 4 0 01-4-4V8z"
                  stroke="var(--orange)"
                  strokeWidth="2"
                />
                <path
                  d="M4 14h20"
                  stroke="var(--orange)"
                  strokeWidth="2"
                />
                <circle cx="8" cy="9" r="1.5" fill="var(--orange)" />
                <circle cx="8" cy="19" r="1.5" fill="var(--orange)" />
              </svg>
            ) : limitType === "members" ? (
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <circle cx="10" cy="8" r="4" stroke="var(--orange)" strokeWidth="2" />
                <path
                  d="M2 22c0-4 4-6 8-6s8 2 8 6"
                  stroke="var(--orange)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="20" cy="10" r="3" stroke="var(--orange)" strokeWidth="2" />
                <path
                  d="M22 22c2-1 4-2 4-4"
                  stroke="var(--orange)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <path
                  d="M14 4L17.5 11.5L26 12.5L20 18L21.5 26L14 22L6.5 26L8 18L2 12.5L10.5 11.5L14 4Z"
                  stroke="var(--orange)"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </div>

          {/* Content */}
          <div className="text-center mb-8">
            <h2 className="text-title mb-3">{message.title}</h2>
            <p className="text-body text-text-secondary">{message.description}</p>
          </div>

          {/* Upgrade buttons */}
          <div className="space-y-3">
            {options.map((option, idx) => (
              <button
                key={option.targetPlan}
                onClick={() => handleUpgrade(option.targetPlan)}
                disabled={loading === option.targetPlan}
                className={`w-full py-4 font-semibold ${
                  idx === 0 ? "btn btn-primary" : "btn btn-secondary"
                }`}
              >
                {loading === option.targetPlan ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Chargement...
                  </span>
                ) : (
                  `Passer a ${option.label} - ${option.price}`
                )}
              </button>
            ))}
          </div>

          {/* Footer */}
          <div className="mt-6 text-center">
            <Link
              href="/pricing"
              className="text-sm text-orange hover:underline"
            >
              Comparer tous les plans
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// Export a hook for easy usage
export function useUpgradePrompt() {
  const [showPrompt, setShowPrompt] = useState(false);
  const [promptConfig, setPromptConfig] = useState<{
    workspaceId: string;
    currentPlan: PlanType;
    limitType: LimitType;
  } | null>(null);

  const openPrompt = (config: {
    workspaceId: string;
    currentPlan: PlanType;
    limitType: LimitType;
  }) => {
    setPromptConfig(config);
    setShowPrompt(true);
  };

  const closePrompt = () => {
    setShowPrompt(false);
    setPromptConfig(null);
  };

  const PromptComponent = showPrompt && promptConfig ? (
    <UpgradePrompt
      workspaceId={promptConfig.workspaceId}
      currentPlan={promptConfig.currentPlan}
      limitType={promptConfig.limitType}
      onClose={closePrompt}
      variant="modal"
    />
  ) : null;

  return { openPrompt, closePrompt, PromptComponent };
}
