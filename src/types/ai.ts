/**
 * AI Types for Moqup
 */

// AI Provider types
export type AIProvider = "groq" | "openai" | "anthropic";

export interface AIConfig {
  provider: AIProvider;
  apiKey: string;
  model?: string;
}

// Annotation category types
export type AnnotationCategory =
  | "design"
  | "content"
  | "technical"
  | "urgent"
  | "bug"
  | "feature"
  | "typo";

// Annotation data for AI processing
export interface AnnotationForAI {
  id: string;
  comment: string;
  author_name: string;
  resolved: boolean;
  created_at: string;
  x_percent?: number;
  y_percent?: number;
  timestamp?: number | null;
  page_number?: number | null;
}

// AI Summary for a single file
export interface AISummary {
  overview: string;
  categories: {
    design: string[];
    content: string[];
    technical: string[];
    urgent: string[];
  };
  priorityActions: string[];
  satisfactionScore: number; // 0-100
  keyTrends?: string[];
  resolvedCount: number;
  pendingCount: number;
}

// AI Summary for an entire project
export interface AIProjectSummary {
  overview: string;
  filesSummaries: Array<{
    fileId: string;
    fileName: string;
    summary: string;
    pendingCount: number;
  }>;
  trends: string[];
  satisfactionScore: number;
  topConcerns: string[];
  recommendations: string[];
}

// AI Suggestion
export interface AISuggestion {
  id: string;
  text: string;
  type: "quick_reply" | "detailed_response" | "question" | "action";
  confidence: number;
}

// AI Translation
export interface AITranslation {
  originalText: string;
  translatedText: string;
  detectedLanguage: string;
  targetLanguage: string;
}

// AI Categorization
export interface AICategorization {
  annotationId: string;
  categories: AnnotationCategory[];
  confidence: number;
  reasoning?: string;
}

// AI Semantic Search Result
export interface AISemanticSearchResult {
  annotationId: string;
  relevanceScore: number;
  matchedContent: string;
  context: string;
}

// Enriched search result with file and project info
export interface EnrichedSearchResult extends AISemanticSearchResult {
  annotation?: {
    id: string;
    comment: string;
    authorName: string;
    resolved: boolean;
    createdAt: string;
  };
  file?: {
    id: string;
    title: string;
    type: string;
  };
  project?: {
    id: string;
    name: string;
  };
}

// AI Settings for user preferences
export interface AISettings {
  autoTranslate: boolean;
  targetLanguage: "fr" | "en";
  autoCategrize: boolean;
  showSuggestions: boolean;
}

// API Response types
export interface AISummarizeResponse {
  summary: AISummary | AIProjectSummary;
  fileId?: string;
  fileName?: string;
  projectId?: string;
  projectName?: string;
}

export interface AISuggestResponse {
  suggestions: AISuggestion[];
  annotationId: string;
  context: {
    fileName: string;
    projectName: string;
    fileType: "image" | "video" | "pdf";
  };
}

export interface AITranslateResponse {
  translation: AITranslation;
  annotationId?: string;
}

export interface AICategorizeResponse {
  categorization?: AICategorization;
  categorizations?: AICategorization[];
  fileId?: string;
}

export interface AISearchResponse {
  results: EnrichedSearchResult[];
  query: string;
  context: {
    fileId?: string;
    fileName?: string;
    projectId?: string;
    projectName?: string;
  };
  totalSearched: number;
}

// Category colors and labels
export const CATEGORY_COLORS: Record<AnnotationCategory, string> = {
  design: "bg-purple-500/20 text-purple-400",
  content: "bg-blue-500/20 text-blue-400",
  technical: "bg-yellow-500/20 text-yellow-400",
  urgent: "bg-red-500/20 text-red-400",
  bug: "bg-red-500/20 text-red-400",
  feature: "bg-green-500/20 text-green-400",
  typo: "bg-gray-500/20 text-gray-400",
};

export const CATEGORY_LABELS: Record<AnnotationCategory, string> = {
  design: "Design",
  content: "Contenu",
  technical: "Technique",
  urgent: "Urgent",
  bug: "Bug",
  feature: "Fonctionnalite",
  typo: "Typo",
};
