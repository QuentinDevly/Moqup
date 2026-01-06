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
 * GET /api/v1/clients
 * List all clients in the workspace
 */
export async function listClients(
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
    .from("clients")
    .select("*", { count: "exact" })
    .eq("workspace_id", apiKey.workspaceId)
    .order("created_at", { ascending: false })
    .range(offset, offset + perPage - 1);

  // Search by name or email
  const search = searchParams.get("search");
  if (search) {
    query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%`);
  }

  const { data: clients, error, count } = await query;

  if (error) {
    return createApiError("Failed to fetch clients", 500, { details: error.message });
  }

  return createApiResponse(clients, {
    total: count || 0,
    page,
    perPage,
    hasMore: offset + perPage < (count || 0),
  });
}

/**
 * POST /api/v1/clients
 * Create a new client
 */
export async function createClientRecord(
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

  const { name, email } = body;

  if (!name || typeof name !== "string") {
    return createApiError("name is required", 400);
  }

  const supabase = getServiceClient();

  const { data: client, error } = await supabase
    .from("clients")
    .insert({
      workspace_id: apiKey.workspaceId,
      name,
      email: email || null,
    })
    .select()
    .single();

  if (error) {
    return createApiError("Failed to create client", 500, { details: error.message });
  }

  // Trigger webhook
  await triggerWebhook(apiKey.workspaceId, "client.created", {
    client,
  });

  return createApiResponse(client);
}

/**
 * GET /api/v1/clients/:id
 * Get a single client by ID
 */
export async function getClient(
  request: NextRequest,
  apiKey: ApiKeyData,
  clientId: string
): Promise<Response> {
  if (!hasPermission(apiKey, "read")) {
    return createApiError("Insufficient permissions", 403);
  }

  const supabase = getServiceClient();

  const { data: client, error } = await supabase
    .from("clients")
    .select(`
      *,
      projects(id, name, status, created_at)
    `)
    .eq("id", clientId)
    .eq("workspace_id", apiKey.workspaceId)
    .single();

  if (error || !client) {
    return createApiError("Client not found", 404);
  }

  return createApiResponse(client);
}

/**
 * PATCH /api/v1/clients/:id
 * Update a client
 */
export async function updateClient(
  request: NextRequest,
  apiKey: ApiKeyData,
  clientId: string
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
  const allowedFields = ["name", "email"];
  const updateData: Record<string, unknown> = {};

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      updateData[field] = body[field];
    }
  }

  if (Object.keys(updateData).length === 0) {
    return createApiError("No valid fields to update", 400);
  }

  const { data: client, error } = await supabase
    .from("clients")
    .update(updateData)
    .eq("id", clientId)
    .eq("workspace_id", apiKey.workspaceId)
    .select()
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return createApiError("Client not found", 404);
    }
    return createApiError("Failed to update client", 500, { details: error.message });
  }

  return createApiResponse(client);
}

/**
 * DELETE /api/v1/clients/:id
 * Delete a client
 */
export async function deleteClient(
  request: NextRequest,
  apiKey: ApiKeyData,
  clientId: string
): Promise<Response> {
  if (!hasPermission(apiKey, "admin")) {
    return createApiError("Insufficient permissions. Admin access required.", 403);
  }

  const supabase = getServiceClient();

  // Get client first
  const { data: client } = await supabase
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .eq("workspace_id", apiKey.workspaceId)
    .single();

  if (!client) {
    return createApiError("Client not found", 404);
  }

  const { error } = await supabase
    .from("clients")
    .delete()
    .eq("id", clientId)
    .eq("workspace_id", apiKey.workspaceId);

  if (error) {
    return createApiError("Failed to delete client", 500, { details: error.message });
  }

  return new Response(null, { status: 204 });
}
