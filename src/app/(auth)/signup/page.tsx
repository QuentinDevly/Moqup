"use client";

import { Suspense, useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function SignupContent() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/dashboard";
  const prefillEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(prefillEmail);
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  // Update email if prefill changes
  useEffect(() => {
    if (prefillEmail) {
      setEmail(prefillEmail);
    }
  }, [prefillEmail]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(redirectTo)}`,
      },
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    if (authData.user) {
      const { error: workspaceError } = await supabase
        .from("workspaces")
        .insert({
          user_id: authData.user.id,
          name: name || "Mon espace",
        });

      if (workspaceError) {
        console.error("Workspace creation error:", workspaceError);
      }
    }

    setLoading(false);
    setSuccess(true);
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg px-6">
        <div className="w-full max-w-md text-center">
          <div className="w-20 h-20 rounded-2xl bg-success/20 flex items-center justify-center mx-auto mb-8 shadow-[0_8px_30px_rgba(0,210,106,0.2)]">
            <span className="text-4xl text-success">✓</span>
          </div>
          <h1 className="text-headline mb-4">Compte cree !</h1>
          <p className="text-text-secondary mb-8">
            Check tes emails pour confirmer ton compte, puis connecte-toi.
          </p>
          <Link href="/login" className="btn btn-primary">
            Aller à la connexion
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-6 py-12 relative overflow-hidden">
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
          <div className="text-center mb-10">
            <h1 className="text-headline mb-3">Créer un compte</h1>
            <p className="text-body text-text-secondary">
              Commence gratuitement, sans carte bancaire
            </p>
          </div>

          <form onSubmit={handleSignup} className="space-y-6">
            <div>
              <label className="label">Nom / Studio</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input"
                placeholder="Studio Créatif"
              />
              <p className="text-text-muted text-xs mt-2">
                Ce nom sera affiché à tes clients
              </p>
            </div>

            <div>
              <label className="label">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder="ton@email.com"
                required
              />
            </div>

            <div>
              <label className="label">Mot de passe</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder="••••••••"
                minLength={6}
                required
              />
              <p className="text-text-muted text-xs mt-2">
                Minimum 6 caractères
              </p>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-error/10 border border-error/20">
                <p className="text-error text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full py-4"
            >
              {loading ? "Création..." : "Créer mon compte"}
            </button>
          </form>

          <p className="text-center text-text-secondary text-sm mt-10">
            Déjà un compte ?{" "}
            <Link href="/login" className="text-orange hover:underline font-medium">
              Se connecter
            </Link>
          </p>

          <p className="text-center text-text-muted text-xs mt-6">
            En créant un compte, tu acceptes nos conditions d&apos;utilisation
            et notre politique de confidentialité.
          </p>
        </div>
      </div>
    </div>
  );
}

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg">
      <div className="animate-pulse">
        <div className="w-11 h-11 rounded-xl bg-orange/20" />
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <SignupContent />
    </Suspense>
  );
}
