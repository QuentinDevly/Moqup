"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Workflow,
  WorkflowWithSteps,
  WorkflowStep,
  WorkflowStepWithAssignees,
  WorkflowStepConfig,
  WorkflowTemplate,
  FileWorkflowStatus,
  FileWorkflowStatusWithDetails,
  WorkflowAction,
  File,
} from "@/types/database";
import {
  getWorkflows,
  getWorkflow,
  createWorkflow,
  updateWorkflow,
  deleteWorkflow,
  addWorkflowStep,
  updateWorkflowStep,
  deleteWorkflowStep,
  reorderWorkflowSteps,
  addStepAssignee,
  removeStepAssignee,
  startWorkflow,
  getFileWorkflowStatus,
  submitApproval,
  moveToStep,
  getWorkflowTemplates,
  createWorkflowFromTemplate,
  saveWorkflowAsTemplate,
  getFilesByWorkflowStep,
} from "@/lib/workflows";

interface UseWorkflowsResult {
  workflows: WorkflowWithSteps[];
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  createNewWorkflow: (name: string, description?: string, isDefault?: boolean) => Promise<Workflow>;
  updateExistingWorkflow: (workflowId: string, updates: Partial<Pick<Workflow, "name" | "description" | "is_default">>) => Promise<Workflow>;
  removeWorkflow: (workflowId: string) => Promise<void>;
}

/**
 * Hook for managing workflows in a workspace
 */
export function useWorkflows(workspaceId: string | null): UseWorkflowsResult {
  const [workflows, setWorkflows] = useState<WorkflowWithSteps[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const supabase = createClient();

  const fetchWorkflows = useCallback(async () => {
    if (!workspaceId) {
      setWorkflows([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await getWorkflows(supabase, workspaceId);
      setWorkflows(data);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [workspaceId, supabase]);

  useEffect(() => {
    fetchWorkflows();
  }, [fetchWorkflows]);

  const createNewWorkflow = async (name: string, description?: string, isDefault?: boolean) => {
    if (!workspaceId) throw new Error("No workspace selected");
    const workflow = await createWorkflow(supabase, workspaceId, name, description, isDefault);
    await fetchWorkflows();
    return workflow;
  };

  const updateExistingWorkflow = async (workflowId: string, updates: Partial<Pick<Workflow, "name" | "description" | "is_default">>) => {
    const workflow = await updateWorkflow(supabase, workflowId, updates);
    await fetchWorkflows();
    return workflow;
  };

  const removeWorkflow = async (workflowId: string) => {
    await deleteWorkflow(supabase, workflowId);
    await fetchWorkflows();
  };

  return {
    workflows,
    loading,
    error,
    refresh: fetchWorkflows,
    createNewWorkflow,
    updateExistingWorkflow,
    removeWorkflow,
  };
}

interface UseWorkflowResult {
  workflow: WorkflowWithSteps | null;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  addStep: (step: Omit<WorkflowStepConfig, "position">, position?: number) => Promise<WorkflowStep>;
  updateStep: (stepId: string, updates: Partial<Omit<WorkflowStep, "id" | "workflow_id" | "created_at">>) => Promise<WorkflowStep>;
  removeStep: (stepId: string) => Promise<void>;
  reorderSteps: (stepIds: string[]) => Promise<void>;
  addAssignee: (stepId: string, type: "user" | "role" | "client", value: string) => Promise<void>;
  removeAssignee: (assigneeId: string) => Promise<void>;
  saveAsTemplate: () => Promise<Workflow>;
}

/**
 * Hook for managing a single workflow
 */
export function useWorkflow(workflowId: string | null): UseWorkflowResult {
  const [workflow, setWorkflow] = useState<WorkflowWithSteps | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const supabase = createClient();

  const fetchWorkflow = useCallback(async () => {
    if (!workflowId) {
      setWorkflow(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await getWorkflow(supabase, workflowId);
      setWorkflow(data);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [workflowId, supabase]);

  useEffect(() => {
    fetchWorkflow();
  }, [fetchWorkflow]);

  const addStep = async (step: Omit<WorkflowStepConfig, "position">, position?: number) => {
    if (!workflowId) throw new Error("No workflow selected");
    const newStep = await addWorkflowStep(supabase, workflowId, step, position);
    await fetchWorkflow();
    return newStep;
  };

  const updateStep = async (stepId: string, updates: Partial<Omit<WorkflowStep, "id" | "workflow_id" | "created_at">>) => {
    const updatedStep = await updateWorkflowStep(supabase, stepId, updates);
    await fetchWorkflow();
    return updatedStep;
  };

  const removeStep = async (stepId: string) => {
    await deleteWorkflowStep(supabase, stepId);
    await fetchWorkflow();
  };

  const reorderSteps = async (stepIds: string[]) => {
    if (!workflowId) throw new Error("No workflow selected");
    await reorderWorkflowSteps(supabase, workflowId, stepIds);
    await fetchWorkflow();
  };

  const addAssignee = async (stepId: string, type: "user" | "role" | "client", value: string) => {
    await addStepAssignee(supabase, stepId, type, value);
    await fetchWorkflow();
  };

  const removeAssignee = async (assigneeId: string) => {
    await removeStepAssignee(supabase, assigneeId);
    await fetchWorkflow();
  };

  const saveAsTemplate = async () => {
    if (!workflowId) throw new Error("No workflow selected");
    return saveWorkflowAsTemplate(supabase, workflowId);
  };

  return {
    workflow,
    loading,
    error,
    refresh: fetchWorkflow,
    addStep,
    updateStep,
    removeStep,
    reorderSteps,
    addAssignee,
    removeAssignee,
    saveAsTemplate,
  };
}

interface UseFileWorkflowResult {
  status: FileWorkflowStatusWithDetails | null;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  start: (workflowId: string) => Promise<FileWorkflowStatus>;
  approve: (comment?: string) => Promise<{ success: boolean; action: string }>;
  reject: (comment: string) => Promise<{ success: boolean; action: string }>;
  requestChanges: (comment: string) => Promise<{ success: boolean; action: string }>;
  moveTo: (stepId: string, comment?: string) => Promise<void>;
}

/**
 * Hook for managing workflow status of a file
 */
export function useFileWorkflow(fileId: string | null): UseFileWorkflowResult {
  const [status, setStatus] = useState<FileWorkflowStatusWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const supabase = createClient();

  const fetchStatus = useCallback(async () => {
    if (!fileId) {
      setStatus(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await getFileWorkflowStatus(supabase, fileId);
      setStatus(data);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [fileId, supabase]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Subscribe to realtime updates
  useEffect(() => {
    if (!fileId) return;

    const channel = supabase
      .channel(`file_workflow_${fileId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "file_workflow_status",
          filter: `file_id=eq.${fileId}`,
        },
        () => fetchStatus()
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "workflow_approvals",
        },
        () => fetchStatus()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fileId, supabase, fetchStatus]);

  const start = async (workflowId: string) => {
    if (!fileId) throw new Error("No file selected");
    const newStatus = await startWorkflow(supabase, fileId, workflowId);
    await fetchStatus();
    return newStatus;
  };

  const approve = async (comment?: string) => {
    if (!status) throw new Error("No workflow status");
    const result = await submitApproval(supabase, status.id, "approve", comment);
    await fetchStatus();
    return result;
  };

  const reject = async (comment: string) => {
    if (!status) throw new Error("No workflow status");
    if (!comment) throw new Error("Comment is required for rejection");
    const result = await submitApproval(supabase, status.id, "reject", comment);
    await fetchStatus();
    return result;
  };

  const requestChanges = async (comment: string) => {
    if (!status) throw new Error("No workflow status");
    if (!comment) throw new Error("Comment is required for requesting changes");
    const result = await submitApproval(supabase, status.id, "request_changes", comment);
    await fetchStatus();
    return result;
  };

  const moveTo = async (stepId: string, comment?: string) => {
    if (!status) throw new Error("No workflow status");
    await moveToStep(supabase, status.id, stepId, comment);
    await fetchStatus();
  };

  return {
    status,
    loading,
    error,
    refresh: fetchStatus,
    start,
    approve,
    reject,
    requestChanges,
    moveTo,
  };
}

interface UseWorkflowTemplatesResult {
  templates: WorkflowTemplate[];
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  createFromTemplate: (templateId: string, customName?: string) => Promise<WorkflowWithSteps>;
}

/**
 * Hook for managing workflow templates
 */
export function useWorkflowTemplates(workspaceId: string | null): UseWorkflowTemplatesResult {
  const [templates, setTemplates] = useState<WorkflowTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const supabase = createClient();

  const fetchTemplates = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getWorkflowTemplates(supabase);
      setTemplates(data);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const createFromTemplate = async (templateId: string, customName?: string) => {
    if (!workspaceId) throw new Error("No workspace selected");
    return createWorkflowFromTemplate(supabase, workspaceId, templateId, customName);
  };

  return {
    templates,
    loading,
    error,
    refresh: fetchTemplates,
    createFromTemplate,
  };
}

interface UseWorkflowKanbanResult {
  steps: WorkflowStepWithAssignees[];
  filesByStep: Map<string, File[]>;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  moveFile: (fileId: string, toStepId: string) => Promise<void>;
}

/**
 * Hook for Kanban view of workflow
 */
export function useWorkflowKanban(
  projectId: string | null,
  workflowId: string | null
): UseWorkflowKanbanResult {
  const [steps, setSteps] = useState<WorkflowStepWithAssignees[]>([]);
  const [filesByStep, setFilesByStep] = useState<Map<string, File[]>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const supabase = createClient();

  const fetchData = useCallback(async () => {
    if (!projectId || !workflowId) {
      setSteps([]);
      setFilesByStep(new Map());
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Get workflow steps
      const workflow = await getWorkflow(supabase, workflowId);
      if (workflow) {
        setSteps(workflow.steps);
      }

      // Get files by step
      const files = await getFilesByWorkflowStep(supabase, projectId, workflowId);
      setFilesByStep(files);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [projectId, workflowId, supabase]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Subscribe to realtime updates
  useEffect(() => {
    if (!projectId || !workflowId) return;

    const channel = supabase
      .channel(`kanban_${projectId}_${workflowId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "file_workflow_status",
        },
        () => fetchData()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "files",
          filter: `project_id=eq.${projectId}`,
        },
        () => fetchData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [projectId, workflowId, supabase, fetchData]);

  const moveFile = async (fileId: string, toStepId: string) => {
    // Get the file's workflow status
    const fileStatus = await getFileWorkflowStatus(supabase, fileId);
    if (!fileStatus) {
      // Start workflow for this file
      await startWorkflow(supabase, fileId, workflowId!);
      const newStatus = await getFileWorkflowStatus(supabase, fileId);
      if (newStatus) {
        await moveToStep(supabase, newStatus.id, toStepId);
      }
    } else {
      await moveToStep(supabase, fileStatus.id, toStepId);
    }
    await fetchData();
  };

  return {
    steps,
    filesByStep,
    loading,
    error,
    refresh: fetchData,
    moveFile,
  };
}
