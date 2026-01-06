import { NextRequest } from "next/server";
import {
  authenticateApiKey,
  createApiError,
  logApiRequest,
  ApiKeyData,
} from "@/lib/api/auth";
import {
  rateLimitMiddleware,
  addRateLimitHeaders,
} from "@/lib/api/rate-limit";
import {
  listProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
} from "@/lib/api/handlers/projects";
import {
  listProjectFiles,
  createFile,
  getFile,
  updateFile,
  deleteFile,
} from "@/lib/api/handlers/files";
import {
  listFileAnnotations,
  createAnnotation,
  getAnnotation,
  updateAnnotation,
  deleteAnnotation,
} from "@/lib/api/handlers/annotations";
import {
  listClients,
  createClientRecord,
  getClient,
  updateClient,
  deleteClient,
} from "@/lib/api/handlers/clients";

// API Version
const API_VERSION = "1.0.0";

// Route handler type
type RouteHandler = (
  request: NextRequest,
  apiKey: ApiKeyData,
  ...params: string[]
) => Promise<Response>;

// Route matching
interface Route {
  method: string;
  pattern: RegExp;
  handler: RouteHandler;
  paramNames: string[];
}

// Define routes
const routes: Route[] = [
  // Projects
  {
    method: "GET",
    pattern: /^\/projects$/,
    handler: listProjects,
    paramNames: [],
  },
  {
    method: "POST",
    pattern: /^\/projects$/,
    handler: createProject,
    paramNames: [],
  },
  {
    method: "GET",
    pattern: /^\/projects\/([^/]+)$/,
    handler: (req, apiKey, projectId) => getProject(req, apiKey, projectId),
    paramNames: ["projectId"],
  },
  {
    method: "PATCH",
    pattern: /^\/projects\/([^/]+)$/,
    handler: (req, apiKey, projectId) => updateProject(req, apiKey, projectId),
    paramNames: ["projectId"],
  },
  {
    method: "DELETE",
    pattern: /^\/projects\/([^/]+)$/,
    handler: (req, apiKey, projectId) => deleteProject(req, apiKey, projectId),
    paramNames: ["projectId"],
  },

  // Files under projects
  {
    method: "GET",
    pattern: /^\/projects\/([^/]+)\/files$/,
    handler: (req, apiKey, projectId) => listProjectFiles(req, apiKey, projectId),
    paramNames: ["projectId"],
  },
  {
    method: "POST",
    pattern: /^\/projects\/([^/]+)\/files$/,
    handler: (req, apiKey, projectId) => createFile(req, apiKey, projectId),
    paramNames: ["projectId"],
  },

  // Files direct access
  {
    method: "GET",
    pattern: /^\/files\/([^/]+)$/,
    handler: (req, apiKey, fileId) => getFile(req, apiKey, fileId),
    paramNames: ["fileId"],
  },
  {
    method: "PATCH",
    pattern: /^\/files\/([^/]+)$/,
    handler: (req, apiKey, fileId) => updateFile(req, apiKey, fileId),
    paramNames: ["fileId"],
  },
  {
    method: "DELETE",
    pattern: /^\/files\/([^/]+)$/,
    handler: (req, apiKey, fileId) => deleteFile(req, apiKey, fileId),
    paramNames: ["fileId"],
  },

  // Annotations under files
  {
    method: "GET",
    pattern: /^\/files\/([^/]+)\/annotations$/,
    handler: (req, apiKey, fileId) => listFileAnnotations(req, apiKey, fileId),
    paramNames: ["fileId"],
  },
  {
    method: "POST",
    pattern: /^\/files\/([^/]+)\/annotations$/,
    handler: (req, apiKey, fileId) => createAnnotation(req, apiKey, fileId),
    paramNames: ["fileId"],
  },

  // Annotations direct access
  {
    method: "GET",
    pattern: /^\/annotations\/([^/]+)$/,
    handler: (req, apiKey, annotationId) => getAnnotation(req, apiKey, annotationId),
    paramNames: ["annotationId"],
  },
  {
    method: "PATCH",
    pattern: /^\/annotations\/([^/]+)$/,
    handler: (req, apiKey, annotationId) => updateAnnotation(req, apiKey, annotationId),
    paramNames: ["annotationId"],
  },
  {
    method: "DELETE",
    pattern: /^\/annotations\/([^/]+)$/,
    handler: (req, apiKey, annotationId) => deleteAnnotation(req, apiKey, annotationId),
    paramNames: ["annotationId"],
  },

  // Clients
  {
    method: "GET",
    pattern: /^\/clients$/,
    handler: listClients,
    paramNames: [],
  },
  {
    method: "POST",
    pattern: /^\/clients$/,
    handler: createClientRecord,
    paramNames: [],
  },
  {
    method: "GET",
    pattern: /^\/clients\/([^/]+)$/,
    handler: (req, apiKey, clientId) => getClient(req, apiKey, clientId),
    paramNames: ["clientId"],
  },
  {
    method: "PATCH",
    pattern: /^\/clients\/([^/]+)$/,
    handler: (req, apiKey, clientId) => updateClient(req, apiKey, clientId),
    paramNames: ["clientId"],
  },
  {
    method: "DELETE",
    pattern: /^\/clients\/([^/]+)$/,
    handler: (req, apiKey, clientId) => deleteClient(req, apiKey, clientId),
    paramNames: ["clientId"],
  },
];

// Match route
function matchRoute(method: string, path: string): {
  route: Route;
  params: string[];
} | null {
  for (const route of routes) {
    if (route.method !== method) continue;

    const match = path.match(route.pattern);
    if (match) {
      return {
        route,
        params: match.slice(1),
      };
    }
  }
  return null;
}

// Add common headers
function addCommonHeaders(headers: Headers): void {
  headers.set("X-API-Version", API_VERSION);
  headers.set("X-Powered-By", "Moqup API");
}

// Main handler
async function handleRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  const startTime = Date.now();
  const { path: pathSegments } = await context.params;
  const path = "/" + pathSegments.join("/");
  const method = request.method;

  // Get IP for logging
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const userAgent = request.headers.get("user-agent") || null;

  // Authenticate
  const authResult = await authenticateApiKey(request);

  if (!authResult.success || !authResult.apiKey) {
    const response = createApiError(
      authResult.error || "Authentication failed",
      authResult.statusCode || 401
    );
    const headers = new Headers(response.headers);
    addCommonHeaders(headers);
    return new Response(response.body, {
      status: response.status,
      headers,
    });
  }

  const apiKey = authResult.apiKey;

  // Rate limiting
  const rateLimitResult = await rateLimitMiddleware(request, apiKey.id, apiKey.workspaceId);

  if (!rateLimitResult.allowed && rateLimitResult.error) {
    const headers = new Headers(rateLimitResult.error.headers);
    addCommonHeaders(headers);

    // Log request
    await logApiRequest(
      apiKey.id,
      apiKey.workspaceId,
      method,
      path,
      429,
      Date.now() - startTime,
      ip,
      userAgent
    );

    return new Response(rateLimitResult.error.body, {
      status: 429,
      headers,
    });
  }

  // Find matching route
  const matched = matchRoute(method, path);

  if (!matched) {
    const response = createApiError("Endpoint not found", 404);
    const headers = new Headers(response.headers);
    addCommonHeaders(headers);
    addRateLimitHeaders(headers, rateLimitResult.result);

    // Log request
    await logApiRequest(
      apiKey.id,
      apiKey.workspaceId,
      method,
      path,
      404,
      Date.now() - startTime,
      ip,
      userAgent
    );

    return new Response(response.body, {
      status: 404,
      headers,
    });
  }

  // Execute handler
  try {
    const response = await matched.route.handler(request, apiKey, ...matched.params);
    const headers = new Headers(response.headers);
    addCommonHeaders(headers);
    addRateLimitHeaders(headers, rateLimitResult.result);

    // Log request
    await logApiRequest(
      apiKey.id,
      apiKey.workspaceId,
      method,
      path,
      response.status,
      Date.now() - startTime,
      ip,
      userAgent
    );

    return new Response(response.body, {
      status: response.status,
      headers,
    });
  } catch (error) {
    console.error("API Error:", error);

    const response = createApiError(
      "Internal server error",
      500,
      { details: error instanceof Error ? error.message : "Unknown error" }
    );
    const headers = new Headers(response.headers);
    addCommonHeaders(headers);
    addRateLimitHeaders(headers, rateLimitResult.result);

    // Log request
    await logApiRequest(
      apiKey.id,
      apiKey.workspaceId,
      method,
      path,
      500,
      Date.now() - startTime,
      ip,
      userAgent
    );

    return new Response(response.body, {
      status: 500,
      headers,
    });
  }
}

// Export HTTP methods
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  return handleRequest(request, context);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  return handleRequest(request, context);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  return handleRequest(request, context);
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  return handleRequest(request, context);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  return handleRequest(request, context);
}

// OPTIONS for CORS preflight
export async function OPTIONS(): Promise<Response> {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key",
      "Access-Control-Max-Age": "86400",
    },
  });
}
