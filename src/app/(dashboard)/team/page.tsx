"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import DashboardHeader from "@/components/DashboardHeader";
import InviteTeamModal from "@/components/InviteTeamModal";
import {
  TeamRole,
  MemberStatus,
  Workspace,
} from "@/types/database";
import {
  canInvite,
  canRemove,
  canChangeRole,
  getAssignableRoles,
  getRoleDisplayName,
} from "@/lib/permissions";

interface TeamMemberDisplay {
  id: string;
  email: string;
  role: TeamRole;
  status: MemberStatus;
  user_id: string | null;
  invited_at: string;
  joined_at: string | null;
  name?: string;
  avatar_url?: string;
}

interface PendingInvitation {
  id: string;
  email: string;
  role: TeamRole;
  expires_at: string;
  created_at: string;
}

export default function TeamPage() {
  const [user, setUser] = useState<any>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<TeamMemberDisplay[]>([]);
  const [invitations, setInvitations] = useState<PendingInvitation[]>([]);
  const [userRole, setUserRole] = useState<TeamRole>("viewer");
  const [loading, setLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setUser(user);

      // Get workspace (owner or member)
      const { data: ownWorkspace } = await supabase
        .from("workspaces")
        .select("*")
        .eq("user_id", user.id)
        .single();

      let currentWorkspace = ownWorkspace;
      let currentRole: TeamRole = "owner";

      if (!ownWorkspace) {
        // Check if user is a team member
        const { data: membership } = await supabase
          .from("team_members")
          .select("*, workspace:workspaces(*)")
          .eq("user_id", user.id)
          .eq("status", "active")
          .single();

        if (membership?.workspace) {
          currentWorkspace = membership.workspace as Workspace;
          currentRole = membership.role as TeamRole;
        }
      }

      if (!currentWorkspace) {
        router.push("/dashboard");
        return;
      }

      setWorkspace(currentWorkspace);
      setUserRole(currentRole);

      // Load team members
      const { data: teamMembers } = await supabase
        .from("team_members")
        .select("*")
        .eq("workspace_id", currentWorkspace.id)
        .order("role", { ascending: true })
        .order("joined_at", { ascending: true });

      if (teamMembers) {
        setMembers(
          teamMembers.map((m) => ({
            id: m.id,
            email: m.email,
            role: m.role as TeamRole,
            status: m.status as MemberStatus,
            user_id: m.user_id,
            invited_at: m.invited_at,
            joined_at: m.joined_at,
            name: m.email.split("@")[0], // Placeholder, will be replaced with real name if available
          }))
        );
      }

      // Load pending invitations if user can manage team
      if (canInvite(currentRole)) {
        const { data: pendingInvitations } = await supabase
          .from("team_invitations")
          .select("*")
          .eq("workspace_id", currentWorkspace.id)
          .gt("expires_at", new Date().toISOString())
          .order("created_at", { ascending: false });

        if (pendingInvitations) {
          setInvitations(
            pendingInvitations.map((i) => ({
              id: i.id,
              email: i.email,
              role: i.role as TeamRole,
              expires_at: i.expires_at,
              created_at: i.created_at,
            }))
          );
        }
      }
    } catch (err) {
      console.error("Error loading team data:", err);
      setError("Erreur lors du chargement des donnees");
    } finally {
      setLoading(false);
    }
  }

  async function handleRoleChange(memberId: string, newRole: TeamRole) {
    setActionLoading(memberId);
    setError(null);

    try {
      const response = await fetch(`/api/team/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors de la modification du role");
      }

      // Update local state
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, role: newRole } : m))
      );
      setSuccess("Role modifie avec succes");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  }

  async function handleRemoveMember(memberId: string, memberEmail: string) {
    if (!confirm(`Retirer ${memberEmail} de l'equipe ?`)) return;

    setActionLoading(memberId);
    setError(null);

    try {
      const response = await fetch(`/api/team/${memberId}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors de la suppression du membre");
      }

      // Update local state
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
      setSuccess("Membre retire avec succes");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  }

  async function handleCancelInvitation(invitationId: string) {
    setActionLoading(invitationId);
    setError(null);

    try {
      const { error } = await supabase
        .from("team_invitations")
        .delete()
        .eq("id", invitationId);

      if (error) throw error;

      // Update local state
      setInvitations((prev) => prev.filter((i) => i.id !== invitationId));
      setSuccess("Invitation annulee");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  }

  async function handleResendInvitation(invitation: PendingInvitation) {
    setActionLoading(invitation.id);
    setError(null);

    try {
      const response = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: invitation.email,
          role: invitation.role,
          resend: true,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors du renvoi de l'invitation");
      }

      setSuccess("Invitation renvoyee");
      setTimeout(() => setSuccess(null), 3000);
      loadData(); // Refresh to get new expiry
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  }

  function handleInvitationSent() {
    setShowInviteModal(false);
    setSuccess("Invitation envoyee avec succes");
    setTimeout(() => setSuccess(null), 3000);
    loadData();
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const canManageTeam = canInvite(userRole);
  const assignableRoles = getAssignableRoles(userRole);

  return (
    <>
      <main className="max-w-4xl mx-auto px-6 py-10">
        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <h1 className="text-headline mb-2">Equipe</h1>
            <p className="text-body text-text-secondary">
              Gere les membres de ton workspace
            </p>
          </div>
          {canManageTeam && (
            <button
              onClick={() => setShowInviteModal(true)}
              className="btn btn-primary w-full sm:w-auto"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                className="mr-1"
              >
                <path
                  d="M8 3v10M3 8h10"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              Inviter un membre
            </button>
          )}
        </div>

        {/* Notifications */}
        {error && (
          <div className="p-4 rounded-xl bg-error/10 border border-error/20 mb-6">
            <p className="text-error text-sm">{error}</p>
          </div>
        )}
        {success && (
          <div className="p-4 rounded-xl bg-success/10 border border-success/20 mb-6">
            <p className="text-success text-sm">{success}</p>
          </div>
        )}

        {/* Team Members */}
        <div className="card p-5 sm:p-8 mb-6">
          <h2 className="text-title mb-1">Membres ({members.length})</h2>
          <p className="text-caption text-text-secondary mb-6">
            Les personnes qui ont acces a ce workspace
          </p>

          <div className="divide-y divide-border">
            {members.map((member) => {
              const isSelf = member.user_id === user?.id;
              const canRemoveMember = canRemove(userRole, member.role, isSelf);
              const canChangeThisRole = canChangeRole(userRole) && member.role !== "owner";

              return (
                <div
                  key={member.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center gap-4"
                >
                  {/* Avatar and info */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-orange-muted flex items-center justify-center flex-shrink-0">
                      <span className="text-orange font-semibold">
                        {member.email.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium truncate">
                          {member.name || member.email.split("@")[0]}
                        </p>
                        {isSelf && (
                          <span className="text-xs text-text-muted">(vous)</span>
                        )}
                        {member.role === "owner" && (
                          <span className="badge badge-orange text-xs">
                            Owner
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-text-secondary truncate">
                        {member.email}
                      </p>
                    </div>
                  </div>

                  {/* Role and actions */}
                  <div className="flex items-center gap-3 sm:flex-shrink-0">
                    {/* Status badge for pending members */}
                    {member.status === "pending" && (
                      <span className="badge badge-muted text-xs">
                        En attente
                      </span>
                    )}

                    {/* Role selector or badge */}
                    {canChangeThisRole && member.role !== "owner" ? (
                      <select
                        value={member.role}
                        onChange={(e) =>
                          handleRoleChange(member.id, e.target.value as TeamRole)
                        }
                        disabled={actionLoading === member.id}
                        className="input py-1.5 px-3 text-sm w-auto"
                      >
                        {member.role === "admin" && (
                          <option value="admin">Administrateur</option>
                        )}
                        {assignableRoles.map((role) => (
                          <option key={role} value={role}>
                            {getRoleDisplayName(role)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-sm text-text-secondary">
                        {getRoleDisplayName(member.role)}
                      </span>
                    )}

                    {/* Remove button */}
                    {canRemoveMember && (
                      <button
                        onClick={() => handleRemoveMember(member.id, member.email)}
                        disabled={actionLoading === member.id}
                        className="p-2 text-text-muted hover:text-error hover:bg-error/10 rounded-lg transition-colors"
                        title="Retirer du workspace"
                      >
                        {actionLoading === member.id ? (
                          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          >
                            <path d="M2 4h12M5.33 4V2.67a1.33 1.33 0 011.34-1.34h2.66a1.33 1.33 0 011.34 1.34V4m2 0v9.33a1.33 1.33 0 01-1.34 1.34H4.67a1.33 1.33 0 01-1.34-1.34V4h9.34z" />
                          </svg>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pending Invitations */}
        {canManageTeam && invitations.length > 0 && (
          <div className="card p-5 sm:p-8">
            <h2 className="text-title mb-1">
              Invitations en attente ({invitations.length})
            </h2>
            <p className="text-caption text-text-secondary mb-6">
              Ces personnes n&apos;ont pas encore accepte leur invitation
            </p>

            <div className="divide-y divide-border">
              {invitations.map((invitation) => {
                const isExpired = new Date(invitation.expires_at) < new Date();
                const expiresIn = Math.ceil(
                  (new Date(invitation.expires_at).getTime() - Date.now()) /
                    (1000 * 60 * 60 * 24)
                );

                return (
                  <div
                    key={invitation.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center gap-4"
                  >
                    {/* Email and info */}
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-bg-subtle flex items-center justify-center flex-shrink-0">
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          className="text-text-muted"
                        >
                          <rect x="2" y="4" width="16" height="12" rx="2" />
                          <path d="M2 6l8 5 8-5" />
                        </svg>
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium truncate">{invitation.email}</p>
                        <p className="text-sm text-text-muted">
                          {isExpired ? (
                            <span className="text-error">Expiree</span>
                          ) : (
                            <>Expire dans {expiresIn} jour{expiresIn > 1 ? "s" : ""}</>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Role and actions */}
                    <div className="flex items-center gap-3 sm:flex-shrink-0">
                      <span className="text-sm text-text-secondary">
                        {getRoleDisplayName(invitation.role)}
                      </span>

                      <button
                        onClick={() => handleResendInvitation(invitation)}
                        disabled={actionLoading === invitation.id}
                        className="btn btn-ghost text-sm py-1.5"
                      >
                        {actionLoading === invitation.id ? (
                          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        ) : (
                          "Renvoyer"
                        )}
                      </button>

                      <button
                        onClick={() => handleCancelInvitation(invitation.id)}
                        disabled={actionLoading === invitation.id}
                        className="p-2 text-text-muted hover:text-error hover:bg-error/10 rounded-lg transition-colors"
                        title="Annuler l'invitation"
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        >
                          <path d="M12 4L4 12M4 4l8 8" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Empty state for invitations */}
        {canManageTeam && invitations.length === 0 && members.length === 1 && (
          <div className="card p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-orange-muted flex items-center justify-center mx-auto mb-4">
              <svg
                width="28"
                height="28"
                viewBox="0 0 28 28"
                fill="none"
                stroke="var(--orange)"
                strokeWidth="2"
              >
                <circle cx="10" cy="8" r="4" />
                <path d="M4 24c0-4 4-7 6-7" />
                <circle cx="18" cy="8" r="4" />
                <path d="M24 24c0-4-4-7-6-7" />
                <path d="M14 14v6M11 17h6" strokeLinecap="round" />
              </svg>
            </div>
            <h3 className="text-subtitle mb-2">Invite ton equipe</h3>
            <p className="text-text-secondary mb-6 max-w-sm mx-auto">
              Collabore avec d&apos;autres personnes sur tes projets en les invitant
              a rejoindre ton workspace
            </p>
            <button
              onClick={() => setShowInviteModal(true)}
              className="btn btn-primary"
            >
              Inviter un membre
            </button>
          </div>
        )}
      </main>

      {/* Invite Modal */}
      {showInviteModal && workspace && (
        <InviteTeamModal
          workspaceId={workspace.id}
          userRole={userRole}
          onClose={() => setShowInviteModal(false)}
          onSuccess={handleInvitationSent}
        />
      )}
    </>
  );
}
