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
 * GET /api/v1/files/:fileId/annotations
 * List all annotations on a file
 */
export async function listFileAnnotations(
  request: NextRequest,
  apiKey: ApiKeyData,
  fileId: string
): Promise<Response> {
  if (!hasPermission(apiKey, "read")) {
    return createApiError("Insufficient permissions", 403);
  }

  const supabase = getServiceClient();
  const { page, perPage, offset } = getPaginationParams(request);
  const searchParams = request.nextUrl.searchParams;

  // Verify file belongs to workspace
  const { data: file } = await supabase
    .from("files")
    .select(`
      id,
      project:projects!inner(
        id,
        workspace_id
      )
    `)
    .eq("id", fileId)
    .single();

  const project = Array.isArray(file?.project) ? file.project[0] : file?.project;
  if (!file || !project || project.workspace_id !== apiKey.workspaceId) {
    return createApiError("File not found", 404);
  }

  // Build query
  let query = supabase
    .from("annotations")
    .select(`
      *,
      replies:annotation_replies(*)
    `, { count: "exact" })
    .eq("file_id", fileId)
    .is("parent_id", null) // Only top-level annotations
    .order("created_at", { ascending: false })
    .range(offset, offset + perPage - 1);

  // Filter by resolved status
  const resolved = searchParams.get("resolved");
  if (resolved !== null) {
    query = query.eq("resolved", resolved === "true");
  }

  const { data: annotations, error, count } = await query;

  if (error) {
    return createApiError("Failed to fetch annotations", 500, { details: error.message });
  }

  return createApiResponse(annotations, {
    total: count || 0,
    page,
    perPage,
    hasMore: offset + perPage < (count || 0),
  });
}

/**
 * POST /api/v1/files/:fileId/annotations
 * Create a new annotation on a file
 */
export async function createAnnotation(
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

  const {
    author_name,
    comment,
    x_percent,
    y_percent,
    timestamp,
    page_number,
    parent_id,
  } = body;

  if (!author_name || typeof author_name !== "string") {
    return createApiError("author_name is required", 400);
  }

  if (!comment || typeof comment !== "string") {
    return createApiError("comment is required", 400);
  }

  if (typeof x_percent !== "number" || x_percent < 0 || x_percent > 100) {
    return createApiError("x_percent must be a number between 0 and 100", 400);
  }

  if (typeof y_percent !== "number" || y_percent < 0 || y_percent > 100) {
    return createApiError("y_percent must be a number between 0 and 100", 400);
  }

  const supabase = getServiceClient();

  // Verify file belongs to workspace and get project info
  const { data: file } = await supabase
    .from("files")
    .select(`
      id,
      title,
      project:projects!inner(
        id,
        name,
        workspace_id
      )
    `)
    .eq("id", fileId)
    .single();

  const fileProject = Array.isArray(file?.project) ? file.project[0] : file?.project;
  if (!file || !fileProject || fileProject.workspace_id !== apiKey.workspaceId) {
    return createApiError("File not found", 404);
  }

  const { data: annotation, error } = await supabase
    .from("annotations")
    .insert({
      file_id: fileId,
      author_name,
      comment,
      x_percent,
      y_percent,
      timestamp: timestamp || null,
      page_number: page_number || null,
      parent_id: parent_id || null,
    })
    .select()
    .single();

  if (error) {
    return createApiError("Failed to create annotation", 500, { details: error.message });
  }

  // Trigger webhook
  await triggerWebhook(apiKey.workspaceId, "annotation.created", {
    annotation,
    file: {
      id: file.id,
      title: file.title,
    },
    project: {
      id: fileProject.id,
      name: fileProject.name,
    },
  });

  return createApiResponse(annotation);
}

/**
 * GET /api/v1/annotations/:id
 * Get a single annotation by ID
 */
export async function getAnnotation(
  request: NextRequest,
  apiKey: ApiKeyData,
  annotationId: string
): Promise<Response> {
  if (!hasPermission(apiKey, "read")) {
    return createApiError("Insufficient permissions", 403);
  }

  const supabase = getServiceClient();

  const { data: annotation, error } = await supabase
    .from("annotations")
    .select(`
      *,
      replies:annotation_replies(*),
      file:files!inner(
        id,
        title,
        project:projects!inner(
          id,
          name,
          workspace_id
        )
      )
    `)
    .eq("id", annotationId)
    .single();

  if (error || !annotation) {
    return createApiError("Annotation not found", 404);
  }

  // Verify workspace ownership
  const annotationFile = Array.isArray(annotation.file) ? annotation.file[0] : annotation.file;
  const annotationProject = Array.isArray(annotationFile?.project) ? annotationFile.project[0] : annotationFile?.project;
  if (!annotationFile || !annotationProject || annotationProject.workspace_id !== apiKey.workspaceId) {
    return createApiError("Annotation not found", 404);
  }

  return createApiResponse(annotation);
}

/**
 * PATCH /api/v1/annotations/:id
 * Update an annotation (resolve/unresolve, edit comment)
 */
export async function updateAnnotation(
  request: NextRequest,
  apiKey: ApiKeyData,
  annotationId: string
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

  // Get current annotation
  const { data: currentAnnotation } = await supabase
    .from("annotations")
    .select(`
      *,
      file:files!inner(
        id,
        title,
        project:projects!inner(
          id,
          name,
          workspace_id
        )
      )
    `)
    .eq("id", annotationId)
    .single();

  const currentFile = Array.isArray(currentAnnotation?.file) ? currentAnnotation.file[0] : currentAnnotation?.file;
  const currentProject = Array.isArray(currentFile?.project) ? currentFile.project[0] : currentFile?.project;
  if (!currentAnnotation || !currentFile || !currentProject || currentProject.workspace_id !== apiKey.workspaceId) {
    return createApiError("Annotation not found", 404);
  }

  // Build update object
  const allowedFields = ["comment", "resolved"];
  const updateData: Record<string, unknown> = {};

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      updateData[field] = body[field];
    }
  }

  if (Object.keys(updateData).length === 0) {
    return createApiError("No valid fields to update", 400);
  }

  const wasResolved = currentAnnotation.resolved;

  const { data: annotation, error } = await supabase
    .from("annotations")
    .update(updateData)
    .eq("id", annotationId)
    .select()
    .single();

  if (error) {
    return createApiError("Failed to update annotation", 500, { details: error.message });
  }

  // Trigger webhook if resolved status changed
  if (updateData.resolved !== undefined && updateData.resolved !== wasResolved) {
    await triggerWebhook(apiKey.workspaceId, "annotation.resolved", {
      annotation,
      file: {
        id: currentAnnotation.file.id,
        title: currentAnnotation.file.title,
      },
      project: {
        id: currentAnnotation.file.project.id,
        name: currentAnnotation.file.project.name,
      },
      resolved: updateData.resolved,
    });
  }

  return createApiResponse(annotation);
}

/**
 * DELETE /api/v1/annotations/:id
 * Delete an annotation
 */
export async function deleteAnnotation(
  request: NextRequest,
  apiKey: ApiKeyData,
  annotationId: string
): Promise<Response> {
  if (!hasPermission(apiKey, "write")) {
    return createApiError("Insufficient permissions", 403);
  }

  const supabase = getServiceClient();

  // Get annotation with project info
  const { data: annotation } = await supabase
    .from("annotations")
    .select(`
      *,
      file:files!inner(
        id,
        project:projects!inner(
          id,
          workspace_id
        )
      )
    `)
    .eq("id", annotationId)
    .single();

  const delFile = Array.isArray(annotation?.file) ? annotation.file[0] : annotation?.file;
  const delProject = Array.isArray(delFile?.project) ? delFile.project[0] : delFile?.project;
  if (!annotation || !delFile || !delProject || delProject.workspace_id !== apiKey.workspaceId) {
    return createApiError("Annotation not found", 404);
  }

  const { error } = await supabase
    .from("annotations")
    .delete()
    .eq("id", annotationId);

  if (error) {
    return createApiError("Failed to delete annotation", 500, { details: error.message });
  }

  return new Response(null, { status: 204 });
}
