"use client";

import { Suspense, useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function Verify2FAContent() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/dashboard";

  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trustDevice, setTrustDevice] = useState(false);
  const [showBackupInput, setShowBackupInput] = useState(false);
  const [backupCode, setBackupCode] = useState("");
  const [checkingAuth, setCheckingAuth] = useState(true);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    // Check if user is authenticated but needs 2FA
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

  const handleCodeChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value.slice(-1);
    setCode(newCode);
    setError(null);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all digits are entered
    if (value && index === 5) {
      const fullCode = newCode.join("");
      if (fullCode.length === 6) {
        handleVerify(fullCode);
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pastedData.length === 6) {
      const newCode = pastedData.split("");
      setCode(newCode);
      handleVerify(pastedData);
    }
  };

  const handleVerify = async (verificationCode: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: verificationCode,
          trustDevice,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Code invalide");
      }

      // Redirect to intended destination
      router.push(redirectTo);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
      setCode(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleBackupCodeVerify = async () => {
    if (!backupCode) {
      setError("Entre ton code de secours");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: backupCode,
          trustDevice,
        }),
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
            <div className="w-16 h-16 rounded-2xl bg-orange-muted flex items-center justify-center mx-auto mb-6">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
            <h1 className="text-headline mb-3">Verification 2FA</h1>
            <p className="text-body text-text-secondary">
              {showBackupInput
                ? "Entre un code de secours"
                : "Entre le code de ton application d'authentification"}
            </p>
          </div>

          {showBackupInput ? (
            <div className="space-y-6">
              <div>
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
              </div>

              {error && (
                <div className="p-4 rounded-xl bg-error/10 border border-error/20">
                  <p className="text-error text-sm">{error}</p>
                </div>
              )}

              <button
                onClick={handleBackupCodeVerify}
                disabled={loading || !backupCode}
                className="btn btn-primary w-full py-4"
              >
                {loading ? "Verification..." : "Verifier"}
              </button>

              <button
                onClick={() => {
                  setShowBackupInput(false);
                  setBackupCode("");
                  setError(null);
                }}
                className="text-orange hover:underline text-sm w-full text-center"
              >
                Utiliser l&apos;application
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Code inputs */}
              <div className="flex justify-center gap-2" onPaste={handlePaste}>
                {code.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => { inputRefs.current[index] = el; }}
                    type="text"
                    inputMode="numeric"
                    value={digit}
                    onChange={(e) => handleCodeChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className="w-12 h-14 text-center text-2xl font-mono bg-bg-elevated border border-border rounded-xl focus:border-orange focus:ring-1 focus:ring-orange/30 outline-none transition-all"
                    maxLength={1}
                    autoFocus={index === 0}
                    disabled={loading}
                  />
                ))}
              </div>

              {error && (
                <div className="p-4 rounded-xl bg-error/10 border border-error/20">
                  <p className="text-error text-sm text-center">{error}</p>
                </div>
              )}

              {/* Trust device */}
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={trustDevice}
                  onChange={(e) => setTrustDevice(e.target.checked)}
                  className="w-5 h-5 rounded border-border bg-bg-elevated text-orange focus:ring-orange/30"
                />
                <span className="text-sm text-text-secondary">
                  Se souvenir de cet appareil pendant 30 jours
                </span>
              </label>

              {loading && (
                <div className="flex justify-center">
                  <div className="w-6 h-6 border-2 border-orange border-t-transparent rounded-full animate-spin" />
                </div>
              )}

              <button
                onClick={() => {
                  setShowBackupInput(true);
                  setCode(["", "", "", "", "", ""]);
                  setError(null);
                }}
                className="text-orange hover:underline text-sm w-full text-center"
              >
                Utiliser un code de secours
              </button>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-border">
            <p className="text-center text-text-muted text-sm">
              Probleme d&apos;acces ?{" "}
              <Link href="/contact" className="text-orange hover:underline">
                Contacter le support
              </Link>
            </p>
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

export default function Verify2FAPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Verify2FAContent />
    </Suspense>
  );
}
