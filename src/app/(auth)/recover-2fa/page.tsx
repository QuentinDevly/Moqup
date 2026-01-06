"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function Recover2FAContent() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/dashboard";

  const [step, setStep] = useState<"email" | "sent" | "code">("email");
  const [email, setEmail] = useState("");
  const [backupCode, setBackupCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError("Entre ton adresse email");
      return;
    }

    setLoading(true);
    setError(null);

    // In production, this would trigger a recovery email
    // For now, just show the code entry form
    setTimeout(() => {
      setStep("code");
      setLoading(false);
    }, 1000);
  };

  const handleBackupCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!backupCode) {
      setError("Entre un code de secours");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: backupCode }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Code invalide");
      }

      router.push(redirectTo);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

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
            <div className="w-16 h-16 rounded-2xl bg-warning/10 flex items-center justify-center mx-auto mb-6">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 16v-4M12 8h.01" />
              </svg>
            </div>
            <h1 className="text-headline mb-3">Recuperation 2FA</h1>
            <p className="text-body text-text-secondary">
              {step === "email" && "Entre ton email pour commencer la récupération"}
              {step === "sent" && "Vérifie tes emails"}
              {step === "code" && "Entre un de tes codes de secours"}
            </p>
          </div>

          {step === "email" && (
            <form onSubmit={handleEmailSubmit} className="space-y-6">
              <div>
                <label className="label">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError(null);
                  }}
                  className="input"
                  placeholder="ton@email.com"
                  autoFocus
                  required
                />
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
                {loading ? "Envoi..." : "Continuer"}
              </button>

              <Link
                href="/login"
                className="text-orange hover:underline text-sm block text-center"
              >
                Retour a la connexion
              </Link>
            </form>
          )}

          {step === "code" && (
            <form onSubmit={handleBackupCodeSubmit} className="space-y-6">
              <div>
                <label className="label">Code de secours</label>
                <input
                  type="text"
                  value={backupCode}
                  onChange={(e) => {
                    setBackupCode(e.target.value.toUpperCase());
                    setError(null);
                  }}
                  className="input text-center font-mono tracking-wider"
                  placeholder="XXXX-XXXX"
                  autoFocus
                />
                <p className="text-xs text-text-muted mt-2">
                  Les codes de secours ont été générés lors de l&apos;activation de la 2FA
                </p>
              </div>

              {error && (
                <div className="p-4 rounded-xl bg-error/10 border border-error/20">
                  <p className="text-error text-sm">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !backupCode}
                className="btn btn-primary w-full py-4"
              >
                {loading ? "Verification..." : "Verifier"}
              </button>

              <button
                type="button"
                onClick={() => setStep("email")}
                className="text-orange hover:underline text-sm block text-center w-full"
              >
                Retour
              </button>
            </form>
          )}

          <div className="mt-8 pt-6 border-t border-border">
            <div className="bg-bg-elevated rounded-xl p-4">
              <h3 className="text-sm font-medium mb-2">Tu n&apos;as plus accès à tes codes ?</h3>
              <p className="text-xs text-text-muted mb-3">
                Si tu as perdu tous tes codes de secours et n&apos;as plus accès à ton application
                d&apos;authentification, contacte notre support avec une pièce d&apos;identité.
              </p>
              <Link
                href="/contact"
                className="text-orange hover:underline text-sm"
              >
                Contacter le support
              </Link>
            </div>
          </div>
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

export default function Recover2FAPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Recover2FAContent />
    </Suspense>
  );
}
