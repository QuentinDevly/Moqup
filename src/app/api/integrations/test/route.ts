import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { testWebhookConnection } from "@/lib/webhooks";

// POST - Test a webhook connection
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
    const { integration_id, type, webhook_url } = body;

    // Either test an existing integration by ID, or test a new webhook URL
    if (integration_id) {
      // Get the integration
      const { data: integration, error } = await supabase
        .from("integrations")
        .select("*")
        .eq("id", integration_id)
        .single();

      if (error || !integration) {
        return NextResponse.json(
          { success: false, error: "Integration non trouvee" },
          { status: 404 }
        );
      }

      // Verify user has access to this integration's workspace
      const { data: workspace } = await supabase
        .from("workspaces")
        .select("id")
        .eq("id", integration.workspace_id)
        .eq("user_id", user.id)
        .single();

      if (!workspace) {
        // Check if user is team member with admin rights
        const { data: teamMember } = await supabase
          .from("team_members")
          .select("role")
          .eq("workspace_id", integration.workspace_id)
          .eq("user_id", user.id)
          .eq("status", "active")
          .single();

        if (!teamMember || !["owner", "admin"].includes(teamMember.role)) {
          return NextResponse.json(
            { success: false, error: "Acces refuse" },
            { status: 403 }
          );
        }
      }

      // Test the webhook
      const result = await testWebhookConnection({
        type: integration.type,
        webhook_url: integration.webhook_url,
      });

      // Update integration with test result
      if (result.success) {
        await supabase
          .from("integrations")
          .update({
            last_notification_at: new Date().toISOString(),
            last_error: null,
            error_count: 0,
          })
          .eq("id", integration_id);
      } else {
        await supabase
          .from("integrations")
          .update({
            last_error: result.error,
            error_count: (integration.error_count || 0) + 1,
          })
          .eq("id", integration_id);
      }

      // Log the test
      await supabase.from("webhook_logs").insert({
        integration_id: integration.id,
        event_type: "test_connection",
        payload: { test: true },
        status: result.success ? "success" : "failed",
        response_code: result.statusCode,
        error_message: result.error,
      });

      return NextResponse.json(result);
    } else if (type && webhook_url) {
      // Test a new webhook URL directly
      if (!["slack", "discord"].includes(type)) {
        return NextResponse.json(
          { success: false, error: "Type invalide" },
          { status: 400 }
        );
      }

      const result = await testWebhookConnection({
        type,
        webhook_url,
      });

      return NextResponse.json(result);
    } else {
      return NextResponse.json(
        { success: false, error: "integration_id ou type+webhook_url requis" },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("Error testing webhook:", error);
    return NextResponse.json(
      { success: false, error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
