"use client";

import { useState, useRef, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import type { Workspace, TeamRole } from "@/types/database";

interface WorkspaceWithRole extends Workspace {
  role: TeamRole;
}

interface WorkspaceSwitcherProps {
  currentWorkspace: Workspace;
  currentWorkspaceRole: TeamRole;
}

export default function WorkspaceSwitcher({
  currentWorkspace,
  currentWorkspaceRole,
}: WorkspaceSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [workspaces, setWorkspaces] = useState<WorkspaceWithRole[]>([]);
  const [loading, setLoading] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function loadWorkspaces() {
    if (workspaces.length > 0) return;

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const allWorkspaces: WorkspaceWithRole[] = [];

      // Get owned workspace
      const { data: ownWorkspace } = await supabase
        .from("workspaces")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (ownWorkspace) {
        allWorkspaces.push({ ...ownWorkspace, role: "owner" as TeamRole });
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
            if (!allWorkspaces.find((w) => w.id === ws.id)) {
              allWorkspaces.push({
                ...ws,
                role: membership.role as TeamRole,
              });
            }
          }
        }
      }

      setWorkspaces(allWorkspaces);
    } catch (error) {
      console.error("Error loading workspaces:", error);
    } finally {
      setLoading(false);
    }
  }

  function handleOpenMenu() {
    setIsOpen(!isOpen);
    if (!isOpen) {
      loadWorkspaces();
    }
  }

  function switchWorkspace(workspaceId: string) {
    // Store the active workspace in localStorage
    localStorage.setItem("activeWorkspaceId", workspaceId);
    setIsOpen(false);
    // Refresh the page to load the new workspace
    router.refresh();
    window.location.reload();
  }

  const getRoleBadge = (role: TeamRole) => {
    const badges: Record<TeamRole, { label: string; className: string }> = {
      owner: { label: "Owner", className: "badge-orange" },
      admin: { label: "Admin", className: "badge-muted" },
      editor: { label: "Editeur", className: "badge-muted" },
      viewer: { label: "Lecteur", className: "badge-muted" },
    };
    return badges[role];
  };

  // Only show switcher if there might be multiple workspaces
  const showSwitcher = workspaces.length > 1 || isOpen;

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={handleOpenMenu}
        className="flex items-center gap-2 sm:gap-2.5 hover:opacity-80 transition-opacity"
      >
        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-orange flex items-center justify-center shadow-[0_4px_20px_rgba(255,102,0,0.3)]">
          {currentWorkspace.logo_url ? (
            <img
              src={currentWorkspace.logo_url}
              alt={currentWorkspace.name}
              className="w-full h-full rounded-xl object-cover"
            />
          ) : (
            <span className="text-black font-bold text-base sm:text-lg font-display">
              {currentWorkspace.name?.charAt(0).toUpperCase() || "M"}
            </span>
          )}
        </div>
        <div className="hidden sm:flex items-center gap-2">
          <span className="font-semibold text-base sm:text-lg font-display tracking-tight">
            {currentWorkspace.name}
          </span>
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className={`text-text-muted transition-transform ${isOpen ? "rotate-180" : ""}`}
          >
            <path d="M3 4.5l3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full mt-2 w-64 bg-bg-card border border-border rounded-xl shadow-lg animate-in fade-in slide-in-from-top-2 duration-200 overflow-hidden z-50">
          <div className="p-2">
            <p className="px-3 py-2 text-xs font-medium text-text-muted uppercase tracking-wider">
              Workspaces
            </p>

            {loading ? (
              <div className="p-4 flex justify-center">
                <div className="w-5 h-5 border-2 border-orange border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="space-y-1">
                {workspaces.map((workspace) => {
                  const isActive = workspace.id === currentWorkspace.id;
                  const badge = getRoleBadge(workspace.role);

                  return (
                    <button
                      key={workspace.id}
                      onClick={() => !isActive && switchWorkspace(workspace.id)}
                      disabled={isActive}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                        isActive
                          ? "bg-orange-subtle cursor-default"
                          : "hover:bg-bg-subtle"
                      }`}
                    >
                      <div className="w-8 h-8 rounded-lg bg-orange-muted flex items-center justify-center flex-shrink-0">
                        {workspace.logo_url ? (
                          <img
                            src={workspace.logo_url}
                            alt={workspace.name}
                            className="w-full h-full rounded-lg object-cover"
                          />
                        ) : (
                          <span className="text-orange font-semibold text-sm">
                            {workspace.name?.charAt(0).toUpperCase() || "W"}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">
                          {workspace.name}
                        </p>
                        <span className={`text-xs ${badge.className}`}>
                          {badge.label}
                        </span>
                      </div>
                      {isActive && (
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="var(--orange)"
                          strokeWidth="2"
                        >
                          <path
                            d="M13 4L6.5 10.5 3 7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="border-t border-border" />

          {/* Create workspace option (only for owners) */}
          {currentWorkspaceRole === "owner" && (
            <div className="p-2">
              <button
                onClick={() => {
                  setIsOpen(false);
                  // Could navigate to workspace creation page
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-text-secondary hover:text-text hover:bg-bg-subtle transition-colors"
                disabled
              >
                <div className="w-8 h-8 rounded-lg bg-bg-subtle flex items-center justify-center">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path
                      d="M8 3v10M3 8h10"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <span className="text-sm">Creer un workspace</span>
                <span className="ml-auto text-xs text-text-muted">Bientot</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
