// =====================================================
// BILLING TYPES
// Types for Stripe integration and subscription management
// =====================================================

// Plan types
export type PlanType = "free" | "pro" | "team";

export interface PlanLimits {
  maxProjects: number; // -1 = unlimited
  maxFilesPerProject: number; // -1 = unlimited
  maxStorageBytes: number;
  maxMembers: number;
  hasBranding: boolean;
  hasCustomDomain: boolean;
  hasAdvancedAnalytics: boolean;
  hasApiAccess: boolean;
  hasPrioritySupport: boolean;
}

export const PLAN_LIMITS: Record<PlanType, PlanLimits> = {
  free: {
    maxProjects: 2,
    maxFilesPerProject: 10,
    maxStorageBytes: 500 * 1024 * 1024, // 500MB
    maxMembers: 1,
    hasBranding: true,
    hasCustomDomain: false,
    hasAdvancedAnalytics: false,
    hasApiAccess: false,
    hasPrioritySupport: false,
  },
  pro: {
    maxProjects: -1, // unlimited
    maxFilesPerProject: 100,
    maxStorageBytes: 10 * 1024 * 1024 * 1024, // 10GB
    maxMembers: 3,
    hasBranding: false,
    hasCustomDomain: true,
    hasAdvancedAnalytics: true,
    hasApiAccess: false,
    hasPrioritySupport: false,
  },
  team: {
    maxProjects: -1, // unlimited
    maxFilesPerProject: -1, // unlimited
    maxStorageBytes: -1, // unlimited (fair use)
    maxMembers: -1, // unlimited
    hasBranding: false,
    hasCustomDomain: true,
    hasAdvancedAnalytics: true,
    hasApiAccess: true,
    hasPrioritySupport: true,
  },
};

// Plan pricing (in euros)
export const PLAN_PRICING = {
  pro: {
    monthly: 12,
    yearly: 115, // ~20% discount (12 * 12 * 0.8 = 115.2)
  },
  team: {
    monthly: 29,
    yearly: 278, // ~20% discount (29 * 12 * 0.8 = 278.4)
  },
};

// Billing interval
export type BillingInterval = "monthly" | "yearly";

// Billing status type
export type BillingStatus = "pending" | "paid" | "failed" | "refunded";

// Billing history record
export interface BillingHistoryRecord {
  id: string;
  workspace_id: string;
  amount: number; // in cents
  currency: string;
  status: BillingStatus;
  stripe_invoice_id: string | null;
  stripe_payment_intent_id: string | null;
  description: string | null;
  invoice_pdf_url: string | null;
  created_at: string;
}

// Workspace with billing info
export interface WorkspaceWithBilling {
  id: string;
  user_id: string;
  name: string;
  plan: PlanType;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  plan_expires_at: string | null;
  storage_used_bytes: number;
}

// Subscription status from Stripe
export type SubscriptionStatus =
  | "active"
  | "past_due"
  | "canceled"
  | "incomplete"
  | "incomplete_expired"
  | "trialing"
  | "unpaid";

// Usage stats for billing page
export interface UsageStats {
  projectsUsed: number;
  projectsLimit: number; // -1 = unlimited
  storageUsed: number; // in bytes
  storageLimit: number; // in bytes
  membersUsed: number;
  membersLimit: number;
}

// Plan feature for display
export interface PlanFeature {
  name: string;
  included: boolean;
  value?: string;
}

// Plan details for pricing page
export interface PlanDetails {
  id: PlanType;
  name: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number;
  features: PlanFeature[];
  popular?: boolean;
}

// All plans for pricing page
export const PLAN_DETAILS: PlanDetails[] = [
  {
    id: "free",
    name: "Free",
    description: "Pour demarrer et tester",
    monthlyPrice: 0,
    yearlyPrice: 0,
    features: [
      { name: "2 projets", included: true },
      { name: "10 fichiers par projet", included: true },
      { name: "1 utilisateur", included: true },
      { name: "Annotations illimitees", included: true },
      { name: "Branding Moqup", included: true, value: "Powered by Moqup" },
      { name: "Custom branding", included: false },
      { name: "Analytics avances", included: false },
      { name: "API access", included: false },
      { name: "Support prioritaire", included: false },
    ],
  },
  {
    id: "pro",
    name: "Pro",
    description: "Pour les freelances serieux",
    monthlyPrice: 12,
    yearlyPrice: 115,
    features: [
      { name: "Projets illimites", included: true },
      { name: "100 fichiers par projet", included: true },
      { name: "3 utilisateurs", included: true },
      { name: "10 GB de stockage", included: true },
      { name: "Custom branding", included: true },
      { name: "Analytics avances", included: true },
      { name: "Domaine personnalise", included: true },
      { name: "API access", included: false },
      { name: "Support prioritaire", included: false },
    ],
    popular: true,
  },
  {
    id: "team",
    name: "Team",
    description: "Pour les equipes et agences",
    monthlyPrice: 29,
    yearlyPrice: 278,
    features: [
      { name: "Tout illimite", included: true },
      { name: "Utilisateurs illimites", included: true },
      { name: "Fichiers illimites", included: true },
      { name: "Stockage illimite", included: true },
      { name: "Custom branding", included: true },
      { name: "Analytics avances", included: true },
      { name: "Domaine personnalise", included: true },
      { name: "API access", included: true },
      { name: "Support prioritaire", included: true },
    ],
  },
];

// Helper to format storage size
export function formatStorageSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

// Helper to calculate storage percentage
export function calculateStoragePercentage(used: number, limit: number): number {
  if (limit <= 0) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

// Helper to check if approaching limit
export function isApproachingLimit(used: number, limit: number, threshold = 0.8): boolean {
  if (limit < 0) return false; // Unlimited
  return used >= limit * threshold;
}

// Helper to check if at limit
export function isAtLimit(used: number, limit: number): boolean {
  if (limit < 0) return false; // Unlimited
  return used >= limit;
}
