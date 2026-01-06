import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET - Get a single integration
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
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    // Get the integration
    const { data: integration, error } = await supabase
      .from("integrations")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !integration) {
      return NextResponse.json({ error: "Integration non trouvee" }, { status: 404 });
    }

    // Verify user has access
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id")
      .eq("id", integration.workspace_id)
      .eq("user_id", user.id)
      .single();

    if (!workspace) {
      // Check team member access
      const { data: teamMember } = await supabase
        .from("team_members")
        .select("role")
        .eq("workspace_id", integration.workspace_id)
        .eq("user_id", user.id)
        .eq("status", "active")
        .single();

      if (!teamMember || !["owner", "admin"].includes(teamMember.role)) {
        return NextResponse.json({ error: "Acces refuse" }, { status: 403 });
      }
    }

    return NextResponse.json({ integration });
  } catch (error) {
    console.error("Error fetching integration:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// PATCH - Update an integration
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
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const body = await request.json();
    const { webhook_url, channel_name, enabled, events } = body;

    // Get the integration
    const { data: integration, error: fetchError } = await supabase
      .from("integrations")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !integration) {
      return NextResponse.json({ error: "Integration non trouvee" }, { status: 404 });
    }

    // Verify user has access
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id")
      .eq("id", integration.workspace_id)
      .eq("user_id", user.id)
      .single();

    if (!workspace) {
      // Check team member access
      const { data: teamMember } = await supabase
        .from("team_members")
        .select("role")
        .eq("workspace_id", integration.workspace_id)
        .eq("user_id", user.id)
        .eq("status", "active")
        .single();

      if (!teamMember || !["owner", "admin"].includes(teamMember.role)) {
        return NextResponse.json({ error: "Acces refuse" }, { status: 403 });
      }
    }

    // Validate webhook URL if provided
    if (webhook_url) {
      if (integration.type === "slack" && !webhook_url.startsWith("https://hooks.slack.com/")) {
        return NextResponse.json({ error: "URL Slack invalide" }, { status: 400 });
      }
      if (integration.type === "discord" && !webhook_url.startsWith("https://discord.com/api/webhooks/")) {
        return NextResponse.json({ error: "URL Discord invalide" }, { status: 400 });
      }
    }

    // Build update object
    const updateData: Record<string, unknown> = {};
    if (webhook_url !== undefined) updateData.webhook_url = webhook_url;
    if (channel_name !== undefined) updateData.channel_name = channel_name || null;
    if (enabled !== undefined) updateData.enabled = enabled;
    if (events !== undefined) updateData.events = events;

    // Reset error count if webhook URL is changed
    if (webhook_url && webhook_url !== integration.webhook_url) {
      updateData.error_count = 0;
      updateData.last_error = null;
    }

    // Update the integration
    const { data, error } = await supabase
      .from("integrations")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ integration: data });
  } catch (error) {
    console.error("Error updating integration:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// DELETE - Delete an integration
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
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    // Get the integration
    const { data: integration, error: fetchError } = await supabase
      .from("integrations")
      .select("workspace_id")
      .eq("id", id)
      .single();

    if (fetchError || !integration) {
      return NextResponse.json({ error: "Integration non trouvee" }, { status: 404 });
    }

    // Verify user has access
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id")
      .eq("id", integration.workspace_id)
      .eq("user_id", user.id)
      .single();

    if (!workspace) {
      // Check team member access
      const { data: teamMember } = await supabase
        .from("team_members")
        .select("role")
        .eq("workspace_id", integration.workspace_id)
        .eq("user_id", user.id)
        .eq("status", "active")
        .single();

      if (!teamMember || !["owner", "admin"].includes(teamMember.role)) {
        return NextResponse.json({ error: "Acces refuse" }, { status: 403 });
      }
    }

    // Delete the integration (webhook_logs will be cascade deleted)
    const { error } = await supabase
      .from("integrations")
      .delete()
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting integration:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
