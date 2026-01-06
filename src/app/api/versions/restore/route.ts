import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// POST /api/versions/restore - Restore a previous version
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { versionId } = body;

    if (!versionId) {
      return NextResponse.json(
        { error: "versionId is required" },
        { status: 400 }
      );
    }

    // Get the version to restore
    const { data: versionToRestore, error: versionError } = await supabase
      .from("file_versions")
      .select(`
        *,
        file:files(
          id,
          project:projects(
            workspace:workspaces(user_id)
          )
        )
      `)
      .eq("id", versionId)
      .single();

    if (versionError || !versionToRestore) {
      return NextResponse.json(
        { error: "Version not found" },
        { status: 404 }
      );
    }

    // Check ownership
    const file = versionToRestore.file as any;
    const workspace = file?.project?.workspace;
    if (!workspace || workspace.user_id !== user.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    // Create a new version based on the old one (restoration creates a new version)
    const { data: newVersion, error: createError } = await supabase
      .from("file_versions")
      .insert({
        file_id: versionToRestore.file_id,
        url: versionToRestore.url,
        size: versionToRestore.size,
        uploaded_by: user.email || user.id,
        changelog: `Restauration de la version ${versionToRestore.version_number}`,
      })
      .select()
      .single();

    if (createError) {
      console.error("Error restoring version:", createError);
      return NextResponse.json(
        { error: "Failed to restore version" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: "Version restored successfully",
      version: newVersion,
    });
  } catch (error) {
    console.error("Error in POST /api/versions/restore:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
