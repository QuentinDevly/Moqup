import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import crypto from "crypto";

// Permission levels
export type ApiPermission = "read" | "write" | "admin";

// API Key data
export interface ApiKeyData {
  id: string;
  workspaceId: string;
  name: string;
  permissions: ApiPermission[];
  expiresAt: string | null;
}

// Auth result
export interface ApiAuthResult {
  success: boolean;
  apiKey?: ApiKeyData;
  error?: string;
  statusCode?: number;
}

// Create admin Supabase client for API operations (bypasses RLS)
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

/**
 * Generate a new API key
 * Returns the full key (only shown once) and the hash for storage
 */
export function generateApiKey(): { key: string; hash: string; prefix: string } {
  // Generate a secure random key
  const randomBytes = crypto.randomBytes(32);
  const key = `mq_${randomBytes.toString("base64url")}`;

  // Create hash for storage
  const hash = crypto.createHash("sha256").update(key).digest("hex");

  // Extract prefix for identification
  const prefix = key.substring(0, 12);

  return { key, hash, prefix };
}

/**
 * Hash an API key for comparison
 */
export function hashApiKey(key: string): string {
  return crypto.createHash("sha256").update(key).digest("hex");
}

/**
 * Extract API key from request headers
 */
export function extractApiKey(request: NextRequest): string | null {
  // Check Authorization header first (Bearer token)
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.substring(7);
  }

  // Check X-API-Key header
  const apiKeyHeader = request.headers.get("x-api-key");
  if (apiKeyHeader) {
    return apiKeyHeader;
  }

  return null;
}

/**
 * Authenticate request using API key
 */
export async function authenticateApiKey(request: NextRequest): Promise<ApiAuthResult> {
  const apiKey = extractApiKey(request);

  if (!apiKey) {
    return {
      success: false,
      error: "Missing API key. Provide via Authorization: Bearer <key> or X-API-Key header.",
      statusCode: 401,
    };
  }

  // Validate format
  if (!apiKey.startsWith("mq_")) {
    return {
      success: false,
      error: "Invalid API key format.",
      statusCode: 401,
    };
  }

  const keyHash = hashApiKey(apiKey);
  const supabase = getServiceClient();

  // Look up key
  const { data: keyData, error } = await supabase
    .from("api_keys")
    .select("id, workspace_id, name, permissions, expires_at, revoked_at")
    .eq("key_hash", keyHash)
    .single();

  if (error || !keyData) {
    return {
      success: false,
      error: "Invalid API key.",
      statusCode: 401,
    };
  }

  // Check if revoked
  if (keyData.revoked_at) {
    return {
      success: false,
      error: "API key has been revoked.",
      statusCode: 401,
    };
  }

  // Check if expired
  if (keyData.expires_at && new Date(keyData.expires_at) < new Date()) {
    return {
      success: false,
      error: "API key has expired.",
      statusCode: 401,
    };
  }

  // Update last used timestamp (async, don't wait)
  supabase
    .from("api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", keyData.id)
    .then(() => {});

  return {
    success: true,
    apiKey: {
      id: keyData.id,
      workspaceId: keyData.workspace_id,
      name: keyData.name,
      permissions: keyData.permissions,
      expiresAt: keyData.expires_at,
    },
  };
}

/**
 * Check if API key has required permission
 */
export function hasPermission(
  apiKey: ApiKeyData,
  required: ApiPermission
): boolean {
  // Admin has all permissions
  if (apiKey.permissions.includes("admin")) {
    return true;
  }

  // Write includes read
  if (required === "read" && apiKey.permissions.includes("write")) {
    return true;
  }

  return apiKey.permissions.includes(required);
}

/**
 * Create API error response
 */
export function createApiError(
  message: string,
  statusCode: number = 400,
  details?: Record<string, unknown>
): Response {
  return Response.json(
    {
      error: {
        message,
        code: statusCode,
        ...details,
      },
    },
    { status: statusCode }
  );
}

/**
 * Create API success response with pagination
 */
export function createApiResponse<T>(
  data: T,
  meta?: {
    total?: number;
    page?: number;
    perPage?: number;
    hasMore?: boolean;
  }
): Response {
  const response: { data: T; meta?: typeof meta } = { data };
  if (meta) {
    response.meta = meta;
  }
  return Response.json(response);
}

/**
 * Log API request
 */
export async function logApiRequest(
  apiKeyId: string | null,
  workspaceId: string,
  method: string,
  path: string,
  statusCode: number,
  responseTimeMs: number,
  ipAddress: string | null,
  userAgent: string | null
): Promise<void> {
  const supabase = getServiceClient();

  await supabase.from("api_request_logs").insert({
    api_key_id: apiKeyId,
    workspace_id: workspaceId,
    method,
    path,
    status_code: statusCode,
    response_time_ms: responseTimeMs,
    ip_address: ipAddress,
    user_agent: userAgent,
  });
}

/**
 * Get workspace ID from API key
 */
export async function getWorkspaceFromApiKey(request: NextRequest): Promise<{
  workspaceId: string | null;
  apiKey: ApiKeyData | null;
  error?: Response;
}> {
  const authResult = await authenticateApiKey(request);

  if (!authResult.success || !authResult.apiKey) {
    return {
      workspaceId: null,
      apiKey: null,
      error: createApiError(
        authResult.error || "Authentication failed",
        authResult.statusCode || 401
      ),
    };
  }

  return {
    workspaceId: authResult.apiKey.workspaceId,
    apiKey: authResult.apiKey,
  };
}
