import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/workflows/[id] - Get a single workflow with steps
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    // Get workflow with steps
    const { data: workflow, error } = await supabase
      .from("workflows")
      .select(
        `
        *,
        steps:workflow_steps(
          *,
          assignees:workflow_step_assignees(*)
        )
      `
      )
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json(
          { error: "Workflow non trouve" },
          { status: 404 }
        );
      }
      console.error("Error fetching workflow:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Sort steps by position
    const sortedWorkflow = {
      ...workflow,
      steps: (workflow.steps || []).sort(
        (a: any, b: any) => a.position - b.position
      ),
    };

    return NextResponse.json(sortedWorkflow);
  } catch (error) {
    console.error("Error in GET /api/workflows/[id]:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/workflows/[id] - Update a workflow
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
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
    const { name, description, is_default } = body;

    // If setting as default, first unset current default
    if (is_default) {
      const { data: workflow } = await supabase
        .from("workflows")
        .select("workspace_id")
        .eq("id", id)
        .single();

      if (workflow) {
        await supabase
          .from("workflows")
          .update({ is_default: false })
          .eq("workspace_id", workflow.workspace_id)
          .eq("is_default", true);
      }
    }

    // Update workflow
    const updates: any = { updated_at: new Date().toISOString() };
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (is_default !== undefined) updates.is_default = is_default;

    const { data: workflow, error } = await supabase
      .from("workflows")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating workflow:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(workflow);
  } catch (error) {
    console.error("Error in PATCH /api/workflows/[id]:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/workflows/[id] - Delete a workflow
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    // Delete the workflow (cascade will handle steps)
    const { error } = await supabase.from("workflows").delete().eq("id", id);

    if (error) {
      console.error("Error deleting workflow:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in DELETE /api/workflows/[id]:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
