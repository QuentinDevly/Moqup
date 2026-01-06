import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { testWebhookEndpoint } from "@/lib/webhooks-outgoing";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const body = await request.json();
    const { webhook_id } = body;

    if (!webhook_id) {
      return NextResponse.json({ error: "webhook_id requis" }, { status: 400 });
    }

    // Get the webhook with workspace info
    const { data: webhook } = await supabase
      .from("webhook_endpoints")
      .select("id, url, secret, workspace_id")
      .eq("id", webhook_id)
      .single();

    if (!webhook) {
      return NextResponse.json({ error: "Webhook non trouve" }, { status: 404 });
    }

    // Verify user can access this webhook
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id")
      .eq("id", webhook.workspace_id)
      .eq("user_id", user.id)
      .single();

    if (!workspace) {
      const { data: teamMember } = await supabase
        .from("team_members")
        .select("role")
        .eq("workspace_id", webhook.workspace_id)
        .eq("user_id", user.id)
        .eq("status", "active")
        .in("role", ["owner", "admin"])
        .single();

      if (!teamMember) {
        return NextResponse.json({ error: "Non autorise" }, { status: 403 });
      }
    }

    // Send test webhook
    const result = await testWebhookEndpoint(webhook.url, webhook.secret);

    // Update last triggered
    await supabase
      .from("webhook_endpoints")
      .update({
        last_triggered_at: new Date().toISOString(),
        last_response_code: result.statusCode,
        last_error: result.success ? null : result.error,
      })
      .eq("id", webhook_id);

    // Log the test
    await supabase.from("api_webhook_logs").insert({
      webhook_endpoint_id: webhook_id,
      event_type: "test",
      payload: { test: true },
      status: result.success ? "success" : "failed",
      response_code: result.statusCode,
      error_message: result.error,
    });

    return NextResponse.json({
      success: result.success,
      statusCode: result.statusCode,
      error: result.error,
    });
  } catch (error) {
    console.error("Error testing webhook:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
