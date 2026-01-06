import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { exchangeCodeForTokens, encryptToken, FigmaClient } from "@/lib/figma";
import { cookies } from "next/headers";

/**
 * GET /api/integrations/figma/callback
 * Handles the OAuth callback from Figma
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const error = searchParams.get("error");

    // Handle errors from Figma
    if (error) {
      console.error("Figma OAuth error:", error);
      return NextResponse.redirect(
        new URL("/settings/integrations?error=figma_auth_denied", request.url)
      );
    }

    if (!code || !state) {
      return NextResponse.redirect(
        new URL("/settings/integrations?error=figma_missing_params", request.url)
      );
    }

    // Verify state from cookie
    const cookieStore = await cookies();
    const storedState = cookieStore.get("figma_oauth_state")?.value;
    const storedVerifier = cookieStore.get("figma_oauth_verifier")?.value;
    const workspaceId = cookieStore.get("figma_oauth_workspace")?.value;

    if (!storedState || !storedVerifier || !workspaceId) {
      return NextResponse.redirect(
        new URL("/settings/integrations?error=figma_session_expired", request.url)
      );
    }

    if (state !== storedState) {
      return NextResponse.redirect(
        new URL("/settings/integrations?error=figma_state_mismatch", request.url)
      );
    }

    // Clear OAuth cookies
    cookieStore.delete("figma_oauth_state");
    cookieStore.delete("figma_oauth_verifier");
    cookieStore.delete("figma_oauth_workspace");

    // Exchange code for tokens
    const tokens = await exchangeCodeForTokens(code, storedVerifier);

    // Get Figma user info
    const figmaClient = new FigmaClient(
      tokens.access_token,
      tokens.refresh_token,
      tokens.expires_at!
    );
    const figmaUser = await figmaClient.getMe();

    // Verify user is authenticated
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.redirect(
        new URL("/login?redirect=/settings/integrations", request.url)
      );
    }

    // Encrypt tokens for storage
    const encryptedAccessToken = encryptToken(tokens.access_token);
    const encryptedRefreshToken = encryptToken(tokens.refresh_token);

    // Check if Figma integration already exists
    const { data: existing } = await supabase
      .from("figma_integrations")
      .select("id")
      .eq("workspace_id", workspaceId)
      .single();

    if (existing) {
      // Update existing integration
      const { error: updateError } = await supabase
        .from("figma_integrations")
        .update({
          figma_user_id: figmaUser.id,
          figma_email: figmaUser.email,
          figma_handle: figmaUser.handle,
          figma_avatar_url: figmaUser.img_url,
          access_token_encrypted: encryptedAccessToken,
          refresh_token_encrypted: encryptedRefreshToken,
          token_expires_at: new Date(tokens.expires_at!).toISOString(),
          connected: true,
          last_synced_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id);

      if (updateError) {
        console.error("Error updating Figma integration:", updateError);
        return NextResponse.redirect(
          new URL("/settings/integrations?error=figma_save_failed", request.url)
        );
      }
    } else {
      // Create new integration
      const { error: insertError } = await supabase
        .from("figma_integrations")
        .insert({
          workspace_id: workspaceId,
          figma_user_id: figmaUser.id,
          figma_email: figmaUser.email,
          figma_handle: figmaUser.handle,
          figma_avatar_url: figmaUser.img_url,
          access_token_encrypted: encryptedAccessToken,
          refresh_token_encrypted: encryptedRefreshToken,
          token_expires_at: new Date(tokens.expires_at!).toISOString(),
          connected: true,
        });

      if (insertError) {
        console.error("Error creating Figma integration:", insertError);
        return NextResponse.redirect(
          new URL("/settings/integrations?error=figma_save_failed", request.url)
        );
      }
    }

    // Redirect back to integrations page with success
    return NextResponse.redirect(
      new URL("/settings/integrations?success=figma_connected", request.url)
    );
  } catch (error) {
    console.error("Error handling Figma OAuth callback:", error);
    return NextResponse.redirect(
      new URL("/settings/integrations?error=figma_callback_failed", request.url)
    );
  }
}
