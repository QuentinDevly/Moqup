/**
 * Figma Integration Library
 * Handles OAuth authentication, API calls, and import functionality
 */

import crypto from "crypto";

// Environment variables
const FIGMA_CLIENT_ID = process.env.FIGMA_CLIENT_ID!;
const FIGMA_CLIENT_SECRET = process.env.FIGMA_CLIENT_SECRET!;
const FIGMA_REDIRECT_URI = process.env.NEXT_PUBLIC_APP_URL
  ? `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/figma/callback`
  : "http://localhost:3000/api/integrations/figma/callback";

// Encryption for storing tokens securely
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || "default-32-char-encryption-key!!";
const ALGORITHM = "aes-256-gcm";

// Figma API types
export interface FigmaFile {
  key: string;
  name: string;
  thumbnail_url: string;
  last_modified: string;
}

export interface FigmaProject {
  id: string;
  name: string;
}

export interface FigmaFrame {
  id: string;
  name: string;
  type: string;
  absoluteBoundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  children?: FigmaFrame[];
}

export interface FigmaDocument {
  name: string;
  lastModified: string;
  thumbnailUrl: string;
  document: {
    id: string;
    name: string;
    type: string;
    children: FigmaFrame[];
  };
}

export interface FigmaTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at?: number;
}

export interface FigmaUser {
  id: string;
  email: string;
  handle: string;
  img_url: string;
}

export interface FigmaImportOptions {
  scale: 1 | 2 | 3;
  format: "png" | "jpg" | "svg" | "pdf";
}

export interface FigmaImportResult {
  nodeId: string;
  nodeName: string;
  imageUrl: string;
  format: string;
  scale: number;
}

// ============================================
// Encryption Utilities
// ============================================

/**
 * Encrypt a token for secure storage
 */
export function encryptToken(token: string): string {
  const iv = crypto.randomBytes(16);
  const key = crypto.scryptSync(ENCRYPTION_KEY, "salt", 32);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(token, "utf8", "hex");
  encrypted += cipher.final("hex");

  const authTag = cipher.getAuthTag();

  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted}`;
}

/**
 * Decrypt a stored token
 */
export function decryptToken(encryptedData: string): string {
  const [ivHex, authTagHex, encrypted] = encryptedData.split(":");

  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");
  const key = crypto.scryptSync(ENCRYPTION_KEY, "salt", 32);

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}

// ============================================
// OAuth Utilities
// ============================================

/**
 * Generate a random state for OAuth
 */
export function generateState(): string {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Generate PKCE code verifier and challenge
 */
export function generatePKCE(): { verifier: string; challenge: string } {
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto
    .createHash("sha256")
    .update(verifier)
    .digest("base64url");

  return { verifier, challenge };
}

/**
 * Get the Figma OAuth authorization URL
 */
export function getAuthorizationUrl(state: string, codeChallenge: string): string {
  const params = new URLSearchParams({
    client_id: FIGMA_CLIENT_ID,
    redirect_uri: FIGMA_REDIRECT_URI,
    scope: "files:read",
    state,
    response_type: "code",
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });

  return `https://www.figma.com/oauth?${params.toString()}`;
}

/**
 * Exchange authorization code for tokens
 */
export async function exchangeCodeForTokens(
  code: string,
  codeVerifier: string
): Promise<FigmaTokens> {
  const response = await fetch("https://www.figma.com/api/oauth/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      client_id: FIGMA_CLIENT_ID,
      client_secret: FIGMA_CLIENT_SECRET,
      redirect_uri: FIGMA_REDIRECT_URI,
      code,
      code_verifier: codeVerifier,
      grant_type: "authorization_code",
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to exchange code: ${error}`);
  }

  const tokens = await response.json();

  return {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expires_in: tokens.expires_in,
    expires_at: Date.now() + tokens.expires_in * 1000,
  };
}

/**
 * Refresh an expired access token
 */
export async function refreshAccessToken(refreshToken: string): Promise<FigmaTokens> {
  const response = await fetch("https://www.figma.com/api/oauth/refresh", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      client_id: FIGMA_CLIENT_ID,
      client_secret: FIGMA_CLIENT_SECRET,
      refresh_token: refreshToken,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to refresh token: ${error}`);
  }

  const tokens = await response.json();

  return {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token || refreshToken,
    expires_in: tokens.expires_in,
    expires_at: Date.now() + tokens.expires_in * 1000,
  };
}

// ============================================
// Figma API Client
// ============================================

export class FigmaClient {
  private accessToken: string;
  private refreshToken: string;
  private expiresAt: number;
  private onTokenRefresh?: (tokens: FigmaTokens) => Promise<void>;

  constructor(
    accessToken: string,
    refreshToken: string,
    expiresAt: number,
    onTokenRefresh?: (tokens: FigmaTokens) => Promise<void>
  ) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    this.expiresAt = expiresAt;
    this.onTokenRefresh = onTokenRefresh;
  }

  private async ensureValidToken(): Promise<string> {
    // Check if token is expired or will expire in the next minute
    if (Date.now() >= this.expiresAt - 60000) {
      const newTokens = await refreshAccessToken(this.refreshToken);
      this.accessToken = newTokens.access_token;
      this.refreshToken = newTokens.refresh_token;
      this.expiresAt = newTokens.expires_at!;

      if (this.onTokenRefresh) {
        await this.onTokenRefresh(newTokens);
      }
    }

    return this.accessToken;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = await this.ensureValidToken();

    const response = await fetch(`https://api.figma.com/v1${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Figma API error: ${error}`);
    }

    return response.json();
  }

  /**
   * Get the current user's information
   */
  async getMe(): Promise<FigmaUser> {
    return this.request<FigmaUser>("/me");
  }

  /**
   * Get recent files for the user
   */
  async getRecentFiles(): Promise<{ files: FigmaFile[] }> {
    return this.request<{ files: FigmaFile[] }>("/me/files");
  }

  /**
   * Get user's projects (teams)
   */
  async getTeamProjects(teamId: string): Promise<{ projects: FigmaProject[] }> {
    return this.request<{ projects: FigmaProject[] }>(`/teams/${teamId}/projects`);
  }

  /**
   * Get files in a project
   */
  async getProjectFiles(projectId: string): Promise<{ files: FigmaFile[] }> {
    return this.request<{ files: FigmaFile[] }>(`/projects/${projectId}/files`);
  }

  /**
   * Get a specific file
   */
  async getFile(fileKey: string): Promise<FigmaDocument> {
    return this.request<FigmaDocument>(`/files/${fileKey}`);
  }

  /**
   * Get file with specific nodes only
   */
  async getFileNodes(fileKey: string, nodeIds: string[]): Promise<FigmaDocument> {
    const ids = nodeIds.join(",");
    return this.request<FigmaDocument>(`/files/${fileKey}/nodes?ids=${ids}`);
  }

  /**
   * Search files
   */
  async searchFiles(query: string): Promise<{ files: FigmaFile[] }> {
    // Note: Figma doesn't have a direct search API, so we filter recent files
    const { files } = await this.getRecentFiles();
    const searchLower = query.toLowerCase();

    return {
      files: files.filter(
        (file) =>
          file.name.toLowerCase().includes(searchLower)
      ),
    };
  }

  /**
   * Get image URLs for specific nodes
   */
  async getImages(
    fileKey: string,
    nodeIds: string[],
    options: FigmaImportOptions = { scale: 2, format: "png" }
  ): Promise<{ images: Record<string, string> }> {
    const params = new URLSearchParams({
      ids: nodeIds.join(","),
      scale: options.scale.toString(),
      format: options.format,
    });

    return this.request<{ images: Record<string, string> }>(
      `/images/${fileKey}?${params.toString()}`
    );
  }

  /**
   * Get file thumbnail
   */
  async getFileThumbnail(fileKey: string): Promise<string> {
    const file = await this.getFile(fileKey);
    return file.thumbnailUrl;
  }

  /**
   * Get file version history
   */
  async getFileVersions(fileKey: string): Promise<{
    versions: Array<{
      id: string;
      created_at: string;
      label: string | null;
      description: string | null;
      user: FigmaUser;
    }>;
  }> {
    return this.request(`/files/${fileKey}/versions`);
  }

  /**
   * Get comments on a file
   */
  async getComments(fileKey: string): Promise<{
    comments: Array<{
      id: string;
      message: string;
      created_at: string;
      user: FigmaUser;
      client_meta: { x: number; y: number };
    }>;
  }> {
    return this.request(`/files/${fileKey}/comments`);
  }

  /**
   * Import frames as images
   */
  async importFrames(
    fileKey: string,
    nodeIds: string[],
    options: FigmaImportOptions = { scale: 2, format: "png" }
  ): Promise<FigmaImportResult[]> {
    // Get node information
    const file = await this.getFile(fileKey);

    // Get image URLs
    const { images } = await this.getImages(fileKey, nodeIds, options);

    // Map node IDs to their names
    const nodeNames = new Map<string, string>();

    const findNodeNames = (nodes: FigmaFrame[]) => {
      for (const node of nodes) {
        nodeNames.set(node.id, node.name);
        if (node.children) {
          findNodeNames(node.children);
        }
      }
    };

    if (file.document.children) {
      findNodeNames(file.document.children);
    }

    // Build results
    const results: FigmaImportResult[] = [];

    for (const [nodeId, imageUrl] of Object.entries(images)) {
      if (imageUrl) {
        results.push({
          nodeId,
          nodeName: nodeNames.get(nodeId) || nodeId,
          imageUrl,
          format: options.format,
          scale: options.scale,
        });
      }
    }

    return results;
  }

  /**
   * Download an image from Figma
   */
  async downloadImage(imageUrl: string): Promise<ArrayBuffer> {
    const response = await fetch(imageUrl);

    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.statusText}`);
    }

    return response.arrayBuffer();
  }
}

// ============================================
// Frame/Page Extraction Utilities
// ============================================

/**
 * Extract all frames from a Figma document
 */
export function extractFrames(document: FigmaDocument): FigmaFrame[] {
  const frames: FigmaFrame[] = [];

  const traverse = (nodes: FigmaFrame[]) => {
    for (const node of nodes) {
      if (node.type === "FRAME" || node.type === "COMPONENT" || node.type === "INSTANCE") {
        frames.push(node);
      }
      if (node.children) {
        traverse(node.children);
      }
    }
  };

  if (document.document.children) {
    traverse(document.document.children);
  }

  return frames;
}

/**
 * Extract pages from a Figma document
 */
export function extractPages(document: FigmaDocument): FigmaFrame[] {
  return document.document.children.filter(
    (child) => child.type === "CANVAS"
  );
}

/**
 * Get frames within a specific page
 */
export function getFramesInPage(page: FigmaFrame): FigmaFrame[] {
  if (!page.children) return [];

  return page.children.filter(
    (child) =>
      child.type === "FRAME" ||
      child.type === "COMPONENT" ||
      child.type === "INSTANCE"
  );
}

// ============================================
// URL Parsing Utilities
// ============================================

/**
 * Parse a Figma URL to extract file key and node ID
 */
export function parseFigmaUrl(url: string): {
  fileKey: string | null;
  nodeId: string | null;
} {
  const patterns = [
    // https://www.figma.com/file/ABC123/FileName?node-id=0:1
    /figma\.com\/file\/([a-zA-Z0-9]+)(?:\/[^?]*)?(?:\?.*node-id=([^&]+))?/,
    // https://www.figma.com/design/ABC123/FileName
    /figma\.com\/design\/([a-zA-Z0-9]+)/,
    // https://www.figma.com/proto/ABC123/FileName
    /figma\.com\/proto\/([a-zA-Z0-9]+)/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return {
        fileKey: match[1] || null,
        nodeId: match[2] ? decodeURIComponent(match[2]) : null,
      };
    }
  }

  return { fileKey: null, nodeId: null };
}

/**
 * Build a Figma URL from file key and optional node ID
 */
export function buildFigmaUrl(fileKey: string, nodeId?: string): string {
  let url = `https://www.figma.com/file/${fileKey}`;
  if (nodeId) {
    url += `?node-id=${encodeURIComponent(nodeId)}`;
  }
  return url;
}

// ============================================
// Sync Utilities
// ============================================

/**
 * Check if a file has been modified since a given date
 */
export async function hasFileChanged(
  client: FigmaClient,
  fileKey: string,
  since: Date
): Promise<boolean> {
  const file = await client.getFile(fileKey);
  const lastModified = new Date(file.lastModified);
  return lastModified > since;
}

/**
 * Get changes between two versions
 */
export async function getFileChanges(
  client: FigmaClient,
  fileKey: string,
  sinceVersionId?: string
): Promise<{
  hasChanges: boolean;
  newVersions: Array<{
    id: string;
    created_at: string;
    label: string | null;
    description: string | null;
  }>;
}> {
  const { versions } = await client.getFileVersions(fileKey);

  if (!sinceVersionId) {
    return {
      hasChanges: versions.length > 0,
      newVersions: versions.slice(0, 10), // Return last 10 versions
    };
  }

  const sinceIndex = versions.findIndex((v) => v.id === sinceVersionId);

  if (sinceIndex === -1) {
    return {
      hasChanges: true,
      newVersions: versions.slice(0, 10),
    };
  }

  const newVersions = versions.slice(0, sinceIndex);

  return {
    hasChanges: newVersions.length > 0,
    newVersions,
  };
}
