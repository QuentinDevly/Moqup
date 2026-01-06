import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/files/[fileId]/workflow/approve - Submit approval for current step
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = await context.params;
    const supabase = await createClient();

    const body = await request.json();
    const { action, comment, user_name, user_email } = body;

    if (!action || !["approve", "reject", "request_changes"].includes(action)) {
      return NextResponse.json(
        { error: "action invalide (approve, reject, request_changes)" },
        { status: 400 }
      );
    }

    // Reject requires comment
    if (action === "reject" && !comment) {
      return NextResponse.json(
        { error: "Un commentaire est requis pour rejeter" },
        { status: 400 }
      );
    }

    // Get authenticated user (optional for client approvals)
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Get file workflow status
    const { data: status, error: statusError } = await supabase
      .from("file_workflow_status")
      .select("id, current_step_id, workflow_id")
      .eq("file_id", fileId)
      .single();

    if (statusError || !status) {
      return NextResponse.json(
        { error: "Aucun workflow actif pour ce fichier" },
        { status: 404 }
      );
    }

    // Call the advance_workflow function
    const { data: result, error } = await supabase.rpc("advance_workflow", {
      p_file_workflow_id: status.id,
      p_action: action,
      p_comment: comment || null,
      p_user_id: user?.id || null,
      p_user_name: user_name || user?.email || "Client",
      p_user_email: user_email || user?.email || null,
    });

    if (error) {
      console.error("Error advancing workflow:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Get updated status
    const { data: updatedStatus } = await supabase
      .from("file_workflow_status")
      .select(
        `
        *,
        workflow:workflows(*),
        current_step:workflow_steps(*)
      `
      )
      .eq("id", status.id)
      .single();

    return NextResponse.json({
      ...result,
      status: updatedStatus,
    });
  } catch (error) {
    console.error("Error in POST /api/files/[fileId]/workflow/approve:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
