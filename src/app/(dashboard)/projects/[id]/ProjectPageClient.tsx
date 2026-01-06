"use client";

import { useState } from "react";
import Link from "next/link";
import CopyButton from "@/components/CopyButton";
import ExportButton from "@/components/ExportButton";
import SpaceCard from "@/components/SpaceCard";
import CreateSpaceModal from "@/components/CreateSpaceModal";
import ProjectAdminFiles from "@/components/ProjectAdminFiles";
import ProjectChat from "@/components/ProjectChat";
import type { ProjectSpace, Annotation, Project, Workspace } from "@/types/database";
import type { FileWithAnnotations } from "@/lib/export";

type Tab = "espaces" | "administratif";

interface ProjectPageClientProps {
  project: Project & { deadline_at?: string | null; started_at?: string | null };
  workspace: Workspace;
  spacesWithCounts: Array<ProjectSpace & { file_count: number }>;
  unassignedFiles: Array<{
    id: string;
    annotations: Annotation[];
  }>;
  filesWithAnnotations: FileWithAnnotations[];
  shareUrl: string;
  totalFiles: number;
  currentUser: {
    name: string;
    email: string;
    isClient: boolean;
  };
}

export default function ProjectPageClient({
  project,
  workspace,
  spacesWithCounts,
  unassignedFiles,
  filesWithAnnotations,
  shareUrl,
  totalFiles,
  currentUser,
}: ProjectPageClientProps) {
  const [activeTab, setActiveTab] = useState<Tab>("espaces");
  const [chatOpen, setChatOpen] = useState(false);

  // Format deadline for display
  const formatDeadline = (dateString: string | null) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    const formatted = date.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    });

    if (diffDays < 0) {
      return { text: formatted, status: "overdue" as const, days: Math.abs(diffDays) };
    } else if (diffDays <= 7) {
      return { text: formatted, status: "soon" as const, days: diffDays };
    }
    return { text: formatted, status: "normal" as const, days: diffDays };
  };

  const deadline = formatDeadline(project.deadline_at);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-white/5 bg-black/20 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <Link
              href="/dashboard"
              className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center text-text-muted hover:text-text hover:bg-white/10 transition-all"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M11 13L7 9l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <h1 className="text-lg font-semibold truncate">{project.name}</h1>
                {/* Deadline badge */}
                {deadline && (
                  <span
                    className={`px-2 py-0.5 text-xs rounded-full flex items-center gap-1.5 shrink-0 ${
                      deadline.status === "overdue"
                        ? "bg-error/20 text-error"
                        : deadline.status === "soon"
                        ? "bg-warning/20 text-warning"
                        : "bg-white/10 text-text-muted"
                    }`}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 6v6l4 2" />
                    </svg>
                    {deadline.status === "overdue" ? (
                      <span>{deadline.days}j en retard</span>
                    ) : deadline.status === "soon" ? (
                      <span>J-{deadline.days}</span>
                    ) : (
                      <span>{deadline.text}</span>
                    )}
                  </span>
                )}
              </div>
              {project.client_name && (
                <p className="text-sm text-text-muted truncate">{project.client_name}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Chat toggle button */}
            <button
              onClick={() => setChatOpen(!chatOpen)}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                chatOpen
                  ? "bg-orange text-black"
                  : "bg-white/5 text-text-muted hover:text-text hover:bg-white/10"
              }`}
              title="Ouvrir le chat"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </button>
            <ExportButton
              project={project}
              workspace={workspace}
              files={filesWithAnnotations}
            />
            <CopyButton url={shareUrl} label="Partager" variant="primary" />
          </div>
        </div>
      </header>

      {/* Main with chat sidebar */}
      <div className="flex">
        {/* Main content */}
        <main className={`flex-1 transition-all duration-300 ${chatOpen ? "mr-[400px]" : ""}`}>
          <div className="max-w-5xl mx-auto px-6 py-10">
            {/* Stats */}
            <div className="flex items-center gap-6 mb-8">
              <div className="flex items-center gap-2 text-text-muted">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M3 7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
                </svg>
                <span className="text-sm">{spacesWithCounts.length} espace{spacesWithCounts.length !== 1 ? "s" : ""}</span>
              </div>
              <div className="flex items-center gap-2 text-text-muted">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M14 2H6a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V4a2 2 0 00-2-2z" />
                  <path d="M10 2v4h4" />
                </svg>
                <span className="text-sm">{totalFiles} fichier{totalFiles !== 1 ? "s" : ""}</span>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-1 mb-8 border-b border-white/5">
              <button
                onClick={() => setActiveTab("espaces")}
                className={`px-4 py-3 text-sm font-medium transition-colors relative ${
                  activeTab === "espaces"
                    ? "text-text"
                    : "text-text-muted hover:text-text"
                }`}
              >
                Espaces
                {activeTab === "espaces" && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange rounded-full" />
                )}
              </button>
              <button
                onClick={() => setActiveTab("administratif")}
                className={`px-4 py-3 text-sm font-medium transition-colors relative ${
                  activeTab === "administratif"
                    ? "text-text"
                    : "text-text-muted hover:text-text"
                }`}
              >
                Administratif
                {activeTab === "administratif" && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange rounded-full" />
                )}
              </button>
            </div>

            {/* Tab content */}
            {activeTab === "espaces" && (
              <>
                {/* Spaces Grid */}
                <div className="mb-10">
                  {spacesWithCounts.length > 0 || unassignedFiles.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {spacesWithCounts.map((space) => (
                        <SpaceCard
                          key={space.id}
                          space={space as ProjectSpace & { file_count: number }}
                          projectId={project.id}
                        />
                      ))}

                      {/* Fichiers non assignes */}
                      {unassignedFiles.length > 0 && (
                        <Link
                          href={`/projects/${project.id}/files`}
                          className="card card-interactive p-5 group"
                        >
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-text-muted">
                              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" />
                                <path d="M14 2v6h6" />
                              </svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-lg mb-1">Fichiers</h3>
                              <p className="text-sm text-text-muted">
                                {unassignedFiles.length} fichier{unassignedFiles.length !== 1 ? "s" : ""} non classe{unassignedFiles.length !== 1 ? "s" : ""}
                              </p>
                            </div>
                            <div className="text-text-muted group-hover:text-orange transition-colors">
                              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <path d="M7 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </div>
                          </div>
                        </Link>
                      )}

                      {/* Add new space */}
                      <CreateSpaceModal projectId={project.id} spacesCount={spacesWithCounts.length} />
                    </div>
                  ) : (
                    <div className="card p-12 text-center">
                      <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-4">
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-muted">
                          <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
                        </svg>
                      </div>
                      <h3 className="text-lg font-semibold mb-2">Organise ton projet</h3>
                      <p className="text-text-muted mb-6 max-w-sm mx-auto">
                        Cree des espaces pour organiser tes fichiers par phase, type ou livrable
                      </p>
                      <CreateSpaceModal projectId={project.id} spacesCount={0} isFirstSpace />
                    </div>
                  )}
                </div>

                {/* Share URL */}
                <div className="card p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm text-text-muted mb-1">Lien de partage client</p>
                      <code className="text-sm text-text-secondary font-mono block truncate">{shareUrl}</code>
                    </div>
                    <CopyButton url={shareUrl} label="Copier" variant="secondary" />
                  </div>
                </div>
              </>
            )}

            {activeTab === "administratif" && (
              <ProjectAdminFiles
                projectId={project.id}
                workspaceId={workspace.id}
                isOwner={true}
              />
            )}
          </div>
        </main>

        {/* Chat sidebar */}
        {chatOpen && (
          <div className="fixed right-0 top-16 bottom-0 w-[400px] border-l border-white/5 bg-bg-card z-30">
            <div className="h-full flex flex-col">
              {/* Chat header */}
              <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                <h3 className="font-semibold">Chat projet</h3>
                <button
                  onClick={() => setChatOpen(false)}
                  className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-text-muted hover:text-text hover:bg-white/10 transition-all"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M12 4L4 12M4 4l8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                </button>
              </div>
              {/* Chat component */}
              <div className="flex-1 overflow-hidden">
                <ProjectChat
                  projectId={project.id}
                  currentUser={currentUser}
                  brandColor={workspace.brand_color || "#FF6B35"}
                  className="h-full border-0 rounded-none"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
