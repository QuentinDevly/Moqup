import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/workflows - Get all workflows for the current workspace
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    // Get workspace ID from query params or user's workspace
    const workspaceId = request.nextUrl.searchParams.get("workspace_id");

    let targetWorkspaceId = workspaceId;
    if (!targetWorkspaceId) {
      const { data: workspace } = await supabase
        .from("workspaces")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!workspace) {
        return NextResponse.json(
          { error: "Workspace non trouve" },
          { status: 404 }
        );
      }
      targetWorkspaceId = workspace.id;
    }

    // Get workflows with steps
    const { data: workflows, error } = await supabase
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
      .eq("workspace_id", targetWorkspaceId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching workflows:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Sort steps by position
    const sortedWorkflows = (workflows || []).map((w) => ({
      ...w,
      steps: (w.steps || []).sort(
        (a: any, b: any) => a.position - b.position
      ),
    }));

    return NextResponse.json(sortedWorkflows);
  } catch (error) {
    console.error("Error in GET /api/workflows:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/workflows - Create a new workflow
 */
export async function POST(request: NextRequest) {
  try {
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
    const { workspace_id, name, description, is_default, template_id } = body;

    if (!workspace_id || !name) {
      return NextResponse.json(
        { error: "workspace_id et name sont requis" },
        { status: 400 }
      );
    }

    // If setting as default, unset current default
    if (is_default) {
      await supabase
        .from("workflows")
        .update({ is_default: false })
        .eq("workspace_id", workspace_id)
        .eq("is_default", true);
    }

    // Create the workflow
    const { data: workflow, error } = await supabase
      .from("workflows")
      .insert({
        workspace_id,
        name,
        description,
        is_default: is_default || false,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating workflow:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // If template_id is provided, copy steps from template
    if (template_id) {
      const { data: template } = await supabase
        .from("workflow_templates")
        .select("steps_config")
        .eq("id", template_id)
        .single();

      if (template?.steps_config) {
        const stepsConfig = template.steps_config as any[];

        for (const stepConfig of stepsConfig) {
          const { data: step } = await supabase
            .from("workflow_steps")
            .insert({
              workflow_id: workflow.id,
              name: stepConfig.name,
              description: stepConfig.description,
              color: stepConfig.color,
              icon: stepConfig.icon,
              position: stepConfig.position,
              transition_rule: stepConfig.transition_rule || "one_approve",
              deadline_hours: stepConfig.deadline_hours,
              notify_assignees: stepConfig.notify_assignees ?? true,
              send_email: stepConfig.send_email ?? false,
              is_final: stepConfig.is_final ?? false,
            })
            .select()
            .single();

          // Add assignee if specified
          if (step && stepConfig.assignee_type && stepConfig.assignee_value) {
            await supabase.from("workflow_step_assignees").insert({
              step_id: step.id,
              assignee_type: stepConfig.assignee_type,
              assignee_value: stepConfig.assignee_value,
            });
          }
        }
      }
    }

    // Fetch the complete workflow with steps
    const { data: completeWorkflow } = await supabase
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
      .eq("id", workflow.id)
      .single();

    return NextResponse.json(completeWorkflow, { status: 201 });
  } catch (error) {
    console.error("Error in POST /api/workflows:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
