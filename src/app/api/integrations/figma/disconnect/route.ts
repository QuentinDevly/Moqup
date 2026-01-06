import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/integrations/figma/disconnect
 * Disconnect Figma integration
 */
export async function POST(request: NextRequest) {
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

    // Update integration to disconnected
    const { error: updateError } = await supabase
      .from("figma_integrations")
      .update({
        connected: false,
        access_token_encrypted: null,
        refresh_token_encrypted: null,
        token_expires_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq("workspace_id", workspace.id);

    if (updateError) {
      console.error("Error disconnecting Figma:", updateError);
      return NextResponse.json(
        { error: "Erreur lors de la deconnexion" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error disconnecting Figma:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
