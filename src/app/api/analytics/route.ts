import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import {
  getOverviewStats,
  getDailyStats,
  getTopProjects,
  getAnnotationStatusBreakdown,
  getRecentActivity,
  exportAnalyticsCSV,
  type Period,
} from "@/lib/analytics";

export async function GET(request: NextRequest) {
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
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const searchParams = request.nextUrl.searchParams;
  const period = (searchParams.get("period") || "30d") as Period;
  const format = searchParams.get("format");

  // Handle CSV export
  if (format === "csv") {
    const csv = await exportAnalyticsCSV(workspace.id, period);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="analytics-${period}.csv"`,
      },
    });
  }

  try {
    const [
      { overview, trends },
      dailyStats,
      topProjects,
      annotationBreakdown,
      recentActivity,
    ] = await Promise.all([
      getOverviewStats(workspace.id, period),
      getDailyStats(workspace.id, period),
      getTopProjects(workspace.id, period, 5),
      getAnnotationStatusBreakdown(workspace.id),
      getRecentActivity(workspace.id, 10),
    ]);

    return NextResponse.json({
      overview,
      trends,
      dailyStats,
      topProjects,
      annotationBreakdown,
      recentActivity,
    });
  } catch (error) {
    console.error("Analytics error:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}
