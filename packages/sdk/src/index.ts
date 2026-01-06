/**
 * @moqup/sdk - Official JavaScript SDK for Moqup API
 *
 * @example
 * ```typescript
 * import { Moqup } from "@moqup/sdk";
 *
 * const moqup = new Moqup({ apiKey: "mq_your_api_key" });
 *
 * // List all projects
 * const { data: projects, meta } = await moqup.projects.list();
 * console.log(`Found ${meta.total} projects`);
 *
 * // Create a new project
 * const { data: project } = await moqup.projects.create({
 *   name: "New Project",
 *   client_name: "Client Name",
 *   client_email: "client@example.com"
 * });
 *
 * // Upload a file reference
 * const { data: file } = await moqup.projects.createFile(project.id, {
 *   title: "Design v1",
 *   type: "image",
 *   url: "https://example.com/design.png"
 * });
 *
 * // Add an annotation
 * const { data: annotation } = await moqup.files.createAnnotation(file.id, {
 *   author_name: "Designer",
 *   comment: "Please review this section",
 *   x_percent: 45.5,
 *   y_percent: 30.2
 * });
 *
 * // Resolve an annotation
 * await moqup.annotations.resolve(annotation.id);
 * ```
 *
 * @packageDocumentation
 */

// Main client
export { Moqup, MoqupError } from "./client";

// Webhooks
export { verifyWebhook, constructEvent } from "./webhooks";
export type { WebhookEventType, WebhookPayload, WebhookVerification } from "./webhooks";

// Types
export type {
  MoqupConfig,
  ApiResponse,
  ApiError,
  Project,
  CreateProjectInput,
  UpdateProjectInput,
  ListProjectsParams,
  File,
  FileType,
  FileStatus,
  CreateFileInput,
  UpdateFileInput,
  ListFilesParams,
  Annotation,
  AnnotationReply,
  CreateAnnotationInput,
  UpdateAnnotationInput,
  ListAnnotationsParams,
  Client,
  CreateClientInput,
  UpdateClientInput,
  ListClientsParams,
} from "./types";
