"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface NewClientFormProps {
  workspaceId: string;
}

export default function NewClientForm({ workspaceId }: NewClientFormProps) {
  const [name, setName] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Create a project with the client info
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .insert({
        workspace_id: workspaceId,
        name: name,
        client_name: clientName,
        client_email: clientEmail || null,
      })
      .select()
      .single();

    if (projectError) {
      setError(projectError.message);
      setLoading(false);
      return;
    }

    router.push(`/projects/${project.id}`);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
      {/* Client info */}
      <div className="card p-5 sm:p-7">
        <h2 className="text-title mb-6 flex items-center gap-3">
          <span className="w-7 h-7 rounded-lg bg-orange-muted flex items-center justify-center text-orange text-sm font-bold">1</span>
          Le client
        </h2>

        <div className="space-y-5">
          <div>
            <label className="label">
              Nom du client <span className="text-orange">*</span>
            </label>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="input"
              placeholder="Entreprise XYZ"
              required
            />
          </div>

          <div>
            <label className="label">Email du client</label>
            <input
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              className="input"
              placeholder="client@email.com"
            />
            <p className="text-text-muted text-xs mt-2">
              Pour les notifications (bientot disponible)
            </p>
          </div>
        </div>
      </div>

      {/* Project info */}
      <div className="card p-5 sm:p-7">
        <h2 className="text-title mb-1 flex items-center gap-3">
          <span className="w-7 h-7 rounded-lg bg-orange-muted flex items-center justify-center text-orange text-sm font-bold">2</span>
          Premier projet
        </h2>
        <p className="text-text-muted text-sm mb-6 ml-10">Cree un premier projet pour ce client</p>

        <div>
          <label className="label">
            Nom du projet <span className="text-orange">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
            placeholder="Refonte site web, Video promo, Logo..."
            required
          />
          <p className="text-text-muted text-xs mt-2">
            Ex: &quot;Refonte homepage&quot;, &quot;Logo v2&quot;
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-error/10 border border-error/20">
          <p className="text-error text-sm">{error}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
        <Link href="/clients" className="btn btn-secondary flex-1 py-3.5 sm:py-4">
          Annuler
        </Link>
        <button
          type="submit"
          disabled={loading || !name || !clientName}
          className="btn btn-primary flex-1 py-3.5 sm:py-4"
        >
          {loading ? "Creation..." : "Creer le client"}
        </button>
      </div>
    </form>
  );
}
