import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import type { Annotation, ProjectSpace } from "@/types/database";
import type { FileWithAnnotations } from "@/lib/export";
import ProjectPageClient from "./ProjectPageClient";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Get project with workspace info
  const { data: project } = await supabase
    .from("projects")
    .select(`
      *,
      workspace:workspaces(*)
    `)
    .eq("id", id)
    .single();

  const workspace = Array.isArray(project?.workspace) ? project.workspace[0] : project?.workspace;
  if (!project || !workspace || workspace.user_id !== user.id) {
    notFound();
  }

  // Get spaces with file counts
  const { data: spaces } = await supabase
    .from("project_spaces")
    .select(`
      *,
      files:files(count)
    `)
    .eq("project_id", id)
    .order("position", { ascending: true });

  // Transform spaces to include file_count
  const spacesWithCounts = (spaces || []).map(space => ({
    ...space,
    file_count: space.files?.[0]?.count || 0
  }));

  // Get files without a space (for backward compatibility)
  const { data: unassignedFiles } = await supabase
    .from("files")
    .select("*, annotations(*)")
    .eq("project_id", id)
    .is("space_id", null)
    .order("created_at", { ascending: false });

  // Get all files for export
  const { data: allFiles } = await supabase
    .from("files")
    .select("*, annotations(*)")
    .eq("project_id", id);

  const filesWithAnnotations: FileWithAnnotations[] = (allFiles || []).map((file) => ({
    ...file,
    annotations: (file.annotations as Annotation[]) || [],
  }));

  const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/view/${project.share_token}`;
  const totalFiles = allFiles?.length || 0;

  // Get current user info for chat
  const { data: { user: currentUser } } = await supabase.auth.getUser();
  const userEmail = currentUser?.email || "";
  const userName = currentUser?.user_metadata?.full_name || userEmail.split("@")[0] || "Unknown";

  return (
    <ProjectPageClient
      project={project}
      workspace={workspace}
      spacesWithCounts={spacesWithCounts}
      unassignedFiles={unassignedFiles || []}
      filesWithAnnotations={filesWithAnnotations}
      shareUrl={shareUrl}
      totalFiles={totalFiles}
      currentUser={{
        name: userName,
        email: userEmail,
        isClient: false,
      }}
    />
  );
}
