import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateWebhookSecret } from "@/lib/webhooks-outgoing";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const body = await request.json();
    const { name, url, events, workspace_id } = body;

    // Validate inputs
    if (!name || typeof name !== "string") {
      return NextResponse.json({ error: "Le nom est requis" }, { status: 400 });
    }

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "L'URL est requise" }, { status: 400 });
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      return NextResponse.json({ error: "URL invalide" }, { status: 400 });
    }

    if (!events || !Array.isArray(events) || events.length === 0) {
      return NextResponse.json({ error: "Au moins un evenement est requis" }, { status: 400 });
    }

    // Verify user owns the workspace
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id")
      .eq("id", workspace_id)
      .eq("user_id", user.id)
      .single();

    if (!workspace) {
      // Check team membership
      const { data: teamMember } = await supabase
        .from("team_members")
        .select("role")
        .eq("workspace_id", workspace_id)
        .eq("user_id", user.id)
        .eq("status", "active")
        .in("role", ["owner", "admin"])
        .single();

      if (!teamMember) {
        return NextResponse.json({ error: "Non autorise" }, { status: 403 });
      }
    }

    // Generate webhook secret
    const secret = generateWebhookSecret();

    // Store in database
    const { error } = await supabase.from("webhook_endpoints").insert({
      workspace_id,
      name,
      url,
      secret,
      events,
      enabled: true,
      created_by: user.id,
    });

    if (error) {
      console.error("Error creating webhook:", error);
      return NextResponse.json({ error: "Erreur lors de la creation" }, { status: 500 });
    }

    // Return the secret (only shown once)
    return NextResponse.json({ secret });
  } catch (error) {
    console.error("Error in webhook creation:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
