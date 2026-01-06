import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  summarizeAnnotations,
  summarizeProject,
  getAIConfig,
  createSSEStream,
  type AnnotationForAI,
} from "@/lib/ai";

// POST - Summarize annotations for a file or project
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check if AI is configured
    const aiConfig = getAIConfig();
    if (!aiConfig) {
      return NextResponse.json(
        { error: "AI is not configured. Please set OPENAI_API_KEY or ANTHROPIC_API_KEY." },
        { status: 503 }
      );
    }

    // Check authentication
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { fileId, projectId, stream = false } = body;

    if (!fileId && !projectId) {
      return NextResponse.json(
        { error: "fileId or projectId is required" },
        { status: 400 }
      );
    }

    // Get user's workspace
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id")
      .eq("user_id", user.id)
      .single();

    let workspaceId = workspace?.id;

    if (!workspaceId) {
      // Check team membership
      const { data: membership } = await supabase
        .from("team_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .eq("status", "active")
        .single();

      workspaceId = membership?.workspace_id;
    }

    if (!workspaceId) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    // Summarize single file
    if (fileId) {
      // Get file with project info
      const { data: file, error: fileError } = await supabase
        .from("files")
        .select(
          `
          id,
          title,
          project_id,
          projects!inner (
            id,
            workspace_id
          )
        `
        )
        .eq("id", fileId)
        .single();

      if (fileError || !file) {
        return NextResponse.json({ error: "File not found" }, { status: 404 });
      }

      // Verify workspace access
      const projectData = file.projects as unknown as { workspace_id: string };
      if (projectData.workspace_id !== workspaceId) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
      }

      // Get annotations for the file
      const { data: annotations, error: annotationsError } = await supabase
        .from("annotations")
        .select("id, comment, author_name, resolved, created_at, x_percent, y_percent, timestamp, page_number")
        .eq("file_id", fileId)
        .is("parent_id", null) // Only root annotations, not replies
        .order("created_at", { ascending: true });

      if (annotationsError) {
        return NextResponse.json({ error: annotationsError.message }, { status: 500 });
      }

      if (!annotations || annotations.length === 0) {
        return NextResponse.json({
          summary: {
            overview: "Aucune annotation sur ce fichier.",
            categories: { design: [], content: [], technical: [], urgent: [] },
            priorityActions: [],
            satisfactionScore: 100,
            resolvedCount: 0,
            pendingCount: 0,
          },
        });
      }

      // Generate summary
      const result = await summarizeAnnotations(
        annotations as AnnotationForAI[],
        file.title,
        stream
      );

      if (stream && result instanceof ReadableStream) {
        const sseStream = createSSEStream(result, aiConfig.provider);
        return new Response(sseStream, {
          headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          },
        });
      }

      return NextResponse.json({ summary: result, fileId, fileName: file.title });
    }

    // Summarize entire project
    if (projectId) {
      // Get project with files
      const { data: project, error: projectError } = await supabase
        .from("projects")
        .select("id, name, workspace_id")
        .eq("id", projectId)
        .single();

      if (projectError || !project) {
        return NextResponse.json({ error: "Project not found" }, { status: 404 });
      }

      if (project.workspace_id !== workspaceId) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
      }

      // Get all files in the project
      const { data: files, error: filesError } = await supabase
        .from("files")
        .select("id, title")
        .eq("project_id", projectId);

      if (filesError) {
        return NextResponse.json({ error: filesError.message }, { status: 500 });
      }

      if (!files || files.length === 0) {
        return NextResponse.json({
          summary: {
            overview: "Aucun fichier dans ce projet.",
            filesSummaries: [],
            trends: [],
            satisfactionScore: 100,
            topConcerns: [],
            recommendations: [],
          },
        });
      }

      // Get annotations for all files
      const fileIds = files.map((f) => f.id);
      const { data: allAnnotations, error: annotationsError } = await supabase
        .from("annotations")
        .select("id, file_id, comment, author_name, resolved, created_at, x_percent, y_percent, timestamp, page_number")
        .in("file_id", fileIds)
        .is("parent_id", null)
        .order("created_at", { ascending: true });

      if (annotationsError) {
        return NextResponse.json({ error: annotationsError.message }, { status: 500 });
      }

      // Group annotations by file
      const filesWithAnnotations = files.map((file) => ({
        fileId: file.id,
        fileName: file.title,
        annotations: (allAnnotations || []).filter(
          (a) => a.file_id === file.id
        ) as AnnotationForAI[],
      }));

      // Filter out files with no annotations
      const filesWithContent = filesWithAnnotations.filter(
        (f) => f.annotations.length > 0
      );

      if (filesWithContent.length === 0) {
        return NextResponse.json({
          summary: {
            overview: "Aucune annotation dans ce projet.",
            filesSummaries: [],
            trends: [],
            satisfactionScore: 100,
            topConcerns: [],
            recommendations: [],
          },
        });
      }

      // Generate project summary
      const result = await summarizeProject(project.name, filesWithContent, stream);

      if (stream && result instanceof ReadableStream) {
        const sseStream = createSSEStream(result, aiConfig.provider);
        return new Response(sseStream, {
          headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          },
        });
      }

      return NextResponse.json({ summary: result, projectId, projectName: project.name });
    }

    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  } catch (error) {
    console.error("Error in AI summarize:", error);
    return NextResponse.json(
      { error: "Failed to generate summary" },
      { status: 500 }
    );
  }
}
