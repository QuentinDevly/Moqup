import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  stripe,
  getOrCreateCustomer,
  createCheckoutSession,
  STRIPE_PRICE_IDS,
} from "@/lib/stripe";
import { PlanType } from "@/types/billing";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Non authentifie" },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { workspaceId, plan, interval } = body as {
      workspaceId: string;
      plan: "pro" | "team";
      interval: "monthly" | "yearly";
    };

    // Validate inputs
    if (!workspaceId || !plan || !interval) {
      return NextResponse.json(
        { error: "Parametres manquants" },
        { status: 400 }
      );
    }

    if (!["pro", "team"].includes(plan)) {
      return NextResponse.json(
        { error: "Plan invalide" },
        { status: 400 }
      );
    }

    if (!["monthly", "yearly"].includes(interval)) {
      return NextResponse.json(
        { error: "Intervalle invalide" },
        { status: 400 }
      );
    }

    // Get workspace and verify ownership
    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("*")
      .eq("id", workspaceId)
      .eq("user_id", user.id)
      .single();

    if (workspaceError || !workspace) {
      return NextResponse.json(
        { error: "Workspace non trouve ou acces refuse" },
        { status: 404 }
      );
    }

    // Get price ID
    const priceId = STRIPE_PRICE_IDS[plan][interval];

    if (!priceId) {
      return NextResponse.json(
        { error: "Prix non configure pour ce plan" },
        { status: 500 }
      );
    }

    // Get or create Stripe customer
    let customerId = workspace.stripe_customer_id;

    if (!customerId) {
      customerId = await getOrCreateCustomer(
        workspaceId,
        user.email!,
        workspace.name
      );

      // Save customer ID to workspace
      await supabase
        .from("workspaces")
        .update({ stripe_customer_id: customerId })
        .eq("id", workspaceId);
    }

    // Create checkout session
    const origin = request.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL;

    const session = await createCheckoutSession({
      workspaceId,
      customerId,
      priceId,
      successUrl: `${origin}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${origin}/billing/cancel`,
    });

    return NextResponse.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la creation de la session de paiement" },
      { status: 500 }
    );
  }
}
