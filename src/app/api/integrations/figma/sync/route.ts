import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  FigmaClient,
  decryptToken,
  encryptToken,
  hasFileChanged,
} from "@/lib/figma";

/**
 * POST /api/integrations/figma/sync
 * Check for changes and sync files from Figma
 */
export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const { file_ids, update = false } = body;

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

    // Get Figma imports to check
    let query = supabase
      .from("figma_imports")
      .select(`
        *,
        file:files(id, project_id, title, url)
      `)
      .not("file", "is", null);

    if (file_ids && file_ids.length > 0) {
      query = query.in("file_id", file_ids);
    }

    const { data: imports, error: importsError } = await query;

    if (importsError) {
      return NextResponse.json(
        { error: "Erreur lors de la recuperation des imports" },
        { status: 500 }
      );
    }

    if (!imports || imports.length === 0) {
      return NextResponse.json({
        checked: 0,
        changes: [],
        updated: 0,
      });
    }

    // Group by Figma file to minimize API calls
    const fileGroups = new Map<string, typeof imports>();
    for (const imp of imports) {
      const existing = fileGroups.get(imp.figma_file_key) || [];
      existing.push(imp);
      fileGroups.set(imp.figma_file_key, existing);
    }

    const changes: Array<{
      file_id: string;
      file_name: string;
      figma_file_key: string;
      figma_node_id: string;
      has_changes: boolean;
      updated?: boolean;
    }> = [];

    let updatedCount = 0;

    // Check each Figma file for changes
    for (const [figmaFileKey, fileImports] of fileGroups) {
      try {
        const lastSynced = fileImports.reduce((latest, imp) => {
          const date = new Date(imp.last_synced_at);
          return date > latest ? date : latest;
        }, new Date(0));

        const hasChanges = await hasFileChanged(
          figmaClient,
          figmaFileKey,
          lastSynced
        );

        if (hasChanges) {
          // If update is requested, re-import the files
          if (update) {
            const nodeIds = fileImports.map((imp) => imp.figma_node_id);
            const { images } = await figmaClient.getImages(
              figmaFileKey,
              nodeIds,
              {
                scale: fileImports[0].import_scale || 2,
                format: fileImports[0].import_format || "png",
              }
            );

            for (const imp of fileImports) {
              const imageUrl = images[imp.figma_node_id];
              if (!imageUrl) continue;

              try {
                // Download new image
                const imageResponse = await fetch(imageUrl);
                if (!imageResponse.ok) continue;

                const imageBuffer = await imageResponse.arrayBuffer();
                const format = imp.import_format || "png";
                const imageBlob = new Blob([imageBuffer], {
                  type: format === "jpg" ? "image/jpeg" : "image/png",
                });

                // Upload new version
                const timestamp = Date.now();
                const storagePath = `${user.id}/${imp.file.project_id}/${timestamp}-${imp.figma_node_id}.${format}`;

                const { error: uploadError } = await supabase.storage
                  .from("files")
                  .upload(storagePath, imageBlob, {
                    contentType: format === "jpg" ? "image/jpeg" : "image/png",
                  });

                if (uploadError) continue;

                const {
                  data: { publicUrl },
                } = supabase.storage.from("files").getPublicUrl(storagePath);

                // Create new version
                await supabase.from("file_versions").insert({
                  file_id: imp.file_id,
                  url: publicUrl,
                  size: imageBuffer.byteLength,
                  uploaded_by: user.email || user.id,
                  changelog: "Mise a jour depuis Figma (sync)",
                });

                // Update import record
                await supabase
                  .from("figma_imports")
                  .update({ last_synced_at: new Date().toISOString() })
                  .eq("id", imp.id);

                changes.push({
                  file_id: imp.file_id,
                  file_name: imp.file.title,
                  figma_file_key: figmaFileKey,
                  figma_node_id: imp.figma_node_id,
                  has_changes: true,
                  updated: true,
                });

                updatedCount++;
              } catch (error) {
                console.error(`Error updating file ${imp.file_id}:`, error);
              }
            }
          } else {
            // Just report changes without updating
            for (const imp of fileImports) {
              changes.push({
                file_id: imp.file_id,
                file_name: imp.file.title,
                figma_file_key: figmaFileKey,
                figma_node_id: imp.figma_node_id,
                has_changes: true,
              });
            }
          }
        }
      } catch (error) {
        console.error(`Error checking file ${figmaFileKey}:`, error);
      }
    }

    // Update last synced timestamp
    await supabase
      .from("figma_integrations")
      .update({ last_synced_at: new Date().toISOString() })
      .eq("id", integration.id);

    return NextResponse.json({
      checked: imports.length,
      changes,
      updated: updatedCount,
    });
  } catch (error) {
    console.error("Error syncing Figma:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

/**
 * GET /api/integrations/figma/sync
 * Get sync status for imported files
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

    const searchParams = request.nextUrl.searchParams;
    const projectId = searchParams.get("project_id");

    // Get imported files for the project
    let query = supabase
      .from("figma_imports")
      .select(`
        *,
        file:files!inner(
          id,
          project_id,
          title,
          url,
          project:projects!inner(workspace_id)
        )
      `)
      .eq("file.project.workspace_id", workspace.id);

    if (projectId) {
      query = query.eq("file.project_id", projectId);
    }

    const { data: imports, error: importsError } = await query;

    if (importsError) {
      return NextResponse.json(
        { error: "Erreur lors de la recuperation des imports" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      imports: (imports || []).map((imp) => ({
        file_id: imp.file_id,
        file_name: imp.file?.title,
        figma_file_key: imp.figma_file_key,
        figma_file_name: imp.figma_file_name,
        figma_node_id: imp.figma_node_id,
        figma_node_name: imp.figma_node_name,
        figma_url: imp.figma_url,
        import_scale: imp.import_scale,
        import_format: imp.import_format,
        last_synced_at: imp.last_synced_at,
        created_at: imp.created_at,
      })),
    });
  } catch (error) {
    console.error("Error getting sync status:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
