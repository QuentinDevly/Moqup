import { SupabaseClient } from "@supabase/supabase-js";
import {
  Workflow,
  WorkflowStep,
  WorkflowStepAssignee,
  WorkflowWithSteps,
  WorkflowStepWithAssignees,
  WorkflowTemplate,
  WorkflowStepConfig,
  FileWorkflowStatus,
  FileWorkflowStatusWithDetails,
  WorkflowApproval,
  WorkflowHistory,
  WorkflowAction,
  WorkflowTransitionRule,
  File,
} from "@/types/database";

/**
 * Workflow Management Library
 * Handles all workflow-related operations for Moqup
 */

// ============================================
// WORKFLOW CRUD OPERATIONS
// ============================================

/**
 * Get all workflows for a workspace
 */
export async function getWorkflows(
  supabase: SupabaseClient,
  workspaceId: string
): Promise<WorkflowWithSteps[]> {
  const { data: workflows, error } = await supabase
    .from("workflows")
    .select(`
      *,
      steps:workflow_steps(
        *,
        assignees:workflow_step_assignees(*)
      )
    `)
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (workflows || []).map((w) => ({
    ...w,
    steps: (w.steps || []).sort(
      (a: WorkflowStep, b: WorkflowStep) => a.position - b.position
    ),
  }));
}

/**
 * Get a single workflow with all its steps
 */
export async function getWorkflow(
  supabase: SupabaseClient,
  workflowId: string
): Promise<WorkflowWithSteps | null> {
  const { data, error } = await supabase
    .from("workflows")
    .select(`
      *,
      steps:workflow_steps(
        *,
        assignees:workflow_step_assignees(*)
      )
    `)
    .eq("id", workflowId)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw error;
  }

  return {
    ...data,
    steps: (data.steps || []).sort(
      (a: WorkflowStep, b: WorkflowStep) => a.position - b.position
    ),
  };
}

/**
 * Create a new workflow
 */
export async function createWorkflow(
  supabase: SupabaseClient,
  workspaceId: string,
  name: string,
  description?: string,
  isDefault?: boolean
): Promise<Workflow> {
  // If setting as default, unset current default
  if (isDefault) {
    await supabase
      .from("workflows")
      .update({ is_default: false })
      .eq("workspace_id", workspaceId)
      .eq("is_default", true);
  }

  const { data, error } = await supabase
    .from("workflows")
    .insert({
      workspace_id: workspaceId,
      name,
      description,
      is_default: isDefault || false,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update a workflow
 */
export async function updateWorkflow(
  supabase: SupabaseClient,
  workflowId: string,
  updates: Partial<Pick<Workflow, "name" | "description" | "is_default">>
): Promise<Workflow> {
  // If setting as default, first get the workspace_id and unset current default
  if (updates.is_default) {
    const { data: workflow } = await supabase
      .from("workflows")
      .select("workspace_id")
      .eq("id", workflowId)
      .single();

    if (workflow) {
      await supabase
        .from("workflows")
        .update({ is_default: false })
        .eq("workspace_id", workflow.workspace_id)
        .eq("is_default", true);
    }
  }

  const { data, error } = await supabase
    .from("workflows")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", workflowId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Delete a workflow
 */
export async function deleteWorkflow(
  supabase: SupabaseClient,
  workflowId: string
): Promise<void> {
  const { error } = await supabase
    .from("workflows")
    .delete()
    .eq("id", workflowId);

  if (error) throw error;
}

// ============================================
// WORKFLOW STEPS OPERATIONS
// ============================================

/**
 * Add a step to a workflow
 */
export async function addWorkflowStep(
  supabase: SupabaseClient,
  workflowId: string,
  step: Omit<WorkflowStepConfig, "position">,
  position?: number
): Promise<WorkflowStep> {
  // Get current max position if not provided
  if (position === undefined) {
    const { data: steps } = await supabase
      .from("workflow_steps")
      .select("position")
      .eq("workflow_id", workflowId)
      .order("position", { ascending: false })
      .limit(1);

    position = steps && steps.length > 0 ? steps[0].position + 1 : 0;
  } else {
    // Shift existing steps if inserting
    await supabase.rpc("shift_workflow_steps", {
      p_workflow_id: workflowId,
      p_from_position: position,
      p_direction: 1,
    });
  }

  const { data, error } = await supabase
    .from("workflow_steps")
    .insert({
      workflow_id: workflowId,
      name: step.name,
      description: step.description,
      color: step.color,
      icon: step.icon,
      position,
      transition_rule: step.transition_rule || "one_approve",
      deadline_hours: step.deadline_hours,
      notify_assignees: step.notify_assignees ?? true,
      send_email: step.send_email ?? false,
      is_final: step.is_final ?? false,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update a workflow step
 */
export async function updateWorkflowStep(
  supabase: SupabaseClient,
  stepId: string,
  updates: Partial<Omit<WorkflowStep, "id" | "workflow_id" | "created_at">>
): Promise<WorkflowStep> {
  const { data, error } = await supabase
    .from("workflow_steps")
    .update(updates)
    .eq("id", stepId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Delete a workflow step
 */
export async function deleteWorkflowStep(
  supabase: SupabaseClient,
  stepId: string
): Promise<void> {
  const { error } = await supabase
    .from("workflow_steps")
    .delete()
    .eq("id", stepId);

  if (error) throw error;
}

/**
 * Reorder workflow steps
 */
export async function reorderWorkflowSteps(
  supabase: SupabaseClient,
  workflowId: string,
  stepIds: string[]
): Promise<void> {
  const updates = stepIds.map((id, index) => ({
    id,
    position: index,
  }));

  for (const update of updates) {
    const { error } = await supabase
      .from("workflow_steps")
      .update({ position: update.position })
      .eq("id", update.id);

    if (error) throw error;
  }
}

// ============================================
// STEP ASSIGNEES OPERATIONS
// ============================================

/**
 * Add an assignee to a step
 */
export async function addStepAssignee(
  supabase: SupabaseClient,
  stepId: string,
  assigneeType: "user" | "role" | "client",
  assigneeValue: string
): Promise<WorkflowStepAssignee> {
  const { data, error } = await supabase
    .from("workflow_step_assignees")
    .insert({
      step_id: stepId,
      assignee_type: assigneeType,
      assignee_value: assigneeValue,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Remove an assignee from a step
 */
export async function removeStepAssignee(
  supabase: SupabaseClient,
  assigneeId: string
): Promise<void> {
  const { error } = await supabase
    .from("workflow_step_assignees")
    .delete()
    .eq("id", assigneeId);

  if (error) throw error;
}

// ============================================
// FILE WORKFLOW OPERATIONS
// ============================================

/**
 * Start a workflow for a file
 */
export async function startWorkflow(
  supabase: SupabaseClient,
  fileId: string,
  workflowId: string
): Promise<FileWorkflowStatus> {
  // Get the first step of the workflow
  const { data: steps, error: stepsError } = await supabase
    .from("workflow_steps")
    .select("id")
    .eq("workflow_id", workflowId)
    .order("position", { ascending: true })
    .limit(1);

  if (stepsError) throw stepsError;
  if (!steps || steps.length === 0) {
    throw new Error("Workflow has no steps");
  }

  const firstStepId = steps[0].id;

  // Get the deadline if first step has one
  const { data: stepData } = await supabase
    .from("workflow_steps")
    .select("deadline_hours")
    .eq("id", firstStepId)
    .single();

  const deadlineAt = stepData?.deadline_hours
    ? new Date(Date.now() + stepData.deadline_hours * 60 * 60 * 1000).toISOString()
    : null;

  // Create file workflow status
  const { data, error } = await supabase
    .from("file_workflow_status")
    .insert({
      file_id: fileId,
      workflow_id: workflowId,
      current_step_id: firstStepId,
      deadline_at: deadlineAt,
    })
    .select()
    .single();

  if (error) throw error;

  // Update file status to draft
  await supabase
    .from("files")
    .update({ status: "draft" })
    .eq("id", fileId);

  return data;
}

/**
 * Get workflow status for a file
 */
export async function getFileWorkflowStatus(
  supabase: SupabaseClient,
  fileId: string
): Promise<FileWorkflowStatusWithDetails | null> {
  const { data, error } = await supabase
    .from("file_workflow_status")
    .select(`
      *,
      workflow:workflows(*),
      current_step:workflow_steps(*),
      approvals:workflow_approvals(*),
      history:workflow_history(
        *,
        from_step:workflow_steps!workflow_history_from_step_id_fkey(*),
        to_step:workflow_steps!workflow_history_to_step_id_fkey(*)
      )
    `)
    .eq("file_id", fileId)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw error;
  }

  return data;
}

/**
 * Submit approval for current step
 */
export async function submitApproval(
  supabase: SupabaseClient,
  fileWorkflowId: string,
  action: WorkflowAction,
  comment?: string,
  userName?: string,
  userEmail?: string
): Promise<{
  success: boolean;
  action: string;
  new_step_id?: string;
  new_step_name?: string;
  is_final?: boolean;
  approvals?: number;
  required?: number;
  error?: string;
}> {
  const { data: { user } } = await supabase.auth.getUser();

  const { data, error } = await supabase.rpc("advance_workflow", {
    p_file_workflow_id: fileWorkflowId,
    p_action: action,
    p_comment: comment || null,
    p_user_id: user?.id || null,
    p_user_name: userName || user?.email || "Anonymous",
    p_user_email: userEmail || user?.email || null,
  });

  if (error) throw error;
  return data;
}

/**
 * Move file to a specific workflow step
 */
export async function moveToStep(
  supabase: SupabaseClient,
  fileWorkflowId: string,
  stepId: string,
  comment?: string
): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();

  // Get current step
  const { data: currentStatus } = await supabase
    .from("file_workflow_status")
    .select("current_step_id")
    .eq("id", fileWorkflowId)
    .single();

  // Get step details
  const { data: step } = await supabase
    .from("workflow_steps")
    .select("deadline_hours, is_final")
    .eq("id", stepId)
    .single();

  const deadlineAt = step?.deadline_hours
    ? new Date(Date.now() + step.deadline_hours * 60 * 60 * 1000).toISOString()
    : null;

  // Update file workflow status
  await supabase
    .from("file_workflow_status")
    .update({
      current_step_id: stepId,
      deadline_at: deadlineAt,
      completed_at: step?.is_final ? new Date().toISOString() : null,
    })
    .eq("id", fileWorkflowId);

  // Record history
  await supabase.from("workflow_history").insert({
    file_workflow_id: fileWorkflowId,
    from_step_id: currentStatus?.current_step_id,
    to_step_id: stepId,
    triggered_by: user?.id,
    triggered_by_name: user?.email,
    action: "advance",
    comment,
  });
}

// ============================================
// WORKFLOW TEMPLATES
// ============================================

/**
 * Get all available workflow templates
 */
export async function getWorkflowTemplates(
  supabase: SupabaseClient
): Promise<WorkflowTemplate[]> {
  const { data, error } = await supabase
    .from("workflow_templates")
    .select("*")
    .eq("is_public", true)
    .order("category", { ascending: true });

  if (error) throw error;
  return data || [];
}

/**
 * Create a workflow from a template
 */
export async function createWorkflowFromTemplate(
  supabase: SupabaseClient,
  workspaceId: string,
  templateId: string,
  customName?: string
): Promise<WorkflowWithSteps> {
  // Get the template
  const { data: template, error: templateError } = await supabase
    .from("workflow_templates")
    .select("*")
    .eq("id", templateId)
    .single();

  if (templateError) throw templateError;

  // Create the workflow
  const workflow = await createWorkflow(
    supabase,
    workspaceId,
    customName || template.name,
    template.description
  );

  // Create the steps
  const stepsConfig: WorkflowStepConfig[] = template.steps_config;
  const createdSteps: WorkflowStepWithAssignees[] = [];

  for (const stepConfig of stepsConfig) {
    const step = await addWorkflowStep(supabase, workflow.id, stepConfig, stepConfig.position);

    // Add assignee if specified in template
    let assignees: WorkflowStepAssignee[] = [];
    if (stepConfig.assignee_type && stepConfig.assignee_value) {
      const assignee = await addStepAssignee(
        supabase,
        step.id,
        stepConfig.assignee_type,
        stepConfig.assignee_value
      );
      assignees = [assignee];
    }

    createdSteps.push({ ...step, assignees });
  }

  return {
    ...workflow,
    steps: createdSteps,
  };
}

/**
 * Save current workflow as a template
 */
export async function saveWorkflowAsTemplate(
  supabase: SupabaseClient,
  workflowId: string
): Promise<Workflow> {
  // Get the workflow with steps
  const workflow = await getWorkflow(supabase, workflowId);
  if (!workflow) throw new Error("Workflow not found");

  // Update workflow to be a template
  const { data, error } = await supabase
    .from("workflows")
    .update({ is_template: true })
    .eq("id", workflowId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ============================================
// KANBAN HELPERS
// ============================================

/**
 * Get files grouped by workflow step for Kanban view
 */
export async function getFilesByWorkflowStep(
  supabase: SupabaseClient,
  projectId: string,
  workflowId: string
): Promise<Map<string, File[]>> {
  // Get all files with their workflow status
  const { data: files, error } = await supabase
    .from("files")
    .select(`
      *,
      workflow_status:file_workflow_status(*)
    `)
    .eq("project_id", projectId);

  if (error) throw error;

  // Get workflow steps
  const { data: steps } = await supabase
    .from("workflow_steps")
    .select("id")
    .eq("workflow_id", workflowId)
    .order("position", { ascending: true });

  // Group files by step
  const filesByStep = new Map<string, File[]>();

  for (const step of steps || []) {
    filesByStep.set(step.id, []);
  }

  for (const file of files || []) {
    const status = file.workflow_status?.[0];
    if (status && status.workflow_id === workflowId && status.current_step_id) {
      const currentFiles = filesByStep.get(status.current_step_id) || [];
      currentFiles.push(file);
      filesByStep.set(status.current_step_id, currentFiles);
    }
  }

  return filesByStep;
}

// ============================================
// DEADLINE & AUTOMATION HELPERS
// ============================================

/**
 * Get files with approaching deadlines
 */
export async function getFilesWithDeadlines(
  supabase: SupabaseClient,
  workspaceId: string,
  hoursAhead: number = 24
): Promise<FileWorkflowStatus[]> {
  const deadline = new Date(Date.now() + hoursAhead * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("file_workflow_status")
    .select(`
      *,
      file:files(
        *,
        project:projects!inner(workspace_id)
      )
    `)
    .is("completed_at", null)
    .not("deadline_at", "is", null)
    .lte("deadline_at", deadline)
    .gte("deadline_at", new Date().toISOString());

  if (error) throw error;

  // Filter by workspace
  return (data || []).filter(
    (item: any) => item.file?.project?.workspace_id === workspaceId
  );
}

/**
 * Get overdue files
 */
export async function getOverdueFiles(
  supabase: SupabaseClient,
  workspaceId: string
): Promise<FileWorkflowStatus[]> {
  const { data, error } = await supabase
    .from("file_workflow_status")
    .select(`
      *,
      file:files(
        *,
        project:projects!inner(workspace_id)
      )
    `)
    .is("completed_at", null)
    .not("deadline_at", "is", null)
    .lt("deadline_at", new Date().toISOString());

  if (error) throw error;

  // Filter by workspace
  return (data || []).filter(
    (item: any) => item.file?.project?.workspace_id === workspaceId
  );
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Get display name for transition rule
 */
export function getTransitionRuleLabel(rule: WorkflowTransitionRule): string {
  const labels: Record<WorkflowTransitionRule, string> = {
    all_approve: "Tous doivent approuver",
    one_approve: "Un seul doit approuver",
    auto: "Automatique",
  };
  return labels[rule];
}

/**
 * Get icon component name for step icon
 */
export function getStepIconName(icon: string): string {
  const iconMap: Record<string, string> = {
    file: "FileText",
    eye: "Eye",
    check: "Check",
    users: "Users",
    user: "User",
    palette: "Palette",
    shield: "Shield",
    stamp: "Stamp",
    clock: "Clock",
    star: "Star",
    flag: "Flag",
    lock: "Lock",
    unlock: "Unlock",
    send: "Send",
    message: "MessageSquare",
    circle: "Circle",
  };
  return iconMap[icon] || "Circle";
}

/**
 * Calculate workflow progress percentage
 */
export function calculateWorkflowProgress(
  currentStepPosition: number,
  totalSteps: number
): number {
  if (totalSteps === 0) return 0;
  return Math.round((currentStepPosition / (totalSteps - 1)) * 100);
}

/**
 * Format deadline for display
 */
export function formatDeadline(deadlineAt: string | null): string | null {
  if (!deadlineAt) return null;

  const deadline = new Date(deadlineAt);
  const now = new Date();
  const diff = deadline.getTime() - now.getTime();

  if (diff < 0) {
    const hours = Math.abs(Math.floor(diff / (1000 * 60 * 60)));
    if (hours < 24) return `En retard de ${hours}h`;
    return `En retard de ${Math.floor(hours / 24)}j`;
  }

  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "Moins d'1h";
  if (hours < 24) return `${hours}h restantes`;
  return `${Math.floor(hours / 24)}j restants`;
}

/**
 * Check if deadline is overdue
 */
export function isDeadlineOverdue(deadlineAt: string | null): boolean {
  if (!deadlineAt) return false;
  return new Date(deadlineAt) < new Date();
}

/**
 * Check if deadline is approaching (within 24 hours)
 */
export function isDeadlineApproaching(deadlineAt: string | null): boolean {
  if (!deadlineAt) return false;
  const deadline = new Date(deadlineAt);
  const now = new Date();
  const diff = deadline.getTime() - now.getTime();
  return diff > 0 && diff < 24 * 60 * 60 * 1000;
}
