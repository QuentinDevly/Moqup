import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import ImageViewer from "@/components/ImageViewer";
import VideoViewer from "@/components/VideoViewer";
import AnnotationsSidebar from "@/components/AnnotationsSidebar";
import FileExportButton from "@/components/FileExportButton";
import type { Annotation } from "@/types/database";
import type { FileWithAnnotations } from "@/lib/export";

export default async function FileViewerPage({
  params,
}: {
  params: Promise<{ id: string; fileId: string }>;
}) {
  const { id, fileId } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Get file with annotations and their replies
  const { data: file } = await supabase
    .from("files")
    .select(`
      *,
      project:projects(*, workspace:workspaces(*)),
      annotations(*, replies:annotation_replies(*))
    `)
    .eq("id", fileId)
    .single();

  const project = Array.isArray(file?.project) ? file.project[0] : file?.project;
  const workspace = Array.isArray(project?.workspace) ? project.workspace[0] : project?.workspace;
  if (!file || !project || !workspace || workspace.user_id !== user.id) {
    notFound();
  }

  // Sort annotations by creation date
  const annotations = file.annotations?.sort(
    (a: { created_at: string }, b: { created_at: string }) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  ) || [];

  // Prepare file for export
  const fileWithAnnotations: FileWithAnnotations = {
    ...file,
    annotations: annotations as Annotation[],
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-bg-elevated/80 backdrop-blur-xl shrink-0">
        <div className="px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href={`/projects/${id}`}
              className="flex items-center gap-2 text-text-secondary hover:text-orange transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Retour
            </Link>
            <span className="text-border">|</span>
            <h1 className="font-semibold">{file.title}</h1>
            <span className="text-text-muted text-sm flex items-center gap-1">
              <span className="text-orange">v</span>{file.version}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <FileExportButton
              file={fileWithAnnotations}
              project={file.project}
              workspace={file.project.workspace}
              allFiles={[fileWithAnnotations]}
              variant="button"
              size="sm"
            />
            <StatusBadge status={file.status} />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Viewer */}
        <div className="flex-1 relative overflow-hidden">
          {file.type === "image" ? (
            <ImageViewer
              file={file}
              annotations={annotations}
              isOwner={true}
            />
          ) : (
            <VideoViewer
              file={file}
              annotations={annotations}
              isOwner={true}
            />
          )}
        </div>

        {/* Annotations Sidebar */}
        <AnnotationsSidebar
          annotations={annotations}
          fileId={fileId}
          projectId={file.project.id}
          workspaceId={file.project.workspace.id}
          isOwner={true}
        />
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles = {
    draft: "badge-muted",
    review: "badge-warning",
    approved: "badge-success",
    rejected: "badge-error",
  };

  return (
    <span className={`badge ${styles[status as keyof typeof styles]}`}>
      {status === "draft" && "Brouillon"}
      {status === "review" && "En review"}
      {status === "approved" && "Validé"}
      {status === "rejected" && "Refusé"}
    </span>
  );
}
