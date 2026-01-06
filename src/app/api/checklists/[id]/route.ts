import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// GET /api/checklists/[id] - Get a single checklist
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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

    // Get checklist with items
    const { data: checklist, error } = await supabase
      .from("checklists")
      .select("*, items:checklist_items(*)")
      .eq("id", id)
      .eq("workspace_id", workspace.id)
      .single();

    if (error || !checklist) {
      return NextResponse.json({ error: "Checklist not found" }, { status: 404 });
    }

    // Sort items
    checklist.items = checklist.items?.sort(
      (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order
    );

    return NextResponse.json(checklist);
  } catch (error) {
    console.error("Checklist GET error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PATCH /api/checklists/[id] - Update a checklist
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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

    // Verify ownership
    const { data: existingChecklist } = await supabase
      .from("checklists")
      .select("workspace_id")
      .eq("id", id)
      .single();

    if (!existingChecklist || existingChecklist.workspace_id !== workspace.id) {
      return NextResponse.json({ error: "Checklist not found" }, { status: 404 });
    }

    const body = await request.json();
    const { name, description, template_name, template_description } = body;

    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (template_name !== undefined) updates.template_name = template_name;
    if (template_description !== undefined) updates.template_description = template_description;

    const { data: checklist, error } = await supabase
      .from("checklists")
      .update(updates)
      .eq("id", id)
      .select("*, items:checklist_items(*)")
      .single();

    if (error) {
      console.error("Error updating checklist:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(checklist);
  } catch (error) {
    console.error("Checklist PATCH error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE /api/checklists/[id] - Delete a checklist
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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

    // Verify ownership
    const { data: existingChecklist } = await supabase
      .from("checklists")
      .select("workspace_id")
      .eq("id", id)
      .single();

    if (!existingChecklist || existingChecklist.workspace_id !== workspace.id) {
      return NextResponse.json({ error: "Checklist not found" }, { status: 404 });
    }

    const { error } = await supabase.from("checklists").delete().eq("id", id);

    if (error) {
      console.error("Error deleting checklist:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Checklist DELETE error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/checklists/[id]/items - Add item to checklist
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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

    // Verify checklist ownership
    const { data: checklist } = await supabase
      .from("checklists")
      .select("workspace_id")
      .eq("id", id)
      .single();

    if (!checklist || checklist.workspace_id !== workspace.id) {
      return NextResponse.json({ error: "Checklist not found" }, { status: 404 });
    }

    const body = await request.json();
    const { text, required = false, sort_order } = body;

    if (!text) {
      return NextResponse.json({ error: "text is required" }, { status: 400 });
    }

    // Get max sort_order if not provided
    let finalSortOrder = sort_order;
    if (finalSortOrder === undefined) {
      const { data: items } = await supabase
        .from("checklist_items")
        .select("sort_order")
        .eq("checklist_id", id)
        .order("sort_order", { ascending: false })
        .limit(1);

      finalSortOrder = items && items.length > 0 ? items[0].sort_order + 1 : 0;
    }

    const { data: item, error } = await supabase
      .from("checklist_items")
      .insert({
        checklist_id: id,
        text,
        required,
        sort_order: finalSortOrder,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating checklist item:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error("Checklist item POST error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
