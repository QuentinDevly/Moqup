import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/workspace";

export type ProjectsBatchAction =
  | "archive"
  | "change_client"
  | "duplicate"
  | "delete"
  | "export"
  | "change_status";

interface BatchRequest {
  action: ProjectsBatchAction;
  projectIds: string[];
  options?: {
    status?: "active" | "archived";
    clientId?: string;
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

    // Check permissions - only owner and admin can perform batch actions on projects
    if (!["owner", "admin"].includes(workspaceContext.role)) {
      return NextResponse.json(
        { error: "Permissions insuffisantes" },
        { status: 403 }
      );
    }

    const body: BatchRequest = await request.json();
    const { action, projectIds, options } = body;

    if (!projectIds || projectIds.length === 0) {
      return NextResponse.json(
        { error: "Aucun projet selectionne" },
        { status: 400 }
      );
    }

    // Verify all projects belong to the workspace
    const { data: projects, error: projectsError } = await supabase
      .from("projects")
      .select("id, status, client_id, name")
      .in("id", projectIds)
      .eq("workspace_id", workspaceContext.workspace.id);

    if (projectsError) {
      return NextResponse.json(
        { error: "Erreur lors de la verification des projets" },
        { status: 500 }
      );
    }

    if (!projects || projects.length !== projectIds.length) {
      return NextResponse.json(
        { error: "Certains projets n'appartiennent pas a votre workspace" },
        { status: 403 }
      );
    }

    let affectedCount = 0;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let revertData: Record<string, any> = {};

    switch (action) {
      case "archive":
        // Store previous status for undo
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        revertData = projects.reduce((acc: Record<string, any>, project: any) => {
          acc[project.id] = { status: project.status };
          return acc;
        }, {});

        const { error: archiveError } = await supabase
          .from("projects")
          .update({ status: "archived" })
          .in("id", projectIds);

        if (archiveError) throw archiveError;
        affectedCount = projectIds.length;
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
          for (const projectId of projectIds) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const previousStatus = (options.revertData as Record<string, any>)[projectId]?.status;
            if (previousStatus) {
              await supabase
                .from("projects")
                .update({ status: previousStatus })
                .eq("id", projectId);
              affectedCount++;
            }
          }
        } else {
          // Store previous status for undo
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          revertData = projects.reduce((acc: Record<string, any>, project: any) => {
            acc[project.id] = { status: project.status };
            return acc;
          }, {});

          const { error: statusError } = await supabase
            .from("projects")
            .update({ status: options.status })
            .in("id", projectIds);

          if (statusError) throw statusError;
          affectedCount = projectIds.length;
        }
        break;

      case "change_client":
        if (options?.clientId === undefined) {
          return NextResponse.json(
            { error: "Client non specifie" },
            { status: 400 }
          );
        }

        // If clientId is provided, verify it belongs to workspace
        if (options.clientId) {
          const { data: client, error: clientError } = await supabase
            .from("clients")
            .select("id, workspace_id")
            .eq("id", options.clientId)
            .single();

          if (clientError || !client) {
            return NextResponse.json(
              { error: "Client introuvable" },
              { status: 404 }
            );
          }

          if (client.workspace_id !== workspaceContext.workspace.id) {
            return NextResponse.json(
              { error: "Le client n'appartient pas a votre workspace" },
              { status: 403 }
            );
          }
        }

        // Store previous client for undo
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        revertData = projects.reduce((acc: Record<string, any>, project: any) => {
          acc[project.id] = { clientId: project.client_id };
          return acc;
        }, {});

        const { error: clientChangeError } = await supabase
          .from("projects")
          .update({ client_id: options.clientId || null })
          .in("id", projectIds);

        if (clientChangeError) throw clientChangeError;
        affectedCount = projectIds.length;
        break;

      case "duplicate":
        // Duplicate each project with its files
        for (const project of projects) {
          // Create new project
          const { data: newProject, error: duplicateError } = await supabase
            .from("projects")
            .insert({
              workspace_id: workspaceContext.workspace.id,
              name: `${project.name} (copie)`,
              client_id: project.client_id,
              status: "active",
            })
            .select("id")
            .single();

          if (duplicateError) throw duplicateError;

          // Get files from original project
          const { data: originalFiles, error: filesError } = await supabase
            .from("files")
            .select("*")
            .eq("project_id", project.id);

          if (filesError) throw filesError;

          // Duplicate files
          if (originalFiles && originalFiles.length > 0) {
            const newFiles = originalFiles.map(file => ({
              project_id: newProject.id,
              title: file.title,
              type: file.type,
              url: file.url,
              thumbnail_url: file.thumbnail_url,
              version: 1,
              size: file.size,
              status: "draft" as const,
              duration: file.duration,
              page_count: file.page_count,
            }));

            await supabase.from("files").insert(newFiles);
          }

          affectedCount++;
        }
        break;

      case "delete":
        // Delete projects and all associated data
        for (const projectId of projectIds) {
          // Get files
          const { data: files } = await supabase
            .from("files")
            .select("id")
            .eq("project_id", projectId);

          const fileIds = files?.map(f => f.id) || [];

          if (fileIds.length > 0) {
            // Delete annotations
            await supabase
              .from("annotations")
              .delete()
              .in("file_id", fileIds);

            // Delete file versions
            await supabase
              .from("file_versions")
              .delete()
              .in("file_id", fileIds);

            // Delete files
            await supabase
              .from("files")
              .delete()
              .eq("project_id", projectId);
          }

          // Delete activities
          await supabase
            .from("activities")
            .delete()
            .eq("project_id", projectId);

          // Delete project
          const { error: deleteError } = await supabase
            .from("projects")
            .delete()
            .eq("id", projectId);

          if (deleteError) throw deleteError;
          affectedCount++;
        }
        break;

      case "export":
        // Return project data with files and annotations
        const { data: exportProjects, error: exportError } = await supabase
          .from("projects")
          .select(`
            id,
            name,
            status,
            client_id,
            client_name,
            client_email,
            created_at,
            files(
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
                resolved,
                created_at
              )
            )
          `)
          .in("id", projectIds);

        if (exportError) throw exportError;

        return NextResponse.json({
          success: true,
          affectedCount: exportProjects?.length || 0,
          data: exportProjects,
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
    console.error("Batch projects error:", error);
    return NextResponse.json(
      { error: "Une erreur est survenue" },
      { status: 500 }
    );
  }
}
