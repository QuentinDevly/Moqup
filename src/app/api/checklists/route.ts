import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// GET /api/checklists - Get checklists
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
    const fileId = searchParams.get("fileId");
    const projectId = searchParams.get("projectId");
    const templatesOnly = searchParams.get("templatesOnly") === "true";

    let query = supabase
      .from("checklists")
      .select("*, items:checklist_items(*)")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false });

    if (fileId) {
      query = query.eq("file_id", fileId);
    } else if (projectId) {
      query = query.eq("project_id", projectId);
    }

    if (templatesOnly) {
      query = query.eq("is_template", true);
    }

    const { data: checklists, error } = await query;

    if (error) {
      console.error("Error fetching checklists:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Sort items by sort_order
    const sortedChecklists = checklists?.map((checklist) => ({
      ...checklist,
      items: checklist.items?.sort(
        (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order
      ),
    }));

    return NextResponse.json(sortedChecklists);
  } catch (error) {
    console.error("Checklists GET error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/checklists - Create a new checklist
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
      file_id,
      project_id,
      is_template = false,
      template_name,
      template_description,
      name,
      description,
      items = [],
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

    // Create checklist
    const { data: checklist, error: checklistError } = await supabase
      .from("checklists")
      .insert({
        workspace_id,
        created_by: user.id,
        file_id: file_id || null,
        project_id: project_id || null,
        is_template,
        template_name,
        template_description,
        name,
        description,
      })
      .select()
      .single();

    if (checklistError) {
      console.error("Error creating checklist:", checklistError);
      return NextResponse.json({ error: checklistError.message }, { status: 500 });
    }

    // Add items if provided
    if (items.length > 0) {
      const itemsToInsert = items.map(
        (item: { text: string; required?: boolean }, index: number) => ({
          checklist_id: checklist.id,
          text: item.text,
          required: item.required || false,
          sort_order: index,
        })
      );

      const { error: itemsError } = await supabase
        .from("checklist_items")
        .insert(itemsToInsert);

      if (itemsError) {
        console.error("Error creating checklist items:", itemsError);
      }
    }

    // Fetch the complete checklist with items
    const { data: fullChecklist } = await supabase
      .from("checklists")
      .select("*, items:checklist_items(*)")
      .eq("id", checklist.id)
      .single();

    return NextResponse.json(fullChecklist, { status: 201 });
  } catch (error) {
    console.error("Checklists POST error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
