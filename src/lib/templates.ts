// Templates utility functions for Moqup

import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/types/database";
import {
  ProjectTemplate,
  ProjectTemplateInsert,
  ProjectTemplateUpdate,
  AnnotationTemplate,
  AnnotationTemplateInsert,
  AnnotationTemplateUpdate,
  Checklist,
  ChecklistInsert,
  ChecklistUpdate,
  ChecklistItem,
  ChecklistItemInsert,
  ChecklistItemUpdate,
  TemplateCategory,
  TemplateVisibility,
  TEMPLATE_VARIABLES,
  OFFICIAL_TEMPLATES,
  OfficialTemplate,
  FolderItem,
  WorkflowStep,
  ChecklistItemTemplate,
} from "@/types/templates";

// ====================================
// PROJECT TEMPLATES
// ====================================

/**
 * Fetch all project templates for the current workspace
 */
export async function getProjectTemplates(
  workspaceId: string,
  options?: {
    category?: TemplateCategory;
    visibility?: TemplateVisibility;
    includeOfficial?: boolean;
    includeTeam?: boolean;
  }
) {
  const supabase = createClient();

  let query = supabase
    .from("project_templates")
    .select("*")
    .order("use_count", { ascending: false });

  // Build OR conditions for visibility
  const conditions: string[] = [`workspace_id.eq.${workspaceId}`];

  if (options?.includeOfficial) {
    conditions.push("is_official.eq.true");
  }

  if (options?.includeTeam) {
    conditions.push("visibility.eq.team");
  }

  if (options?.category) {
    query = query.eq("category", options.category);
  }

  const { data, error } = await query;

  if (error) throw error;

  // Parse JSON fields
  return (data || []).map(parseProjectTemplate);
}

/**
 * Get a single project template by ID
 */
export async function getProjectTemplate(templateId: string): Promise<ProjectTemplate | null> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("project_templates")
    .select("*")
    .eq("id", templateId)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null; // Not found
    throw error;
  }

  return parseProjectTemplate(data);
}

/**
 * Create a new project template
 */
export async function createProjectTemplate(
  template: ProjectTemplateInsert
): Promise<ProjectTemplate> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("project_templates")
    .insert(template)
    .select()
    .single();

  if (error) throw error;

  return parseProjectTemplate(data);
}

/**
 * Update a project template
 */
export async function updateProjectTemplate(
  templateId: string,
  updates: ProjectTemplateUpdate
): Promise<ProjectTemplate> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("project_templates")
    .update(updates)
    .eq("id", templateId)
    .select()
    .single();

  if (error) throw error;

  return parseProjectTemplate(data);
}

/**
 * Delete a project template
 */
export async function deleteProjectTemplate(templateId: string): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase
    .from("project_templates")
    .delete()
    .eq("id", templateId);

  if (error) throw error;
}

/**
 * Increment use count when a template is used
 */
export async function incrementTemplateUseCount(templateId: string): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase.rpc("increment_template_use_count", {
    template_id: templateId,
  });

  // Fallback if RPC doesn't exist
  if (error) {
    const { data: template } = await supabase
      .from("project_templates")
      .select("use_count")
      .eq("id", templateId)
      .single();

    if (template) {
      await supabase
        .from("project_templates")
        .update({ use_count: (template.use_count || 0) + 1 })
        .eq("id", templateId);
    }
  }
}

/**
 * Create a project from a template
 */
export async function createProjectFromTemplate(
  templateId: string,
  workspaceId: string,
  projectName: string,
  clientId?: string | null,
  clientName?: string | null,
  clientEmail?: string | null
): Promise<{ projectId: string }> {
  const supabase = createClient();

  // Get the template
  const template = await getProjectTemplate(templateId);
  if (!template) throw new Error("Template not found");

  // Create the project
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .insert({
      workspace_id: workspaceId,
      name: projectName,
      client_id: clientId,
      client_name: clientName,
      client_email: clientEmail,
    })
    .select()
    .single();

  if (projectError) throw projectError;

  // If template has checklist items, create a checklist for the project
  if (template.checklist_items && template.checklist_items.length > 0) {
    const { data: checklist, error: checklistError } = await supabase
      .from("checklists")
      .insert({
        workspace_id: workspaceId,
        project_id: project.id,
        name: "Checklist projet",
        is_template: false,
      })
      .select()
      .single();

    if (!checklistError && checklist) {
      // Add checklist items
      const items = template.checklist_items.map((item, index) => ({
        checklist_id: checklist.id,
        text: item.text,
        required: item.required,
        sort_order: index,
      }));

      await supabase.from("checklist_items").insert(items);
    }
  }

  // Increment use count
  await incrementTemplateUseCount(templateId);

  return { projectId: project.id };
}

/**
 * Create a template from an existing project
 */
export async function createTemplateFromProject(
  projectId: string,
  workspaceId: string,
  templateData: {
    name: string;
    description?: string;
    category: TemplateCategory;
    visibility: TemplateVisibility;
    includeStructure: boolean;
    includeWorkflow: boolean;
    includeChecklist: boolean;
    icon?: string;
    color?: string;
    tags?: string[];
  }
): Promise<ProjectTemplate> {
  const supabase = createClient();

  // Get project data
  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .single();

  if (!project) throw new Error("Project not found");

  // Get folder structure from files if needed
  let folderStructure: FolderItem[] = [];
  if (templateData.includeStructure) {
    const { data: files } = await supabase
      .from("files")
      .select("title, type")
      .eq("project_id", projectId);

    // Convert files to folder structure (simplified)
    folderStructure = (files || []).map((file, index) => ({
      id: `file-${index}`,
      name: file.title,
      type: "file" as const,
    }));
  }

  // Get checklist if needed
  let checklistItems: ChecklistItemTemplate[] = [];
  if (templateData.includeChecklist) {
    const { data: checklists } = await supabase
      .from("checklists")
      .select("*, items:checklist_items(*)")
      .eq("project_id", projectId);

    if (checklists && checklists.length > 0) {
      const items = checklists[0].items || [];
      checklistItems = items.map((item: ChecklistItem) => ({
        id: item.id,
        text: item.text,
        required: item.required,
      }));
    }
  }

  // Create the template
  const template: ProjectTemplateInsert = {
    workspace_id: workspaceId,
    name: templateData.name,
    description: templateData.description,
    category: templateData.category,
    visibility: templateData.visibility,
    folder_structure: folderStructure as unknown as Json,
    workflow_steps: templateData.includeWorkflow ? [] : [],
    checklist_items: checklistItems as unknown as Json,
    icon: templateData.icon,
    color: templateData.color || "#ff6600",
    tags: templateData.tags || [],
  };

  return createProjectTemplate(template);
}

// ====================================
// ANNOTATION TEMPLATES (Quick Replies)
// ====================================

/**
 * Get all annotation templates for the workspace
 */
export async function getAnnotationTemplates(
  workspaceId: string,
  category?: string
): Promise<AnnotationTemplate[]> {
  const supabase = createClient();

  let query = supabase
    .from("annotation_templates")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("sort_order", { ascending: true });

  if (category) {
    query = query.eq("category", category);
  }

  const { data, error } = await query;

  if (error) throw error;

  return (data || []).map(parseAnnotationTemplate);
}

/**
 * Create an annotation template
 */
export async function createAnnotationTemplate(
  template: AnnotationTemplateInsert
): Promise<AnnotationTemplate> {
  const supabase = createClient();

  // Extract variables from content
  const variables = extractVariables(template.content);

  const { data, error } = await supabase
    .from("annotation_templates")
    .insert({ ...template, variables })
    .select()
    .single();

  if (error) throw error;

  return parseAnnotationTemplate(data);
}

/**
 * Update an annotation template
 */
export async function updateAnnotationTemplate(
  templateId: string,
  updates: AnnotationTemplateUpdate
): Promise<AnnotationTemplate> {
  const supabase = createClient();

  // Extract variables if content is being updated
  let variables: string[] | undefined;
  if (updates.content) {
    variables = extractVariables(updates.content);
  }

  const { data, error } = await supabase
    .from("annotation_templates")
    .update({ ...updates, ...(variables && { variables }) })
    .eq("id", templateId)
    .select()
    .single();

  if (error) throw error;

  return parseAnnotationTemplate(data);
}

/**
 * Delete an annotation template
 */
export async function deleteAnnotationTemplate(templateId: string): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase
    .from("annotation_templates")
    .delete()
    .eq("id", templateId);

  if (error) throw error;
}

/**
 * Increment annotation template use count
 */
export async function incrementAnnotationTemplateUseCount(templateId: string): Promise<void> {
  const supabase = createClient();

  const { data: template } = await supabase
    .from("annotation_templates")
    .select("use_count")
    .eq("id", templateId)
    .single();

  if (template) {
    await supabase
      .from("annotation_templates")
      .update({ use_count: (template.use_count || 0) + 1 })
      .eq("id", templateId);
  }
}

// ====================================
// CHECKLISTS
// ====================================

/**
 * Get checklists for a file or project
 */
export async function getChecklists(options: {
  fileId?: string;
  projectId?: string;
  workspaceId?: string;
  templatesOnly?: boolean;
}): Promise<Checklist[]> {
  const supabase = createClient();

  let query = supabase
    .from("checklists")
    .select("*, items:checklist_items(*)")
    .order("created_at", { ascending: false });

  if (options.fileId) {
    query = query.eq("file_id", options.fileId);
  } else if (options.projectId) {
    query = query.eq("project_id", options.projectId);
  } else if (options.workspaceId) {
    query = query.eq("workspace_id", options.workspaceId);
  }

  if (options.templatesOnly) {
    query = query.eq("is_template", true);
  }

  const { data, error } = await query;

  if (error) throw error;

  return (data || []).map(parseChecklist);
}

/**
 * Get checklist templates
 */
export async function getChecklistTemplates(workspaceId: string): Promise<Checklist[]> {
  return getChecklists({ workspaceId, templatesOnly: true });
}

/**
 * Create a checklist
 */
export async function createChecklist(checklist: ChecklistInsert): Promise<Checklist> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("checklists")
    .insert(checklist)
    .select("*, items:checklist_items(*)")
    .single();

  if (error) throw error;

  return parseChecklist(data);
}

/**
 * Update a checklist
 */
export async function updateChecklist(
  checklistId: string,
  updates: ChecklistUpdate
): Promise<Checklist> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("checklists")
    .update(updates)
    .eq("id", checklistId)
    .select("*, items:checklist_items(*)")
    .single();

  if (error) throw error;

  return parseChecklist(data);
}

/**
 * Delete a checklist
 */
export async function deleteChecklist(checklistId: string): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase.from("checklists").delete().eq("id", checklistId);

  if (error) throw error;
}

/**
 * Add an item to a checklist
 */
export async function addChecklistItem(item: ChecklistItemInsert): Promise<ChecklistItem> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("checklist_items")
    .insert(item)
    .select()
    .single();

  if (error) throw error;

  return data;
}

/**
 * Update a checklist item
 */
export async function updateChecklistItem(
  itemId: string,
  updates: ChecklistItemUpdate
): Promise<ChecklistItem> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("checklist_items")
    .update(updates)
    .eq("id", itemId)
    .select()
    .single();

  if (error) throw error;

  return data;
}

/**
 * Toggle checklist item completion
 */
export async function toggleChecklistItem(
  itemId: string,
  userId?: string
): Promise<ChecklistItem> {
  const supabase = createClient();

  const { data: item } = await supabase
    .from("checklist_items")
    .select("completed")
    .eq("id", itemId)
    .single();

  const newCompleted = !item?.completed;

  return updateChecklistItem(itemId, {
    completed: newCompleted,
    completed_by: newCompleted ? userId : null,
    completed_at: newCompleted ? new Date().toISOString() : null,
  });
}

/**
 * Delete a checklist item
 */
export async function deleteChecklistItem(itemId: string): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase.from("checklist_items").delete().eq("id", itemId);

  if (error) throw error;
}

/**
 * Create a checklist from a template
 */
export async function createChecklistFromTemplate(
  templateId: string,
  options: {
    workspaceId: string;
    fileId?: string;
    projectId?: string;
    name?: string;
  }
): Promise<Checklist> {
  const supabase = createClient();

  // Get the template
  const { data: template, error: templateError } = await supabase
    .from("checklists")
    .select("*, items:checklist_items(*)")
    .eq("id", templateId)
    .eq("is_template", true)
    .single();

  if (templateError || !template) throw new Error("Template not found");

  // Create new checklist
  const { data: checklist, error: checklistError } = await supabase
    .from("checklists")
    .insert({
      workspace_id: options.workspaceId,
      file_id: options.fileId,
      project_id: options.projectId,
      name: options.name || template.name,
      description: template.description,
      is_template: false,
    })
    .select()
    .single();

  if (checklistError) throw checklistError;

  // Copy items
  if (template.items && template.items.length > 0) {
    const items = template.items.map((item: ChecklistItem) => ({
      checklist_id: checklist.id,
      text: item.text,
      required: item.required,
      sort_order: item.sort_order,
    }));

    await supabase.from("checklist_items").insert(items);
  }

  // Return the full checklist with items
  return getChecklists({ fileId: options.fileId, projectId: options.projectId }).then(
    (checklists) => checklists.find((c) => c.id === checklist.id)!
  );
}

// ====================================
// VARIABLE SUBSTITUTION
// ====================================

/**
 * Extract variable names from a template string
 */
export function extractVariables(content: string): string[] {
  const regex = /\{([a-z_]+)\}/g;
  const matches = content.match(regex);
  if (!matches) return [];

  return [...new Set(matches.map((m) => m.slice(1, -1)))];
}

/**
 * Replace variables in a template string with values
 */
export function replaceVariables(
  content: string,
  values: Record<string, string>
): string {
  let result = content;

  for (const [key, value] of Object.entries(values)) {
    const regex = new RegExp(`\\{${key}\\}`, "g");
    result = result.replace(regex, value);
  }

  return result;
}

/**
 * Get default values for template variables based on context
 */
export function getDefaultVariableValues(context: {
  clientName?: string;
  projectName?: string;
  fileName?: string;
  authorName?: string;
  version?: number;
}): Record<string, string> {
  return {
    client_name: context.clientName || "",
    project_name: context.projectName || "",
    file_name: context.fileName || "",
    author_name: context.authorName || "",
    version: context.version ? `v${context.version}` : "",
    date: new Date().toLocaleDateString("fr-FR"),
  };
}

// ====================================
// EXPORT/IMPORT
// ====================================

export interface ExportedTemplate {
  type: "project" | "annotation" | "checklist";
  version: string;
  data: ProjectTemplate | AnnotationTemplate | Checklist;
}

/**
 * Export a template to JSON
 */
export function exportTemplate(
  template: ProjectTemplate | AnnotationTemplate | Checklist,
  type: "project" | "annotation" | "checklist"
): string {
  const exported: ExportedTemplate = {
    type,
    version: "1.0",
    data: template,
  };

  return JSON.stringify(exported, null, 2);
}

/**
 * Import a template from JSON
 */
export function parseImportedTemplate(json: string): ExportedTemplate {
  try {
    const imported = JSON.parse(json);

    if (!imported.type || !imported.version || !imported.data) {
      throw new Error("Invalid template format");
    }

    return imported;
  } catch {
    throw new Error("Invalid JSON format");
  }
}

// ====================================
// OFFICIAL TEMPLATES
// ====================================

/**
 * Get official templates (these are predefined, not from database)
 */
export function getOfficialTemplates(): OfficialTemplate[] {
  return OFFICIAL_TEMPLATES;
}

/**
 * Get official template by name
 */
export function getOfficialTemplateByName(name: string): OfficialTemplate | undefined {
  return OFFICIAL_TEMPLATES.find(
    (t) => t.name.toLowerCase() === name.toLowerCase()
  );
}

/**
 * Create a project from an official template
 */
export async function createProjectFromOfficialTemplate(
  templateName: string,
  workspaceId: string,
  projectName: string,
  clientId?: string | null,
  clientName?: string | null,
  clientEmail?: string | null
): Promise<{ projectId: string }> {
  const template = getOfficialTemplateByName(templateName);
  if (!template) throw new Error("Official template not found");

  const supabase = createClient();

  // Create the project
  const description = replaceVariables(template.default_description, {
    client_name: clientName || "",
    project_name: projectName,
  });

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .insert({
      workspace_id: workspaceId,
      name: projectName,
      client_id: clientId,
      client_name: clientName,
      client_email: clientEmail,
    })
    .select()
    .single();

  if (projectError) throw projectError;

  // Create checklist from template
  if (template.checklist_items.length > 0) {
    const { data: checklist } = await supabase
      .from("checklists")
      .insert({
        workspace_id: workspaceId,
        project_id: project.id,
        name: "Checklist projet",
        is_template: false,
      })
      .select()
      .single();

    if (checklist) {
      const items = template.checklist_items.map((item, index) => ({
        checklist_id: checklist.id,
        text: item.text,
        required: item.required,
        sort_order: index,
      }));

      await supabase.from("checklist_items").insert(items);
    }
  }

  return { projectId: project.id };
}

// ====================================
// HELPERS
// ====================================

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseProjectTemplate(data: any): ProjectTemplate {
  return {
    ...data,
    folder_structure: Array.isArray(data.folder_structure)
      ? data.folder_structure
      : [],
    workflow_steps: Array.isArray(data.workflow_steps)
      ? data.workflow_steps
      : [],
    checklist_items: Array.isArray(data.checklist_items)
      ? data.checklist_items
      : [],
    tags: Array.isArray(data.tags) ? data.tags : [],
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseAnnotationTemplate(data: any): AnnotationTemplate {
  return {
    ...data,
    variables: Array.isArray(data.variables) ? data.variables : [],
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseChecklist(data: any): Checklist {
  return {
    ...data,
    items: Array.isArray(data.items)
      ? data.items.sort((a: ChecklistItem, b: ChecklistItem) => a.sort_order - b.sort_order)
      : [],
  };
}

// ====================================
// CATEGORY UTILITIES
// ====================================

export const CATEGORY_LABELS: Record<TemplateCategory, string> = {
  web: "Web",
  mobile: "Mobile",
  print: "Print",
  video: "Video",
  branding: "Branding",
  social: "Social Media",
};

export const CATEGORY_ICONS: Record<TemplateCategory, string> = {
  web: "globe",
  mobile: "smartphone",
  print: "printer",
  video: "play",
  branding: "palette",
  social: "share2",
};

export const CATEGORY_COLORS: Record<TemplateCategory, string> = {
  web: "#3b82f6",
  mobile: "#10b981",
  print: "#06b6d4",
  video: "#f59e0b",
  branding: "#8b5cf6",
  social: "#ec4899",
};

// Re-export from types for convenience
export { OFFICIAL_TEMPLATES, TEMPLATE_VARIABLES };
