import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  FigmaClient,
  decryptToken,
  encryptToken,
  buildFigmaUrl,
  FigmaImportOptions,
} from "@/lib/figma";

interface ImportRequest {
  project_id: string;
  file_key: string;
  file_name: string;
  node_ids: string[];
  node_names: Record<string, string>;
  scale: 1 | 2 | 3;
  format: "png" | "jpg";
}

/**
 * POST /api/integrations/figma/import
 * Import frames from Figma as images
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

    // Verify project belongs to workspace
    const body: ImportRequest = await request.json();
    const { project_id, file_key, file_name, node_ids, node_names, scale, format } = body;

    if (!project_id || !file_key || !node_ids || node_ids.length === 0) {
      return NextResponse.json(
        { error: "Parametres manquants" },
        { status: 400 }
      );
    }

    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id, workspace_id")
      .eq("id", project_id)
      .eq("workspace_id", workspace.id)
      .single();

    if (projectError || !project) {
      return NextResponse.json({ error: "Projet non trouve" }, { status: 404 });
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

    // Get image URLs from Figma
    const importOptions: FigmaImportOptions = {
      scale: scale || 2,
      format: format || "png",
    };

    const { images } = await figmaClient.getImages(file_key, node_ids, importOptions);

    // Import each image
    const importedFiles: Array<{
      id: string;
      name: string;
      url: string;
      figma_node_id: string;
      figma_file_key: string;
    }> = [];

    for (const nodeId of node_ids) {
      const imageUrl = images[nodeId];
      if (!imageUrl) continue;

      const nodeName = node_names[nodeId] || nodeId;
      const fileName = `${nodeName}.${format || "png"}`;

      try {
        // Download image from Figma
        const imageResponse = await fetch(imageUrl);
        if (!imageResponse.ok) {
          console.error(`Failed to download image for node ${nodeId}`);
          continue;
        }

        const imageBuffer = await imageResponse.arrayBuffer();
        const imageBlob = new Blob([imageBuffer], {
          type: format === "jpg" ? "image/jpeg" : "image/png",
        });

        // Upload to Supabase Storage
        const timestamp = Date.now();
        const storagePath = `${user.id}/${project_id}/${timestamp}-${nodeId}.${format || "png"}`;

        const { error: uploadError } = await supabase.storage
          .from("files")
          .upload(storagePath, imageBlob, {
            contentType: format === "jpg" ? "image/jpeg" : "image/png",
          });

        if (uploadError) {
          console.error(`Upload error for node ${nodeId}:`, uploadError);
          continue;
        }

        // Get public URL
        const {
          data: { publicUrl },
        } = supabase.storage.from("files").getPublicUrl(storagePath);

        // Create file record
        const { data: newFile, error: dbError } = await supabase
          .from("files")
          .insert({
            project_id,
            title: fileName,
            type: "image",
            url: publicUrl,
            size: imageBuffer.byteLength,
            status: "review",
          })
          .select()
          .single();

        if (dbError || !newFile) {
          console.error(`DB error for node ${nodeId}:`, dbError);
          continue;
        }

        // Create initial version
        await supabase.from("file_versions").insert({
          file_id: newFile.id,
          url: publicUrl,
          size: imageBuffer.byteLength,
          uploaded_by: user.email || user.id,
          changelog: `Importe depuis Figma - ${file_name}`,
        });

        // Create Figma import record
        await supabase.from("figma_imports").insert({
          file_id: newFile.id,
          figma_file_key: file_key,
          figma_file_name: file_name,
          figma_node_id: nodeId,
          figma_node_name: nodeName,
          import_scale: scale || 2,
          import_format: format || "png",
          figma_url: buildFigmaUrl(file_key, nodeId),
          last_synced_at: new Date().toISOString(),
        });

        importedFiles.push({
          id: newFile.id,
          name: fileName,
          url: publicUrl,
          figma_node_id: nodeId,
          figma_file_key: file_key,
        });

        // Send notification
        fetch("/api/files/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            file_id: newFile.id,
            event_type: "file_uploaded",
          }),
        }).catch(console.error);
      } catch (error) {
        console.error(`Error importing node ${nodeId}:`, error);
      }
    }

    // Update last synced timestamp
    await supabase
      .from("figma_integrations")
      .update({ last_synced_at: new Date().toISOString() })
      .eq("id", integration.id);

    return NextResponse.json({
      success: true,
      imported: importedFiles.length,
      total: node_ids.length,
      files: importedFiles,
    });
  } catch (error) {
    console.error("Error importing from Figma:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
