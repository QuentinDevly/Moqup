"use client";

import Link from "next/link";

interface ProjectWithFiles {
  id: string;
  name: string;
  client_name: string | null;
  share_token: string;
  status: "active" | "archived";
  created_at: string;
  files: { count: number }[];
}

interface WorkspacePortalProps {
  workspace: {
    id: string;
    name: string;
    logo_url: string | null;
    brand_color: string | null;
    plan: "free" | "solo" | "team";
  };
  projects: ProjectWithFiles[];
}

export default function WorkspacePortal({
  workspace,
  projects,
}: WorkspacePortalProps) {
  const brandColor = workspace.brand_color || "#ff6600";
  const showPoweredBy = workspace.plan === "free";

  return (
    <div className="min-h-screen bg-bg flex flex-col relative overflow-hidden">
      {/* Background glow effects */}
      <div
        className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full blur-[150px] pointer-events-none opacity-10"
        style={{ backgroundColor: brandColor }}
      />
      <div
        className="fixed bottom-0 right-0 w-[400px] h-[400px] rounded-full blur-[120px] pointer-events-none opacity-5"
        style={{ backgroundColor: brandColor }}
      />

      {/* Header */}
      <header className="border-b border-border bg-bg-elevated/80 backdrop-blur-xl shrink-0 relative z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {workspace.logo_url ? (
              <img
                src={workspace.logo_url}
                alt={workspace.name}
                className="w-11 h-11 rounded-xl object-cover shadow-lg"
                style={{ boxShadow: `0 4px 20px ${brandColor}30` }}
              />
            ) : (
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center shadow-lg"
                style={{
                  backgroundColor: brandColor,
                  boxShadow: `0 4px 20px ${brandColor}50`,
                }}
              >
                <span className="text-black font-bold text-xl">
                  {workspace.name.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
            <span className="font-display font-semibold text-xl sm:text-2xl text-text">
              {workspace.name}
            </span>
          </div>
          <div
            className="text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-full font-medium"
            style={{
              backgroundColor: `${brandColor}15`,
              color: brandColor,
            }}
          >
            Portail client
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12 relative z-10">
        {/* Page header */}
        <div className="mb-10 sm:mb-14 text-center relative">
          {/* Background glow */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[200px] rounded-full blur-[100px] pointer-events-none opacity-20"
            style={{ backgroundColor: brandColor }}
          />
          <div className="relative">
            <h1 className="text-headline mb-4">
              Bienvenue chez{" "}
              <span style={{ color: brandColor }}>{workspace.name}</span>
            </h1>
            <p className="text-body-lg text-text-secondary max-w-lg mx-auto">
              Retrouvez tous vos projets et laissez vos retours
            </p>
          </div>
        </div>

        {/* Projects Grid */}
        {projects && projects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {projects.map((project) => {
              const fileCount = project.files?.[0]?.count || 0;

              return (
                <div
                  key={project.id}
                  className="card p-5 sm:p-6 group flex flex-col relative overflow-hidden transition-all duration-300 hover:border-border-light hover:shadow-lg"
                  style={{
                    boxShadow: `0 4px 20px rgba(0,0,0,0.3)`,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = `0 8px 40px ${brandColor}15`;
                    e.currentTarget.style.borderColor = brandColor;
                    e.currentTarget.style.transform = "translateY(-4px)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = "0 4px 20px rgba(0,0,0,0.3)";
                    e.currentTarget.style.borderColor = "";
                    e.currentTarget.style.transform = "translateY(0)";
                  }}
                >
                  {/* Card header */}
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
                      style={{
                        backgroundColor: `${brandColor}15`,
                        boxShadow: `0 4px 15px ${brandColor}15`,
                      }}
                    >
                      <span
                        className="font-bold text-xl"
                        style={{ color: brandColor }}
                      >
                        {project.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <span
                      className={`badge ${
                        project.status === "active" ? "badge-success" : "badge-muted"
                      }`}
                    >
                      {project.status === "active" ? "Actif" : "Archive"}
                    </span>
                  </div>

                  {/* Project info */}
                  <h3 className="font-semibold text-lg mb-1 transition-colors duration-300"
                      style={{ color: "var(--text)" }}>
                    {project.name}
                  </h3>
                  {project.client_name && (
                    <p className="text-text-secondary text-sm mb-2">
                      {project.client_name}
                    </p>
                  )}

                  {/* Stats */}
                  <div className="flex items-center gap-4 text-sm text-text-muted py-4 border-t border-b border-border mt-auto">
                    <span className="flex items-center gap-1.5">
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 14 14"
                        fill="none"
                        style={{ color: brandColor }}
                      >
                        <rect
                          x="1"
                          y="2"
                          width="12"
                          height="10"
                          rx="1"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        />
                        <path d="M1 5h12" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                      {fileCount} fichier{fileCount !== 1 ? "s" : ""}
                    </span>
                    <span className="text-text-muted">-</span>
                    <span>
                      {new Date(project.created_at).toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </div>

                  {/* Action button */}
                  <Link
                    href={`/view/${project.share_token}`}
                    className="mt-5 w-full py-3 font-medium rounded-full transition-all text-center flex items-center justify-center gap-2"
                    style={{
                      backgroundColor: brandColor,
                      color: "#000000",
                      boxShadow: `0 4px 20px ${brandColor}40`,
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = "scale(1.02)";
                      e.currentTarget.style.boxShadow = `0 6px 30px ${brandColor}60`;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = "scale(1)";
                      e.currentTarget.style.boxShadow = `0 4px 20px ${brandColor}40`;
                    }}
                  >
                    Voir le projet
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M3 8h10M9 4l4 4-4 4"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </Link>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card p-12 sm:p-16 text-center relative overflow-hidden">
            {/* Glow effect */}
            <div
              className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-[80px] pointer-events-none opacity-10"
              style={{ backgroundColor: brandColor }}
            />

            <div className="relative">
              <div
                className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6"
                style={{
                  backgroundColor: `${brandColor}15`,
                  boxShadow: `0 8px 30px ${brandColor}20`,
                }}
              >
                <svg width="32" height="32" viewBox="0 0 28 28" fill="none">
                  <rect
                    x="3"
                    y="5"
                    width="22"
                    height="18"
                    rx="2"
                    stroke={brandColor}
                    strokeWidth="2"
                  />
                  <path d="M3 10h22" stroke={brandColor} strokeWidth="2" />
                </svg>
              </div>
              <h3 className="text-title mb-2">Aucun projet</h3>
              <p className="text-text-secondary max-w-sm mx-auto">
                Aucun projet n&apos;est disponible pour le moment
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Powered by Moqup Footer (for free tier only) */}
      {showPoweredBy && (
        <footer className="border-t border-border bg-bg-elevated/50 backdrop-blur-sm py-5 sm:py-6 relative z-10 mt-auto">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-center">
            <a
              href="https://moqup.io"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-text-muted hover:text-text transition-colors text-sm group"
            >
              <span>Propulse par</span>
              <span
                className="font-semibold transition-colors"
                style={{ color: "#ff6600" }}
              >
                Moqup
              </span>
              <span className="hidden sm:inline">- Simplifiez vos retours clients</span>
            </a>
          </div>
        </footer>
      )}
    </div>
  );
}
