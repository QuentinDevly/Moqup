import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/workspace";

export type AnnotationsBatchAction =
  | "mark_resolved"
  | "mark_unresolved"
  | "delete"
  | "export";

interface BatchRequest {
  action: AnnotationsBatchAction;
  annotationIds: string[];
  options?: {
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

    // Check permissions
    if (!["owner", "admin", "editor"].includes(workspaceContext.role)) {
      return NextResponse.json(
        { error: "Permissions insuffisantes" },
        { status: 403 }
      );
    }

    const body: BatchRequest = await request.json();
    const { action, annotationIds, options } = body;

    if (!annotationIds || annotationIds.length === 0) {
      return NextResponse.json(
        { error: "Aucune annotation selectionnee" },
        { status: 400 }
      );
    }

    // Verify all annotations belong to files in the workspace
    const { data: annotations, error: annotationsError } = await supabase
      .from("annotations")
      .select(`
        id,
        resolved,
        file_id,
        files!inner(
          project_id,
          projects!inner(workspace_id)
        )
      `)
      .in("id", annotationIds);

    if (annotationsError) {
      return NextResponse.json(
        { error: "Erreur lors de la verification des annotations" },
        { status: 500 }
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const validAnnotations = annotations?.filter((a: any) =>
      a.files?.projects?.workspace_id === workspaceContext.workspace.id
    ) || [];

    if (validAnnotations.length !== annotationIds.length) {
      return NextResponse.json(
        { error: "Certaines annotations n'appartiennent pas a votre workspace" },
        { status: 403 }
      );
    }

    let affectedCount = 0;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let revertData: Record<string, any> = {};

    switch (action) {
      case "mark_resolved":
        // Handle undo
        if (options?.revertData) {
          for (const annotationId of annotationIds) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const previousResolved = (options.revertData as Record<string, any>)[annotationId]?.resolved;
            if (previousResolved !== undefined) {
              await supabase
                .from("annotations")
                .update({ resolved: previousResolved })
                .eq("id", annotationId);
              affectedCount++;
            }
          }
        } else {
          // Store previous resolved state for undo
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          revertData = validAnnotations.reduce((acc: Record<string, any>, annotation: any) => {
            acc[annotation.id] = { resolved: annotation.resolved };
            return acc;
          }, {});

          const { error: resolveError } = await supabase
            .from("annotations")
            .update({ resolved: true })
            .in("id", annotationIds);

          if (resolveError) throw resolveError;
          affectedCount = annotationIds.length;
        }
        break;

      case "mark_unresolved":
        // Handle undo
        if (options?.revertData) {
          for (const annotationId of annotationIds) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const previousResolved = (options.revertData as Record<string, any>)[annotationId]?.resolved;
            if (previousResolved !== undefined) {
              await supabase
                .from("annotations")
                .update({ resolved: previousResolved })
                .eq("id", annotationId);
              affectedCount++;
            }
          }
        } else {
          // Store previous resolved state for undo
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          revertData = validAnnotations.reduce((acc: Record<string, any>, annotation: any) => {
            acc[annotation.id] = { resolved: annotation.resolved };
            return acc;
          }, {});

          const { error: unresolveError } = await supabase
            .from("annotations")
            .update({ resolved: false })
            .in("id", annotationIds);

          if (unresolveError) throw unresolveError;
          affectedCount = annotationIds.length;
        }
        break;

      case "delete":
        // Delete annotation replies first
        const { error: repliesError } = await supabase
          .from("annotation_replies")
          .delete()
          .in("annotation_id", annotationIds);

        if (repliesError) throw repliesError;

        // Delete annotations
        const { error: deleteError } = await supabase
          .from("annotations")
          .delete()
          .in("id", annotationIds);

        if (deleteError) throw deleteError;
        affectedCount = annotationIds.length;
        break;

      case "export":
        // Return annotation data with replies
        const { data: exportAnnotations, error: exportError } = await supabase
          .from("annotations")
          .select(`
            id,
            comment,
            author_name,
            x_percent,
            y_percent,
            timestamp,
            page_number,
            resolved,
            created_at,
            files(
              id,
              title,
              type
            ),
            annotation_replies(
              id,
              content,
              author_name,
              created_at
            )
          `)
          .in("id", annotationIds)
          .order("created_at", { ascending: true });

        if (exportError) throw exportError;

        return NextResponse.json({
          success: true,
          affectedCount: exportAnnotations?.length || 0,
          data: exportAnnotations,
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
    console.error("Batch annotations error:", error);
    return NextResponse.json(
      { error: "Une erreur est survenue" },
      { status: 500 }
    );
  }
}
