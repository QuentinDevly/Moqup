import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/workflows/[id]/steps - Add a step to a workflow
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: workflowId } = await context.params;
    const supabase = await createClient();

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const body = await request.json();
    const {
      name,
      description,
      color,
      icon,
      position,
      transition_rule,
      deadline_hours,
      notify_assignees,
      send_email,
      is_final,
      assignees,
    } = body;

    if (!name) {
      return NextResponse.json(
        { error: "name est requis" },
        { status: 400 }
      );
    }

    // Get current max position if not provided
    let stepPosition = position;
    if (stepPosition === undefined) {
      const { data: steps } = await supabase
        .from("workflow_steps")
        .select("position")
        .eq("workflow_id", workflowId)
        .order("position", { ascending: false })
        .limit(1);

      stepPosition = steps && steps.length > 0 ? steps[0].position + 1 : 0;
    }

    // Create the step
    const { data: step, error } = await supabase
      .from("workflow_steps")
      .insert({
        workflow_id: workflowId,
        name,
        description,
        color: color || "#6366f1",
        icon: icon || "circle",
        position: stepPosition,
        transition_rule: transition_rule || "one_approve",
        deadline_hours,
        notify_assignees: notify_assignees ?? true,
        send_email: send_email ?? false,
        is_final: is_final ?? false,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating step:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Add assignees if provided
    if (assignees && assignees.length > 0) {
      for (const assignee of assignees) {
        await supabase.from("workflow_step_assignees").insert({
          step_id: step.id,
          assignee_type: assignee.type,
          assignee_value: assignee.value,
        });
      }
    }

    // Fetch complete step with assignees
    const { data: completeStep } = await supabase
      .from("workflow_steps")
      .select(`*, assignees:workflow_step_assignees(*)`)
      .eq("id", step.id)
      .single();

    return NextResponse.json(completeStep, { status: 201 });
  } catch (error) {
    console.error("Error in POST /api/workflows/[id]/steps:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/workflows/[id]/steps - Reorder steps
 */
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: workflowId } = await context.params;
    const supabase = await createClient();

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const body = await request.json();
    const { step_ids } = body;

    if (!step_ids || !Array.isArray(step_ids)) {
      return NextResponse.json(
        { error: "step_ids array est requis" },
        { status: 400 }
      );
    }

    // Update positions
    for (let i = 0; i < step_ids.length; i++) {
      const { error } = await supabase
        .from("workflow_steps")
        .update({ position: i })
        .eq("id", step_ids[i])
        .eq("workflow_id", workflowId);

      if (error) {
        console.error("Error reordering step:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in PUT /api/workflows/[id]/steps:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
