import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// GET /api/versions?fileId=xxx - Get all versions for a file
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const fileId = searchParams.get("fileId");

    if (!fileId) {
      return NextResponse.json(
        { error: "fileId is required" },
        { status: 400 }
      );
    }

    // Get versions for the file
    const { data: versions, error } = await supabase
      .from("file_versions")
      .select("*")
      .eq("file_id", fileId)
      .order("version_number", { ascending: false });

    if (error) {
      console.error("Error fetching versions:", error);
      return NextResponse.json(
        { error: "Failed to fetch versions" },
        { status: 500 }
      );
    }

    return NextResponse.json({ versions });
  } catch (error) {
    console.error("Error in GET /api/versions:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/versions - Create a new version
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
    const { fileId, url, size, changelog } = body;

    if (!fileId || !url) {
      return NextResponse.json(
        { error: "fileId and url are required" },
        { status: 400 }
      );
    }

    // Verify user owns the file
    const { data: file, error: fileError } = await supabase
      .from("files")
      .select(`
        id,
        project:projects(
          workspace:workspaces(user_id)
        )
      `)
      .eq("id", fileId)
      .single();

    if (fileError || !file) {
      return NextResponse.json(
        { error: "File not found" },
        { status: 404 }
      );
    }

    // Check ownership
    const workspace = (file.project as any)?.workspace;
    if (!workspace || workspace.user_id !== user.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    // Create the new version
    const { data: version, error: versionError } = await supabase
      .from("file_versions")
      .insert({
        file_id: fileId,
        url,
        size: size || null,
        uploaded_by: user.email || user.id,
        changelog: changelog || null,
      })
      .select()
      .single();

    if (versionError) {
      console.error("Error creating version:", versionError);
      return NextResponse.json(
        { error: "Failed to create version" },
        { status: 500 }
      );
    }

    return NextResponse.json({ version }, { status: 201 });
  } catch (error) {
    console.error("Error in POST /api/versions:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
