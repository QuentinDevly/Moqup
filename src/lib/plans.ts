// =====================================================
// PLAN DEFINITIONS & HELPERS
// Centralized plan configuration for the application
// =====================================================

import {
  PlanType,
  PLAN_LIMITS,
  PLAN_PRICING,
  PLAN_DETAILS,
  PlanLimits,
  PlanDetails,
} from "@/types/billing";

// Re-export types and constants for convenience
export {
  PLAN_LIMITS,
  PLAN_PRICING,
  PLAN_DETAILS,
  type PlanType,
  type PlanLimits,
  type PlanDetails,
};

// =====================================================
// PLAN HELPERS
// =====================================================

/**
 * Get limits for a specific plan
 */
export function getPlanLimits(plan: PlanType): PlanLimits {
  return PLAN_LIMITS[plan] || PLAN_LIMITS.free;
}

/**
 * Get plan details for display
 */
export function getPlanDetails(plan: PlanType): PlanDetails | undefined {
  return PLAN_DETAILS.find((p) => p.id === plan);
}

/**
 * Get plan name for display
 */
export function getPlanName(plan: PlanType): string {
  return getPlanDetails(plan)?.name || "Free";
}

/**
 * Get monthly price for a plan
 */
export function getMonthlyPrice(plan: PlanType): number {
  if (plan === "free") return 0;
  return PLAN_PRICING[plan]?.monthly || 0;
}

/**
 * Get yearly price for a plan
 */
export function getYearlyPrice(plan: PlanType): number {
  if (plan === "free") return 0;
  return PLAN_PRICING[plan]?.yearly || 0;
}

/**
 * Calculate yearly discount percentage
 */
export function getYearlyDiscount(plan: PlanType): number {
  if (plan === "free") return 0;
  const monthly = PLAN_PRICING[plan]?.monthly || 0;
  const yearly = PLAN_PRICING[plan]?.yearly || 0;
  if (monthly === 0) return 0;
  return Math.round((1 - yearly / (monthly * 12)) * 100);
}

/**
 * Check if a plan has a specific feature
 */
export function planHasFeature(
  plan: PlanType,
  feature: keyof PlanLimits
): boolean {
  const limits = getPlanLimits(plan);
  const value = limits[feature];

  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value === "number") {
    return value !== 0; // -1 means unlimited, > 0 means has limit
  }
  return false;
}

/**
 * Compare two plans and return upgrade options
 */
export function getUpgradeOptions(currentPlan: PlanType): PlanType[] {
  const planOrder: PlanType[] = ["free", "pro", "team"];
  const currentIndex = planOrder.indexOf(currentPlan);
  return planOrder.slice(currentIndex + 1);
}

/**
 * Check if user can downgrade from current plan to target
 */
export function canDowngrade(
  currentPlan: PlanType,
  targetPlan: PlanType
): boolean {
  const planOrder: PlanType[] = ["free", "pro", "team"];
  return planOrder.indexOf(targetPlan) < planOrder.indexOf(currentPlan);
}

/**
 * Check if user can upgrade from current plan to target
 */
export function canUpgrade(
  currentPlan: PlanType,
  targetPlan: PlanType
): boolean {
  const planOrder: PlanType[] = ["free", "pro", "team"];
  return planOrder.indexOf(targetPlan) > planOrder.indexOf(currentPlan);
}

// =====================================================
// LIMIT CHECK HELPERS
// =====================================================

/**
 * Check if a numeric limit is unlimited
 */
export function isUnlimited(limit: number): boolean {
  return limit < 0;
}

/**
 * Format a limit value for display
 */
export function formatLimit(limit: number, singular: string, plural: string): string {
  if (limit < 0) return "Illimite";
  if (limit === 1) return `1 ${singular}`;
  return `${limit} ${plural}`;
}

/**
 * Format projects limit
 */
export function formatProjectsLimit(limit: number): string {
  return formatLimit(limit, "projet", "projets");
}

/**
 * Format files limit
 */
export function formatFilesLimit(limit: number): string {
  return formatLimit(limit, "fichier", "fichiers");
}

/**
 * Format members limit
 */
export function formatMembersLimit(limit: number): string {
  return formatLimit(limit, "utilisateur", "utilisateurs");
}

// =====================================================
// FEATURE COMPARISON
// =====================================================

export interface FeatureComparison {
  name: string;
  description: string;
  free: string | boolean;
  pro: string | boolean;
  team: string | boolean;
}

/**
 * Get feature comparison table data
 */
export function getFeatureComparison(): FeatureComparison[] {
  return [
    {
      name: "Projets",
      description: "Nombre de projets que vous pouvez creer",
      free: "2",
      pro: "Illimite",
      team: "Illimite",
    },
    {
      name: "Fichiers par projet",
      description: "Nombre de fichiers par projet",
      free: "10",
      pro: "100",
      team: "Illimite",
    },
    {
      name: "Utilisateurs",
      description: "Membres de votre equipe",
      free: "1",
      pro: "3",
      team: "Illimite",
    },
    {
      name: "Stockage",
      description: "Espace de stockage total",
      free: "500 MB",
      pro: "10 GB",
      team: "Illimite",
    },
    {
      name: "Annotations",
      description: "Commentaires et annotations sur les fichiers",
      free: "Illimite",
      pro: "Illimite",
      team: "Illimite",
    },
    {
      name: "Custom branding",
      description: "Personnalisez l'apparence de vos portails clients",
      free: false,
      pro: true,
      team: true,
    },
    {
      name: "Domaine personnalise",
      description: "Utilisez votre propre domaine pour les liens de partage",
      free: false,
      pro: true,
      team: true,
    },
    {
      name: "Analytics avances",
      description: "Statistiques detaillees sur vos projets et clients",
      free: false,
      pro: true,
      team: true,
    },
    {
      name: "API access",
      description: "Integrez Moqup dans vos outils via notre API",
      free: false,
      pro: false,
      team: true,
    },
    {
      name: "Support prioritaire",
      description: "Support dedie avec temps de reponse garanti",
      free: false,
      pro: false,
      team: true,
    },
    {
      name: "Export PDF",
      description: "Exportez vos annotations en PDF",
      free: true,
      pro: true,
      team: true,
    },
    {
      name: "Integrations",
      description: "Slack, Figma, et autres integrations",
      free: false,
      pro: true,
      team: true,
    },
  ];
}

// =====================================================
// FAQ DATA
// =====================================================

export interface FAQItem {
  question: string;
  answer: string;
}

/**
 * Get FAQ items for pricing page
 */
export function getPricingFAQ(): FAQItem[] {
  return [
    {
      question: "Puis-je changer de plan a tout moment ?",
      answer:
        "Oui, vous pouvez passer a un plan superieur ou inferieur a tout moment. Les changements sont prorates, vous ne payez que la difference. Si vous passez a un plan inferieur, le changement prendra effet a la fin de votre periode de facturation actuelle.",
    },
    {
      question: "Comment fonctionne l'essai gratuit ?",
      answer:
        "Le plan Free est disponible indefiniment avec 2 projets et 10 fichiers par projet. Aucune carte bancaire n'est requise pour commencer. Vous pouvez upgrader vers Pro ou Team a tout moment.",
    },
    {
      question: "Que se passe-t-il si je depasse mes limites ?",
      answer:
        "Vous recevrez une notification et serez invite a passer a un plan superieur. Vos donnees restent accessibles, mais vous ne pourrez plus creer de nouveaux projets ou ajouter de fichiers jusqu'a ce que vous liberiez de l'espace ou upgradiez votre plan.",
    },
    {
      question: "Puis-je annuler mon abonnement ?",
      answer:
        "Oui, vous pouvez annuler a tout moment depuis votre espace de facturation. Vous conservez l'acces a toutes les fonctionnalites jusqu'a la fin de la periode payee, puis vous serez automatiquement passe au plan Free.",
    },
    {
      question: "Quels moyens de paiement acceptez-vous ?",
      answer:
        "Nous acceptons toutes les cartes bancaires (Visa, Mastercard, American Express) via notre partenaire Stripe, leader mondial du paiement en ligne securise.",
    },
    {
      question: "Mes donnees sont-elles securisees ?",
      answer:
        "Absolument. Vos fichiers sont stockes de maniere securisee avec chiffrement au repos et en transit. Nous ne partageons jamais vos donnees avec des tiers. Consultez notre politique de confidentialite pour plus de details.",
    },
    {
      question: "Y a-t-il des frais caches ?",
      answer:
        "Non, aucun frais cache. Le prix affiche est le prix final. Pour les abonnements annuels, vous beneficiez de 20% de reduction par rapport au tarif mensuel.",
    },
    {
      question: "Proposez-vous des tarifs pour les equipes plus grandes ?",
      answer:
        "Le plan Team est concu pour les equipes de toutes tailles avec utilisateurs illimites. Pour les grandes organisations avec des besoins specifiques (SSO, SLA, etc.), contactez-nous pour un devis personnalise.",
    },
  ];
}
