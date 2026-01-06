import { createClient } from "@/lib/supabase/server";
import type { TeamRole, Workspace } from "@/types/database";

export interface WorkspaceContext {
  workspace: Workspace;
  role: TeamRole;
  isOwner: boolean;
}

/**
 * Get the current user's active workspace and their role
 * Returns null if user is not authenticated or has no workspace access
 */
export async function getWorkspaceContext(): Promise<WorkspaceContext | null> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  // First check if user owns a workspace
  const { data: ownWorkspace } = await supabase
    .from("workspaces")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (ownWorkspace) {
    return {
      workspace: ownWorkspace,
      role: "owner",
      isOwner: true,
    };
  }

  // Check if user is a team member
  const { data: membership } = await supabase
    .from("team_members")
    .select(`
      role,
      workspace:workspaces(*)
    `)
    .eq("user_id", user.id)
    .eq("status", "active")
    .single();

  if (membership?.workspace) {
    return {
      workspace: membership.workspace as unknown as Workspace,
      role: membership.role as TeamRole,
      isOwner: false,
    };
  }

  return null;
}

/**
 * Get all workspaces the user has access to
 */
export async function getUserWorkspaces(): Promise<(Workspace & { role: TeamRole })[]> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const workspaces: (Workspace & { role: TeamRole })[] = [];

  // Get owned workspace
  const { data: ownWorkspace } = await supabase
    .from("workspaces")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (ownWorkspace) {
    workspaces.push({ ...ownWorkspace, role: "owner" as TeamRole });
  }

  // Get workspaces where user is a team member
  const { data: memberships } = await supabase
    .from("team_members")
    .select(`
      role,
      workspace:workspaces(*)
    `)
    .eq("user_id", user.id)
    .eq("status", "active")
    .neq("role", "owner");

  if (memberships) {
    for (const membership of memberships) {
      if (membership.workspace) {
        const ws = membership.workspace as unknown as Workspace;
        // Avoid duplicates
        if (!workspaces.find((w) => w.id === ws.id)) {
          workspaces.push({
            ...ws,
            role: membership.role as TeamRole,
          });
        }
      }
    }
  }

  return workspaces;
}

/**
 * Check if user has access to a specific workspace
 */
export async function hasWorkspaceAccess(workspaceId: string): Promise<{ hasAccess: boolean; role: TeamRole | null }> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { hasAccess: false, role: null };

  // Check if user owns this workspace
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("id", workspaceId)
    .eq("user_id", user.id)
    .single();

  if (workspace) {
    return { hasAccess: true, role: "owner" };
  }

  // Check if user is a team member
  const { data: membership } = await supabase
    .from("team_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .eq("status", "active")
    .single();

  if (membership) {
    return { hasAccess: true, role: membership.role as TeamRole };
  }

  return { hasAccess: false, role: null };
}
