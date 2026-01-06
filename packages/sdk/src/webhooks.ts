import { createHmac, timingSafeEqual } from "crypto";

/**
 * Webhook event types
 */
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

/**
 * Webhook payload structure
 */
export interface WebhookPayload<T = Record<string, unknown>> {
  id: string;
  event: WebhookEventType;
  created_at: string;
  workspace_id: string;
  data: T;
}

/**
 * Webhook verification result
 */
export interface WebhookVerification {
  valid: boolean;
  payload?: WebhookPayload;
  error?: string;
}

/**
 * Verify and parse a webhook payload
 *
 * @param body - Raw request body as string
 * @param signature - X-Moqup-Signature header value
 * @param secret - Your webhook secret
 * @param tolerance - Max age of webhook in seconds (default: 300 = 5 minutes)
 *
 * @example
 * ```typescript
 * import { verifyWebhook } from "@moqup/sdk";
 *
 * // Express.js example
 * app.post("/webhook", express.raw({ type: "application/json" }), (req, res) => {
 *   const result = verifyWebhook(
 *     req.body.toString(),
 *     req.headers["x-moqup-signature"],
 *     process.env.WEBHOOK_SECRET
 *   );
 *
 *   if (!result.valid) {
 *     return res.status(401).send(result.error);
 *   }
 *
 *   console.log("Received event:", result.payload.event);
 *   res.status(200).send("OK");
 * });
 * ```
 */
export function verifyWebhook(
  body: string,
  signature: string | undefined,
  secret: string,
  tolerance = 300
): WebhookVerification {
  if (!signature) {
    return { valid: false, error: "Missing signature" };
  }

  // Parse signature
  const parts = signature.split(",");
  const timestampPart = parts.find((p) => p.startsWith("t="));
  const signaturePart = parts.find((p) => p.startsWith("v1="));

  if (!timestampPart || !signaturePart) {
    return { valid: false, error: "Invalid signature format" };
  }

  const timestamp = parseInt(timestampPart.substring(2), 10);
  const expectedSignature = signaturePart.substring(3);

  // Check timestamp is within tolerance
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > tolerance) {
    return { valid: false, error: "Webhook timestamp is too old" };
  }

  // Compute expected signature
  const signedPayload = `${timestamp}.${body}`;
  const computedSignature = createHmac("sha256", secret)
    .update(signedPayload)
    .digest("hex");

  // Compare signatures using timing-safe comparison
  const valid = timingSafeEqual(
    Buffer.from(expectedSignature),
    Buffer.from(computedSignature)
  );

  if (!valid) {
    return { valid: false, error: "Invalid signature" };
  }

  // Parse payload
  try {
    const payload = JSON.parse(body) as WebhookPayload;
    return { valid: true, payload };
  } catch {
    return { valid: false, error: "Invalid JSON payload" };
  }
}

/**
 * Construct a webhook event from a verified payload
 *
 * @example
 * ```typescript
 * import { verifyWebhook, constructEvent } from "@moqup/sdk";
 *
 * const result = verifyWebhook(body, signature, secret);
 * if (result.valid) {
 *   const event = constructEvent(result.payload);
 *
 *   switch (event.type) {
 *     case "annotation.created":
 *       console.log("New annotation:", event.data.annotation);
 *       break;
 *   }
 * }
 * ```
 */
export function constructEvent<T = Record<string, unknown>>(
  payload: WebhookPayload<T>
): {
  id: string;
  type: WebhookEventType;
  createdAt: Date;
  workspaceId: string;
  data: T;
} {
  return {
    id: payload.id,
    type: payload.event,
    createdAt: new Date(payload.created_at),
    workspaceId: payload.workspace_id,
    data: payload.data,
  };
}
