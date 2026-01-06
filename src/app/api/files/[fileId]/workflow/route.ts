import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/files/[fileId]/workflow - Get workflow status for a file
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = await context.params;
    const supabase = await createClient();

    // Get workflow status with all details
    const { data: status, error } = await supabase
      .from("file_workflow_status")
      .select(
        `
        *,
        workflow:workflows(*),
        current_step:workflow_steps(*),
        approvals:workflow_approvals(
          *
        ),
        history:workflow_history(
          *,
          from_step:workflow_steps!workflow_history_from_step_id_fkey(*),
          to_step:workflow_steps!workflow_history_to_step_id_fkey(*)
        )
      `
      )
      .eq("file_id", fileId)
      .maybeSingle();

    if (error) {
      console.error("Error fetching file workflow status:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(status);
  } catch (error) {
    console.error("Error in GET /api/files/[fileId]/workflow:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/files/[fileId]/workflow - Start a workflow for a file
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = await context.params;
    const supabase = await createClient();

    const body = await request.json();
    const { workflow_id } = body;

    if (!workflow_id) {
      return NextResponse.json(
        { error: "workflow_id est requis" },
        { status: 400 }
      );
    }

    // Check if workflow already exists for this file
    const { data: existing } = await supabase
      .from("file_workflow_status")
      .select("id")
      .eq("file_id", fileId)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "Un workflow existe deja pour ce fichier" },
        { status: 400 }
      );
    }

    // Get first step of workflow
    const { data: steps, error: stepsError } = await supabase
      .from("workflow_steps")
      .select("id, deadline_hours")
      .eq("workflow_id", workflow_id)
      .order("position", { ascending: true })
      .limit(1);

    if (stepsError || !steps || steps.length === 0) {
      return NextResponse.json(
        { error: "Workflow invalide ou sans etapes" },
        { status: 400 }
      );
    }

    const firstStep = steps[0];
    const deadlineAt = firstStep.deadline_hours
      ? new Date(
          Date.now() + firstStep.deadline_hours * 60 * 60 * 1000
        ).toISOString()
      : null;

    // Create file workflow status
    const { data: status, error } = await supabase
      .from("file_workflow_status")
      .insert({
        file_id: fileId,
        workflow_id,
        current_step_id: firstStep.id,
        deadline_at: deadlineAt,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating file workflow status:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Update file status to draft
    await supabase.from("files").update({ status: "draft" }).eq("id", fileId);

    return NextResponse.json(status, { status: 201 });
  } catch (error) {
    console.error("Error in POST /api/files/[fileId]/workflow:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/files/[fileId]/workflow - Remove workflow from a file
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = await context.params;
    const supabase = await createClient();

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    // Delete workflow status
    const { error } = await supabase
      .from("file_workflow_status")
      .delete()
      .eq("file_id", fileId);

    if (error) {
      console.error("Error deleting file workflow status:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in DELETE /api/files/[fileId]/workflow:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
