import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const { projectId, password } = await request.json();

    if (!projectId) {
      return NextResponse.json(
        { success: false, error: "Project ID requis" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Check user is authenticated
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Non autorise" },
        { status: 401 }
      );
    }

    // Check user owns the project
    const { data: project } = await supabase
      .from("projects")
      .select("id, workspace:workspaces(user_id)")
      .eq("id", projectId)
      .single();

    const workspace = Array.isArray(project?.workspace) ? project.workspace[0] : project?.workspace;
    if (!project || !workspace || workspace.user_id !== user.id) {
      return NextResponse.json(
        { success: false, error: "Projet non trouve ou non autorise" },
        { status: 403 }
      );
    }

    // Update password (null to remove protection)
    const { error } = await supabase
      .from("projects")
      .update({ share_password: password || null })
      .eq("id", projectId);

    if (error) {
      throw error;
    }

    return NextResponse.json({
      success: true,
      message: password
        ? "Mot de passe configure"
        : "Protection par mot de passe desactivee",
    });
  } catch (error) {
    console.error("Password update error:", error);
    return NextResponse.json(
      { success: false, error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
