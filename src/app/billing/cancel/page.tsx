"use client";

import Link from "next/link";

export default function BillingCancelPage() {
  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center">
        {/* Icon */}
        <div className="w-20 h-20 rounded-2xl bg-bg-elevated border border-border flex items-center justify-center mx-auto mb-8">
          <svg
            width="40"
            height="40"
            viewBox="0 0 40 40"
            fill="none"
            className="text-text-muted"
          >
            <path
              d="M20 12v8M20 24h.01"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle
              cx="20"
              cy="20"
              r="14"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>
        </div>

        <h1 className="text-headline mb-4">Paiement annule</h1>
        <p className="text-body text-text-secondary mb-8">
          Tu as annule le processus de paiement. Pas de souci, tu peux reessayer
          a tout moment ou continuer avec le plan gratuit.
        </p>

        <div className="space-y-3">
          <Link href="/pricing" className="btn btn-primary w-full py-4">
            Revoir les tarifs
          </Link>
          <Link href="/dashboard" className="btn btn-secondary w-full py-4">
            Retour au dashboard
          </Link>
        </div>

        {/* Help section */}
        <div className="mt-12 pt-8 border-t border-border">
          <p className="text-caption text-text-muted mb-4">
            Tu as des questions sur nos offres ?
          </p>
          <a
            href="mailto:support@moqup.io"
            className="text-orange hover:underline"
          >
            Contacte-nous
          </a>
        </div>
      </div>
    </div>
  );
}
