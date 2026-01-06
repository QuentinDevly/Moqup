import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import Stripe from "stripe";
import { stripe, constructWebhookEvent, getPlanFromPriceId } from "@/lib/stripe";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Lazy initialization of supabase admin client
let supabaseAdminInstance: SupabaseClient | null = null;

function getSupabaseAdmin(): SupabaseClient {
  if (!supabaseAdminInstance) {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Supabase credentials not configured");
    }
    supabaseAdminInstance = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );
  }
  return supabaseAdminInstance;
}

// Proxy for backward compatibility
const supabaseAdmin = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return Reflect.get(getSupabaseAdmin(), prop);
  }
});

export async function POST(request: NextRequest) {
  const body = await request.text();
  const headersList = await headers();
  const signature = headersList.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "Signature manquante" },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    event = constructWebhookEvent(body, signature);
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json(
      { error: "Signature invalide" },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
        break;
      }

      case "invoice.paid": {
        await handleInvoicePaid(event.data.object as Stripe.Invoice);
        break;
      }

      case "invoice.payment_failed": {
        await handleInvoicePaymentFailed(event.data.object as Stripe.Invoice);
        break;
      }

      case "customer.subscription.updated": {
        await handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
        break;
      }

      case "customer.subscription.deleted": {
        await handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook handler error:", error);
    return NextResponse.json(
      { error: "Erreur lors du traitement du webhook" },
      { status: 500 }
    );
  }
}

// Handle successful checkout
async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const workspaceId = session.metadata?.workspace_id;
  const customerId = session.customer as string;
  const subscriptionId = session.subscription as string;

  if (!workspaceId || !subscriptionId) {
    console.error("Missing workspace_id or subscription_id in checkout session");
    return;
  }

  // Get subscription details
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const priceId = subscription.items.data[0]?.price.id;
  const plan = getPlanFromPriceId(priceId);

  if (!plan) {
    console.error("Could not determine plan from price ID:", priceId);
    return;
  }

  // Update workspace with subscription info
  await supabaseAdmin
    .from("workspaces")
    .update({
      stripe_customer_id: customerId,
      stripe_subscription_id: subscriptionId,
      plan: plan,
      plan_expires_at: null, // Active subscription
    })
    .eq("id", workspaceId);

  console.log(`Workspace ${workspaceId} upgraded to ${plan}`);
}

// Handle paid invoice
async function handleInvoicePaid(invoice: Stripe.Invoice) {
  const customerId = invoice.customer as string;
  const subscriptionId = (invoice as unknown as { subscription?: string }).subscription as string;

  if (!subscriptionId) return;

  // Find workspace by customer ID
  const { data: workspace } = await supabaseAdmin
    .from("workspaces")
    .select("id")
    .eq("stripe_customer_id", customerId)
    .single();

  if (!workspace) {
    console.error("Workspace not found for customer:", customerId);
    return;
  }

  // Record billing history
  const invoiceData = invoice as unknown as { payment_intent?: string; invoice_pdf?: string };
  await supabaseAdmin.from("billing_history").insert({
    workspace_id: workspace.id,
    amount: invoice.amount_paid,
    currency: invoice.currency,
    status: "paid",
    stripe_invoice_id: invoice.id,
    stripe_payment_intent_id: invoiceData.payment_intent || null,
    description: invoice.lines.data[0]?.description || "Abonnement Moqup",
    invoice_pdf_url: invoiceData.invoice_pdf || null,
  });

  // Update subscription expiry (extend by period)
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);

  await supabaseAdmin
    .from("workspaces")
    .update({
      plan_expires_at: null, // Active subscription, no expiry
    })
    .eq("id", workspace.id);

  console.log(`Invoice paid for workspace ${workspace.id}`);
}

// Handle failed invoice payment
async function handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
  const customerId = invoice.customer as string;

  // Find workspace by customer ID
  const { data: workspace } = await supabaseAdmin
    .from("workspaces")
    .select("id")
    .eq("stripe_customer_id", customerId)
    .single();

  if (!workspace) {
    console.error("Workspace not found for customer:", customerId);
    return;
  }

  // Record failed payment in billing history
  const invoiceData = invoice as unknown as { payment_intent?: string };
  await supabaseAdmin.from("billing_history").insert({
    workspace_id: workspace.id,
    amount: invoice.amount_due,
    currency: invoice.currency,
    status: "failed",
    stripe_invoice_id: invoice.id,
    stripe_payment_intent_id: invoiceData.payment_intent || null,
    description: "Paiement echoue",
  });

  console.log(`Payment failed for workspace ${workspace.id}`);

  // TODO: Send email notification to user about failed payment
}

// Handle subscription update
async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  const workspaceId = subscription.metadata?.workspace_id;

  if (!workspaceId) {
    // Try to find by customer ID
    const { data: workspace } = await supabaseAdmin
      .from("workspaces")
      .select("id")
      .eq("stripe_subscription_id", subscription.id)
      .single();

    if (!workspace) {
      console.error("Workspace not found for subscription:", subscription.id);
      return;
    }

    await updateWorkspaceFromSubscription(workspace.id, subscription);
  } else {
    await updateWorkspaceFromSubscription(workspaceId, subscription);
  }
}

// Handle subscription deletion
async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const { data: workspace } = await supabaseAdmin
    .from("workspaces")
    .select("id")
    .eq("stripe_subscription_id", subscription.id)
    .single();

  if (!workspace) {
    console.error("Workspace not found for subscription:", subscription.id);
    return;
  }

  // Downgrade to free plan
  await supabaseAdmin
    .from("workspaces")
    .update({
      plan: "free",
      stripe_subscription_id: null,
      plan_expires_at: new Date().toISOString(),
    })
    .eq("id", workspace.id);

  console.log(`Workspace ${workspace.id} downgraded to free (subscription deleted)`);
}

// Helper to update workspace from subscription
async function updateWorkspaceFromSubscription(
  workspaceId: string,
  subscription: Stripe.Subscription
) {
  const priceId = subscription.items.data[0]?.price.id;
  const plan = getPlanFromPriceId(priceId);

  if (!plan) {
    console.error("Could not determine plan from price ID:", priceId);
    return;
  }

  const updates: Record<string, unknown> = {
    plan,
    stripe_subscription_id: subscription.id,
  };

  // Handle cancellation at period end
  const subData = subscription as unknown as { current_period_end?: number };
  if (subscription.cancel_at_period_end && subData.current_period_end) {
    updates.plan_expires_at = new Date(subData.current_period_end * 1000).toISOString();
  } else {
    updates.plan_expires_at = null;
  }

  // Handle immediate cancellation or unpaid status
  if (subscription.status === "canceled" || subscription.status === "unpaid") {
    updates.plan = "free";
    updates.plan_expires_at = new Date().toISOString();
  }

  await supabaseAdmin.from("workspaces").update(updates).eq("id", workspaceId);

  console.log(`Workspace ${workspaceId} updated: plan=${plan}, status=${subscription.status}`);
}
