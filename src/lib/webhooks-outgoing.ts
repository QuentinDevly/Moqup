import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

// Webhook event types
export type WebhookEventType =
  | "project.created"
  | "project.updated"
  | "project.deleted"
  | "file.uploaded"
  | "file.status_changed"
  | "file.deleted"
  | "annotation.created"
  | "annotation.resolved"
  | "client.created";

// Webhook payload structure
export interface WebhookPayload {
  id: string;
  event: WebhookEventType;
  created_at: string;
  data: Record<string, unknown>;
  workspace_id: string;
}

// Webhook delivery result
export interface WebhookDeliveryResult {
  success: boolean;
  statusCode?: number;
  error?: string;
  responseBody?: string;
}

// Max retries for failed webhooks
const MAX_RETRIES = 3;

// Retry delays in milliseconds (exponential backoff)
const RETRY_DELAYS = [5000, 30000, 120000]; // 5s, 30s, 2min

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
 * Generate webhook signature
 */
export function generateWebhookSignature(
  payload: string,
  secret: string,
  timestamp: number
): string {
  const signedPayload = `${timestamp}.${payload}`;
  const signature = crypto
    .createHmac("sha256", secret)
    .update(signedPayload)
    .digest("hex");

  return `t=${timestamp},v1=${signature}`;
}

/**
 * Verify webhook signature (for incoming webhooks)
 */
export function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string,
  tolerance = 300 // 5 minutes
): boolean {
  const parts = signature.split(",");
  const timestampPart = parts.find((p) => p.startsWith("t="));
  const signaturePart = parts.find((p) => p.startsWith("v1="));

  if (!timestampPart || !signaturePart) {
    return false;
  }

  const timestamp = parseInt(timestampPart.substring(2), 10);
  const expectedSignature = signaturePart.substring(3);

  // Check timestamp is within tolerance
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > tolerance) {
    return false;
  }

  // Compute expected signature
  const signedPayload = `${timestamp}.${payload}`;
  const computedSignature = crypto
    .createHmac("sha256", secret)
    .update(signedPayload)
    .digest("hex");

  return crypto.timingSafeEqual(
    Buffer.from(expectedSignature),
    Buffer.from(computedSignature)
  );
}

/**
 * Send webhook to a single endpoint
 */
async function sendWebhook(
  url: string,
  secret: string,
  payload: WebhookPayload
): Promise<WebhookDeliveryResult> {
  const payloadString = JSON.stringify(payload);
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = generateWebhookSignature(payloadString, secret, timestamp);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000); // 30s timeout

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Moqup-Signature": signature,
        "X-Moqup-Timestamp": timestamp.toString(),
        "X-Moqup-Event": payload.event,
        "X-Moqup-Delivery": payload.id,
        "User-Agent": "Moqup-Webhook/1.0",
      },
      body: payloadString,
      signal: controller.signal,
    });

    clearTimeout(timeout);

    const responseBody = await response.text();

    return {
      success: response.ok,
      statusCode: response.status,
      responseBody: responseBody.substring(0, 1000), // Limit stored response
      error: response.ok ? undefined : `HTTP ${response.status}`,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return {
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * Trigger webhooks for an event
 */
export async function triggerWebhook(
  workspaceId: string,
  event: WebhookEventType,
  data: Record<string, unknown>
): Promise<void> {
  const supabase = getServiceClient();

  // Get all enabled webhook endpoints for this workspace and event
  const { data: endpoints, error } = await supabase
    .from("webhook_endpoints")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("enabled", true)
    .contains("events", [event]);

  if (error || !endpoints || endpoints.length === 0) {
    return;
  }

  // Create payload
  const payload: WebhookPayload = {
    id: crypto.randomUUID(),
    event,
    created_at: new Date().toISOString(),
    data,
    workspace_id: workspaceId,
  };

  // Send to all endpoints (in parallel)
  await Promise.all(
    endpoints.map((endpoint) => deliverWebhook(endpoint, payload))
  );
}

/**
 * Deliver webhook to an endpoint with retry logic
 */
async function deliverWebhook(
  endpoint: {
    id: string;
    url: string;
    secret: string;
    failure_count: number;
  },
  payload: WebhookPayload
): Promise<void> {
  const supabase = getServiceClient();

  // Create log entry
  const { data: logEntry } = await supabase
    .from("api_webhook_logs")
    .insert({
      webhook_endpoint_id: endpoint.id,
      event_type: payload.event,
      payload: payload as unknown as Record<string, unknown>,
      status: "pending",
    })
    .select()
    .single();

  if (!logEntry) {
    console.error("Failed to create webhook log entry");
    return;
  }

  // Attempt delivery
  const result = await sendWebhook(endpoint.url, endpoint.secret, payload);

  if (result.success) {
    // Success - update log and endpoint
    await Promise.all([
      supabase
        .from("api_webhook_logs")
        .update({
          status: "success",
          response_code: result.statusCode,
          response_body: result.responseBody,
          delivered_at: new Date().toISOString(),
        })
        .eq("id", logEntry.id),
      supabase
        .from("webhook_endpoints")
        .update({
          last_triggered_at: new Date().toISOString(),
          last_response_code: result.statusCode,
          last_error: null,
          failure_count: 0,
        })
        .eq("id", endpoint.id),
    ]);
  } else {
    // Failed - schedule retry if under max retries
    const retryCount = 0;
    const nextRetry = retryCount < MAX_RETRIES
      ? new Date(Date.now() + RETRY_DELAYS[retryCount]).toISOString()
      : null;

    await Promise.all([
      supabase
        .from("api_webhook_logs")
        .update({
          status: "failed",
          response_code: result.statusCode,
          response_body: result.responseBody,
          error_message: result.error,
          retry_count: retryCount,
          next_retry_at: nextRetry,
        })
        .eq("id", logEntry.id),
      supabase
        .from("webhook_endpoints")
        .update({
          last_triggered_at: new Date().toISOString(),
          last_response_code: result.statusCode,
          last_error: result.error,
          failure_count: endpoint.failure_count + 1,
        })
        .eq("id", endpoint.id),
    ]);

    // Queue retry if applicable (would typically use a job queue in production)
    if (nextRetry) {
      scheduleRetry(endpoint, payload, logEntry.id, retryCount + 1);
    }
  }
}

/**
 * Schedule a webhook retry
 * In production, this would use a proper job queue (e.g., BullMQ, Supabase Edge Functions)
 */
async function scheduleRetry(
  endpoint: { id: string; url: string; secret: string; failure_count: number },
  payload: WebhookPayload,
  logId: string,
  retryCount: number
): Promise<void> {
  const delay = RETRY_DELAYS[retryCount - 1] || RETRY_DELAYS[RETRY_DELAYS.length - 1];

  // Simple setTimeout for demonstration (use job queue in production)
  setTimeout(async () => {
    const supabase = getServiceClient();
    const result = await sendWebhook(endpoint.url, endpoint.secret, payload);

    if (result.success) {
      await Promise.all([
        supabase
          .from("api_webhook_logs")
          .update({
            status: "success",
            response_code: result.statusCode,
            response_body: result.responseBody,
            delivered_at: new Date().toISOString(),
            retry_count: retryCount,
            next_retry_at: null,
          })
          .eq("id", logId),
        supabase
          .from("webhook_endpoints")
          .update({
            last_response_code: result.statusCode,
            last_error: null,
            failure_count: 0,
          })
          .eq("id", endpoint.id),
      ]);
    } else if (retryCount < MAX_RETRIES) {
      // Schedule another retry
      const nextRetry = new Date(Date.now() + RETRY_DELAYS[retryCount]).toISOString();

      await supabase
        .from("api_webhook_logs")
        .update({
          error_message: result.error,
          retry_count: retryCount,
          next_retry_at: nextRetry,
        })
        .eq("id", logId);

      scheduleRetry(endpoint, payload, logId, retryCount + 1);
    } else {
      // Max retries reached
      await supabase
        .from("api_webhook_logs")
        .update({
          status: "failed",
          error_message: `Max retries (${MAX_RETRIES}) reached. ${result.error}`,
          retry_count: retryCount,
          next_retry_at: null,
        })
        .eq("id", logId);
    }
  }, delay);
}

/**
 * Test a webhook endpoint
 */
export async function testWebhookEndpoint(
  url: string,
  secret: string
): Promise<WebhookDeliveryResult> {
  const testPayload: WebhookPayload = {
    id: crypto.randomUUID(),
    event: "project.created",
    created_at: new Date().toISOString(),
    data: {
      test: true,
      message: "This is a test webhook from Moqup",
    },
    workspace_id: "test",
  };

  return sendWebhook(url, secret, testPayload);
}

/**
 * Generate a random webhook secret
 */
export function generateWebhookSecret(): string {
  return `whsec_${crypto.randomBytes(32).toString("base64url")}`;
}

/**
 * Get available webhook events with descriptions
 */
export function getAvailableWebhookEvents(): Array<{
  event: WebhookEventType;
  description: string;
}> {
  return [
    {
      event: "project.created",
      description: "Un nouveau projet a ete cree",
    },
    {
      event: "project.updated",
      description: "Un projet a ete modifie",
    },
    {
      event: "project.deleted",
      description: "Un projet a ete supprime",
    },
    {
      event: "file.uploaded",
      description: "Un nouveau fichier a ete uploade",
    },
    {
      event: "file.status_changed",
      description: "Le statut d'un fichier a change",
    },
    {
      event: "file.deleted",
      description: "Un fichier a ete supprime",
    },
    {
      event: "annotation.created",
      description: "Une nouvelle annotation a ete ajoutee",
    },
    {
      event: "annotation.resolved",
      description: "Une annotation a ete resolue",
    },
    {
      event: "client.created",
      description: "Un nouveau client a ete ajoute",
    },
  ];
}
