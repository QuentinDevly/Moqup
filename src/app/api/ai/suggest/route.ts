import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateSuggestions, getAIConfig, type AnnotationForAI } from "@/lib/ai";

// POST - Generate response suggestions for an annotation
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
    const { annotationId } = body;

    if (!annotationId) {
      return NextResponse.json({ error: "annotationId is required" }, { status: 400 });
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

    // Get the annotation with file and project info
    const { data: annotation, error: annotationError } = await supabase
      .from("annotations")
      .select(
        `
        id,
        comment,
        author_name,
        resolved,
        created_at,
        x_percent,
        y_percent,
        timestamp,
        page_number,
        file_id,
        files!inner (
          id,
          title,
          type,
          project_id,
          projects!inner (
            id,
            name,
            workspace_id
          )
        )
      `
      )
      .eq("id", annotationId)
      .single();

    if (annotationError || !annotation) {
      return NextResponse.json({ error: "Annotation not found" }, { status: 404 });
    }

    // Type assertion for nested data
    const fileData = annotation.files as unknown as {
      id: string;
      title: string;
      type: "image" | "video" | "pdf";
      project_id: string;
      projects: {
        id: string;
        name: string;
        workspace_id: string;
      };
    };

    // Verify workspace access
    if (fileData.projects.workspace_id !== workspaceId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    // Get previous replies for context
    const { data: replies } = await supabase
      .from("annotation_replies")
      .select("content, author_name")
      .eq("annotation_id", annotationId)
      .order("created_at", { ascending: true })
      .limit(5);

    const previousReplies = replies?.map((r) => `${r.author_name}: "${r.content}"`) || [];

    // Generate suggestions
    const annotationForAI: AnnotationForAI = {
      id: annotation.id,
      comment: annotation.comment,
      author_name: annotation.author_name,
      resolved: annotation.resolved,
      created_at: annotation.created_at,
      x_percent: annotation.x_percent,
      y_percent: annotation.y_percent,
      timestamp: annotation.timestamp,
      page_number: annotation.page_number,
    };

    const suggestions = await generateSuggestions(annotationForAI, {
      fileName: fileData.title,
      projectName: fileData.projects.name,
      previousReplies,
      fileType: fileData.type,
    });

    return NextResponse.json({
      suggestions,
      annotationId,
      context: {
        fileName: fileData.title,
        projectName: fileData.projects.name,
        fileType: fileData.type,
      },
    });
  } catch (error) {
    console.error("Error in AI suggest:", error);
    return NextResponse.json(
      { error: "Failed to generate suggestions" },
      { status: 500 }
    );
  }
}
