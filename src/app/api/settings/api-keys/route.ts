import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateApiKey } from "@/lib/api/auth";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const body = await request.json();
    const { name, permissions, workspace_id } = body;

    // Validate inputs
    if (!name || typeof name !== "string") {
      return NextResponse.json({ error: "Le nom est requis" }, { status: 400 });
    }

    if (!permissions || !Array.isArray(permissions) || permissions.length === 0) {
      return NextResponse.json({ error: "Les permissions sont requises" }, { status: 400 });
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

    // Generate API key
    const { key, hash, prefix } = generateApiKey();

    // Store in database
    const { error } = await supabase.from("api_keys").insert({
      workspace_id,
      name,
      key_hash: hash,
      key_prefix: prefix,
      permissions,
      created_by: user.id,
    });

    if (error) {
      console.error("Error creating API key:", error);
      return NextResponse.json({ error: "Erreur lors de la creation" }, { status: 500 });
    }

    // Return the full key (only shown once)
    return NextResponse.json({ key });
  } catch (error) {
    console.error("Error in API key creation:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const keyId = searchParams.get("id");

    if (!keyId) {
      return NextResponse.json({ error: "ID de cle requis" }, { status: 400 });
    }

    // Get the key with workspace info
    const { data: apiKey } = await supabase
      .from("api_keys")
      .select("id, workspace_id")
      .eq("id", keyId)
      .single();

    if (!apiKey) {
      return NextResponse.json({ error: "Cle non trouvee" }, { status: 404 });
    }

    // Verify user can manage this key
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id")
      .eq("id", apiKey.workspace_id)
      .eq("user_id", user.id)
      .single();

    if (!workspace) {
      const { data: teamMember } = await supabase
        .from("team_members")
        .select("role")
        .eq("workspace_id", apiKey.workspace_id)
        .eq("user_id", user.id)
        .eq("status", "active")
        .in("role", ["owner", "admin"])
        .single();

      if (!teamMember) {
        return NextResponse.json({ error: "Non autorise" }, { status: 403 });
      }
    }

    // Revoke the key
    const { error } = await supabase
      .from("api_keys")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", keyId);

    if (error) {
      return NextResponse.json({ error: "Erreur lors de la revocation" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error revoking API key:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
