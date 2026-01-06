import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// GET /api/templates - Get all templates for the workspace
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get workspace
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (!workspace) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    const searchParams = request.nextUrl.searchParams;
    const category = searchParams.get("category");
    const visibility = searchParams.get("visibility");
    const includeOfficial = searchParams.get("includeOfficial") === "true";

    // Build query
    let query = supabase
      .from("project_templates")
      .select("*")
      .order("use_count", { ascending: false });

    // Filter by workspace or official
    if (includeOfficial) {
      query = query.or(`workspace_id.eq.${workspace.id},is_official.eq.true`);
    } else {
      query = query.eq("workspace_id", workspace.id);
    }

    if (category) {
      query = query.eq("category", category);
    }

    if (visibility) {
      query = query.eq("visibility", visibility);
    }

    const { data: templates, error } = await query;

    if (error) {
      console.error("Error fetching templates:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(templates);
  } catch (error) {
    console.error("Templates GET error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/templates - Create a new template
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      workspace_id,
      name,
      description,
      category = "web",
      visibility = "private",
      folder_structure = [],
      workflow_steps = [],
      default_description,
      checklist_items = [],
      preview_url,
      icon,
      color = "#ff6600",
      tags = [],
    } = body;

    if (!workspace_id || !name) {
      return NextResponse.json(
        { error: "workspace_id and name are required" },
        { status: 400 }
      );
    }

    // Verify workspace ownership
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id")
      .eq("id", workspace_id)
      .eq("user_id", user.id)
      .single();

    if (!workspace) {
      return NextResponse.json(
        { error: "Workspace not found or unauthorized" },
        { status: 403 }
      );
    }

    // Create template
    const { data: template, error } = await supabase
      .from("project_templates")
      .insert({
        workspace_id,
        created_by: user.id,
        name,
        description,
        category,
        visibility,
        folder_structure,
        workflow_steps,
        default_description,
        checklist_items,
        preview_url,
        icon,
        color,
        tags,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating template:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(template, { status: 201 });
  } catch (error) {
    console.error("Templates POST error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
