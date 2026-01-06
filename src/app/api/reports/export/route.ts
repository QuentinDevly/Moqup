import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { exportReportCSV, type Period } from "@/lib/reports";

// GET /api/reports/export - Export report data
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);

  const dashboardId = searchParams.get("dashboardId");
  const period = searchParams.get("period") || "30d";
  const format = searchParams.get("format") || "csv";

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get workspace
  let workspaceId: string | null = null;

  if (dashboardId) {
    const { data: dashboard } = await supabase
      .from("dashboards")
      .select("workspace_id, name")
      .eq("id", dashboardId)
      .single();

    if (!dashboard) {
      return NextResponse.json({ error: "Dashboard not found" }, { status: 404 });
    }

    workspaceId = dashboard.workspace_id;
  } else {
    // Get user's workspace
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (workspace) {
      workspaceId = workspace.id;
    } else {
      const { data: membership } = await supabase
        .from("team_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .eq("status", "active")
        .single();

      workspaceId = membership?.workspace_id || null;
    }
  }

  if (!workspaceId) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  // Verify access
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("id", workspaceId)
    .eq("user_id", user.id)
    .single();

  if (!workspace) {
    const { data: membership } = await supabase
      .from("team_members")
      .select("role")
      .eq("workspace_id", workspaceId)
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
    const csv = await exportReportCSV(workspaceId, validPeriod);

    const now = new Date();
    const filename = `rapport-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}.csv`;

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  // Excel format (still CSV but with different headers)
  if (format === "excel") {
    const csv = await exportReportCSV(workspaceId, validPeriod);

    // Add BOM for Excel UTF-8 compatibility
    const bom = "\uFEFF";
    const csvWithBom = bom + csv;

    const now = new Date();
    const filename = `rapport-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}.csv`;

    return new NextResponse(csvWithBom, {
      headers: {
        "Content-Type": "application/vnd.ms-excel; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  return NextResponse.json({ error: "Unsupported format" }, { status: 400 });
}
