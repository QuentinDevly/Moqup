import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import NewClientForm from "./NewClientForm";

export default async function NewClientPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Get user's workspace - also check team membership
  const { data: ownWorkspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("user_id", user.id)
    .single();

  let workspaceId = ownWorkspace?.id;

  if (!workspaceId) {
    // Check team membership
    const { data: membership } = await supabase
      .from("team_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    workspaceId = membership?.workspace_id;
  }

  // If still no workspace, create one
  if (!workspaceId) {
    const userName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'Mon';
    const { data: newWorkspace } = await supabase
      .from("workspaces")
      .insert({ user_id: user.id, name: `Espace de ${userName}` })
      .select("id")
      .single();

    workspaceId = newWorkspace?.id;
  }

  if (!workspaceId) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-bg relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-orange/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Header */}
      <header className="relative border-b border-border bg-bg-elevated/80 backdrop-blur-xl">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 h-16 flex items-center">
          <Link href="/clients" className="flex items-center gap-2 text-text-secondary hover:text-orange transition-colors">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Retour aux clients
          </Link>
        </div>
      </header>

      {/* Form */}
      <main className="relative max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="mb-8 sm:mb-10">
          <p className="text-caption text-orange mb-3 sm:mb-4">Nouveau client</p>
          <h1 className="text-headline mb-2 sm:mb-3">Ajouter un client</h1>
          <p className="text-body text-text-secondary">
            Cree un premier projet pour ce client
          </p>
        </div>

        <NewClientForm workspaceId={workspaceId} />
      </main>
    </div>
  );
}
