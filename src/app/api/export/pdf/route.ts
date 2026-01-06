import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import PDFReport from "@/components/PDFReport";
import type { Project, Workspace, Annotation } from "@/types/database";
import {
  filterAnnotationsByPeriod,
  type ExportPeriod,
  type ExportOptions,
  type FileWithAnnotations,
} from "@/lib/export";
import React from "react";

export async function GET(request: NextRequest) {
  const supabase = await createClient();

  // Check authentication
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorise" }, { status: 401 });
  }

  // Get query parameters
  const searchParams = request.nextUrl.searchParams;
  const projectId = searchParams.get("project_id");
  const includeResolved = searchParams.get("include_resolved") !== "false";
  const includePending = searchParams.get("include_pending") !== "false";
  const includeThumbnails = searchParams.get("include_thumbnails") !== "false";
  const includeReplies = searchParams.get("include_replies") !== "false";
  const period = (searchParams.get("period") || "all") as ExportPeriod;
  const selectedFileIdsParam = searchParams.get("file_ids");
  const selectedFileIds = selectedFileIdsParam
    ? selectedFileIdsParam.split(",")
    : undefined;

  if (!projectId) {
    return NextResponse.json(
      { error: "project_id est requis" },
      { status: 400 }
    );
  }

  try {
    // Get project with workspace info
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select(
        `
        *,
        workspace:workspaces(*)
      `
      )
      .eq("id", projectId)
      .single();

    if (projectError || !project) {
      return NextResponse.json(
        { error: "Projet non trouve" },
        { status: 404 }
      );
    }

    // Check user has access to this project's workspace
    const workspace = Array.isArray(project?.workspace) ? project.workspace[0] : project?.workspace;
    if (!workspace || workspace.user_id !== user.id) {
      // Check if user is a team member
      const { data: teamMember } = await supabase
        .from("team_members")
        .select("id")
        .eq("workspace_id", project.workspace.id)
        .eq("user_id", user.id)
        .eq("status", "active")
        .single();

      if (!teamMember) {
        return NextResponse.json({ error: "Acces refuse" }, { status: 403 });
      }
    }

    // Get files with annotations
    let filesQuery = supabase
      .from("files")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });

    if (selectedFileIds && selectedFileIds.length > 0) {
      filesQuery = filesQuery.in("id", selectedFileIds);
    }

    const { data: files, error: filesError } = await filesQuery;

    if (filesError) {
      console.error("Error fetching files:", filesError);
      return NextResponse.json(
        { error: "Erreur lors de la recuperation des fichiers" },
        { status: 500 }
      );
    }

    // Get all annotations for the files
    const fileIds = (files || []).map((f) => f.id);
    const { data: annotations, error: annotationsError } = await supabase
      .from("annotations")
      .select("*")
      .in("file_id", fileIds)
      .order("created_at", { ascending: true });

    if (annotationsError) {
      console.error("Error fetching annotations:", annotationsError);
      return NextResponse.json(
        { error: "Erreur lors de la recuperation des annotations" },
        { status: 500 }
      );
    }

    // Group annotations by file
    const annotationsByFile = new Map<string, Annotation[]>();
    (annotations || []).forEach((annotation) => {
      const existing = annotationsByFile.get(annotation.file_id) || [];
      existing.push(annotation);
      annotationsByFile.set(annotation.file_id, existing);
    });

    // Build files with annotations (filtered by period)
    const filesWithAnnotations: FileWithAnnotations[] = (files || []).map(
      (file) => {
        const fileAnnotations = annotationsByFile.get(file.id) || [];
        const filteredAnnotations = filterAnnotationsByPeriod(fileAnnotations, period);
        return {
          ...file,
          annotations: filteredAnnotations,
        };
      }
    );

    // Build export options
    const options: ExportOptions = {
      includeResolved,
      includePending,
      includeThumbnails,
      includeReplies,
      selectedFileIds,
      format: "pdf",
      period,
    };

    // Create the PDF document
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pdfDoc = React.createElement(PDFReport, {
      project: project as Project,
      workspace: project.workspace as Workspace,
      files: filesWithAnnotations,
      options,
      exportDate: new Date().toISOString(),
    }) as any;

    // Generate PDF buffer
    const pdfBuffer = await renderToBuffer(pdfDoc);

    // Generate filename
    const sanitizedName = project.name.replace(/[^a-zA-Z0-9]/g, "_");
    const date = new Date().toISOString().split("T")[0];
    const filename = `${sanitizedName}_rapport_${date}.pdf`;

    // Convert Buffer to Uint8Array for NextResponse compatibility
    const uint8Array = new Uint8Array(pdfBuffer);

    // Return PDF as response
    return new NextResponse(uint8Array, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": pdfBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error("Error generating PDF:", error);
    return NextResponse.json(
      {
        error: "Erreur lors de la generation du PDF",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
