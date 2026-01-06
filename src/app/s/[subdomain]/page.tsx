import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import WorkspacePortal from "@/components/WorkspacePortal";

export default async function SubdomainPage({
  params,
}: {
  params: Promise<{ subdomain: string }>;
}) {
  const { subdomain } = await params;
  const supabase = await createClient();

  // Look up workspace by subdomain
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, name, logo_url, brand_color, plan")
    .eq("subdomain", subdomain)
    .single();

  if (!workspace) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center px-6">
        <div className="text-center">
          <div className="w-20 h-20 rounded-2xl bg-orange-muted flex items-center justify-center mx-auto mb-6">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <path
                d="M16 6v12M16 22v2"
                stroke="var(--orange)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle
                cx="16"
                cy="16"
                r="14"
                stroke="var(--orange)"
                strokeWidth="2"
              />
            </svg>
          </div>
          <h1 className="text-headline mb-2">Ce studio n&apos;existe pas</h1>
          <p className="text-text-secondary max-w-sm mx-auto mb-8">
            Le studio &quot;{subdomain}&quot; n&apos;a pas ete trouve. Verifiez l&apos;URL ou contactez le proprietaire.
          </p>
          <a
            href="https://moqup.io"
            className="btn btn-primary"
          >
            Retour a Moqup
          </a>
        </div>
      </div>
    );
  }

  // Fetch all active projects for this workspace
  const { data: projects } = await supabase
    .from("projects")
    .select("id, name, client_name, share_token, status, created_at, files(count)")
    .eq("workspace_id", workspace.id)
    .eq("status", "active")
    .order("created_at", { ascending: false });

  return (
    <WorkspacePortal
      workspace={workspace}
      projects={projects || []}
    />
  );
}
