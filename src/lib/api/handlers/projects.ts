import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { ApiKeyData, hasPermission, createApiError, createApiResponse } from "../auth";
import { triggerWebhook } from "@/lib/webhooks-outgoing";

// Create admin Supabase client
function getServiceClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

// Parse pagination params
function getPaginationParams(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const page = parseInt(searchParams.get("page") || "1", 10);
  const perPage = Math.min(parseInt(searchParams.get("per_page") || "20", 10), 100);
  const offset = (page - 1) * perPage;

  return { page, perPage, offset };
}

/**
 * GET /api/v1/projects
 * List all projects in the workspace
 */
export async function listProjects(
  request: NextRequest,
  apiKey: ApiKeyData
): Promise<Response> {
  if (!hasPermission(apiKey, "read")) {
    return createApiError("Insufficient permissions", 403);
  }

  const supabase = getServiceClient();
  const { page, perPage, offset } = getPaginationParams(request);
  const searchParams = request.nextUrl.searchParams;

  // Build query
  let query = supabase
    .from("projects")
    .select("*", { count: "exact" })
    .eq("workspace_id", apiKey.workspaceId)
    .order("created_at", { ascending: false })
    .range(offset, offset + perPage - 1);

  // Filter by status
  const status = searchParams.get("status");
  if (status && ["active", "archived"].includes(status)) {
    query = query.eq("status", status);
  }

  // Filter by client
  const clientId = searchParams.get("client_id");
  if (clientId) {
    query = query.eq("client_id", clientId);
  }

  // Search by name
  const search = searchParams.get("search");
  if (search) {
    query = query.ilike("name", `%${search}%`);
  }

  const { data: projects, error, count } = await query;

  if (error) {
    return createApiError("Failed to fetch projects", 500, { details: error.message });
  }

  return createApiResponse(projects, {
    total: count || 0,
    page,
    perPage,
    hasMore: offset + perPage < (count || 0),
  });
}

/**
 * POST /api/v1/projects
 * Create a new project
 */
export async function createProject(
  request: NextRequest,
  apiKey: ApiKeyData
): Promise<Response> {
  if (!hasPermission(apiKey, "write")) {
    return createApiError("Insufficient permissions", 403);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return createApiError("Invalid JSON body", 400);
  }

  const { name, client_id, client_name, client_email, notify_client_on_upload } = body;

  if (!name || typeof name !== "string") {
    return createApiError("name is required", 400);
  }

  const supabase = getServiceClient();

  const { data: project, error } = await supabase
    .from("projects")
    .insert({
      workspace_id: apiKey.workspaceId,
      name,
      client_id: client_id || null,
      client_name: client_name || null,
      client_email: client_email || null,
      notify_client_on_upload: notify_client_on_upload ?? true,
    })
    .select()
    .single();

  if (error) {
    return createApiError("Failed to create project", 500, { details: error.message });
  }

  // Trigger webhook
  await triggerWebhook(apiKey.workspaceId, "project.created", {
    project,
  });

  return createApiResponse(project);
}

/**
 * GET /api/v1/projects/:id
 * Get a single project by ID
 */
export async function getProject(
  request: NextRequest,
  apiKey: ApiKeyData,
  projectId: string
): Promise<Response> {
  if (!hasPermission(apiKey, "read")) {
    return createApiError("Insufficient permissions", 403);
  }

  const supabase = getServiceClient();

  const { data: project, error } = await supabase
    .from("projects")
    .select("*, client:clients(*)")
    .eq("id", projectId)
    .eq("workspace_id", apiKey.workspaceId)
    .single();

  if (error || !project) {
    return createApiError("Project not found", 404);
  }

  return createApiResponse(project);
}

/**
 * PATCH /api/v1/projects/:id
 * Update a project
 */
export async function updateProject(
  request: NextRequest,
  apiKey: ApiKeyData,
  projectId: string
): Promise<Response> {
  if (!hasPermission(apiKey, "write")) {
    return createApiError("Insufficient permissions", 403);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return createApiError("Invalid JSON body", 400);
  }

  const supabase = getServiceClient();

  // Build update object with allowed fields only
  const allowedFields = [
    "name",
    "client_id",
    "client_name",
    "client_email",
    "notify_client_on_upload",
    "status",
    "share_password",
  ];
  const updateData: Record<string, unknown> = {};

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      updateData[field] = body[field];
    }
  }

  if (Object.keys(updateData).length === 0) {
    return createApiError("No valid fields to update", 400);
  }

  // Validate status if provided
  if (updateData.status && !["active", "archived"].includes(updateData.status as string)) {
    return createApiError("Invalid status. Must be 'active' or 'archived'", 400);
  }

  const { data: project, error } = await supabase
    .from("projects")
    .update(updateData)
    .eq("id", projectId)
    .eq("workspace_id", apiKey.workspaceId)
    .select()
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return createApiError("Project not found", 404);
    }
    return createApiError("Failed to update project", 500, { details: error.message });
  }

  // Trigger webhook
  await triggerWebhook(apiKey.workspaceId, "project.updated", {
    project,
    changes: updateData,
  });

  return createApiResponse(project);
}

/**
 * DELETE /api/v1/projects/:id
 * Delete a project
 */
export async function deleteProject(
  request: NextRequest,
  apiKey: ApiKeyData,
  projectId: string
): Promise<Response> {
  if (!hasPermission(apiKey, "admin")) {
    return createApiError("Insufficient permissions. Admin access required.", 403);
  }

  const supabase = getServiceClient();

  // Get project first for webhook
  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .eq("workspace_id", apiKey.workspaceId)
    .single();

  if (!project) {
    return createApiError("Project not found", 404);
  }

  const { error } = await supabase
    .from("projects")
    .delete()
    .eq("id", projectId)
    .eq("workspace_id", apiKey.workspaceId);

  if (error) {
    return createApiError("Failed to delete project", 500, { details: error.message });
  }

  // Trigger webhook
  await triggerWebhook(apiKey.workspaceId, "project.deleted", {
    project_id: projectId,
    project_name: project.name,
  });

  return new Response(null, { status: 204 });
}
