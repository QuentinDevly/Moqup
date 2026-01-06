import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { canInvite, getAssignableRoles } from "@/lib/permissions";
import { TeamRole } from "@/types/database";
import { sendInvitationEmail } from "@/lib/email";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

// GET - List team members
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    // Get workspace ID from query params or user's workspace
    const searchParams = request.nextUrl.searchParams;
    let workspaceId = searchParams.get("workspaceId");

    if (!workspaceId) {
      // Get user's own workspace
      const { data: workspace } = await supabase
        .from("workspaces")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!workspace) {
        // Check if user is a team member
        const { data: membership } = await supabase
          .from("team_members")
          .select("workspace_id")
          .eq("user_id", user.id)
          .eq("status", "active")
          .single();

        if (!membership) {
          return NextResponse.json({ error: "Workspace non trouve" }, { status: 404 });
        }
        workspaceId = membership.workspace_id;
      } else {
        workspaceId = workspace.id;
      }
    }

    // Get team members
    const { data: members, error } = await supabase
      .from("team_members")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("role")
      .order("joined_at");

    if (error) throw error;

    return NextResponse.json({ members });
  } catch (error: any) {
    console.error("Error fetching team members:", error);
    return NextResponse.json(
      { error: error.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}

// POST - Invite a new team member
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const body = await request.json();
    const { email, role, message, workspaceId: providedWorkspaceId, resend } = body;

    // Validate email
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Email invalide" }, { status: 400 });
    }

    // Get workspace and user's role
    let workspaceId = providedWorkspaceId;
    let userRole: TeamRole = "viewer";

    // Check if user is owner
    const { data: ownWorkspace } = await supabase
      .from("workspaces")
      .select("id, name")
      .eq("user_id", user.id)
      .single();

    if (ownWorkspace) {
      workspaceId = workspaceId || ownWorkspace.id;
      if (workspaceId === ownWorkspace.id) {
        userRole = "owner";
      }
    }

    // If not owner, check team membership
    if (userRole !== "owner") {
      const { data: membership } = await supabase
        .from("team_members")
        .select("role, workspace_id")
        .eq("user_id", user.id)
        .eq("status", "active")
        .single();

      if (membership) {
        workspaceId = workspaceId || membership.workspace_id;
        if (workspaceId === membership.workspace_id) {
          userRole = membership.role as TeamRole;
        }
      }
    }

    if (!workspaceId) {
      return NextResponse.json({ error: "Workspace non trouve" }, { status: 404 });
    }

    // Check permissions
    if (!canInvite(userRole)) {
      return NextResponse.json(
        { error: "Vous n'avez pas la permission d'inviter des membres" },
        { status: 403 }
      );
    }

    // Validate role
    const assignableRoles = getAssignableRoles(userRole);
    if (!assignableRoles.includes(role as TeamRole)) {
      return NextResponse.json(
        { error: "Vous ne pouvez pas assigner ce role" },
        { status: 403 }
      );
    }

    // Check if email is already a member
    const { data: existingMember } = await supabase
      .from("team_members")
      .select("id, status")
      .eq("workspace_id", workspaceId)
      .eq("email", email.toLowerCase())
      .single();

    if (existingMember?.status === "active") {
      return NextResponse.json(
        { error: "Cet email est deja membre du workspace" },
        { status: 400 }
      );
    }

    // Check if there's already a pending invitation
    const { data: existingInvitation } = await supabase
      .from("team_invitations")
      .select("id, expires_at")
      .eq("workspace_id", workspaceId)
      .eq("email", email.toLowerCase())
      .single();

    if (existingInvitation && !resend) {
      const isExpired = new Date(existingInvitation.expires_at) < new Date();
      if (!isExpired) {
        return NextResponse.json(
          { error: "Une invitation est deja en attente pour cet email" },
          { status: 400 }
        );
      }
    }

    // Delete old invitation if resending or expired
    if (existingInvitation) {
      await supabase
        .from("team_invitations")
        .delete()
        .eq("id", existingInvitation.id);
    }

    // Get workspace name for email
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("name")
      .eq("id", workspaceId)
      .single();

    // Create invitation
    const { data: invitation, error: inviteError } = await supabase
      .from("team_invitations")
      .insert({
        workspace_id: workspaceId,
        email: email.toLowerCase(),
        role: role as TeamRole,
        message: message || null,
        created_by: user.id,
      })
      .select()
      .single();

    if (inviteError) throw inviteError;

    // Send invitation email
    try {
      const inviteUrl = `${APP_URL}/invite/${invitation.token}`;
      await sendInvitationEmail({
        to: email.toLowerCase(),
        inviterName: user.user_metadata?.full_name || user.email || "Un membre",
        workspaceName: workspace?.name || "Workspace",
        role: role as TeamRole,
        inviteUrl,
        message: message,
      });
    } catch (emailError) {
      console.error("Error sending invitation email:", emailError);
      // Don't fail the request, just log the error
    }

    return NextResponse.json({
      success: true,
      invitation: {
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        expires_at: invitation.expires_at,
      },
    });
  } catch (error: any) {
    console.error("Error creating invitation:", error);
    return NextResponse.json(
      { error: error.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}
