import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import FileUploader from "@/components/FileUploader";
import FileGrid from "@/components/FileGrid";
import type { SpaceIcon } from "@/types/database";

const iconMap: Record<SpaceIcon, React.ReactNode> = {
  folder: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
    </svg>
  ),
  file: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" />
      <path d="M14 2v6h6" />
    </svg>
  ),
  image: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="M21 15l-5-5L5 21" />
    </svg>
  ),
  video: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M10 9l5 3-5 3V9z" fill="currentColor" />
    </svg>
  ),
  check: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  settings: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
    </svg>
  ),
  star: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  ),
  clock: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  ),
  send: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
    </svg>
  ),
};

export default async function SpacePage({
  params,
}: {
  params: Promise<{ id: string; spaceId: string }>;
}) {
  const { id: projectId, spaceId } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Get project with workspace
  const { data: project } = await supabase
    .from("projects")
    .select("*, workspace:workspaces(*)")
    .eq("id", projectId)
    .single();

  const workspace = Array.isArray(project?.workspace) ? project.workspace[0] : project?.workspace;
  if (!project || !workspace || workspace.user_id !== user.id) {
    notFound();
  }

  // Get space
  const { data: space } = await supabase
    .from("project_spaces")
    .select("*")
    .eq("id", spaceId)
    .eq("project_id", projectId)
    .single();

  if (!space) {
    notFound();
  }

  // Get files in this space
  const { data: files } = await supabase
    .from("files")
    .select("*, annotations(*)")
    .eq("project_id", projectId)
    .eq("space_id", spaceId)
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-white/5 bg-black/20 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link
            href={`/projects/${projectId}`}
            className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center text-text-muted hover:text-text hover:bg-white/10 transition-all"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M11 13L7 9l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </Link>

          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: `${space.color}20`, color: space.color }}
            >
              {iconMap[space.icon as SpaceIcon] || iconMap.folder}
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold truncate">{space.name}</h1>
              <p className="text-sm text-text-muted truncate">{project.name}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-5xl mx-auto px-6 py-10">
        {/* Description */}
        {space.description && (
          <p className="text-text-secondary mb-8">{space.description}</p>
        )}

        {/* Upload */}
        <div className="mb-10">
          <FileUploader
            projectId={projectId}
            workspaceId={workspace.id}
            spaceId={spaceId}
            existingFiles={files || []}
          />
        </div>

        {/* Files */}
        <div>
          <h2 className="text-lg font-semibold mb-4">
            Fichiers ({files?.length || 0})
          </h2>

          {files && files.length > 0 ? (
            <FileGrid files={files} projectId={projectId} />
          ) : (
            <div className="card p-12 text-center border-dashed border-2 border-white/10">
              <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-4">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-muted">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" />
                  <path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3" />
                </svg>
              </div>
              <p className="text-text-muted">
                Aucun fichier dans cet espace.<br />
                Dépose tes fichiers ci-dessus.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
