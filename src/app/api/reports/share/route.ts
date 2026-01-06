import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

function generateToken(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let token = "";
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

// POST /api/reports/share - Create a shared report link
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { dashboardId, expiresInDays = 7, password } = body;

  if (!dashboardId) {
    return NextResponse.json({ error: "Dashboard ID required" }, { status: 400 });
  }

  // Get dashboard to verify access
  const { data: dashboard } = await supabase
    .from("dashboards")
    .select("workspace_id")
    .eq("id", dashboardId)
    .single();

  if (!dashboard) {
    return NextResponse.json({ error: "Dashboard not found" }, { status: 404 });
  }

  // Verify ownership or admin role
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

    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const token = generateToken();
  const expiresAt = expiresInDays
    ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString()
    : null;

  const { data: sharedReport, error } = await supabase
    .from("shared_reports")
    .insert({
      dashboard_id: dashboardId,
      workspace_id: dashboard.workspace_id,
      token,
      password: password || null,
      expires_at: expiresAt,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    id: sharedReport.id,
    token: sharedReport.token,
    expiresAt: sharedReport.expires_at,
    hasPassword: !!password,
  });
}

// GET /api/reports/share?token=xxx - Get shared report
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);

  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Token required" }, { status: 400 });
  }

  const { data: sharedReport } = await supabase
    .from("shared_reports")
    .select(`
      *,
      dashboards(*),
      workspaces(name, logo_url)
    `)
    .eq("token", token)
    .single();

  if (!sharedReport) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  // Check expiration
  if (sharedReport.expires_at && new Date(sharedReport.expires_at) < new Date()) {
    return NextResponse.json({ error: "Report link has expired" }, { status: 410 });
  }

  // Check if password protected
  if (sharedReport.password) {
    return NextResponse.json({
      requiresPassword: true,
      workspaceName: (sharedReport.workspaces as unknown as { name: string })?.name,
      dashboardName: (sharedReport.dashboards as unknown as { name: string })?.name,
    });
  }

  return NextResponse.json({
    dashboard: sharedReport.dashboards,
    workspace: sharedReport.workspaces,
    expiresAt: sharedReport.expires_at,
  });
}

// DELETE /api/reports/share - Revoke shared link
export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);

  const id = searchParams.get("id");

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!id) {
    return NextResponse.json({ error: "ID required" }, { status: 400 });
  }

  // Verify ownership
  const { data: sharedReport } = await supabase
    .from("shared_reports")
    .select("workspace_id")
    .eq("id", id)
    .single();

  if (!sharedReport) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("id", sharedReport.workspace_id)
    .eq("user_id", user.id)
    .single();

  if (!workspace) {
    const { data: membership } = await supabase
      .from("team_members")
      .select("role")
      .eq("workspace_id", sharedReport.workspace_id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const { error } = await supabase.from("shared_reports").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
