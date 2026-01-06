import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET - List all integrations for the user's workspace
export async function GET() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    // Get user's workspace
    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (workspaceError || !workspace) {
      return NextResponse.json({ error: "Workspace non trouve" }, { status: 404 });
    }

    // Get integrations
    const { data: integrations, error } = await supabase
      .from("integrations")
      .select("*")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ integrations });
  } catch (error) {
    console.error("Error fetching integrations:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}

// POST - Create or update an integration
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const body = await request.json();
    const { type, webhook_url, channel_name, enabled, events } = body;

    // Validate required fields
    if (!type || !webhook_url) {
      return NextResponse.json(
        { error: "Type et webhook_url sont requis" },
        { status: 400 }
      );
    }

    // Validate type
    if (!["slack", "discord"].includes(type)) {
      return NextResponse.json(
        { error: "Type doit etre 'slack' ou 'discord'" },
        { status: 400 }
      );
    }

    // Validate webhook URL format
    if (type === "slack" && !webhook_url.startsWith("https://hooks.slack.com/")) {
      return NextResponse.json(
        { error: "URL Slack invalide" },
        { status: 400 }
      );
    }

    if (type === "discord" && !webhook_url.startsWith("https://discord.com/api/webhooks/")) {
      return NextResponse.json(
        { error: "URL Discord invalide" },
        { status: 400 }
      );
    }

    // Get user's workspace
    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (workspaceError || !workspace) {
      return NextResponse.json({ error: "Workspace non trouve" }, { status: 404 });
    }

    // Check if integration already exists
    const { data: existing } = await supabase
      .from("integrations")
      .select("id")
      .eq("workspace_id", workspace.id)
      .eq("type", type)
      .single();

    if (existing) {
      // Update existing integration
      const { data, error } = await supabase
        .from("integrations")
        .update({
          webhook_url,
          channel_name: channel_name || null,
          enabled: enabled ?? true,
          events: events || ["new_annotation", "annotation_reply", "file_uploaded", "status_changed"],
          error_count: 0, // Reset error count on update
          last_error: null,
        })
        .eq("id", existing.id)
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ integration: data, updated: true });
    } else {
      // Create new integration
      const { data, error } = await supabase
        .from("integrations")
        .insert({
          workspace_id: workspace.id,
          type,
          webhook_url,
          channel_name: channel_name || null,
          enabled: enabled ?? true,
          events: events || ["new_annotation", "annotation_reply", "file_uploaded", "status_changed"],
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ integration: data, created: true });
    }
  } catch (error) {
    console.error("Error creating/updating integration:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
