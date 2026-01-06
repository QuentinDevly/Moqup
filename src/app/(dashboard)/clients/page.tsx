import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import DashboardHeader from "@/components/DashboardHeader";

interface ClientData {
  client_name: string;
  client_email: string | null;
  project_count: number;
}

export default async function ClientsPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("*")
    .eq("user_id", user.id)
    .single();

  // Get all projects with client info
  const { data: projects } = await supabase
    .from("projects")
    .select("client_name, client_email")
    .eq("workspace_id", workspace?.id)
    .not("client_name", "is", null);

  // Aggregate clients by name and count their projects
  const clientsMap = new Map<string, ClientData>();

  projects?.forEach((project) => {
    if (project.client_name) {
      const key = project.client_name.toLowerCase();
      const existing = clientsMap.get(key);
      if (existing) {
        existing.project_count += 1;
        // Keep email if we have one
        if (!existing.client_email && project.client_email) {
          existing.client_email = project.client_email;
        }
      } else {
        clientsMap.set(key, {
          client_name: project.client_name,
          client_email: project.client_email,
          project_count: 1,
        });
      }
    }
  });

  const clients = Array.from(clientsMap.values()).sort((a, b) =>
    a.client_name.localeCompare(b.client_name)
  );

  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
        {/* Page header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-semibold">Clients</h1>
          <Link href="/clients/new" className="btn btn-primary">
            Nouveau client
          </Link>
        </div>

        {/* Clients Grid */}
        {clients && clients.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {clients.map((client) => (
              <Link
                key={client.client_name}
                href={`/dashboard?client=${encodeURIComponent(client.client_name)}`}
                className="card card-interactive p-6"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-bg-subtle flex items-center justify-center flex-shrink-0">
                    <span className="text-text font-semibold text-lg">
                      {client.client_name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-lg mb-1 truncate">
                      {client.client_name}
                    </h3>
                    {client.client_email && (
                      <p className="text-text-muted text-sm truncate mb-2">
                        {client.client_email}
                      </p>
                    )}
                    <p className="text-sm text-text-secondary">
                      {client.project_count} projet{client.project_count > 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="card p-16 text-center">
            <div className="max-w-sm mx-auto">
              <h3 className="text-xl font-semibold mb-2">Aucun client</h3>
              <p className="text-text-secondary mb-6">
                Ajoute ton premier client pour mieux organiser tes projets
              </p>
              <Link href="/clients/new" className="btn btn-primary">
                Ajouter un client
              </Link>
            </div>
          </div>
        )}
    </main>
  );
}
