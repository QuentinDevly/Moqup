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
 * GET /api/v1/projects/:projectId/files
 * List all files in a project
 */
export async function listProjectFiles(
  request: NextRequest,
  apiKey: ApiKeyData,
  projectId: string
): Promise<Response> {
  if (!hasPermission(apiKey, "read")) {
    return createApiError("Insufficient permissions", 403);
  }

  const supabase = getServiceClient();
  const { page, perPage, offset } = getPaginationParams(request);
  const searchParams = request.nextUrl.searchParams;

  // Verify project belongs to workspace
  const { data: project } = await supabase
    .from("projects")
    .select("id")
    .eq("id", projectId)
    .eq("workspace_id", apiKey.workspaceId)
    .single();

  if (!project) {
    return createApiError("Project not found", 404);
  }

  // Build query
  let query = supabase
    .from("files")
    .select("*", { count: "exact" })
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .range(offset, offset + perPage - 1);

  // Filter by status
  const status = searchParams.get("status");
  if (status && ["draft", "review", "approved", "rejected"].includes(status)) {
    query = query.eq("status", status);
  }

  // Filter by type
  const type = searchParams.get("type");
  if (type && ["image", "video", "pdf"].includes(type)) {
    query = query.eq("type", type);
  }

  const { data: files, error, count } = await query;

  if (error) {
    return createApiError("Failed to fetch files", 500, { details: error.message });
  }

  return createApiResponse(files, {
    total: count || 0,
    page,
    perPage,
    hasMore: offset + perPage < (count || 0),
  });
}

/**
 * POST /api/v1/projects/:projectId/files
 * Create a new file (upload metadata)
 */
export async function createFile(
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

  const { title, type, url, thumbnail_url, status, duration, page_count, size } = body;

  if (!title || typeof title !== "string") {
    return createApiError("title is required", 400);
  }

  if (!type || !["image", "video", "pdf"].includes(type)) {
    return createApiError("type must be 'image', 'video', or 'pdf'", 400);
  }

  if (!url || typeof url !== "string") {
    return createApiError("url is required", 400);
  }

  const supabase = getServiceClient();

  // Verify project belongs to workspace
  const { data: project } = await supabase
    .from("projects")
    .select("id, name")
    .eq("id", projectId)
    .eq("workspace_id", apiKey.workspaceId)
    .single();

  if (!project) {
    return createApiError("Project not found", 404);
  }

  const { data: file, error } = await supabase
    .from("files")
    .insert({
      project_id: projectId,
      title,
      type,
      url,
      thumbnail_url: thumbnail_url || null,
      status: status || "draft",
      duration: duration || null,
      page_count: page_count || null,
      size: size || null,
    })
    .select()
    .single();

  if (error) {
    return createApiError("Failed to create file", 500, { details: error.message });
  }

  // Trigger webhook
  await triggerWebhook(apiKey.workspaceId, "file.uploaded", {
    file,
    project: {
      id: project.id,
      name: project.name,
    },
  });

  return createApiResponse(file);
}

/**
 * GET /api/v1/files/:id
 * Get a single file by ID
 */
export async function getFile(
  request: NextRequest,
  apiKey: ApiKeyData,
  fileId: string
): Promise<Response> {
  if (!hasPermission(apiKey, "read")) {
    return createApiError("Insufficient permissions", 403);
  }

  const supabase = getServiceClient();

  // Join with projects to verify workspace ownership
  const { data: file, error } = await supabase
    .from("files")
    .select(`
      *,
      project:projects!inner(
        id,
        name,
        workspace_id
      ),
      versions:file_versions(*)
    `)
    .eq("id", fileId)
    .eq("project.workspace_id", apiKey.workspaceId)
    .single();

  if (error || !file) {
    return createApiError("File not found", 404);
  }

  return createApiResponse(file);
}

/**
 * PATCH /api/v1/files/:id
 * Update a file
 */
export async function updateFile(
  request: NextRequest,
  apiKey: ApiKeyData,
  fileId: string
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

  // Get current file with project info
  const { data: currentFile } = await supabase
    .from("files")
    .select(`
      *,
      project:projects!inner(
        id,
        name,
        workspace_id
      )
    `)
    .eq("id", fileId)
    .single();

  if (!currentFile || currentFile.project.workspace_id !== apiKey.workspaceId) {
    return createApiError("File not found", 404);
  }

  // Build update object with allowed fields only
  const allowedFields = ["title", "status", "url", "thumbnail_url"];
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
  if (updateData.status && !["draft", "review", "approved", "rejected"].includes(updateData.status as string)) {
    return createApiError("Invalid status. Must be 'draft', 'review', 'approved', or 'rejected'", 400);
  }

  const oldStatus = currentFile.status;

  const { data: file, error } = await supabase
    .from("files")
    .update(updateData)
    .eq("id", fileId)
    .select()
    .single();

  if (error) {
    return createApiError("Failed to update file", 500, { details: error.message });
  }

  // Trigger webhook if status changed
  if (updateData.status && updateData.status !== oldStatus) {
    await triggerWebhook(apiKey.workspaceId, "file.status_changed", {
      file,
      project: {
        id: currentFile.project.id,
        name: currentFile.project.name,
      },
      old_status: oldStatus,
      new_status: updateData.status,
    });
  }

  return createApiResponse(file);
}

/**
 * DELETE /api/v1/files/:id
 * Delete a file
 */
export async function deleteFile(
  request: NextRequest,
  apiKey: ApiKeyData,
  fileId: string
): Promise<Response> {
  if (!hasPermission(apiKey, "write")) {
    return createApiError("Insufficient permissions", 403);
  }

  const supabase = getServiceClient();

  // Get file with project to verify ownership
  const { data: file } = await supabase
    .from("files")
    .select(`
      *,
      project:projects!inner(
        id,
        name,
        workspace_id
      )
    `)
    .eq("id", fileId)
    .single();

  if (!file || file.project.workspace_id !== apiKey.workspaceId) {
    return createApiError("File not found", 404);
  }

  const { error } = await supabase
    .from("files")
    .delete()
    .eq("id", fileId);

  if (error) {
    return createApiError("Failed to delete file", 500, { details: error.message });
  }

  // Trigger webhook
  await triggerWebhook(apiKey.workspaceId, "file.deleted", {
    file_id: fileId,
    file_title: file.title,
    project: {
      id: file.project.id,
      name: file.project.name,
    },
  });

  return new Response(null, { status: 204 });
}
