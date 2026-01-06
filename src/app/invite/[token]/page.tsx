import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import AcceptInvitationButton from "./AcceptInvitationButton";
import { getRoleDisplayName } from "@/lib/permissions";
import { TeamRole } from "@/types/database";

interface InvitePageProps {
  params: Promise<{ token: string }>;
}

export default async function InvitePage({ params }: InvitePageProps) {
  const { token } = await params;
  const supabase = await createClient();

  // Get current user
  const { data: { user } } = await supabase.auth.getUser();

  // Get invitation details
  const { data: invitation, error } = await supabase
    .from("team_invitations")
    .select(`
      *,
      workspace:workspaces(id, name, logo_url)
    `)
    .eq("token", token)
    .single();

  // Handle invalid or not found token
  if (error || !invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg px-6">
        <div className="w-full max-w-md text-center">
          <div className="w-20 h-20 rounded-2xl bg-error/10 flex items-center justify-center mx-auto mb-8">
            <svg
              width="40"
              height="40"
              viewBox="0 0 40 40"
              fill="none"
              stroke="var(--error)"
              strokeWidth="2"
            >
              <circle cx="20" cy="20" r="16" />
              <path d="M20 12v8M20 26h.01" strokeLinecap="round" />
            </svg>
          </div>
          <h1 className="text-headline mb-4">Invitation introuvable</h1>
          <p className="text-text-secondary mb-8">
            Cette invitation n&apos;existe pas ou a ete supprimee.
          </p>
          <Link href="/login" className="btn btn-primary">
            Se connecter
          </Link>
        </div>
      </div>
    );
  }

  // Check if invitation is expired
  const isExpired = new Date(invitation.expires_at) < new Date();

  if (isExpired) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg px-6">
        <div className="w-full max-w-md text-center">
          <div className="w-20 h-20 rounded-2xl bg-orange-muted flex items-center justify-center mx-auto mb-8">
            <svg
              width="40"
              height="40"
              viewBox="0 0 40 40"
              fill="none"
              stroke="var(--orange)"
              strokeWidth="2"
            >
              <circle cx="20" cy="20" r="16" />
              <path d="M20 12v8l4 4" strokeLinecap="round" />
            </svg>
          </div>
          <h1 className="text-headline mb-4">Invitation expiree</h1>
          <p className="text-text-secondary mb-8">
            Cette invitation a expire. Demande a l&apos;administrateur du workspace
            de t&apos;envoyer une nouvelle invitation.
          </p>
          <Link href="/login" className="btn btn-primary">
            Se connecter
          </Link>
        </div>
      </div>
    );
  }

  // Check if user is already a member of this workspace
  if (user) {
    const { data: existingMember } = await supabase
      .from("team_members")
      .select("id, status")
      .eq("workspace_id", invitation.workspace_id)
      .eq("user_id", user.id)
      .single();

    if (existingMember?.status === "active") {
      redirect("/dashboard");
    }
  }

  const workspace = invitation.workspace as { id: string; name: string; logo_url: string | null };
  const workspaceInitial = workspace.name?.charAt(0).toUpperCase() || "W";

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-6 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-orange/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <Link href="/" className="flex items-center justify-center gap-3 mb-12">
          <div className="w-11 h-11 rounded-xl bg-orange flex items-center justify-center shadow-[0_4px_20px_rgba(255,102,0,0.3)]">
            <span className="text-black font-bold text-xl font-display">M</span>
          </div>
          <span className="font-semibold text-2xl font-display tracking-tight">moqup</span>
        </Link>

        {/* Card */}
        <div className="card p-10">
          <div className="text-center mb-8">
            {/* Workspace logo/initial */}
            <div className="w-20 h-20 rounded-2xl bg-orange-muted flex items-center justify-center mx-auto mb-6 shadow-[0_8px_30px_rgba(255,102,0,0.2)]">
              {workspace.logo_url ? (
                <img
                  src={workspace.logo_url}
                  alt={workspace.name}
                  className="w-full h-full object-cover rounded-2xl"
                />
              ) : (
                <span className="text-orange font-bold text-3xl font-display">
                  {workspaceInitial}
                </span>
              )}
            </div>

            <h1 className="text-headline mb-3">Rejoins {workspace.name}</h1>
            <p className="text-body text-text-secondary">
              Tu as ete invite a rejoindre ce workspace en tant que{" "}
              <span className="text-orange font-medium">
                {getRoleDisplayName(invitation.role as TeamRole)}
              </span>
            </p>
          </div>

          {/* Invitation details */}
          <div className="p-4 rounded-xl bg-bg-subtle mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-orange-muted flex items-center justify-center flex-shrink-0">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="var(--orange)"
                  strokeWidth="1.5"
                >
                  <rect x="2" y="4" width="16" height="12" rx="2" />
                  <path d="M2 6l8 5 8-5" />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="text-sm text-text-muted">Invitation envoyee a</p>
                <p className="font-medium truncate">{invitation.email}</p>
              </div>
            </div>
          </div>

          {/* Personal message if any */}
          {invitation.message && (
            <div className="p-4 rounded-xl border border-border mb-8">
              <p className="text-sm text-text-secondary italic">
                &quot;{invitation.message}&quot;
              </p>
            </div>
          )}

          {/* Actions */}
          {user ? (
            // User is logged in - show accept button
            user.email?.toLowerCase() === invitation.email.toLowerCase() ? (
              <AcceptInvitationButton token={token} />
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-orange-subtle border border-orange/20">
                  <p className="text-sm text-text-secondary">
                    Tu es connecte avec <span className="font-medium text-text">{user.email}</span>,
                    mais cette invitation a ete envoyee a{" "}
                    <span className="font-medium text-orange">{invitation.email}</span>.
                  </p>
                </div>
                <div className="flex gap-3">
                  <form action="/auth/signout" method="post" className="flex-1">
                    <button type="submit" className="btn btn-secondary w-full">
                      Se deconnecter
                    </button>
                  </form>
                  <AcceptInvitationButton token={token} />
                </div>
                <p className="text-xs text-text-muted text-center">
                  Tu peux accepter avec ton compte actuel ou te deconnecter pour
                  utiliser un autre compte.
                </p>
              </div>
            )
          ) : (
            // User is not logged in - show login/signup options
            <div className="space-y-4">
              <Link
                href={`/login?redirect=/invite/${token}`}
                className="btn btn-primary w-full py-4"
              >
                Se connecter
              </Link>
              <Link
                href={`/signup?redirect=/invite/${token}&email=${encodeURIComponent(invitation.email)}`}
                className="btn btn-secondary w-full py-4"
              >
                Creer un compte
              </Link>
              <p className="text-xs text-text-muted text-center">
                Connecte-toi ou cree un compte pour accepter l&apos;invitation
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-text-muted text-sm mt-8">
          Cette invitation expire le{" "}
          {new Date(invitation.expires_at).toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      </div>
    </div>
  );
}
