import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// Extract variables from template content
function extractVariables(content: string): string[] {
  const regex = /\{([a-z_]+)\}/g;
  const matches = content.match(regex);
  if (!matches) return [];
  return [...new Set(matches.map((m) => m.slice(1, -1)))];
}

// GET /api/quick-replies - Get all annotation templates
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

    let query = supabase
      .from("annotation_templates")
      .select("*")
      .eq("workspace_id", workspace.id)
      .order("sort_order", { ascending: true });

    if (category) {
      query = query.eq("category", category);
    }

    const { data: templates, error } = await query;

    if (error) {
      console.error("Error fetching annotation templates:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(templates);
  } catch (error) {
    console.error("Quick replies GET error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/quick-replies - Create a new annotation template
export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const { name, content, category, sort_order } = body;

    if (!name || !content) {
      return NextResponse.json(
        { error: "name and content are required" },
        { status: 400 }
      );
    }

    // Extract variables from content
    const variables = extractVariables(content);

    // Get max sort_order if not provided
    let finalSortOrder = sort_order;
    if (finalSortOrder === undefined) {
      const { data: templates } = await supabase
        .from("annotation_templates")
        .select("sort_order")
        .eq("workspace_id", workspace.id)
        .order("sort_order", { ascending: false })
        .limit(1);

      finalSortOrder = templates && templates.length > 0 ? templates[0].sort_order + 1 : 0;
    }

    const { data: template, error } = await supabase
      .from("annotation_templates")
      .insert({
        workspace_id: workspace.id,
        created_by: user.id,
        name,
        content,
        category: category || null,
        variables,
        sort_order: finalSortOrder,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating annotation template:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(template, { status: 201 });
  } catch (error) {
    console.error("Quick replies POST error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE /api/quick-replies?id=xxx - Delete an annotation template
export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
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
    const { data: template } = await supabase
      .from("annotation_templates")
      .select("workspace_id")
      .eq("id", id)
      .single();

    if (!template || template.workspace_id !== workspace.id) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    const { error } = await supabase
      .from("annotation_templates")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error deleting annotation template:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Quick replies DELETE error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PATCH /api/quick-replies - Update an annotation template
export async function PATCH(request: NextRequest) {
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

    const body = await request.json();
    const { id, name, content, category, sort_order, increment_use_count } = body;

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    // Verify ownership
    const { data: existingTemplate } = await supabase
      .from("annotation_templates")
      .select("workspace_id, use_count")
      .eq("id", id)
      .single();

    if (!existingTemplate || existingTemplate.workspace_id !== workspace.id) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    // Build update object
    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name;
    if (content !== undefined) {
      updates.content = content;
      updates.variables = extractVariables(content);
    }
    if (category !== undefined) updates.category = category;
    if (sort_order !== undefined) updates.sort_order = sort_order;
    if (increment_use_count) {
      updates.use_count = (existingTemplate.use_count || 0) + 1;
    }

    const { data: template, error } = await supabase
      .from("annotation_templates")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating annotation template:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(template);
  } catch (error) {
    console.error("Quick replies PATCH error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
