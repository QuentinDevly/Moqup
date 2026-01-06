import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { defaultWidgets, clientViewWidgets } from "@/lib/reports";

// GET /api/reports - List all dashboards
export async function GET() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get user's workspace
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!workspace) {
    // Check team membership
    const { data: membership } = await supabase
      .from("team_members")
      .select("workspace_id, role")
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const workspaceId = workspace?.id;
  if (!workspaceId) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const { data: dashboards, error } = await supabase
    .from("dashboards")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(dashboards);
}

// POST /api/reports - Create new dashboard
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { name, description, isClientView = false } = body;

  if (!name) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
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
      .select("workspace_id, role")
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    workspaceId = membership.workspace_id;
  }

  const widgets = isClientView ? clientViewWidgets : defaultWidgets;

  const { data: dashboard, error } = await supabase
    .from("dashboards")
    .insert({
      workspace_id: workspaceId,
      name,
      description,
      widgets,
      is_default: false,
      is_client_view: isClientView,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(dashboard, { status: 201 });
}
