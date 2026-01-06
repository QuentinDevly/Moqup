"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function BillingSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Small delay to let the webhook process
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center">
        {loading ? (
          <>
            <div className="w-16 h-16 rounded-2xl bg-orange-muted flex items-center justify-center mx-auto mb-6">
              <svg
                className="animate-spin h-8 w-8 text-orange"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            </div>
            <h1 className="text-headline mb-4">Finalisation en cours...</h1>
            <p className="text-body text-text-secondary">
              Nous activons ton abonnement, un instant...
            </p>
          </>
        ) : (
          <>
            {/* Success animation */}
            <div className="relative">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-success/20 rounded-full blur-[40px] pointer-events-none" />
              <div className="relative w-20 h-20 rounded-2xl bg-success/10 border border-success/30 flex items-center justify-center mx-auto mb-8 shadow-[0_8px_30px_rgba(34,197,94,0.2)]">
                <svg
                  width="40"
                  height="40"
                  viewBox="0 0 40 40"
                  fill="none"
                  className="text-success"
                >
                  <path
                    d="M12 20l6 6 10-12"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            <h1 className="text-headline mb-4">
              Bienvenue dans <span className="text-gradient">Moqup Pro</span> !
            </h1>
            <p className="text-body text-text-secondary mb-8">
              Ton abonnement est maintenant actif. Tu as acces a toutes les
              fonctionnalites premium.
            </p>

            <div className="space-y-3">
              <Link href="/dashboard" className="btn btn-primary w-full py-4">
                Aller au dashboard
              </Link>
              <Link
                href="/settings/billing"
                className="btn btn-ghost w-full text-sm"
              >
                Voir les details de facturation
              </Link>
            </div>

            {/* Features unlocked */}
            <div className="mt-12 pt-8 border-t border-border">
              <p className="text-caption text-text-muted mb-4">
                Tu as maintenant acces a :
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                {[
                  "Projets illimites",
                  "Sans branding",
                  "Domaine personnalise",
                  "Plus de stockage",
                ].map((feature) => (
                  <span
                    key={feature}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-success/10 text-success text-sm"
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path
                        d="M3 6l2 2 4-4"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    {feature}
                  </span>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function LoadingFallback() {
  return (
    <div className="min-h-screen bg-bg flex items-center justify-center">
      <div className="animate-pulse">
        <div className="w-16 h-16 rounded-2xl bg-orange/20" />
      </div>
    </div>
  );
}

export default function BillingSuccessPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <BillingSuccessContent />
    </Suspense>
  );
}
