"use client";

import { Suspense, useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import TwoFactorSetup from "@/components/auth/TwoFactorSetup";

function Setup2FAContent() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/dashboard";
  const required = searchParams.get("required") === "true";

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [setupComplete, setSetupComplete] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);

  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function checkAuth() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setCheckingAuth(false);
    }
    checkAuth();
  }, [router, supabase]);

  const handleSetupComplete = (codes: string[]) => {
    setBackupCodes(codes);
    setSetupComplete(true);
  };

  const handleCancel = () => {
    if (required) {
      // Can't cancel if 2FA is required
      return;
    }
    router.push(redirectTo);
  };

  const handleContinue = () => {
    router.push(redirectTo);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg">
        <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-6 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-orange/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative w-full max-w-xl py-10">
        {/* Logo */}
        <Link href="/" className="flex items-center justify-center gap-3 mb-12">
          <div className="w-11 h-11 rounded-xl bg-orange flex items-center justify-center shadow-[0_4px_20px_rgba(255,102,0,0.3)]">
            <span className="text-black font-bold text-xl font-display">M</span>
          </div>
          <span className="font-semibold text-2xl font-display tracking-tight">moqup</span>
        </Link>

        {required && !setupComplete && (
          <div className="p-4 rounded-xl bg-warning/10 border border-warning/20 mb-6 max-w-md mx-auto">
            <div className="flex gap-3">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="flex-shrink-0 mt-0.5">
                <path
                  d="M10 6v4M10 14h.01M8.57 2.72L1.51 14.94c-.7 1.21.17 2.72 1.57 2.72h14.1c1.4 0 2.27-1.51 1.57-2.72L11.43 2.72c-.7-1.21-2.46-1.21-3.16 0z"
                  stroke="var(--warning)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div>
                <p className="text-sm font-medium text-warning mb-1">Configuration requise</p>
                <p className="text-xs text-text-secondary">
                  Ton organisation requiert la double authentification pour accéder à cet espace.
                </p>
              </div>
            </div>
          </div>
        )}

        {setupComplete ? (
          <div className="card p-8 max-w-md mx-auto text-center">
            <div className="w-20 h-20 rounded-2xl bg-success/10 flex items-center justify-center mx-auto mb-6">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            </div>

            <h1 className="text-headline mb-3">2FA activee !</h1>
            <p className="text-body text-text-secondary mb-8">
              Ton compte est maintenant protégé par la double authentification.
            </p>

            {backupCodes.length > 0 && (
              <div className="bg-bg-elevated rounded-xl p-4 mb-6 text-left">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium">Codes de secours</span>
                  <button
                    onClick={() => navigator.clipboard.writeText(backupCodes.join("\n"))}
                    className="text-xs text-orange hover:underline"
                  >
                    Copier
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {backupCodes.map((code, index) => (
                    <code
                      key={index}
                      className="text-sm font-mono text-text-primary bg-bg p-2 rounded-lg text-center"
                    >
                      {code}
                    </code>
                  ))}
                </div>
                <p className="text-xs text-text-muted mt-3">
                  Sauvegarde ces codes dans un endroit sûr. Ils te permettront de te connecter si tu perds accès à ton application.
                </p>
              </div>
            )}

            <button onClick={handleContinue} className="btn btn-primary w-full">
              Continuer
            </button>
          </div>
        ) : (
          <TwoFactorSetup
            onComplete={handleSetupComplete}
            onCancel={handleCancel}
          />
        )}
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

export default function Setup2FAPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Setup2FAContent />
    </Suspense>
  );
}
