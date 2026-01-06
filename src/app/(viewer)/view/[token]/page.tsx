import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import ClientView from "@/components/ClientView";
import { hashIP } from "@/lib/analytics";

export default async function PublicViewPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const supabase = await createClient();

  // Get project by share token with annotations, replies, and versions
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

  // Track page view server-side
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

  return (
    <ClientView
      project={project}
      workspace={project.workspace}
      files={project.files || []}
    />
  );
}
