import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// GET /api/reports/[id] - Get single dashboard
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { id } = await params;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: dashboard, error } = await supabase
    .from("dashboards")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !dashboard) {
    return NextResponse.json({ error: "Dashboard not found" }, { status: 404 });
  }

  // Verify access
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("id", dashboard.workspace_id)
    .eq("user_id", user.id)
    .single();

  if (!workspace) {
    const { data: membership } = await supabase
      .from("team_members")
      .select("role")
      .eq("workspace_id", dashboard.workspace_id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (!membership) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  return NextResponse.json(dashboard);
}

// PATCH /api/reports/[id] - Update dashboard
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { id } = await params;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { name, description, widgets } = body;

  // Get current dashboard to verify access
  const { data: existingDashboard } = await supabase
    .from("dashboards")
    .select("workspace_id")
    .eq("id", id)
    .single();

  if (!existingDashboard) {
    return NextResponse.json({ error: "Dashboard not found" }, { status: 404 });
  }

  // Verify ownership or admin role
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("id", existingDashboard.workspace_id)
    .eq("user_id", user.id)
    .single();

  if (!workspace) {
    const { data: membership } = await supabase
      .from("team_members")
      .select("role")
      .eq("workspace_id", existingDashboard.workspace_id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (name !== undefined) updates.name = name;
  if (description !== undefined) updates.description = description;
  if (widgets !== undefined) updates.widgets = widgets;

  const { data: dashboard, error } = await supabase
    .from("dashboards")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(dashboard);
}

// DELETE /api/reports/[id] - Delete dashboard
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { id } = await params;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get current dashboard to verify access
  const { data: existingDashboard } = await supabase
    .from("dashboards")
    .select("workspace_id")
    .eq("id", id)
    .single();

  if (!existingDashboard) {
    return NextResponse.json({ error: "Dashboard not found" }, { status: 404 });
  }

  // Verify ownership or admin role
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("id", existingDashboard.workspace_id)
    .eq("user_id", user.id)
    .single();

  if (!workspace) {
    const { data: membership } = await supabase
      .from("team_members")
      .select("role")
      .eq("workspace_id", existingDashboard.workspace_id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const { error } = await supabase.from("dashboards").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
