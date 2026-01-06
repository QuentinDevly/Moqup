"use client";

import Link from "next/link";

type EmptyStateVariant =
  | "projects"
  | "files"
  | "annotations"
  | "clients"
  | "team"
  | "notifications"
  | "activity";

interface EmptyStateProps {
  variant: EmptyStateVariant;
  title?: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  showIllustration?: boolean;
}

interface VariantConfig {
  title: string;
  description: string;
  actionLabel: string;
  actionHref?: string;
  illustration: React.ReactNode;
}

const VARIANT_CONFIG: Record<EmptyStateVariant, VariantConfig> = {
  projects: {
    title: "Aucun projet",
    description: "Cree ton premier projet pour commencer a recevoir des retours clients.",
    actionLabel: "Creer un projet",
    actionHref: "/projects/new",
    illustration: (
      <svg width="120" height="100" viewBox="0 0 120 100" fill="none">
        <rect x="20" y="25" width="80" height="55" rx="4" stroke="var(--orange)" strokeWidth="2" strokeDasharray="6 4"/>
        <path d="M20 35h80" stroke="var(--orange)" strokeWidth="2" strokeDasharray="6 4"/>
        <rect x="35" y="45" width="50" height="25" rx="2" fill="var(--orange)" fillOpacity="0.1"/>
        <path d="M60 55v8M56 59h8" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round"/>
        <circle cx="90" cy="20" r="12" fill="var(--orange)" fillOpacity="0.2"/>
        <path d="M90 14v12M84 20h12" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round"/>
      </svg>
    ),
  },
  files: {
    title: "Aucun fichier",
    description: "Uploade tes maquettes, videos ou PDFs pour recevoir des annotations.",
    actionLabel: "Uploader un fichier",
    illustration: (
      <svg width="120" height="100" viewBox="0 0 120 100" fill="none">
        <rect x="30" y="30" width="60" height="50" rx="4" stroke="var(--orange)" strokeWidth="2" strokeDasharray="6 4"/>
        <path d="M60 45v20M60 45l8 8M60 45l-8 8" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M42 70h36" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 4"/>
        <circle cx="85" cy="25" r="10" fill="var(--orange)" fillOpacity="0.2"/>
        <path d="M85 20v10M80 25h10" stroke="var(--orange)" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
  },
  annotations: {
    title: "Aucune annotation",
    description: "Clique n'importe ou sur le fichier pour ajouter ta premiere annotation.",
    actionLabel: "Ajouter une annotation",
    illustration: (
      <svg width="120" height="100" viewBox="0 0 120 100" fill="none">
        <rect x="25" y="20" width="70" height="55" rx="4" stroke="var(--border)" strokeWidth="2"/>
        <circle cx="75" cy="45" r="15" stroke="var(--orange)" strokeWidth="2" strokeDasharray="6 4"/>
        <circle cx="75" cy="45" r="5" fill="var(--orange)" fillOpacity="0.3"/>
        <path d="M90 60l15 15" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round"/>
        <rect x="30" y="55" width="30" height="4" rx="2" fill="var(--border)"/>
        <rect x="30" y="63" width="20" height="4" rx="2" fill="var(--border)"/>
      </svg>
    ),
  },
  clients: {
    title: "Aucun client",
    description: "Ajoute tes clients pour mieux organiser tes projets.",
    actionLabel: "Ajouter un client",
    actionHref: "/clients/new",
    illustration: (
      <svg width="120" height="100" viewBox="0 0 120 100" fill="none">
        <circle cx="60" cy="35" r="15" stroke="var(--orange)" strokeWidth="2" strokeDasharray="6 4"/>
        <path d="M35 75c0-13.8 11.2-25 25-25s25 11.2 25 25" stroke="var(--orange)" strokeWidth="2" strokeDasharray="6 4" strokeLinecap="round"/>
        <circle cx="90" cy="30" r="10" fill="var(--orange)" fillOpacity="0.2"/>
        <path d="M90 25v10M85 30h10" stroke="var(--orange)" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
  },
  team: {
    title: "Travaille en equipe",
    description: "Invite des collaborateurs pour travailler ensemble sur vos projets.",
    actionLabel: "Inviter un membre",
    actionHref: "/team",
    illustration: (
      <svg width="120" height="100" viewBox="0 0 120 100" fill="none">
        <circle cx="45" cy="35" r="12" stroke="var(--border)" strokeWidth="2"/>
        <path d="M25 70c0-11 9-20 20-20s20 9 20 20" stroke="var(--border)" strokeWidth="2" strokeLinecap="round"/>
        <circle cx="75" cy="35" r="12" stroke="var(--orange)" strokeWidth="2" strokeDasharray="6 4"/>
        <path d="M55 70c0-11 9-20 20-20s20 9 20 20" stroke="var(--orange)" strokeWidth="2" strokeDasharray="6 4" strokeLinecap="round"/>
        <circle cx="100" cy="25" r="8" fill="var(--orange)" fillOpacity="0.2"/>
        <path d="M100 21v8M96 25h8" stroke="var(--orange)" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
  },
  notifications: {
    title: "Aucune notification",
    description: "Tu n'as aucune notification pour le moment. Reviens plus tard!",
    actionLabel: "Retour au dashboard",
    actionHref: "/dashboard",
    illustration: (
      <svg width="120" height="100" viewBox="0 0 120 100" fill="none">
        <path d="M60 20v10" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round"/>
        <path d="M42 35c0-10 8-18 18-18s18 8 18 18v20c0 3 2 5 5 5H37c3 0 5-2 5-5V35z" stroke="var(--orange)" strokeWidth="2" strokeDasharray="6 4"/>
        <path d="M52 65c0 4.4 3.6 8 8 8s8-3.6 8-8" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round"/>
        <circle cx="75" cy="35" r="8" fill="var(--border)"/>
        <path d="M73 35l2 2 4-4" stroke="var(--bg)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  activity: {
    title: "Aucune activite",
    description: "L'activite de tes projets s'affichera ici.",
    actionLabel: "Creer un projet",
    actionHref: "/projects/new",
    illustration: (
      <svg width="120" height="100" viewBox="0 0 120 100" fill="none">
        <circle cx="30" cy="30" r="8" stroke="var(--border)" strokeWidth="2"/>
        <rect x="45" y="25" width="50" height="4" rx="2" fill="var(--border)"/>
        <rect x="45" y="32" width="30" height="3" rx="1.5" fill="var(--border)" fillOpacity="0.5"/>
        <circle cx="30" cy="55" r="8" stroke="var(--orange)" strokeWidth="2" strokeDasharray="4 4"/>
        <rect x="45" y="50" width="50" height="4" rx="2" fill="var(--orange)" fillOpacity="0.3"/>
        <rect x="45" y="57" width="30" height="3" rx="1.5" fill="var(--orange)" fillOpacity="0.2"/>
        <circle cx="30" cy="80" r="8" stroke="var(--border)" strokeWidth="2" strokeDasharray="4 4"/>
        <rect x="45" y="75" width="50" height="4" rx="2" fill="var(--border)" fillOpacity="0.3"/>
        <rect x="45" y="82" width="30" height="3" rx="1.5" fill="var(--border)" fillOpacity="0.2"/>
      </svg>
    ),
  },
};

export default function EmptyState({
  variant,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  showIllustration = true,
}: EmptyStateProps) {
  const config = VARIANT_CONFIG[variant];

  const displayTitle = title || config.title;
  const displayDescription = description || config.description;
  const displayActionLabel = actionLabel || config.actionLabel;
  const displayActionHref = actionHref || config.actionHref;

  const ActionButton = () => (
    <button className="btn btn-primary">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="mr-1.5">
        <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      </svg>
      {displayActionLabel}
    </button>
  );

  return (
    <div className="card p-12 sm:p-16 text-center relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-orange/10 rounded-full blur-[80px] pointer-events-none" />

      <div className="relative">
        {/* Illustration */}
        {showIllustration && (
          <div className="mb-8 flex justify-center">
            <div className="w-32 h-28 flex items-center justify-center">
              {config.illustration}
            </div>
          </div>
        )}

        {/* Title */}
        <h3 className="text-title mb-2">{displayTitle}</h3>

        {/* Description */}
        <p className="text-text-secondary max-w-sm mx-auto mb-8">
          {displayDescription}
        </p>

        {/* Action */}
        {(displayActionHref || onAction) && (
          displayActionHref ? (
            <Link href={displayActionHref}>
              <ActionButton />
            </Link>
          ) : (
            <div onClick={onAction}>
              <ActionButton />
            </div>
          )
        )}
      </div>
    </div>
  );
}
