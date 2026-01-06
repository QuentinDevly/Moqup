import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get query parameters
  const searchParams = request.nextUrl.searchParams;
  const projectId = searchParams.get("project_id");
  const workspaceId = searchParams.get("workspace_id");
  const type = searchParams.get("type");
  const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);
  const offset = parseInt(searchParams.get("offset") || "0");

  // Get user's workspace
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  // Build query
  let query = supabase
    .from("activities")
    .select(`
      *,
      project:projects(name)
    `)
    .eq("workspace_id", workspaceId || workspace.id)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  // Apply filters
  if (projectId) {
    query = query.eq("project_id", projectId);
  }

  if (type) {
    query = query.eq("type", type);
  }

  const { data: activities, error, count } = await query;

  if (error) {
    console.error("Error fetching activities:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    activities,
    pagination: {
      limit,
      offset,
      hasMore: activities.length === limit,
    },
  });
}

// POST - Create activity (internal use)
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  try {
    const body = await request.json();
    const {
      workspace_id,
      project_id,
      file_id,
      type,
      actor_name,
      actor_email,
      metadata,
    } = body;

    // Validate required fields
    if (!workspace_id || !project_id || !type || !actor_name) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // For authenticated users, verify workspace ownership
    if (user) {
      const { data: workspace } = await supabase
        .from("workspaces")
        .select("id")
        .eq("id", workspace_id)
        .eq("user_id", user.id)
        .single();

      if (!workspace) {
        return NextResponse.json(
          { error: "Unauthorized workspace" },
          { status: 403 }
        );
      }
    }

    // Insert activity
    const { data: activity, error } = await supabase
      .from("activities")
      .insert({
        workspace_id,
        project_id,
        file_id: file_id || null,
        type,
        actor_name,
        actor_email: actor_email || null,
        metadata: metadata || {},
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating activity:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ activity }, { status: 201 });
  } catch (error) {
    console.error("Error parsing request:", error);
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
}
