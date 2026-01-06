import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAuthorizationUrl, generateState, generatePKCE } from "@/lib/figma";
import { cookies } from "next/headers";

/**
 * GET /api/integrations/figma/auth
 * Initiates the Figma OAuth flow
 */
export async function GET(request: NextRequest) {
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

    // Generate OAuth state and PKCE values
    const state = generateState();
    const { verifier, challenge } = generatePKCE();

    // Store state and verifier in cookies for verification on callback
    const cookieStore = await cookies();

    cookieStore.set("figma_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 600, // 10 minutes
      path: "/",
    });

    cookieStore.set("figma_oauth_verifier", verifier, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 600, // 10 minutes
      path: "/",
    });

    cookieStore.set("figma_oauth_workspace", workspace.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 600, // 10 minutes
      path: "/",
    });

    // Get the authorization URL
    const authUrl = getAuthorizationUrl(state, challenge);

    // Return the URL for the client to redirect to
    return NextResponse.json({ url: authUrl });
  } catch (error) {
    console.error("Error initiating Figma OAuth:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'initialisation de l'authentification Figma" },
      { status: 500 }
    );
  }
}
