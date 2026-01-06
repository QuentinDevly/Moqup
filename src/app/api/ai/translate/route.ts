import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { translateAnnotation, detectLanguage, getAIConfig } from "@/lib/ai";

// POST - Translate text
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

    // For translation, we allow both authenticated users and clients
    // Authentication is optional for client portal use
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const body = await request.json();
    const { text, targetLanguage, annotationId } = body;

    if (!text) {
      return NextResponse.json({ error: "text is required" }, { status: 400 });
    }

    // Validate target language
    const validLanguages = ["fr", "en"];
    const target = targetLanguage || "fr";
    if (!validLanguages.includes(target)) {
      return NextResponse.json(
        { error: "Invalid targetLanguage. Use 'fr' or 'en'" },
        { status: 400 }
      );
    }

    // If annotationId is provided, verify access
    if (annotationId && user) {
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

      if (workspaceId) {
        // Get annotation with workspace info
        const { data: annotation } = await supabase
          .from("annotations")
          .select(
            `
            id,
            files!inner (
              projects!inner (
                workspace_id
              )
            )
          `
          )
          .eq("id", annotationId)
          .single();

        if (annotation) {
          const fileData = annotation.files as unknown as {
            projects: { workspace_id: string };
          };
          if (fileData.projects.workspace_id !== workspaceId) {
            return NextResponse.json({ error: "Access denied" }, { status: 403 });
          }
        }
      }
    }

    // Translate the text
    const translation = await translateAnnotation(text, target as "fr" | "en");

    return NextResponse.json({
      translation,
      annotationId: annotationId || null,
    });
  } catch (error) {
    console.error("Error in AI translate:", error);
    return NextResponse.json(
      { error: "Failed to translate text" },
      { status: 500 }
    );
  }
}

// GET - Detect language only
export async function GET(request: NextRequest) {
  try {
    // Check if AI is configured
    const aiConfig = getAIConfig();
    if (!aiConfig) {
      return NextResponse.json(
        { error: "AI is not configured. Please set OPENAI_API_KEY or ANTHROPIC_API_KEY." },
        { status: 503 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const text = searchParams.get("text");

    if (!text) {
      return NextResponse.json({ error: "text is required" }, { status: 400 });
    }

    const language = await detectLanguage(text);

    return NextResponse.json({
      text: text.substring(0, 100),
      detectedLanguage: language,
    });
  } catch (error) {
    console.error("Error in language detection:", error);
    return NextResponse.json(
      { error: "Failed to detect language" },
      { status: 500 }
    );
  }
}
