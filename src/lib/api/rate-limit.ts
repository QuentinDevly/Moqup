import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { createApiError } from "./auth";

// Rate limit configuration
export interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Max requests per window
}

// Rate limit result
export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  reset: number; // Unix timestamp when limit resets
  limit: number;
  retryAfter?: number; // Seconds to wait if rate limited
}

// Default rate limits by plan
export const RATE_LIMITS: Record<string, RateLimitConfig> = {
  free: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 60, // 60 requests per minute
  },
  solo: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 300, // 300 requests per minute
  },
  team: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 1000, // 1000 requests per minute
  },
};

// In-memory cache for rate limiting (faster than DB for hot path)
const rateLimitCache = new Map<
  string,
  { count: number; windowStart: number; windowEnd: number }
>();

// Clean up old cache entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of rateLimitCache.entries()) {
    if (now > value.windowEnd) {
      rateLimitCache.delete(key);
    }
  }
}, 60 * 1000); // Clean every minute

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

/**
 * Get rate limit config for a workspace
 */
export async function getRateLimitConfig(
  workspaceId: string
): Promise<RateLimitConfig> {
  const supabase = getServiceClient();

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("plan")
    .eq("id", workspaceId)
    .single();

  const plan = workspace?.plan || "free";
  return RATE_LIMITS[plan] || RATE_LIMITS.free;
}

/**
 * Check rate limit for an API key
 * Uses in-memory cache for performance, persists to DB periodically
 */
export async function checkRateLimit(
  apiKeyId: string,
  workspaceId: string,
  config?: RateLimitConfig
): Promise<RateLimitResult> {
  const rateLimitConfig = config || (await getRateLimitConfig(workspaceId));
  const now = Date.now();
  const windowStart = Math.floor(now / rateLimitConfig.windowMs) * rateLimitConfig.windowMs;
  const windowEnd = windowStart + rateLimitConfig.windowMs;
  const cacheKey = `${apiKeyId}:${windowStart}`;

  // Check cache first
  let cacheEntry = rateLimitCache.get(cacheKey);

  if (!cacheEntry || now > cacheEntry.windowEnd) {
    // New window, reset counter
    cacheEntry = { count: 0, windowStart, windowEnd };
    rateLimitCache.set(cacheKey, cacheEntry);

    // Persist to DB (async, don't wait)
    persistRateLimit(apiKeyId, windowStart, 1);
  }

  // Increment counter
  cacheEntry.count++;

  // Check if over limit
  const allowed = cacheEntry.count <= rateLimitConfig.maxRequests;
  const remaining = Math.max(0, rateLimitConfig.maxRequests - cacheEntry.count);
  const reset = Math.ceil(windowEnd / 1000); // Unix timestamp in seconds

  // Persist count update periodically (every 10 requests)
  if (cacheEntry.count % 10 === 0) {
    persistRateLimit(apiKeyId, windowStart, cacheEntry.count);
  }

  return {
    allowed,
    remaining,
    reset,
    limit: rateLimitConfig.maxRequests,
    retryAfter: allowed ? undefined : Math.ceil((windowEnd - now) / 1000),
  };
}

/**
 * Persist rate limit count to database
 */
async function persistRateLimit(
  apiKeyId: string,
  windowStart: number,
  count: number
): Promise<void> {
  const supabase = getServiceClient();
  const windowStartIso = new Date(windowStart).toISOString();

  await supabase.from("api_rate_limits").upsert(
    {
      api_key_id: apiKeyId,
      window_start: windowStartIso,
      request_count: count,
    },
    {
      onConflict: "api_key_id,window_start",
    }
  );
}

/**
 * Add rate limit headers to response
 */
export function addRateLimitHeaders(
  headers: Headers,
  result: RateLimitResult
): void {
  headers.set("X-RateLimit-Limit", result.limit.toString());
  headers.set("X-RateLimit-Remaining", result.remaining.toString());
  headers.set("X-RateLimit-Reset", result.reset.toString());

  if (result.retryAfter) {
    headers.set("Retry-After", result.retryAfter.toString());
  }
}

/**
 * Create rate limit error response
 */
export function createRateLimitError(result: RateLimitResult): Response {
  const headers = new Headers();
  addRateLimitHeaders(headers, result);

  return new Response(
    JSON.stringify({
      error: {
        message: "Rate limit exceeded. Please try again later.",
        code: 429,
        retryAfter: result.retryAfter,
      },
    }),
    {
      status: 429,
      headers: {
        ...Object.fromEntries(headers),
        "Content-Type": "application/json",
      },
    }
  );
}

/**
 * Rate limit middleware
 */
export async function rateLimitMiddleware(
  request: NextRequest,
  apiKeyId: string,
  workspaceId: string
): Promise<{ allowed: boolean; result: RateLimitResult; error?: Response }> {
  const result = await checkRateLimit(apiKeyId, workspaceId);

  if (!result.allowed) {
    return {
      allowed: false,
      result,
      error: createRateLimitError(result),
    };
  }

  return { allowed: true, result };
}

/**
 * Get rate limit info without incrementing counter
 */
export async function getRateLimitInfo(
  apiKeyId: string,
  workspaceId: string
): Promise<{
  used: number;
  remaining: number;
  limit: number;
  resetsAt: Date;
}> {
  const config = await getRateLimitConfig(workspaceId);
  const now = Date.now();
  const windowStart = Math.floor(now / config.windowMs) * config.windowMs;
  const windowEnd = windowStart + config.windowMs;
  const cacheKey = `${apiKeyId}:${windowStart}`;

  const cacheEntry = rateLimitCache.get(cacheKey);
  const used = cacheEntry?.count || 0;

  return {
    used,
    remaining: Math.max(0, config.maxRequests - used),
    limit: config.maxRequests,
    resetsAt: new Date(windowEnd),
  };
}
