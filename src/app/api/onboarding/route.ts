import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import type { OnboardingStep } from "@/types/database";

// GET - Fetch current user's onboarding progress
export async function GET() {
  try {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const { data: onboarding, error } = await supabase
      .from("user_onboarding")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (error && error.code !== "PGRST116") {
      throw error;
    }

    // Create default onboarding if not exists
    if (!onboarding) {
      const { data: newOnboarding, error: createError } = await supabase
        .from("user_onboarding")
        .insert({
          user_id: user.id,
          steps_completed: [],
          tour_completed: false,
          welcome_modal_seen: false,
        })
        .select()
        .single();

      if (createError) throw createError;

      return NextResponse.json({
        stepsCompleted: [],
        tourCompleted: false,
        welcomeModalSeen: false,
        totalSteps: 5,
        completedCount: 0,
        isComplete: false,
      });
    }

    const stepsCompleted = (onboarding.steps_completed || []) as OnboardingStep[];
    const completedCount = stepsCompleted.length;

    return NextResponse.json({
      stepsCompleted,
      tourCompleted: onboarding.tour_completed,
      welcomeModalSeen: onboarding.welcome_modal_seen,
      totalSteps: 5,
      completedCount,
      isComplete: completedCount === 5,
    });
  } catch (error: any) {
    console.error("Onboarding fetch error:", error);
    return NextResponse.json(
      { error: error.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}

// PATCH - Update onboarding progress
export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const body = await request.json();
    const { completeStep, dismissWelcome, completeTour, reset } = body;

    // Get current onboarding state
    const { data: current } = await supabase
      .from("user_onboarding")
      .select("*")
      .eq("user_id", user.id)
      .single();

    const updates: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    // Add step to completed
    if (completeStep) {
      const currentSteps = (current?.steps_completed || []) as OnboardingStep[];
      if (!currentSteps.includes(completeStep)) {
        updates.steps_completed = [...currentSteps, completeStep];
      }
    }

    // Dismiss welcome modal
    if (dismissWelcome) {
      updates.welcome_modal_seen = true;
    }

    // Complete tour
    if (completeTour) {
      updates.tour_completed = true;
    }

    // Reset onboarding
    if (reset) {
      updates.steps_completed = [];
      updates.tour_completed = false;
      updates.welcome_modal_seen = false;
    }

    const { error } = await supabase
      .from("user_onboarding")
      .update(updates)
      .eq("user_id", user.id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Onboarding update error:", error);
    return NextResponse.json(
      { error: error.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}
