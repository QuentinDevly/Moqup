import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import type { ReportFrequency } from "@/lib/reports";

function calculateNextRunDate(frequency: ReportFrequency): Date {
  const now = new Date();

  switch (frequency) {
    case "daily":
      now.setDate(now.getDate() + 1);
      now.setHours(8, 0, 0, 0);
      break;
    case "weekly":
      now.setDate(now.getDate() + ((7 - now.getDay() + 1) % 7 || 7)); // Next Monday
      now.setHours(8, 0, 0, 0);
      break;
    case "monthly":
      now.setMonth(now.getMonth() + 1);
      now.setDate(1);
      now.setHours(8, 0, 0, 0);
      break;
    case "project_end":
      // Manual trigger - set far in future
      now.setFullYear(now.getFullYear() + 10);
      break;
  }

  return now;
}

// GET /api/reports/schedule - List scheduled reports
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

  let workspaceId = workspace?.id;

  if (!workspaceId) {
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

  const { data: reports, error } = await supabase
    .from("scheduled_reports")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(reports);
}

// POST /api/reports/schedule - Create scheduled report
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const {
    workspaceId,
    dashboardId,
    name,
    frequency,
    recipients,
    includePdf = true,
    includeCsv = false,
    projectId,
  } = body;

  if (!dashboardId || !name || !frequency || !recipients || recipients.length === 0) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // Verify access to workspace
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

    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  // Verify dashboard exists and belongs to workspace
  const { data: dashboard } = await supabase
    .from("dashboards")
    .select("id")
    .eq("id", dashboardId)
    .eq("workspace_id", workspaceId)
    .single();

  if (!dashboard) {
    return NextResponse.json({ error: "Dashboard not found" }, { status: 404 });
  }

  const nextRunAt = calculateNextRunDate(frequency);

  const { data: scheduledReport, error } = await supabase
    .from("scheduled_reports")
    .insert({
      workspace_id: workspaceId,
      dashboard_id: dashboardId,
      name,
      frequency,
      recipients,
      next_run_at: nextRunAt.toISOString(),
      enabled: true,
      include_pdf: includePdf,
      include_csv: includeCsv,
      project_id: projectId || null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(scheduledReport, { status: 201 });
}

// PATCH /api/reports/schedule - Update scheduled report
export async function PATCH(request: NextRequest) {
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

  const body = await request.json();
  const { enabled, name, frequency, recipients, includePdf, includeCsv } = body;

  // Get report to verify access
  const { data: existingReport } = await supabase
    .from("scheduled_reports")
    .select("workspace_id")
    .eq("id", id)
    .single();

  if (!existingReport) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  // Verify access
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("id", existingReport.workspace_id)
    .eq("user_id", user.id)
    .single();

  if (!workspace) {
    const { data: membership } = await supabase
      .from("team_members")
      .select("role")
      .eq("workspace_id", existingReport.workspace_id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const updates: Record<string, unknown> = {};

  if (enabled !== undefined) updates.enabled = enabled;
  if (name !== undefined) updates.name = name;
  if (frequency !== undefined) {
    updates.frequency = frequency;
    updates.next_run_at = calculateNextRunDate(frequency).toISOString();
  }
  if (recipients !== undefined) updates.recipients = recipients;
  if (includePdf !== undefined) updates.include_pdf = includePdf;
  if (includeCsv !== undefined) updates.include_csv = includeCsv;

  const { data: report, error } = await supabase
    .from("scheduled_reports")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(report);
}

// DELETE /api/reports/schedule - Delete scheduled report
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

  // Get report to verify access
  const { data: existingReport } = await supabase
    .from("scheduled_reports")
    .select("workspace_id")
    .eq("id", id)
    .single();

  if (!existingReport) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  // Verify access
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("id", existingReport.workspace_id)
    .eq("user_id", user.id)
    .single();

  if (!workspace) {
    const { data: membership } = await supabase
      .from("team_members")
      .select("role")
      .eq("workspace_id", existingReport.workspace_id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const { error } = await supabase.from("scheduled_reports").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
