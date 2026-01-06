import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { headers, cookies } from "next/headers";
import { hashIP } from "@/lib/analytics";
import ClientPortal from "./ClientPortal";

export default async function SharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const supabase = await createClient();

  // Get project by share token with all related data
  const { data: project } = await supabase
    .from("projects")
    .select(`
      *,
      workspace:workspaces(id, name, logo_url, brand_color, plan),
      files(*, annotations(*, replies:annotation_replies(*)), versions:file_versions(*))
    `)
    .eq("share_token", token)
    .single();

  if (!project) {
    notFound();
  }

  // Check password protection
  const cookieStore = await cookies();
  const authCookie = cookieStore.get(`share_auth_${token}`);
  const isPasswordProtected = !!project.share_password;
  const isAuthenticated = authCookie?.value === project.share_password || !isPasswordProtected;

  // Track page view server-side (only if authenticated)
  if (isAuthenticated) {
    const headersList = await headers();
    const forwarded = headersList.get("x-forwarded-for");
    const ip = forwarded ? forwarded.split(",")[0].trim() : "unknown";
    const userAgent = headersList.get("user-agent") || null;
    const referrer = headersList.get("referer") || null;
    const country =
      headersList.get("cf-ipcountry") ||
      headersList.get("x-vercel-ip-country") ||
      headersList.get("x-country") ||
      null;

    const ipHash = hashIP(ip);

    // Insert page view (non-blocking)
    supabase.from("page_views").insert({
      workspace_id: project.workspace.id,
      project_id: project.id,
      file_id: null,
      viewer_ip_hash: ipHash,
      user_agent: userAgent,
      country: country,
      referrer: referrer,
    }).then(() => {});
  }

  return (
    <ClientPortal
      project={project}
      workspace={project.workspace}
      files={project.files || []}
      shareToken={token}
      isPasswordProtected={isPasswordProtected}
      isAuthenticated={isAuthenticated}
    />
  );
}
