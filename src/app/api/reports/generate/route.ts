import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { getReportData, exportReportCSV, type Period } from "@/lib/reports";

// POST /api/reports/generate - Generate report data
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { dashboardId, period = "30d", format = "json" } = body;

  // Get dashboard
  const { data: dashboard } = await supabase
    .from("dashboards")
    .select("*")
    .eq("id", dashboardId)
    .single();

  if (!dashboard) {
    return NextResponse.json({ error: "Dashboard not found" }, { status: 404 });
  }

  // Verify access
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, name, logo_url")
    .eq("id", dashboard.workspace_id)
    .eq("user_id", user.id)
    .single();

  let workspaceData = workspace;

  if (!workspaceData) {
    const { data: membership } = await supabase
      .from("team_members")
      .select("role, workspace:workspaces(id, name, logo_url)")
      .eq("workspace_id", dashboard.workspace_id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    workspaceData = membership.workspace as unknown as {
      id: string;
      name: string;
      logo_url: string | null;
    };
  }

  const validPeriod: Period =
    period === "7d" || period === "30d" || period === "90d" || period === "all"
      ? period
      : "30d";

  // Get report data
  const reportData = await getReportData(dashboard.workspace_id, validPeriod);

  if (format === "csv") {
    const csv = await exportReportCSV(dashboard.workspace_id, validPeriod);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="report-${dashboard.name}.csv"`,
      },
    });
  }

  return NextResponse.json({
    dashboard,
    workspace: workspaceData,
    period: validPeriod,
    data: reportData,
    generatedAt: new Date().toISOString(),
  });
}

// GET /api/reports/generate - Quick export
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);

  const dashboardId = searchParams.get("dashboardId");
  const period = searchParams.get("period") || "30d";
  const format = searchParams.get("format") || "json";

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!dashboardId) {
    return NextResponse.json({ error: "Dashboard ID required" }, { status: 400 });
  }

  // Get dashboard
  const { data: dashboard } = await supabase
    .from("dashboards")
    .select("*")
    .eq("id", dashboardId)
    .single();

  if (!dashboard) {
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

  const validPeriod: Period =
    period === "7d" || period === "30d" || period === "90d" || period === "all"
      ? period
      : "30d";

  if (format === "csv") {
    const csv = await exportReportCSV(dashboard.workspace_id, validPeriod);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="report-${dashboard.name.replace(/\s+/g, "-")}.csv"`,
      },
    });
  }

  const reportData = await getReportData(dashboard.workspace_id, validPeriod);

  return NextResponse.json({
    dashboard,
    period: validPeriod,
    data: reportData,
    generatedAt: new Date().toISOString(),
  });
}
