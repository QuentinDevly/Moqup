import Stripe from "stripe";
import { PlanType } from "@/types/billing";

// =====================================================
// STRIPE SERVER-SIDE LIBRARY
// =====================================================

// Initialize Stripe lazily to avoid build errors when API key is not set
let stripeInstance: Stripe | null = null;

function getStripe(): Stripe {
  if (!stripeInstance) {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error("STRIPE_SECRET_KEY is not configured");
    }
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-12-15.clover",
      typescript: true,
    });
  }
  return stripeInstance;
}

// Export stripe for backward compatibility (lazy getter)
export const stripe = new Proxy({} as Stripe, {
  get(_target, prop) {
    return Reflect.get(getStripe(), prop);
  }
});

// Price IDs mapping (set these after creating products in Stripe Dashboard)
export const STRIPE_PRICE_IDS: Record<
  Exclude<PlanType, "free">,
  { monthly: string; yearly: string }
> = {
  pro: {
    monthly: process.env.STRIPE_PRO_MONTHLY_PRICE_ID || "",
    yearly: process.env.STRIPE_PRO_YEARLY_PRICE_ID || "",
  },
  team: {
    monthly: process.env.STRIPE_TEAM_MONTHLY_PRICE_ID || "",
    yearly: process.env.STRIPE_TEAM_YEARLY_PRICE_ID || "",
  },
};

// Map price ID to plan
export function getPlanFromPriceId(priceId: string): PlanType | null {
  for (const [plan, prices] of Object.entries(STRIPE_PRICE_IDS)) {
    if (prices.monthly === priceId || prices.yearly === priceId) {
      return plan as PlanType;
    }
  }
  return null;
}

// Get or create a Stripe customer for a workspace
export async function getOrCreateCustomer(
  workspaceId: string,
  email: string,
  name?: string
): Promise<string> {
  // First, search for existing customer with this workspace ID in metadata
  const existingCustomers = await stripe.customers.search({
    query: `metadata['workspace_id']:'${workspaceId}'`,
  });

  if (existingCustomers.data.length > 0) {
    return existingCustomers.data[0].id;
  }

  // Create new customer
  const customer = await stripe.customers.create({
    email,
    name: name || undefined,
    metadata: {
      workspace_id: workspaceId,
    },
  });

  return customer.id;
}

// Create a checkout session for subscription
export async function createCheckoutSession({
  workspaceId,
  customerId,
  priceId,
  successUrl,
  cancelUrl,
}: {
  workspaceId: string;
  customerId: string;
  priceId: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<Stripe.Checkout.Session> {
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      workspace_id: workspaceId,
    },
    subscription_data: {
      metadata: {
        workspace_id: workspaceId,
      },
    },
    allow_promotion_codes: true,
    billing_address_collection: "required",
    tax_id_collection: {
      enabled: true,
    },
  });

  return session;
}

// Create a billing portal session
export async function createPortalSession({
  customerId,
  returnUrl,
}: {
  customerId: string;
  returnUrl: string;
}): Promise<Stripe.BillingPortal.Session> {
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  });

  return session;
}

// Get subscription details
export async function getSubscription(
  subscriptionId: string
): Promise<Stripe.Subscription | null> {
  try {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    return subscription;
  } catch {
    return null;
  }
}

// Cancel subscription
export async function cancelSubscription(
  subscriptionId: string,
  immediately = false
): Promise<Stripe.Subscription> {
  if (immediately) {
    return await stripe.subscriptions.cancel(subscriptionId);
  }

  // Cancel at period end (user keeps access until subscription ends)
  return await stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: true,
  });
}

// Resume a canceled subscription (if not yet ended)
export async function resumeSubscription(
  subscriptionId: string
): Promise<Stripe.Subscription> {
  return await stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: false,
  });
}

// Change subscription plan
export async function changeSubscriptionPlan(
  subscriptionId: string,
  newPriceId: string
): Promise<Stripe.Subscription> {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);

  return await stripe.subscriptions.update(subscriptionId, {
    items: [
      {
        id: subscription.items.data[0].id,
        price: newPriceId,
      },
    ],
    proration_behavior: "create_prorations",
  });
}

// Get invoices for a customer
export async function getInvoices(
  customerId: string,
  limit = 10
): Promise<Stripe.Invoice[]> {
  const invoices = await stripe.invoices.list({
    customer: customerId,
    limit,
  });

  return invoices.data;
}

// Get upcoming invoice (for preview)
export async function getUpcomingInvoice(
  customerId: string,
  subscriptionId?: string
): Promise<Stripe.UpcomingInvoice | null> {
  try {
    // Use type assertion for newer Stripe API
    const invoicesResource = stripe.invoices as unknown as { retrieveUpcoming: (params: { customer: string; subscription?: string }) => Promise<Stripe.UpcomingInvoice> };
    const invoice = await invoicesResource.retrieveUpcoming({
      customer: customerId,
      subscription: subscriptionId,
    });
    return invoice;
  } catch {
    return null;
  }
}

// Construct webhook event
export function constructWebhookEvent(
  payload: string | Buffer,
  signature: string
): Stripe.Event {
  return stripe.webhooks.constructEvent(
    payload,
    signature,
    process.env.STRIPE_WEBHOOK_SECRET!
  );
}

// Format amount for display (cents to euros)
export function formatAmount(amountInCents: number, currency = "eur"): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amountInCents / 100);
}

// Get subscription status display text
export function getSubscriptionStatusText(status: Stripe.Subscription.Status): string {
  const statusMap: Record<Stripe.Subscription.Status, string> = {
    active: "Actif",
    past_due: "Paiement en retard",
    canceled: "Annule",
    incomplete: "Incomplet",
    incomplete_expired: "Expire",
    trialing: "Essai",
    unpaid: "Impaye",
    paused: "En pause",
  };

  return statusMap[status] || status;
}

// Check if subscription is active
export function isSubscriptionActive(subscription: Stripe.Subscription): boolean {
  return subscription.status === "active" || subscription.status === "trialing";
}
