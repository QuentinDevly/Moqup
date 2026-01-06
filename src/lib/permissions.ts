import { TeamRole } from "@/types/database";

/**
 * Permission utilities for team collaboration
 * Defines what each role can do in a workspace
 */

// Role hierarchy (higher index = more permissions)
const ROLE_HIERARCHY: TeamRole[] = ["viewer", "editor", "admin", "owner"];

/**
 * Get the hierarchy level of a role (higher = more permissions)
 */
export function getRoleLevel(role: TeamRole): number {
  return ROLE_HIERARCHY.indexOf(role);
}

/**
 * Check if role has higher or equal permissions than another role
 */
export function hasHigherOrEqualRole(role: TeamRole, targetRole: TeamRole): boolean {
  return getRoleLevel(role) >= getRoleLevel(targetRole);
}

/**
 * Check if user can invite new team members
 * Only owner and admin can invite
 */
export function canInvite(role: TeamRole): boolean {
  return role === "owner" || role === "admin";
}

/**
 * Check if user can remove a team member
 * - Owner and admin can remove
 * - Cannot remove yourself
 * - Cannot remove the owner
 * - Admin cannot remove other admins
 */
export function canRemove(userRole: TeamRole, targetRole: TeamRole, isSelf: boolean = false): boolean {
  // Cannot remove yourself
  if (isSelf) return false;

  // Cannot remove the owner
  if (targetRole === "owner") return false;

  // Only owner and admin can remove
  if (userRole !== "owner" && userRole !== "admin") return false;

  // Admin cannot remove other admins (only owner can)
  if (userRole === "admin" && targetRole === "admin") return false;

  return true;
}

/**
 * Check if user can change roles
 * Only owner and admin can change roles
 */
export function canChangeRole(role: TeamRole): boolean {
  return role === "owner" || role === "admin";
}

/**
 * Check if user can change a member's role to a specific new role
 * - Cannot change owner's role
 * - Admin cannot promote to admin or higher
 * - Admin cannot demote other admins
 */
export function canSetRole(
  userRole: TeamRole,
  targetCurrentRole: TeamRole,
  newRole: TeamRole
): boolean {
  // Cannot change owner's role
  if (targetCurrentRole === "owner") return false;

  // Cannot set anyone to owner
  if (newRole === "owner") return false;

  // Only owner and admin can change roles
  if (!canChangeRole(userRole)) return false;

  // Admin-specific restrictions
  if (userRole === "admin") {
    // Admin cannot promote anyone to admin
    if (newRole === "admin") return false;

    // Admin cannot change other admin's roles
    if (targetCurrentRole === "admin") return false;
  }

  return true;
}

/**
 * Get available roles that a user can assign to others
 */
export function getAssignableRoles(userRole: TeamRole): TeamRole[] {
  if (userRole === "owner") {
    return ["admin", "editor", "viewer"];
  }
  if (userRole === "admin") {
    return ["editor", "viewer"];
  }
  return [];
}

/**
 * Check if user can edit projects (create, update files, etc.)
 * Owner, admin, and editor can edit
 */
export function canEditProject(role: TeamRole): boolean {
  return role === "owner" || role === "admin" || role === "editor";
}

/**
 * Check if user can delete projects
 * Only owner and admin can delete projects
 */
export function canDeleteProject(role: TeamRole): boolean {
  return role === "owner" || role === "admin";
}

/**
 * Check if user can view projects
 * All team members can view
 */
export function canViewProject(role: TeamRole): boolean {
  return ROLE_HIERARCHY.includes(role);
}

/**
 * Check if user can manage workspace settings
 * Only owner can manage critical settings
 */
export function canManageWorkspace(role: TeamRole): boolean {
  return role === "owner";
}

/**
 * Check if user can manage workspace branding (name, logo, colors)
 * Owner and admin can manage branding
 */
export function canManageBranding(role: TeamRole): boolean {
  return role === "owner" || role === "admin";
}

/**
 * Check if user can view team members list
 * All team members can view the list
 */
export function canViewTeam(role: TeamRole): boolean {
  return ROLE_HIERARCHY.includes(role);
}

/**
 * Check if user can manage clients
 * Owner, admin, and editor can manage clients
 */
export function canManageClients(role: TeamRole): boolean {
  return role === "owner" || role === "admin" || role === "editor";
}

/**
 * Check if user can access analytics
 * Owner and admin can access analytics
 */
export function canAccessAnalytics(role: TeamRole): boolean {
  return role === "owner" || role === "admin";
}

/**
 * Check if user can manage billing
 * Only owner can manage billing
 */
export function canManageBilling(role: TeamRole): boolean {
  return role === "owner";
}

/**
 * Get role display name in French
 */
export function getRoleDisplayName(role: TeamRole): string {
  const names: Record<TeamRole, string> = {
    owner: "Proprietaire",
    admin: "Administrateur",
    editor: "Editeur",
    viewer: "Lecteur",
  };
  return names[role];
}

/**
 * Get role description in French
 */
export function getRoleDescription(role: TeamRole): string {
  const descriptions: Record<TeamRole, string> = {
    owner: "Acces complet, gestion de l'equipe et facturation",
    admin: "Gestion des projets, clients et membres (sauf owner)",
    editor: "Creation et modification des projets et fichiers",
    viewer: "Consultation des projets uniquement",
  };
  return descriptions[role];
}

/**
 * Permission check result type
 */
export interface PermissionCheck {
  allowed: boolean;
  reason?: string;
}

/**
 * Comprehensive permission check for an action
 */
export function checkPermission(
  action: "invite" | "remove" | "changeRole" | "editProject" | "deleteProject" | "viewProject" | "manageWorkspace" | "manageBranding" | "viewTeam" | "manageClients" | "accessAnalytics" | "manageBilling",
  userRole: TeamRole,
  options?: {
    targetRole?: TeamRole;
    isSelf?: boolean;
    newRole?: TeamRole;
  }
): PermissionCheck {
  switch (action) {
    case "invite":
      return {
        allowed: canInvite(userRole),
        reason: !canInvite(userRole) ? "Seuls les proprietaires et administrateurs peuvent inviter des membres" : undefined,
      };

    case "remove":
      if (!options?.targetRole) {
        return { allowed: false, reason: "Role cible non specifie" };
      }
      const canRemoveResult = canRemove(userRole, options.targetRole, options.isSelf);
      let removeReason: string | undefined;
      if (!canRemoveResult) {
        if (options.isSelf) removeReason = "Vous ne pouvez pas vous retirer vous-meme";
        else if (options.targetRole === "owner") removeReason = "Le proprietaire ne peut pas etre retire";
        else if (userRole === "admin" && options.targetRole === "admin") removeReason = "Un administrateur ne peut pas retirer un autre administrateur";
        else removeReason = "Vous n'avez pas la permission de retirer ce membre";
      }
      return { allowed: canRemoveResult, reason: removeReason };

    case "changeRole":
      if (!options?.targetRole || !options?.newRole) {
        return { allowed: false, reason: "Roles non specifies" };
      }
      const canSetRoleResult = canSetRole(userRole, options.targetRole, options.newRole);
      let roleReason: string | undefined;
      if (!canSetRoleResult) {
        if (options.targetRole === "owner") roleReason = "Le role du proprietaire ne peut pas etre modifie";
        else if (options.newRole === "owner") roleReason = "Impossible de promouvoir au role de proprietaire";
        else if (userRole === "admin" && options.newRole === "admin") roleReason = "Un administrateur ne peut pas promouvoir au role d'administrateur";
        else roleReason = "Vous n'avez pas la permission de modifier ce role";
      }
      return { allowed: canSetRoleResult, reason: roleReason };

    case "editProject":
      return {
        allowed: canEditProject(userRole),
        reason: !canEditProject(userRole) ? "Seuls les proprietaires, administrateurs et editeurs peuvent modifier les projets" : undefined,
      };

    case "deleteProject":
      return {
        allowed: canDeleteProject(userRole),
        reason: !canDeleteProject(userRole) ? "Seuls les proprietaires et administrateurs peuvent supprimer des projets" : undefined,
      };

    case "viewProject":
      return {
        allowed: canViewProject(userRole),
        reason: !canViewProject(userRole) ? "Vous n'avez pas acces a ce projet" : undefined,
      };

    case "manageWorkspace":
      return {
        allowed: canManageWorkspace(userRole),
        reason: !canManageWorkspace(userRole) ? "Seul le proprietaire peut gerer les parametres du workspace" : undefined,
      };

    case "manageBranding":
      return {
        allowed: canManageBranding(userRole),
        reason: !canManageBranding(userRole) ? "Seuls les proprietaires et administrateurs peuvent modifier le branding" : undefined,
      };

    case "viewTeam":
      return {
        allowed: canViewTeam(userRole),
        reason: !canViewTeam(userRole) ? "Vous n'avez pas acces a la liste de l'equipe" : undefined,
      };

    case "manageClients":
      return {
        allowed: canManageClients(userRole),
        reason: !canManageClients(userRole) ? "Vous n'avez pas la permission de gerer les clients" : undefined,
      };

    case "accessAnalytics":
      return {
        allowed: canAccessAnalytics(userRole),
        reason: !canAccessAnalytics(userRole) ? "Seuls les proprietaires et administrateurs peuvent acceder aux analytics" : undefined,
      };

    case "manageBilling":
      return {
        allowed: canManageBilling(userRole),
        reason: !canManageBilling(userRole) ? "Seul le proprietaire peut gerer la facturation" : undefined,
      };

    default:
      return { allowed: false, reason: "Action non reconnue" };
  }
}
