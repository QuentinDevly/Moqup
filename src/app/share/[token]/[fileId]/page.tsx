import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";

export default async function ShareFileDetailPage({
  params,
}: {
  params: Promise<{ token: string; fileId: string }>;
}) {
  const { token, fileId } = await params;
  const supabase = await createClient();

  // Get project by share token
  const { data: project } = await supabase
    .from("projects")
    .select(`
      id,
      share_token,
      share_password
    `)
    .eq("share_token", token)
    .single();

  if (!project) {
    notFound();
  }

  // Check if file exists in project
  const { data: file } = await supabase
    .from("files")
    .select("id")
    .eq("id", fileId)
    .eq("project_id", project.id)
    .single();

  if (!file) {
    notFound();
  }

  // Check password protection
  const cookieStore = await cookies();
  const authCookie = cookieStore.get(`share_auth_${token}`);
  const isPasswordProtected = !!project.share_password;
  const isAuthenticated = authCookie?.value === project.share_password || !isPasswordProtected;

  // Redirect to main share page with file param
  // The ClientPortal component will handle selecting the correct file
  redirect(`/share/${token}?file=${fileId}`);
}
