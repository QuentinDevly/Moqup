import { loadStripe, Stripe } from "@stripe/stripe-js";

// =====================================================
// STRIPE CLIENT-SIDE LIBRARY
// =====================================================

let stripePromise: Promise<Stripe | null> | null = null;

// Get Stripe instance (singleton)
export function getStripe(): Promise<Stripe | null> {
  if (!stripePromise) {
    stripePromise = loadStripe(
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!
    );
  }
  return stripePromise;
}

// Redirect to checkout
export async function redirectToCheckout(sessionId: string): Promise<void> {
  const stripe = await getStripe();

  if (!stripe) {
    throw new Error("Stripe n'a pas pu etre charge");
  }

  // Use type assertion for newer Stripe API
  const stripeWithCheckout = stripe as unknown as { redirectToCheckout: (options: { sessionId: string }) => Promise<{ error?: { message: string } }> };
  const { error } = await stripeWithCheckout.redirectToCheckout({ sessionId });

  if (error) {
    throw new Error(error.message);
  }
}

// Create checkout session and redirect
export async function createCheckoutAndRedirect({
  workspaceId,
  plan,
  interval,
}: {
  workspaceId: string;
  plan: "pro" | "team";
  interval: "monthly" | "yearly";
}): Promise<void> {
  const response = await fetch("/api/stripe/checkout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      workspaceId,
      plan,
      interval,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Erreur lors de la creation de la session");
  }

  const { sessionId } = await response.json();
  await redirectToCheckout(sessionId);
}

// Open billing portal
export async function openBillingPortal(workspaceId: string): Promise<void> {
  const response = await fetch("/api/stripe/portal", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ workspaceId }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Erreur lors de l'ouverture du portail");
  }

  const { url } = await response.json();
  window.location.href = url;
}
