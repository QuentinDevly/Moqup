import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  FigmaClient,
  decryptToken,
  encryptToken,
  extractPages,
  getFramesInPage,
  parseFigmaUrl,
} from "@/lib/figma";

/**
 * GET /api/integrations/figma/files
 * Get user's Figma files or specific file details
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    // Get user's workspace
    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (workspaceError || !workspace) {
      return NextResponse.json({ error: "Workspace non trouve" }, { status: 404 });
    }

    // Get Figma integration
    const { data: integration, error: integrationError } = await supabase
      .from("figma_integrations")
      .select("*")
      .eq("workspace_id", workspace.id)
      .eq("connected", true)
      .single();

    if (integrationError || !integration) {
      return NextResponse.json(
        { error: "Figma non connecte", code: "FIGMA_NOT_CONNECTED" },
        { status: 400 }
      );
    }

    // Decrypt tokens
    const accessToken = decryptToken(integration.access_token_encrypted);
    const refreshToken = decryptToken(integration.refresh_token_encrypted);
    const expiresAt = new Date(integration.token_expires_at).getTime();

    // Create Figma client with token refresh callback
    const figmaClient = new FigmaClient(
      accessToken,
      refreshToken,
      expiresAt,
      async (newTokens) => {
        // Update tokens in database when refreshed
        await supabase
          .from("figma_integrations")
          .update({
            access_token_encrypted: encryptToken(newTokens.access_token),
            refresh_token_encrypted: encryptToken(newTokens.refresh_token),
            token_expires_at: new Date(newTokens.expires_at!).toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", integration.id);
      }
    );

    // Check what operation is requested
    const searchParams = request.nextUrl.searchParams;
    const fileKey = searchParams.get("file_key");
    const search = searchParams.get("search");
    const url = searchParams.get("url");

    // Parse Figma URL if provided
    if (url) {
      const parsed = parseFigmaUrl(url);
      if (!parsed.fileKey) {
        return NextResponse.json(
          { error: "URL Figma invalide" },
          { status: 400 }
        );
      }

      try {
        const file = await figmaClient.getFile(parsed.fileKey);
        const pages = extractPages(file);

        return NextResponse.json({
          file: {
            key: parsed.fileKey,
            name: file.name,
            lastModified: file.lastModified,
            thumbnailUrl: file.thumbnailUrl,
          },
          pages: pages.map((page) => ({
            id: page.id,
            name: page.name,
            frames: getFramesInPage(page).map((frame) => ({
              id: frame.id,
              name: frame.name,
              type: frame.type,
              width: frame.absoluteBoundingBox?.width,
              height: frame.absoluteBoundingBox?.height,
            })),
          })),
          selectedNodeId: parsed.nodeId,
        });
      } catch (error) {
        console.error("Error fetching Figma file:", error);
        return NextResponse.json(
          { error: "Impossible d'acceder au fichier Figma" },
          { status: 400 }
        );
      }
    }

    // Get specific file details
    if (fileKey) {
      try {
        const file = await figmaClient.getFile(fileKey);
        const pages = extractPages(file);

        return NextResponse.json({
          file: {
            key: fileKey,
            name: file.name,
            lastModified: file.lastModified,
            thumbnailUrl: file.thumbnailUrl,
          },
          pages: pages.map((page) => ({
            id: page.id,
            name: page.name,
            frames: getFramesInPage(page).map((frame) => ({
              id: frame.id,
              name: frame.name,
              type: frame.type,
              width: frame.absoluteBoundingBox?.width,
              height: frame.absoluteBoundingBox?.height,
            })),
          })),
        });
      } catch (error) {
        console.error("Error fetching Figma file:", error);
        return NextResponse.json(
          { error: "Impossible d'acceder au fichier Figma" },
          { status: 400 }
        );
      }
    }

    // Search files
    if (search) {
      try {
        const { files } = await figmaClient.searchFiles(search);
        return NextResponse.json({
          files: files.map((file) => ({
            key: file.key,
            name: file.name,
            thumbnailUrl: file.thumbnail_url,
            lastModified: file.last_modified,
          })),
        });
      } catch (error) {
        console.error("Error searching Figma files:", error);
        return NextResponse.json(
          { error: "Erreur lors de la recherche" },
          { status: 500 }
        );
      }
    }

    // Get recent files by default
    try {
      const { files } = await figmaClient.getRecentFiles();
      return NextResponse.json({
        files: files.map((file) => ({
          key: file.key,
          name: file.name,
          thumbnailUrl: file.thumbnail_url,
          lastModified: file.last_modified,
        })),
      });
    } catch (error) {
      console.error("Error fetching recent Figma files:", error);
      return NextResponse.json(
        { error: "Erreur lors de la recuperation des fichiers" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error in Figma files API:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
