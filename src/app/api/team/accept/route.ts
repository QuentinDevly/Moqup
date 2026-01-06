import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// POST - Accept an invitation
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const body = await request.json();
    const { token } = body;

    if (!token) {
      return NextResponse.json({ error: "Token requis" }, { status: 400 });
    }

    // Get the invitation
    const { data: invitation, error: inviteError } = await supabase
      .from("team_invitations")
      .select("*")
      .eq("token", token)
      .single();

    if (inviteError || !invitation) {
      return NextResponse.json(
        { error: "Invitation introuvable ou invalide" },
        { status: 404 }
      );
    }

    // Check if invitation is expired
    if (new Date(invitation.expires_at) < new Date()) {
      return NextResponse.json(
        { error: "Cette invitation a expire" },
        { status: 400 }
      );
    }

    // Check if user is already a member
    const { data: existingMember } = await supabase
      .from("team_members")
      .select("id, status")
      .eq("workspace_id", invitation.workspace_id)
      .eq("user_id", user.id)
      .single();

    if (existingMember?.status === "active") {
      // User is already a member, just delete the invitation and redirect
      await supabase
        .from("team_invitations")
        .delete()
        .eq("id", invitation.id);

      return NextResponse.json({ success: true, alreadyMember: true });
    }

    // Check if there's a pending member entry for this email
    const { data: pendingMember } = await supabase
      .from("team_members")
      .select("id")
      .eq("workspace_id", invitation.workspace_id)
      .eq("email", invitation.email.toLowerCase())
      .eq("status", "pending")
      .single();

    if (pendingMember) {
      // Update existing pending member
      const { error: updateError } = await supabase
        .from("team_members")
        .update({
          user_id: user.id,
          status: "active",
          joined_at: new Date().toISOString(),
        })
        .eq("id", pendingMember.id);

      if (updateError) throw updateError;
    } else if (existingMember) {
      // Update existing member (was pending or different status)
      const { error: updateError } = await supabase
        .from("team_members")
        .update({
          status: "active",
          joined_at: new Date().toISOString(),
        })
        .eq("id", existingMember.id);

      if (updateError) throw updateError;
    } else {
      // Create new team member
      const { error: memberError } = await supabase
        .from("team_members")
        .insert({
          workspace_id: invitation.workspace_id,
          user_id: user.id,
          email: user.email?.toLowerCase() || invitation.email.toLowerCase(),
          role: invitation.role,
          status: "active",
          invited_by: invitation.created_by,
          joined_at: new Date().toISOString(),
        });

      if (memberError) {
        // Handle unique constraint violation (email already exists)
        if (memberError.code === "23505") {
          // Update the existing member with this email
          const { error: updateError } = await supabase
            .from("team_members")
            .update({
              user_id: user.id,
              status: "active",
              role: invitation.role,
              joined_at: new Date().toISOString(),
            })
            .eq("workspace_id", invitation.workspace_id)
            .eq("email", invitation.email.toLowerCase());

          if (updateError) throw updateError;
        } else {
          throw memberError;
        }
      }
    }

    // Delete the invitation
    await supabase
      .from("team_invitations")
      .delete()
      .eq("id", invitation.id);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error accepting invitation:", error);
    return NextResponse.json(
      { error: error.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}
