// Search types for the global search system

export type SearchResultType = "project" | "client" | "file" | "annotation" | "member";

export interface BaseSearchResult {
  id: string;
  type: SearchResultType;
  title: string;
  subtitle?: string;
  url: string;
  createdAt?: string;
  status?: string;
  matchedField?: string;
}

export interface ProjectSearchResult extends BaseSearchResult {
  type: "project";
  clientName?: string;
}

export interface ClientSearchResult extends BaseSearchResult {
  type: "client";
  email?: string;
}

export interface FileSearchResult extends BaseSearchResult {
  type: "file";
  projectId: string;
  projectName: string;
  fileType: "image" | "video" | "pdf";
}

export interface AnnotationSearchResult extends BaseSearchResult {
  type: "annotation";
  projectId: string;
  projectName: string;
  fileId: string;
  fileName: string;
  comment: string;
  resolved: boolean;
}

export interface MemberSearchResult extends BaseSearchResult {
  type: "member";
  email: string;
  role: string;
}

export type SearchResult =
  | ProjectSearchResult
  | ClientSearchResult
  | FileSearchResult
  | AnnotationSearchResult
  | MemberSearchResult;

export interface SearchFilters {
  types?: SearchResultType[];
  dateFrom?: string;
  dateTo?: string;
  status?: string;
}

export interface GroupedSearchResults {
  projects: ProjectSearchResult[];
  clients: ClientSearchResult[];
  files: FileSearchResult[];
  annotations: AnnotationSearchResult[];
  members: MemberSearchResult[];
  totalCount: number;
}

export interface SearchState {
  query: string;
  results: GroupedSearchResults;
  isLoading: boolean;
  error: string | null;
  hasMore: boolean;
}

export interface SavedSearch {
  id: string;
  name: string;
  query: string;
  filters?: SearchFilters;
  createdAt?: string;
}

export interface SearchHistoryEntry {
  id: string;
  query: string;
  resultCount: number;
  createdAt: string;
}

// API response types
export interface SearchAPIResponse {
  projects: ProjectSearchResult[];
  clients: ClientSearchResult[];
  files: FileSearchResult[];
  annotations: AnnotationSearchResult[];
  members: MemberSearchResult[];
  totalCount: number;
}

export interface SearchAPIError {
  error: string;
  code?: string;
}
