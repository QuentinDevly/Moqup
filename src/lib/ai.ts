/**
 * AI Library for Moqup
 * Supports Groq (Llama 3), OpenAI (GPT-4) and Anthropic Claude APIs
 */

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

export interface AISuggestion {
  id: string;
  text: string;
  type: "quick_reply" | "detailed_response" | "question" | "action";
  confidence: number;
}

export interface AITranslation {
  originalText: string;
  translatedText: string;
  detectedLanguage: string;
  targetLanguage: string;
}

export interface AICategorization {
  annotationId: string;
  categories: AnnotationCategory[];
  confidence: number;
  reasoning?: string;
}

export interface AISemanticSearchResult {
  annotationId: string;
  relevanceScore: number;
  matchedContent: string;
  context: string;
}

// Helper to get AI configuration
export function getAIConfig(): AIConfig | null {
  const groqKey = process.env.GROQ_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;

  // Prefer Groq (cheapest and fastest)
  if (groqKey) {
    return {
      provider: "groq",
      apiKey: groqKey,
      model: "llama-3.3-70b-versatile", // Best model for general tasks
    };
  }

  if (anthropicKey) {
    return {
      provider: "anthropic",
      apiKey: anthropicKey,
      model: "claude-sonnet-4-20250514",
    };
  }

  if (openaiKey) {
    return {
      provider: "openai",
      apiKey: openaiKey,
      model: "gpt-4o",
    };
  }

  return null;
}

// Base AI request for Groq (OpenAI-compatible API)
async function callGroq(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  stream: boolean = false
): Promise<string | ReadableStream<Uint8Array>> {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      stream,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Groq API error: ${error}`);
  }

  if (stream) {
    return response.body!;
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

// Base AI request for OpenAI
async function callOpenAI(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  stream: boolean = false
): Promise<string | ReadableStream<Uint8Array>> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      stream,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI API error: ${error}`);
  }

  if (stream) {
    return response.body!;
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

// Base AI request for Anthropic
async function callAnthropic(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  stream: boolean = false
): Promise<string | ReadableStream<Uint8Array>> {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
      stream,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Anthropic API error: ${error}`);
  }

  if (stream) {
    return response.body!;
  }

  const data = await response.json();
  return data.content[0].text;
}

// Generic AI call
export async function callAI(
  systemPrompt: string,
  userPrompt: string,
  stream: boolean = false
): Promise<string | ReadableStream<Uint8Array>> {
  const config = getAIConfig();

  if (!config) {
    throw new Error("No AI API key configured. Set GROQ_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY.");
  }

  if (config.provider === "groq") {
    return callGroq(config.apiKey, config.model!, systemPrompt, userPrompt, stream);
  }

  if (config.provider === "anthropic") {
    return callAnthropic(config.apiKey, config.model!, systemPrompt, userPrompt, stream);
  }

  return callOpenAI(config.apiKey, config.model!, systemPrompt, userPrompt, stream);
}

// Summarize annotations for a single file
export async function summarizeAnnotations(
  annotations: AnnotationForAI[],
  fileName: string,
  stream: boolean = false
): Promise<AISummary | ReadableStream<Uint8Array>> {
  const resolvedCount = annotations.filter((a) => a.resolved).length;
  const pendingCount = annotations.length - resolvedCount;

  const systemPrompt = `Tu es un assistant IA specialise dans l'analyse de retours clients sur des fichiers creatifs (designs, videos, PDFs).
Tu dois analyser les annotations et fournir un resume structure.

IMPORTANT:
- Reponds UNIQUEMENT en JSON valide
- Sois concis et actionnable
- Identifie les urgences et priorites
- Evalue le niveau de satisfaction du client

Format de reponse attendu:
{
  "overview": "Resume global en 2-3 phrases",
  "categories": {
    "design": ["point 1", "point 2"],
    "content": ["point 1"],
    "technical": ["point 1"],
    "urgent": ["point urgent 1"]
  },
  "priorityActions": ["action 1", "action 2", "action 3"],
  "satisfactionScore": 75,
  "keyTrends": ["tendance 1", "tendance 2"]
}`;

  const annotationsText = annotations
    .map((a) => {
      const status = a.resolved ? "[RESOLU]" : "[EN ATTENTE]";
      const location = a.page_number
        ? `Page ${a.page_number}`
        : a.timestamp
        ? `Temps: ${formatTimestamp(a.timestamp)}`
        : "";
      return `${status} ${a.author_name}: "${a.comment}" ${location}`;
    })
    .join("\n");

  const userPrompt = `Analyse ces ${annotations.length} annotations sur le fichier "${fileName}":

${annotationsText}

Statistiques:
- ${pendingCount} annotations en attente
- ${resolvedCount} annotations resolues`;

  const result = await callAI(systemPrompt, userPrompt, stream);

  if (stream) {
    return result as ReadableStream<Uint8Array>;
  }

  try {
    const parsed = JSON.parse(result as string);
    return {
      ...parsed,
      resolvedCount,
      pendingCount,
    };
  } catch {
    // If parsing fails, return a basic summary
    return {
      overview: result as string,
      categories: { design: [], content: [], technical: [], urgent: [] },
      priorityActions: [],
      satisfactionScore: 50,
      resolvedCount,
      pendingCount,
    };
  }
}

// Summarize entire project
export async function summarizeProject(
  projectName: string,
  filesWithAnnotations: Array<{
    fileId: string;
    fileName: string;
    annotations: AnnotationForAI[];
  }>,
  stream: boolean = false
): Promise<AIProjectSummary | ReadableStream<Uint8Array>> {
  const totalAnnotations = filesWithAnnotations.reduce(
    (sum, f) => sum + f.annotations.length,
    0
  );

  const systemPrompt = `Tu es un assistant IA specialise dans l'analyse de retours clients sur des projets creatifs.
Tu dois fournir une vue d'ensemble du projet avec les tendances et recommandations.

IMPORTANT:
- Reponds UNIQUEMENT en JSON valide
- Identifie les patterns recurrents dans les retours
- Estime un score de satisfaction global
- Propose des recommandations actionnables

Format de reponse:
{
  "overview": "Resume global du projet en 3-4 phrases",
  "filesSummaries": [
    {"fileId": "id", "fileName": "nom", "summary": "resume court", "pendingCount": 5}
  ],
  "trends": ["Les clients demandent souvent...", "Pattern recurrent..."],
  "satisfactionScore": 70,
  "topConcerns": ["Concern 1", "Concern 2"],
  "recommendations": ["Recommandation 1", "Recommandation 2"]
}`;

  const filesText = filesWithAnnotations
    .map((f) => {
      const pendingCount = f.annotations.filter((a) => !a.resolved).length;
      const annotationsPreview = f.annotations
        .slice(0, 5)
        .map((a) => `  - ${a.resolved ? "[RESOLU]" : "[EN ATTENTE]"} "${a.comment.substring(0, 100)}"`)
        .join("\n");
      return `## ${f.fileName} (${f.annotations.length} annotations, ${pendingCount} en attente)
${annotationsPreview}${f.annotations.length > 5 ? `\n  ... et ${f.annotations.length - 5} autres` : ""}`;
    })
    .join("\n\n");

  const userPrompt = `Analyse ce projet "${projectName}" avec ${totalAnnotations} annotations sur ${filesWithAnnotations.length} fichiers:

${filesText}`;

  const result = await callAI(systemPrompt, userPrompt, stream);

  if (stream) {
    return result as ReadableStream<Uint8Array>;
  }

  try {
    return JSON.parse(result as string);
  } catch {
    return {
      overview: result as string,
      filesSummaries: [],
      trends: [],
      satisfactionScore: 50,
      topConcerns: [],
      recommendations: [],
    };
  }
}

// Generate response suggestions
export async function generateSuggestions(
  annotation: AnnotationForAI,
  context: {
    fileName: string;
    projectName: string;
    previousReplies?: string[];
    fileType: "image" | "video" | "pdf";
  }
): Promise<AISuggestion[]> {
  const systemPrompt = `Tu es un assistant IA qui aide les freelances a repondre aux retours clients.
Genere des suggestions de reponses professionnelles et constructives.

IMPORTANT:
- Reponds UNIQUEMENT en JSON valide (un tableau)
- Propose 3-4 suggestions variees
- Inclus des reponses rapides ET detaillees
- Sois professionnel mais amical

Format:
[
  {"id": "1", "text": "Suggestion courte", "type": "quick_reply", "confidence": 0.9},
  {"id": "2", "text": "Reponse plus detaillee...", "type": "detailed_response", "confidence": 0.8},
  {"id": "3", "text": "Question de clarification?", "type": "question", "confidence": 0.7}
]

Types: quick_reply, detailed_response, question, action`;

  const userPrompt = `Le client "${annotation.author_name}" a laisse ce commentaire sur ${context.fileType === "image" ? "une image" : context.fileType === "video" ? "une video" : "un PDF"} "${context.fileName}" du projet "${context.projectName}":

"${annotation.comment}"

${context.previousReplies?.length ? `Historique des echanges:\n${context.previousReplies.join("\n")}` : ""}

Genere des suggestions de reponses pour le freelance.`;

  const result = await callAI(systemPrompt, userPrompt);

  try {
    return JSON.parse(result as string);
  } catch {
    return [
      {
        id: "1",
        text: "Merci pour votre retour, je vais m'en occuper rapidement.",
        type: "quick_reply",
        confidence: 0.5,
      },
    ];
  }
}

// Translate annotation
export async function translateAnnotation(
  text: string,
  targetLanguage: "fr" | "en"
): Promise<AITranslation> {
  const systemPrompt = `Tu es un traducteur professionnel.
Detecte la langue du texte et traduis-le vers ${targetLanguage === "fr" ? "le francais" : "l'anglais"}.

IMPORTANT:
- Reponds UNIQUEMENT en JSON valide
- Preserve le ton et le style du message original
- Garde les termes techniques si necessaire

Format:
{
  "originalText": "texte original",
  "translatedText": "texte traduit",
  "detectedLanguage": "en|fr|es|de|etc",
  "targetLanguage": "${targetLanguage}"
}`;

  const result = await callAI(systemPrompt, `Traduis ce texte: "${text}"`);

  try {
    return JSON.parse(result as string);
  } catch {
    return {
      originalText: text,
      translatedText: text,
      detectedLanguage: "unknown",
      targetLanguage,
    };
  }
}

// Detect language
export async function detectLanguage(text: string): Promise<string> {
  const systemPrompt = `Detecte la langue de ce texte. Reponds UNIQUEMENT avec le code ISO 639-1 (ex: fr, en, es, de, it, pt, etc).`;

  const result = await callAI(systemPrompt, text);
  return (result as string).trim().toLowerCase().substring(0, 2);
}

// Categorize annotation automatically
export async function categorizeAnnotation(
  annotation: AnnotationForAI,
  context?: { fileType: "image" | "video" | "pdf" }
): Promise<AICategorization> {
  const systemPrompt = `Tu es un assistant IA qui categorise les retours clients sur des fichiers creatifs.

Categories disponibles:
- design: Retours sur l'aspect visuel, couleurs, mise en page, typographie
- content: Retours sur le texte, le message, les informations
- technical: Problemes techniques, bugs, erreurs d'affichage
- urgent: Demandes prioritaires, deadlines, blocages
- bug: Erreurs, problemes de fonctionnement
- feature: Demandes de nouvelles fonctionnalites
- typo: Fautes d'orthographe, de grammaire, coquilles

IMPORTANT:
- Reponds UNIQUEMENT en JSON valide
- Une annotation peut avoir plusieurs categories
- Evalue ta confiance (0-1)

Format:
{
  "annotationId": "id",
  "categories": ["design", "urgent"],
  "confidence": 0.85,
  "reasoning": "Explication courte"
}`;

  const userPrompt = `Categorise cette annotation sur un fichier ${context?.fileType || "image"}:

"${annotation.comment}"

Par ${annotation.author_name}`;

  const result = await callAI(systemPrompt, userPrompt);

  try {
    const parsed = JSON.parse(result as string);
    return {
      ...parsed,
      annotationId: annotation.id,
    };
  } catch {
    return {
      annotationId: annotation.id,
      categories: ["content"],
      confidence: 0.3,
    };
  }
}

// Categorize multiple annotations in batch
export async function categorizeAnnotationsBatch(
  annotations: AnnotationForAI[],
  context?: { fileType: "image" | "video" | "pdf" }
): Promise<AICategorization[]> {
  const systemPrompt = `Tu es un assistant IA qui categorise les retours clients sur des fichiers creatifs.

Categories disponibles:
- design: Aspect visuel, couleurs, mise en page
- content: Texte, message, informations
- technical: Problemes techniques, bugs
- urgent: Prioritaire, deadline
- bug: Erreurs, dysfonctionnements
- feature: Nouvelles fonctionnalites
- typo: Fautes d'orthographe

IMPORTANT:
- Reponds UNIQUEMENT en JSON valide (tableau)
- Une annotation peut avoir plusieurs categories

Format:
[
  {"annotationId": "id1", "categories": ["design"], "confidence": 0.9},
  {"annotationId": "id2", "categories": ["content", "urgent"], "confidence": 0.85}
]`;

  const annotationsText = annotations
    .map((a, i) => `${i + 1}. [ID: ${a.id}] "${a.comment}"`)
    .join("\n");

  const userPrompt = `Categorise ces annotations sur un fichier ${context?.fileType || "image"}:

${annotationsText}`;

  const result = await callAI(systemPrompt, userPrompt);

  try {
    return JSON.parse(result as string);
  } catch {
    return annotations.map((a) => ({
      annotationId: a.id,
      categories: ["content"] as AnnotationCategory[],
      confidence: 0.3,
    }));
  }
}

// Semantic search in annotations
export async function semanticSearch(
  query: string,
  annotations: AnnotationForAI[],
  limit: number = 10
): Promise<AISemanticSearchResult[]> {
  const systemPrompt = `Tu es un assistant IA qui effectue des recherches semantiques dans des annotations.
Tu dois trouver les annotations les plus pertinentes par rapport a la requete, meme si les mots exacts ne correspondent pas.

IMPORTANT:
- Reponds UNIQUEMENT en JSON valide (tableau)
- Classe par pertinence (score 0-1)
- Inclus le contexte et le contenu pertinent

Format:
[
  {
    "annotationId": "id",
    "relevanceScore": 0.95,
    "matchedContent": "partie pertinente du commentaire",
    "context": "pourquoi c'est pertinent"
  }
]`;

  const annotationsText = annotations
    .map((a) => `[ID: ${a.id}] ${a.author_name}: "${a.comment}"`)
    .join("\n");

  const userPrompt = `Requete de recherche: "${query}"

Annotations a analyser:
${annotationsText}

Trouve les ${limit} annotations les plus pertinentes par rapport a cette requete.`;

  const result = await callAI(systemPrompt, userPrompt);

  try {
    const parsed = JSON.parse(result as string);
    return parsed.slice(0, limit);
  } catch {
    // Fallback to basic text search
    const lowerQuery = query.toLowerCase();
    return annotations
      .filter((a) => a.comment.toLowerCase().includes(lowerQuery))
      .slice(0, limit)
      .map((a) => ({
        annotationId: a.id,
        relevanceScore: 0.5,
        matchedContent: a.comment,
        context: "Correspondance textuelle",
      }));
  }
}

// Helper to format timestamp
function formatTimestamp(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

// Stream response transformer for SSE
export function createSSEStream(
  aiStream: ReadableStream<Uint8Array>,
  provider: AIProvider
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  return new ReadableStream({
    async start(controller) {
      const reader = aiStream.getReader();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const text = decoder.decode(value);
          const lines = text.split("\n").filter((line) => line.trim());

          for (const line of lines) {
            if (provider === "openai") {
              if (line.startsWith("data: ")) {
                const data = line.slice(6);
                if (data === "[DONE]") {
                  controller.enqueue(encoder.encode("data: [DONE]\n\n"));
                  continue;
                }
                try {
                  const parsed = JSON.parse(data);
                  const content = parsed.choices?.[0]?.delta?.content;
                  if (content) {
                    controller.enqueue(
                      encoder.encode(`data: ${JSON.stringify({ content })}\n\n`)
                    );
                  }
                } catch {
                  // Skip invalid JSON
                }
              }
            } else if (provider === "anthropic") {
              if (line.startsWith("data: ")) {
                const data = line.slice(6);
                try {
                  const parsed = JSON.parse(data);
                  if (parsed.type === "content_block_delta") {
                    const content = parsed.delta?.text;
                    if (content) {
                      controller.enqueue(
                        encoder.encode(`data: ${JSON.stringify({ content })}\n\n`)
                      );
                    }
                  } else if (parsed.type === "message_stop") {
                    controller.enqueue(encoder.encode("data: [DONE]\n\n"));
                  }
                } catch {
                  // Skip invalid JSON
                }
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
        controller.close();
      }
    },
  });
}
