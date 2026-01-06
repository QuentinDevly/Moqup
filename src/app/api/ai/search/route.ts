import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { semanticSearch, getAIConfig, type AnnotationForAI } from "@/lib/ai";

// POST - Semantic search in annotations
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
    const { query, projectId, fileId, limit = 10 } = body;

    if (!query) {
      return NextResponse.json({ error: "query is required" }, { status: 400 });
    }

    // Get user's workspace
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id")
      .eq("user_id", user.id)
      .single();

    let workspaceId = workspace?.id;

    if (!workspaceId) {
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

    let annotations: AnnotationForAI[] = [];
    let contextInfo: { fileId?: string; fileName?: string; projectId?: string; projectName?: string } = {};

    // Search in specific file
    if (fileId) {
      const { data: file, error: fileError } = await supabase
        .from("files")
        .select(
          `
          id,
          title,
          projects!inner (
            id,
            name,
            workspace_id
          )
        `
        )
        .eq("id", fileId)
        .single();

      if (fileError || !file) {
        return NextResponse.json({ error: "File not found" }, { status: 404 });
      }

      const projectData = file.projects as unknown as {
        id: string;
        name: string;
        workspace_id: string;
      };

      if (projectData.workspace_id !== workspaceId) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
      }

      contextInfo = {
        fileId: file.id,
        fileName: file.title,
        projectId: projectData.id,
        projectName: projectData.name,
      };

      const { data, error } = await supabase
        .from("annotations")
        .select(
          "id, comment, author_name, resolved, created_at, x_percent, y_percent, timestamp, page_number"
        )
        .eq("file_id", fileId)
        .is("parent_id", null);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      annotations = (data || []) as AnnotationForAI[];
    }
    // Search in specific project
    else if (projectId) {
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

      contextInfo = {
        projectId: project.id,
        projectName: project.name,
      };

      // Get all files in project
      const { data: files } = await supabase
        .from("files")
        .select("id")
        .eq("project_id", projectId);

      if (!files || files.length === 0) {
        return NextResponse.json({ results: [], context: contextInfo });
      }

      const fileIds = files.map((f) => f.id);

      const { data, error } = await supabase
        .from("annotations")
        .select(
          "id, comment, author_name, resolved, created_at, x_percent, y_percent, timestamp, page_number"
        )
        .in("file_id", fileIds)
        .is("parent_id", null);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      annotations = (data || []) as AnnotationForAI[];
    }
    // Search across entire workspace
    else {
      // Get all projects in workspace
      const { data: projects } = await supabase
        .from("projects")
        .select("id")
        .eq("workspace_id", workspaceId);

      if (!projects || projects.length === 0) {
        return NextResponse.json({ results: [], context: {} });
      }

      const projectIds = projects.map((p) => p.id);

      // Get all files in all projects
      const { data: files } = await supabase
        .from("files")
        .select("id")
        .in("project_id", projectIds);

      if (!files || files.length === 0) {
        return NextResponse.json({ results: [], context: {} });
      }

      const fileIds = files.map((f) => f.id);

      const { data, error } = await supabase
        .from("annotations")
        .select(
          "id, comment, author_name, resolved, created_at, x_percent, y_percent, timestamp, page_number"
        )
        .in("file_id", fileIds)
        .is("parent_id", null)
        .limit(100); // Limit for workspace-wide search

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      annotations = (data || []) as AnnotationForAI[];
    }

    if (annotations.length === 0) {
      return NextResponse.json({ results: [], context: contextInfo });
    }

    // Perform semantic search
    const results = await semanticSearch(query, annotations, limit);

    // Enrich results with file and project info
    if (results.length > 0) {
      const annotationIds = results.map((r) => r.annotationId);
      const { data: enrichedAnnotations } = await supabase
        .from("annotations")
        .select(
          `
          id,
          comment,
          author_name,
          resolved,
          created_at,
          file_id,
          files!inner (
            id,
            title,
            type,
            project_id,
            projects!inner (
              id,
              name
            )
          )
        `
        )
        .in("id", annotationIds);

      if (enrichedAnnotations) {
        const enrichedMap = new Map(enrichedAnnotations.map((a) => [a.id, a]));
        const enrichedResults = results.map((result) => {
          const annotation = enrichedMap.get(result.annotationId);
          if (annotation) {
            const fileData = annotation.files as unknown as {
              id: string;
              title: string;
              type: string;
              projects: { id: string; name: string };
            };
            return {
              ...result,
              annotation: {
                id: annotation.id,
                comment: annotation.comment,
                authorName: annotation.author_name,
                resolved: annotation.resolved,
                createdAt: annotation.created_at,
              },
              file: {
                id: fileData.id,
                title: fileData.title,
                type: fileData.type,
              },
              project: {
                id: fileData.projects.id,
                name: fileData.projects.name,
              },
            };
          }
          return result;
        });

        return NextResponse.json({
          results: enrichedResults,
          query,
          context: contextInfo,
          totalSearched: annotations.length,
        });
      }
    }

    return NextResponse.json({
      results,
      query,
      context: contextInfo,
      totalSearched: annotations.length,
    });
  } catch (error) {
    console.error("Error in AI search:", error);
    return NextResponse.json(
      { error: "Failed to perform semantic search" },
      { status: 500 }
    );
  }
}
