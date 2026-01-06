"use client";

import { useState, useEffect } from "react";

interface PasswordProtectionProps {
  projectName: string;
  workspaceName: string;
  workspaceLogo?: string | null;
  brandColor?: string;
  onAuthenticate: (password: string) => Promise<boolean>;
}

export default function PasswordProtection({
  projectName,
  workspaceName,
  workspaceLogo,
  brandColor = "#ff6600",
  onAuthenticate,
}: PasswordProtectionProps) {
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const success = await onAuthenticate(password);
      if (!success) {
        setError("Mot de passe incorrect");
        setShake(true);
        setTimeout(() => setShake(false), 500);
        setPassword("");
      }
    } catch (err) {
      setError("Une erreur est survenue");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-6 relative overflow-hidden">
      {/* Background glow */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full blur-[120px] pointer-events-none opacity-10"
        style={{ backgroundColor: brandColor }}
      />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-12">
          {workspaceLogo ? (
            <img
              src={workspaceLogo}
              alt={workspaceName}
              className="w-11 h-11 rounded-xl object-cover shadow-lg"
            />
          ) : (
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center shadow-lg"
              style={{
                backgroundColor: brandColor,
                boxShadow: `0 4px 20px ${brandColor}50`,
              }}
            >
              <span className="text-black font-bold text-xl">
                {workspaceName.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          <span className="font-semibold text-2xl text-text">{workspaceName}</span>
        </div>

        {/* Card */}
        <div
          className={`card p-10 transition-transform ${shake ? "animate-shake" : ""}`}
        >
          <div className="text-center mb-10">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5"
              style={{ backgroundColor: `${brandColor}20` }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <rect
                  x="3"
                  y="11"
                  width="18"
                  height="11"
                  rx="2"
                  stroke={brandColor}
                  strokeWidth="2"
                />
                <path
                  d="M7 11V7a5 5 0 0110 0v4"
                  stroke={brandColor}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="12" cy="16" r="1" fill={brandColor} />
              </svg>
            </div>
            <h1 className="text-headline mb-2">{projectName}</h1>
            <p className="text-text-secondary">
              Ce projet est protege par un mot de passe
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mb-6">
              <label className="label">Mot de passe</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Entrez le mot de passe"
                className={`input ${error ? "border-error" : ""}`}
                autoFocus
                autoComplete="current-password"
              />
              {error && (
                <p className="text-error text-sm mt-2 flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                    <path d="M12 8v4M12 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  {error}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={!password.trim() || isLoading}
              className="w-full py-4 font-medium rounded-full transition-all disabled:opacity-50"
              style={{
                backgroundColor: brandColor,
                color: "#000000",
                boxShadow: `0 4px 30px ${brandColor}60`,
              }}
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray="32"
                      strokeDashoffset="12"
                    />
                  </svg>
                  Verification...
                </span>
              ) : (
                "Acceder au projet"
              )}
            </button>
          </form>
        </div>

        {/* Footer hint */}
        <p className="text-center text-text-muted text-sm mt-6">
          Le mot de passe vous a ete fourni par {workspaceName}
        </p>
      </div>

      {/* Shake animation style */}
      <style jsx>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
          20%, 40%, 60%, 80% { transform: translateX(5px); }
        }
        .animate-shake {
          animation: shake 0.5s ease-in-out;
        }
      `}</style>
    </div>
  );
}
