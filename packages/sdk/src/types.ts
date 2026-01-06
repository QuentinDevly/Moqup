/**
 * Moqup SDK Types
 */

// API Response wrapper
export interface ApiResponse<T> {
  data: T;
  meta?: {
    total: number;
    page: number;
    perPage: number;
    hasMore: boolean;
  };
}

// Error response
export interface ApiError {
  error: {
    message: string;
    code: number;
    details?: string;
  };
}

// Project types
export interface Project {
  id: string;
  workspace_id: string;
  name: string;
  client_id: string | null;
  client_name: string | null;
  client_email: string | null;
  share_token: string;
  share_password: string | null;
  notify_client_on_upload: boolean;
  reminder_sent_at: string | null;
  status: "active" | "archived";
  created_at: string;
}

export interface CreateProjectInput {
  name: string;
  client_id?: string;
  client_name?: string;
  client_email?: string;
  notify_client_on_upload?: boolean;
}

export interface UpdateProjectInput {
  name?: string;
  client_id?: string;
  client_name?: string;
  client_email?: string;
  notify_client_on_upload?: boolean;
  status?: "active" | "archived";
  share_password?: string;
}

export interface ListProjectsParams {
  page?: number;
  per_page?: number;
  status?: "active" | "archived";
  client_id?: string;
  search?: string;
  [key: string]: unknown;
}

// File types
export type FileType = "image" | "video" | "pdf";
export type FileStatus = "draft" | "review" | "approved" | "rejected";

export interface File {
  id: string;
  project_id: string;
  title: string;
  type: FileType;
  url: string;
  thumbnail_url: string | null;
  version: number;
  parent_file_id: string | null;
  current_version_id: string | null;
  size: number | null;
  status: FileStatus;
  duration: number | null;
  page_count: number | null;
  created_at: string;
}

export interface CreateFileInput {
  title: string;
  type: FileType;
  url: string;
  thumbnail_url?: string;
  status?: FileStatus;
  duration?: number;
  page_count?: number;
  size?: number;
}

export interface UpdateFileInput {
  title?: string;
  status?: FileStatus;
  url?: string;
  thumbnail_url?: string;
}

export interface ListFilesParams {
  page?: number;
  per_page?: number;
  status?: FileStatus;
  type?: FileType;
  [key: string]: unknown;
}

// Annotation types
export interface Annotation {
  id: string;
  file_id: string;
  user_id: string | null;
  author_name: string;
  x_percent: number;
  y_percent: number;
  timestamp: number | null;
  page_number: number | null;
  comment: string;
  resolved: boolean;
  parent_id: string | null;
  created_at: string;
  replies?: AnnotationReply[];
}

export interface AnnotationReply {
  id: string;
  annotation_id: string;
  content: string;
  author_name: string;
  author_email: string | null;
  created_at: string;
}

export interface CreateAnnotationInput {
  author_name: string;
  comment: string;
  x_percent: number;
  y_percent: number;
  timestamp?: number;
  page_number?: number;
  parent_id?: string;
}

export interface UpdateAnnotationInput {
  comment?: string;
  resolved?: boolean;
}

export interface ListAnnotationsParams {
  page?: number;
  per_page?: number;
  resolved?: boolean;
  [key: string]: unknown;
}

// Client types
export interface Client {
  id: string;
  workspace_id: string;
  name: string;
  email: string | null;
  created_at: string;
}

export interface CreateClientInput {
  name: string;
  email?: string;
}

export interface UpdateClientInput {
  name?: string;
  email?: string;
}

export interface ListClientsParams {
  page?: number;
  per_page?: number;
  search?: string;
  [key: string]: unknown;
}

// SDK Configuration
export interface MoqupConfig {
  apiKey: string;
  baseUrl?: string;
}
