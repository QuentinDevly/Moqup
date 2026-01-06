"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface AcceptInvitationButtonProps {
  token: string;
}

export default function AcceptInvitationButton({ token }: AcceptInvitationButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleAccept() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/team/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors de l'acceptation de l'invitation");
      }

      // Redirect to dashboard
      router.push("/dashboard");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <div className="flex-1">
      {error && (
        <div className="p-3 rounded-xl bg-error/10 border border-error/20 mb-3">
          <p className="text-error text-sm">{error}</p>
        </div>
      )}
      <button
        onClick={handleAccept}
        disabled={loading}
        className="btn btn-primary w-full py-4"
      >
        {loading ? (
          <>
            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
            Acceptation...
          </>
        ) : (
          <>
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              className="mr-2"
            >
              <path
                d="M15 4.5L6.75 12.75 3 9"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Accepter l&apos;invitation
          </>
        )}
      </button>
    </div>
  );
}
