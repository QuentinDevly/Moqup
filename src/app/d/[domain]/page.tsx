import { createClient } from "@/lib/supabase/server";
import WorkspacePortal from "@/components/WorkspacePortal";

export default async function CustomDomainPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const decodedDomain = decodeURIComponent(domain);
  const supabase = await createClient();

  // Look up workspace by custom domain
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, name, logo_url, brand_color, plan, domain_verified")
    .eq("custom_domain", decodedDomain)
    .single();

  // Workspace not found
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
          <h1 className="text-headline mb-2">Domaine non configure</h1>
          <p className="text-text-secondary max-w-sm mx-auto mb-8">
            Ce domaine n&apos;est pas associe a un espace de travail Moqup.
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

  // Domain not verified
  if (!workspace.domain_verified) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center px-6">
        <div className="text-center">
          <div className="w-20 h-20 rounded-2xl bg-yellow-500/15 flex items-center justify-center mx-auto mb-6">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <path
                d="M16 10v8M16 22v2"
                stroke="#EAB308"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M14.134 5.866L3.536 24A2 2 0 005.402 27h21.196a2 2 0 001.866-3L17.866 5.866a2 2 0 00-3.732 0z"
                stroke="#EAB308"
                strokeWidth="2"
              />
            </svg>
          </div>
          <h1 className="text-headline mb-2">Domaine en attente de verification</h1>
          <p className="text-text-secondary max-w-sm mx-auto mb-8">
            Ce domaine est en cours de configuration. Veuillez patienter ou contacter le proprietaire de l&apos;espace de travail.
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
