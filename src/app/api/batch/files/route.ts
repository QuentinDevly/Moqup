import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/workspace";

export type FilesBatchAction =
  | "approve"
  | "reject"
  | "change_status"
  | "move"
  | "download"
  | "delete"
  | "export";

interface BatchRequest {
  action: FilesBatchAction;
  fileIds: string[];
  options?: {
    status?: "draft" | "review" | "approved" | "rejected";
    projectId?: string;
    revertData?: Record<string, unknown>;
  };
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const workspaceContext = await getWorkspaceContext();

    if (!workspaceContext) {
      return NextResponse.json(
        { error: "Non authentifie" },
        { status: 401 }
      );
    }

    // Check permissions - only owner, admin, and editor can perform batch actions
    if (!["owner", "admin", "editor"].includes(workspaceContext.role)) {
      return NextResponse.json(
        { error: "Permissions insuffisantes" },
        { status: 403 }
      );
    }

    const body: BatchRequest = await request.json();
    const { action, fileIds, options } = body;

    if (!fileIds || fileIds.length === 0) {
      return NextResponse.json(
        { error: "Aucun fichier selectionne" },
        { status: 400 }
      );
    }

    // Verify all files belong to the workspace
    const { data: files, error: filesError } = await supabase
      .from("files")
      .select(`
        id,
        status,
        project_id,
        projects!inner(workspace_id)
      `)
      .in("id", fileIds);

    if (filesError) {
      return NextResponse.json(
        { error: "Erreur lors de la verification des fichiers" },
        { status: 500 }
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const validFiles = files?.filter((f: any) =>
      f.projects?.workspace_id === workspaceContext.workspace.id
    ) || [];

    if (validFiles.length !== fileIds.length) {
      return NextResponse.json(
        { error: "Certains fichiers n'appartiennent pas a votre workspace" },
        { status: 403 }
      );
    }

    let affectedCount = 0;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let revertData: Record<string, any> = {};

    switch (action) {
      case "approve":
        // Store previous status for undo
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        revertData = validFiles.reduce((acc: Record<string, any>, file: any) => {
          acc[file.id] = { status: file.status };
          return acc;
        }, {});

        const { error: approveError } = await supabase
          .from("files")
          .update({ status: "approved" })
          .in("id", fileIds);

        if (approveError) throw approveError;
        affectedCount = fileIds.length;
        break;

      case "reject":
        // Store previous status for undo
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        revertData = validFiles.reduce((acc: Record<string, any>, file: any) => {
          acc[file.id] = { status: file.status };
          return acc;
        }, {});

        const { error: rejectError } = await supabase
          .from("files")
          .update({ status: "rejected" })
          .in("id", fileIds);

        if (rejectError) throw rejectError;
        affectedCount = fileIds.length;
        break;

      case "change_status":
        if (!options?.status) {
          return NextResponse.json(
            { error: "Statut non specifie" },
            { status: 400 }
          );
        }

        // Handle undo
        if (options.revertData) {
          // Revert to previous status for each file
          for (const fileId of fileIds) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const previousStatus = (options.revertData as Record<string, any>)[fileId]?.status;
            if (previousStatus) {
              await supabase
                .from("files")
                .update({ status: previousStatus })
                .eq("id", fileId);
              affectedCount++;
            }
          }
        } else {
          // Store previous status for undo
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          revertData = validFiles.reduce((acc: Record<string, any>, file: any) => {
            acc[file.id] = { status: file.status };
            return acc;
          }, {});

          const { error: statusError } = await supabase
            .from("files")
            .update({ status: options.status })
            .in("id", fileIds);

          if (statusError) throw statusError;
          affectedCount = fileIds.length;
        }
        break;

      case "move":
        if (!options?.projectId) {
          return NextResponse.json(
            { error: "Projet cible non specifie" },
            { status: 400 }
          );
        }

        // Verify target project belongs to workspace
        const { data: targetProject, error: projectError } = await supabase
          .from("projects")
          .select("id, workspace_id")
          .eq("id", options.projectId)
          .single();

        if (projectError || !targetProject) {
          return NextResponse.json(
            { error: "Projet cible introuvable" },
            { status: 404 }
          );
        }

        if (targetProject.workspace_id !== workspaceContext.workspace.id) {
          return NextResponse.json(
            { error: "Le projet cible n'appartient pas a votre workspace" },
            { status: 403 }
          );
        }

        // Store previous project for undo
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        revertData = validFiles.reduce((acc: Record<string, any>, file: any) => {
          acc[file.id] = { projectId: file.project_id };
          return acc;
        }, {});

        const { error: moveError } = await supabase
          .from("files")
          .update({ project_id: options.projectId })
          .in("id", fileIds);

        if (moveError) throw moveError;
        affectedCount = fileIds.length;
        break;

      case "download":
        // For download, we just return the file URLs
        // The actual ZIP creation would happen on the client side
        const { data: downloadFiles, error: downloadError } = await supabase
          .from("files")
          .select("id, title, url, type")
          .in("id", fileIds);

        if (downloadError) throw downloadError;

        return NextResponse.json({
          success: true,
          affectedCount: downloadFiles?.length || 0,
          data: downloadFiles,
        });

      case "delete":
        // Delete files and their associated data
        // First delete annotations
        const { error: annotationsError } = await supabase
          .from("annotations")
          .delete()
          .in("file_id", fileIds);

        if (annotationsError) throw annotationsError;

        // Delete file versions
        const { error: versionsError } = await supabase
          .from("file_versions")
          .delete()
          .in("file_id", fileIds);

        if (versionsError) throw versionsError;

        // Delete files
        const { error: deleteError } = await supabase
          .from("files")
          .delete()
          .in("id", fileIds);

        if (deleteError) throw deleteError;
        affectedCount = fileIds.length;
        break;

      case "export":
        // For export, return file data with annotations
        const { data: exportFiles, error: exportError } = await supabase
          .from("files")
          .select(`
            id,
            title,
            url,
            type,
            status,
            version,
            created_at,
            annotations(
              id,
              comment,
              author_name,
              x_percent,
              y_percent,
              timestamp,
              page_number,
              resolved,
              created_at
            )
          `)
          .in("id", fileIds);

        if (exportError) throw exportError;

        return NextResponse.json({
          success: true,
          affectedCount: exportFiles?.length || 0,
          data: exportFiles,
        });

      default:
        return NextResponse.json(
          { error: "Action non supportee" },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      affectedCount,
      revertData: Object.keys(revertData).length > 0 ? revertData : undefined,
    });
  } catch (error) {
    console.error("Batch files error:", error);
    return NextResponse.json(
      { error: "Une erreur est survenue" },
      { status: 500 }
    );
  }
}
