"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { SPACE_ICONS, SPACE_COLORS, type SpaceIcon } from "@/types/database";

interface CreateSpaceModalProps {
  projectId: string;
  spacesCount: number;
  isFirstSpace?: boolean;
}

const iconComponents: Record<SpaceIcon, React.ReactNode> = {
  folder: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
    </svg>
  ),
  file: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" />
      <path d="M14 2v6h6" />
    </svg>
  ),
  image: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="M21 15l-5-5L5 21" />
    </svg>
  ),
  video: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M10 9l5 3-5 3V9z" fill="currentColor" />
    </svg>
  ),
  check: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  settings: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
    </svg>
  ),
  star: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  ),
  clock: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  ),
  send: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
    </svg>
  ),
};

export default function CreateSpaceModal({ projectId, spacesCount, isFirstSpace }: CreateSpaceModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState<SpaceIcon>("folder");
  const [color, setColor] = useState<string>(SPACE_COLORS[0].value);
  const [clientVisible, setClientVisible] = useState(true);
  const [requiresValidation, setRequiresValidation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const { error: insertError } = await supabase
        .from("project_spaces")
        .insert({
          project_id: projectId,
          name: name.trim(),
          description: description.trim() || null,
          icon,
          color,
          position: spacesCount,
          client_visible: clientVisible,
          requires_validation: requiresValidation,
        });

      if (insertError) throw insertError;

      setIsOpen(false);
      setName("");
      setDescription("");
      setIcon("folder");
      setColor(SPACE_COLORS[0].value);
      setClientVisible(true);
      setRequiresValidation(false);
      router.refresh();
    } catch (err) {
      setError("Erreur lors de la création de l'espace");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Trigger Button */}
      {isFirstSpace ? (
        <button
          onClick={() => setIsOpen(true)}
          className="btn btn-primary"
        >
          Créer mon premier espace
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="card p-5 w-full text-left group border-dashed border-2 border-white/10 hover:border-orange/30 transition-all"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-text-muted group-hover:text-orange group-hover:bg-orange/10 transition-all">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-lg text-text-muted group-hover:text-text transition-colors">
                Nouvel espace
              </h3>
              <p className="text-sm text-text-muted">
                Créer une nouvelle section
              </p>
            </div>
          </div>
        </button>
      )}

      {/* Modal - rendered via Portal to escape stacking contexts */}
      {mounted && isOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />

          {/* Modal Content */}
          <div className="relative w-full max-w-md bg-bg-card border border-white/10 rounded-2xl shadow-2xl">
            <form onSubmit={handleSubmit}>
              {/* Header */}
              <div className="p-6 border-b border-white/5">
                <h2 className="text-xl font-semibold">Nouvel espace</h2>
                <p className="text-sm text-text-muted mt-1">
                  Organise tes fichiers par phase ou type
                </p>
              </div>

              {/* Body */}
              <div className="p-6 space-y-5">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium mb-2">Nom</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Moodboard, Préprod, Livraison..."
                    className="input"
                    autoFocus
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Description <span className="text-text-muted">(optionnel)</span>
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Décris cet espace..."
                    className="input min-h-[80px] resize-none"
                  />
                </div>

                {/* Icon */}
                <div>
                  <label className="block text-sm font-medium mb-2">Icône</label>
                  <div className="flex flex-wrap gap-2">
                    {SPACE_ICONS.map((item) => (
                      <button
                        key={item.icon}
                        type="button"
                        onClick={() => setIcon(item.icon)}
                        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                          icon === item.icon
                            ? "bg-orange text-white"
                            : "bg-white/5 text-text-muted hover:bg-white/10 hover:text-text"
                        }`}
                        title={item.label}
                      >
                        {iconComponents[item.icon]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Color */}
                <div>
                  <label className="block text-sm font-medium mb-2">Couleur</label>
                  <div className="flex flex-wrap gap-2">
                    {SPACE_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setColor(c.value)}
                        className={`w-8 h-8 rounded-full transition-all ${
                          color === c.value
                            ? "ring-2 ring-white ring-offset-2 ring-offset-bg-card"
                            : "hover:scale-110"
                        }`}
                        style={{ backgroundColor: c.value }}
                        title={c.name}
                      />
                    ))}
                  </div>
                </div>

                {/* Visibility Settings */}
                <div className="space-y-4 pt-2 border-t border-white/5">
                  <h3 className="text-sm font-medium text-text-muted">Visibilite</h3>

                  {/* Client Visible Toggle */}
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <label className="text-sm font-medium">Visible par le client</label>
                      <p className="text-xs text-text-muted mt-0.5">
                        Le client pourra voir cet espace dans la vue partagee
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setClientVisible(!clientVisible)}
                      className={`relative w-11 h-6 rounded-full transition-colors ${
                        clientVisible ? "bg-orange" : "bg-white/10"
                      }`}
                    >
                      <span
                        className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                          clientVisible ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Requires Validation Toggle */}
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <label className="text-sm font-medium">Necessite validation de l&apos;etape precedente</label>
                      <p className="text-xs text-text-muted mt-0.5">
                        Cet espace ne sera visible que si l&apos;espace precedent est valide
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRequiresValidation(!requiresValidation)}
                      className={`relative w-11 h-6 rounded-full transition-colors ${
                        requiresValidation ? "bg-orange" : "bg-white/10"
                      }`}
                    >
                      <span
                        className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                          requiresValidation ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {error && (
                  <p className="text-sm text-error">{error}</p>
                )}
              </div>

              {/* Footer */}
              <div className="p-6 border-t border-white/5 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="btn btn-secondary"
                  disabled={loading}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading || !name.trim()}
                >
                  {loading ? "Création..." : "Créer l'espace"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
