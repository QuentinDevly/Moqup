import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  categorizeAnnotation,
  categorizeAnnotationsBatch,
  getAIConfig,
  type AnnotationForAI,
} from "@/lib/ai";

// POST - Categorize annotation(s)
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
    const { annotationId, annotationIds, fileId } = body;

    // Must provide one of: annotationId, annotationIds, or fileId
    if (!annotationId && !annotationIds && !fileId) {
      return NextResponse.json(
        { error: "annotationId, annotationIds, or fileId is required" },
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

    // Single annotation categorization
    if (annotationId) {
      const { data: annotation, error } = await supabase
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
          files!inner (
            type,
            projects!inner (
              workspace_id
            )
          )
        `
        )
        .eq("id", annotationId)
        .single();

      if (error || !annotation) {
        return NextResponse.json({ error: "Annotation not found" }, { status: 404 });
      }

      const fileData = annotation.files as unknown as {
        type: "image" | "video" | "pdf";
        projects: { workspace_id: string };
      };

      if (fileData.projects.workspace_id !== workspaceId) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
      }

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

      const result = await categorizeAnnotation(annotationForAI, {
        fileType: fileData.type,
      });

      return NextResponse.json({ categorization: result });
    }

    // Batch categorization by IDs
    if (annotationIds && Array.isArray(annotationIds)) {
      const { data: annotations, error } = await supabase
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
          files!inner (
            type,
            projects!inner (
              workspace_id
            )
          )
        `
        )
        .in("id", annotationIds);

      if (error || !annotations || annotations.length === 0) {
        return NextResponse.json({ error: "Annotations not found" }, { status: 404 });
      }

      // Verify all annotations belong to user's workspace
      const firstAnnotation = annotations[0];
      const fileData = firstAnnotation.files as unknown as {
        type: "image" | "video" | "pdf";
        projects: { workspace_id: string };
      };

      if (fileData.projects.workspace_id !== workspaceId) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
      }

      const annotationsForAI: AnnotationForAI[] = annotations.map((a) => ({
        id: a.id,
        comment: a.comment,
        author_name: a.author_name,
        resolved: a.resolved,
        created_at: a.created_at,
        x_percent: a.x_percent,
        y_percent: a.y_percent,
        timestamp: a.timestamp,
        page_number: a.page_number,
      }));

      const results = await categorizeAnnotationsBatch(annotationsForAI, {
        fileType: fileData.type,
      });

      return NextResponse.json({ categorizations: results });
    }

    // Categorize all annotations in a file
    if (fileId) {
      const { data: file, error: fileError } = await supabase
        .from("files")
        .select(
          `
          id,
          type,
          projects!inner (
            workspace_id
          )
        `
        )
        .eq("id", fileId)
        .single();

      if (fileError || !file) {
        return NextResponse.json({ error: "File not found" }, { status: 404 });
      }

      const projectData = file.projects as unknown as { workspace_id: string };
      if (projectData.workspace_id !== workspaceId) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
      }

      const { data: annotations, error } = await supabase
        .from("annotations")
        .select(
          "id, comment, author_name, resolved, created_at, x_percent, y_percent, timestamp, page_number"
        )
        .eq("file_id", fileId)
        .is("parent_id", null);

      if (error || !annotations || annotations.length === 0) {
        return NextResponse.json({ categorizations: [] });
      }

      const annotationsForAI: AnnotationForAI[] = annotations.map((a) => ({
        id: a.id,
        comment: a.comment,
        author_name: a.author_name,
        resolved: a.resolved,
        created_at: a.created_at,
        x_percent: a.x_percent,
        y_percent: a.y_percent,
        timestamp: a.timestamp,
        page_number: a.page_number,
      }));

      const results = await categorizeAnnotationsBatch(annotationsForAI, {
        fileType: file.type as "image" | "video" | "pdf",
      });

      return NextResponse.json({ categorizations: results, fileId });
    }

    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  } catch (error) {
    console.error("Error in AI categorize:", error);
    return NextResponse.json(
      { error: "Failed to categorize" },
      { status: 500 }
    );
  }
}
