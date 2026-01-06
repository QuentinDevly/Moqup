import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { canRemove, canSetRole, getAssignableRoles } from "@/lib/permissions";
import { TeamRole } from "@/types/database";

interface RouteParams {
  params: Promise<{ memberId: string }>;
}

// Helper to get user's role in workspace
async function getUserWorkspaceRole(
  supabase: any,
  userId: string,
  workspaceId: string
): Promise<TeamRole | null> {
  // Check if owner
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("id", workspaceId)
    .eq("user_id", userId)
    .single();

  if (workspace) return "owner";

  // Check team membership
  const { data: membership } = await supabase
    .from("team_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .eq("status", "active")
    .single();

  return membership?.role as TeamRole | null;
}

// PATCH - Update member role
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { memberId } = await params;
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const body = await request.json();
    const { role: newRole } = body;

    if (!newRole) {
      return NextResponse.json({ error: "Role requis" }, { status: 400 });
    }

    // Get the target member
    const { data: targetMember, error: memberError } = await supabase
      .from("team_members")
      .select("*")
      .eq("id", memberId)
      .single();

    if (memberError || !targetMember) {
      return NextResponse.json({ error: "Membre non trouve" }, { status: 404 });
    }

    // Get user's role in the workspace
    const userRole = await getUserWorkspaceRole(
      supabase,
      user.id,
      targetMember.workspace_id
    );

    if (!userRole) {
      return NextResponse.json(
        { error: "Vous n'avez pas acces a ce workspace" },
        { status: 403 }
      );
    }

    // Check permissions
    if (!canSetRole(userRole, targetMember.role as TeamRole, newRole as TeamRole)) {
      return NextResponse.json(
        { error: "Vous n'avez pas la permission de modifier ce role" },
        { status: 403 }
      );
    }

    // Validate the new role is assignable
    const assignableRoles = getAssignableRoles(userRole);
    if (!assignableRoles.includes(newRole as TeamRole) && newRole !== targetMember.role) {
      return NextResponse.json(
        { error: "Vous ne pouvez pas assigner ce role" },
        { status: 403 }
      );
    }

    // Update the role
    const { error: updateError } = await supabase
      .from("team_members")
      .update({ role: newRole })
      .eq("id", memberId);

    if (updateError) throw updateError;

    return NextResponse.json({ success: true, role: newRole });
  } catch (error: any) {
    console.error("Error updating member role:", error);
    return NextResponse.json(
      { error: error.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}

// DELETE - Remove member from workspace
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { memberId } = await params;
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    // Get the target member
    const { data: targetMember, error: memberError } = await supabase
      .from("team_members")
      .select("*")
      .eq("id", memberId)
      .single();

    if (memberError || !targetMember) {
      return NextResponse.json({ error: "Membre non trouve" }, { status: 404 });
    }

    // Get user's role in the workspace
    const userRole = await getUserWorkspaceRole(
      supabase,
      user.id,
      targetMember.workspace_id
    );

    if (!userRole) {
      return NextResponse.json(
        { error: "Vous n'avez pas acces a ce workspace" },
        { status: 403 }
      );
    }

    // Check if trying to remove self
    const isSelf = targetMember.user_id === user.id;

    // Check permissions
    if (!canRemove(userRole, targetMember.role as TeamRole, isSelf)) {
      if (isSelf) {
        return NextResponse.json(
          { error: "Vous ne pouvez pas vous retirer vous-meme" },
          { status: 403 }
        );
      }
      if (targetMember.role === "owner") {
        return NextResponse.json(
          { error: "Le proprietaire ne peut pas etre retire" },
          { status: 403 }
        );
      }
      return NextResponse.json(
        { error: "Vous n'avez pas la permission de retirer ce membre" },
        { status: 403 }
      );
    }

    // Delete the member
    const { error: deleteError } = await supabase
      .from("team_members")
      .delete()
      .eq("id", memberId);

    if (deleteError) throw deleteError;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error removing member:", error);
    return NextResponse.json(
      { error: error.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}
