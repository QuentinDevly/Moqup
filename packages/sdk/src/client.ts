import type {
  MoqupConfig,
  ApiResponse,
  ApiError,
  Project,
  CreateProjectInput,
  UpdateProjectInput,
  ListProjectsParams,
  File,
  CreateFileInput,
  UpdateFileInput,
  ListFilesParams,
  Annotation,
  CreateAnnotationInput,
  UpdateAnnotationInput,
  ListAnnotationsParams,
  Client,
  CreateClientInput,
  UpdateClientInput,
  ListClientsParams,
} from "./types";

/**
 * Moqup API Client Error
 */
export class MoqupError extends Error {
  public readonly code: number;
  public readonly details?: string;

  constructor(message: string, code: number, details?: string) {
    super(message);
    this.name = "MoqupError";
    this.code = code;
    this.details = details;
  }
}

/**
 * Moqup API Client
 *
 * @example
 * ```typescript
 * import { Moqup } from "@moqup/sdk";
 *
 * const moqup = new Moqup({ apiKey: "mq_your_api_key" });
 *
 * // List projects
 * const { data: projects } = await moqup.projects.list();
 *
 * // Create a project
 * const { data: project } = await moqup.projects.create({
 *   name: "New Project",
 *   client_name: "Client Name"
 * });
 * ```
 */
export class Moqup {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  public readonly projects: ProjectsResource;
  public readonly files: FilesResource;
  public readonly annotations: AnnotationsResource;
  public readonly clients: ClientsResource;

  constructor(config: MoqupConfig) {
    if (!config.apiKey) {
      throw new Error("API key is required");
    }

    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || "https://moqup.app/api/v1";

    // Initialize resources
    this.projects = new ProjectsResource(this);
    this.files = new FilesResource(this);
    this.annotations = new AnnotationsResource(this);
    this.clients = new ClientsResource(this);
  }

  /**
   * Make an API request
   */
  async request<T>(
    method: string,
    path: string,
    options?: {
      body?: unknown;
      params?: Record<string, unknown>;
    }
  ): Promise<T> {
    // Build URL with query params
    const url = new URL(`${this.baseUrl}${path}`);
    if (options?.params) {
      Object.entries(options.params).forEach(([key, value]) => {
        if (value !== undefined) {
          url.searchParams.set(key, String(value));
        }
      });
    }

    // Make request
    const response = await fetch(url.toString(), {
      method,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: options?.body ? JSON.stringify(options.body) : undefined,
    });

    // Handle errors
    if (!response.ok) {
      if (response.status === 204) {
        return undefined as T;
      }

      const errorData = (await response.json()) as ApiError;
      throw new MoqupError(
        errorData.error?.message || "Unknown error",
        errorData.error?.code || response.status,
        errorData.error?.details
      );
    }

    // Handle empty response
    if (response.status === 204) {
      return undefined as T;
    }

    return response.json() as Promise<T>;
  }
}

/**
 * Projects Resource
 */
class ProjectsResource {
  constructor(private readonly client: Moqup) {}

  /**
   * List all projects
   */
  async list(params?: ListProjectsParams): Promise<ApiResponse<Project[]>> {
    return this.client.request("GET", "/projects", { params });
  }

  /**
   * Get a project by ID
   */
  async get(id: string): Promise<ApiResponse<Project>> {
    return this.client.request("GET", `/projects/${id}`);
  }

  /**
   * Create a new project
   */
  async create(data: CreateProjectInput): Promise<ApiResponse<Project>> {
    return this.client.request("POST", "/projects", { body: data });
  }

  /**
   * Update a project
   */
  async update(id: string, data: UpdateProjectInput): Promise<ApiResponse<Project>> {
    return this.client.request("PATCH", `/projects/${id}`, { body: data });
  }

  /**
   * Delete a project
   */
  async delete(id: string): Promise<void> {
    await this.client.request("DELETE", `/projects/${id}`);
  }

  /**
   * List files in a project
   */
  async listFiles(projectId: string, params?: ListFilesParams): Promise<ApiResponse<File[]>> {
    return this.client.request("GET", `/projects/${projectId}/files`, { params });
  }

  /**
   * Create a file in a project
   */
  async createFile(projectId: string, data: CreateFileInput): Promise<ApiResponse<File>> {
    return this.client.request("POST", `/projects/${projectId}/files`, { body: data });
  }
}

/**
 * Files Resource
 */
class FilesResource {
  constructor(private readonly client: Moqup) {}

  /**
   * Get a file by ID
   */
  async get(id: string): Promise<ApiResponse<File>> {
    return this.client.request("GET", `/files/${id}`);
  }

  /**
   * Update a file
   */
  async update(id: string, data: UpdateFileInput): Promise<ApiResponse<File>> {
    return this.client.request("PATCH", `/files/${id}`, { body: data });
  }

  /**
   * Delete a file
   */
  async delete(id: string): Promise<void> {
    await this.client.request("DELETE", `/files/${id}`);
  }

  /**
   * List annotations on a file
   */
  async listAnnotations(
    fileId: string,
    params?: ListAnnotationsParams
  ): Promise<ApiResponse<Annotation[]>> {
    return this.client.request("GET", `/files/${fileId}/annotations`, { params });
  }

  /**
   * Create an annotation on a file
   */
  async createAnnotation(
    fileId: string,
    data: CreateAnnotationInput
  ): Promise<ApiResponse<Annotation>> {
    return this.client.request("POST", `/files/${fileId}/annotations`, { body: data });
  }
}

/**
 * Annotations Resource
 */
class AnnotationsResource {
  constructor(private readonly client: Moqup) {}

  /**
   * Get an annotation by ID
   */
  async get(id: string): Promise<ApiResponse<Annotation>> {
    return this.client.request("GET", `/annotations/${id}`);
  }

  /**
   * Update an annotation
   */
  async update(id: string, data: UpdateAnnotationInput): Promise<ApiResponse<Annotation>> {
    return this.client.request("PATCH", `/annotations/${id}`, { body: data });
  }

  /**
   * Resolve an annotation
   */
  async resolve(id: string): Promise<ApiResponse<Annotation>> {
    return this.update(id, { resolved: true });
  }

  /**
   * Unresolve an annotation
   */
  async unresolve(id: string): Promise<ApiResponse<Annotation>> {
    return this.update(id, { resolved: false });
  }

  /**
   * Delete an annotation
   */
  async delete(id: string): Promise<void> {
    await this.client.request("DELETE", `/annotations/${id}`);
  }
}

/**
 * Clients Resource
 */
class ClientsResource {
  constructor(private readonly client: Moqup) {}

  /**
   * List all clients
   */
  async list(params?: ListClientsParams): Promise<ApiResponse<Client[]>> {
    return this.client.request("GET", "/clients", { params });
  }

  /**
   * Get a client by ID
   */
  async get(id: string): Promise<ApiResponse<Client>> {
    return this.client.request("GET", `/clients/${id}`);
  }

  /**
   * Create a new client
   */
  async create(data: CreateClientInput): Promise<ApiResponse<Client>> {
    return this.client.request("POST", "/clients", { body: data });
  }

  /**
   * Update a client
   */
  async update(id: string, data: UpdateClientInput): Promise<ApiResponse<Client>> {
    return this.client.request("PATCH", `/clients/${id}`, { body: data });
  }

  /**
   * Delete a client
   */
  async delete(id: string): Promise<void> {
    await this.client.request("DELETE", `/clients/${id}`);
  }
}
