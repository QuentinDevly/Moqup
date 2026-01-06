"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ProjectSpace, ValidationStatus } from "@/types/database";

interface SpaceVisibilitySettingsProps {
  space: ProjectSpace;
  isAdmin?: boolean;
  onUpdate?: (updatedSpace: ProjectSpace) => void;
}

const ValidationStatusBadge = ({ status }: { status: ValidationStatus | null }) => {
  if (!status) return null;

  const statusConfig = {
    pending: {
      label: "En attente",
      className: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v6l4 2" />
        </svg>
      ),
    },
    validated: {
      label: "Valide",
      className: "bg-green-500/10 text-green-500 border-green-500/20",
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    rejected: {
      label: "Rejete",
      className: "bg-red-500/10 text-red-500 border-red-500/20",
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
  };

  const config = statusConfig[status];

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full border ${config.className}`}>
      {config.icon}
      {config.label}
    </span>
  );
};

export default function SpaceVisibilitySettings({
  space,
  isAdmin = false,
  onUpdate,
}: SpaceVisibilitySettingsProps) {
  const [clientVisible, setClientVisible] = useState(space.client_visible);
  const [requiresValidation, setRequiresValidation] = useState(space.requires_validation);
  const [validationStatus, setValidationStatus] = useState<ValidationStatus | null>(space.validation_status);
  const [loading, setLoading] = useState(false);
  const [validationLoading, setValidationLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();
  const supabase = createClient();

  const handleToggleClientVisible = async () => {
    setLoading(true);
    setError(null);

    try {
      const newValue = !clientVisible;
      const { error: updateError } = await supabase
        .from("project_spaces")
        .update({ client_visible: newValue })
        .eq("id", space.id);

      if (updateError) throw updateError;

      setClientVisible(newValue);
      onUpdate?.({ ...space, client_visible: newValue });
      router.refresh();
    } catch (err) {
      setError("Erreur lors de la mise a jour");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleRequiresValidation = async () => {
    setLoading(true);
    setError(null);

    try {
      const newValue = !requiresValidation;
      const updateData: Record<string, unknown> = { requires_validation: newValue };

      // If enabling validation requirement and no status yet, set to pending
      if (newValue && !validationStatus) {
        updateData.validation_status = "pending";
        setValidationStatus("pending");
      }

      const { error: updateError } = await supabase
        .from("project_spaces")
        .update(updateData)
        .eq("id", space.id);

      if (updateError) throw updateError;

      setRequiresValidation(newValue);
      onUpdate?.({
        ...space,
        requires_validation: newValue,
        validation_status: newValue && !validationStatus ? "pending" : validationStatus
      });
      router.refresh();
    } catch (err) {
      setError("Erreur lors de la mise a jour");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleValidation = async (status: "validated" | "rejected") => {
    if (!isAdmin) return;

    setValidationLoading(true);
    setError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { error: updateError } = await supabase
        .from("project_spaces")
        .update({
          validation_status: status,
          validated_at: new Date().toISOString(),
          validated_by: user?.id || null,
        })
        .eq("id", space.id);

      if (updateError) throw updateError;

      setValidationStatus(status);
      onUpdate?.({
        ...space,
        validation_status: status,
        validated_at: new Date().toISOString(),
        validated_by: user?.id || null,
      });
      router.refresh();
    } catch (err) {
      setError("Erreur lors de la validation");
      console.error(err);
    } finally {
      setValidationLoading(false);
    }
  };

  const handleResetValidation = async () => {
    if (!isAdmin) return;

    setValidationLoading(true);
    setError(null);

    try {
      const { error: updateError } = await supabase
        .from("project_spaces")
        .update({
          validation_status: "pending",
          validated_at: null,
          validated_by: null,
        })
        .eq("id", space.id);

      if (updateError) throw updateError;

      setValidationStatus("pending");
      onUpdate?.({
        ...space,
        validation_status: "pending",
        validated_at: null,
        validated_by: null,
      });
      router.refresh();
    } catch (err) {
      setError("Erreur lors de la reinitialisation");
      console.error(err);
    } finally {
      setValidationLoading(false);
    }
  };

  return (
    <div className="bg-bg-card border border-white/10 rounded-xl p-5 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-lg">Parametres de visibilite</h3>
        <div
          className="w-3 h-3 rounded-full"
          style={{ backgroundColor: space.color }}
        />
      </div>

      {/* Client Visible Toggle */}
      <div className="flex items-center justify-between py-3 border-b border-white/5">
        <div className="flex-1">
          <label className="text-sm font-medium">Visible par le client</label>
          <p className="text-xs text-text-muted mt-0.5">
            Le client pourra voir cet espace dans la vue partagee
          </p>
        </div>
        <button
          type="button"
          onClick={handleToggleClientVisible}
          disabled={loading}
          className={`relative w-11 h-6 rounded-full transition-colors disabled:opacity-50 ${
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
      <div className="flex items-center justify-between py-3 border-b border-white/5">
        <div className="flex-1">
          <label className="text-sm font-medium">Necessite validation</label>
          <p className="text-xs text-text-muted mt-0.5">
            Cet espace ne sera visible que si l&apos;espace precedent est valide
          </p>
        </div>
        <button
          type="button"
          onClick={handleToggleRequiresValidation}
          disabled={loading}
          className={`relative w-11 h-6 rounded-full transition-colors disabled:opacity-50 ${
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

      {/* Validation Status Section */}
      {requiresValidation && (
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Statut de validation</span>
            <ValidationStatusBadge status={validationStatus} />
          </div>

          {space.validated_at && (
            <p className="text-xs text-text-muted">
              {validationStatus === "validated" ? "Valide" : "Rejete"} le{" "}
              {new Date(space.validated_at).toLocaleDateString("fr-FR", {
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          )}

          {/* Admin Validation Actions */}
          {isAdmin && (
            <div className="flex flex-wrap gap-2 pt-2">
              {validationStatus !== "validated" && (
                <button
                  onClick={() => handleValidation("validated")}
                  disabled={validationLoading}
                  className="btn btn-sm bg-green-500/10 text-green-500 hover:bg-green-500/20 border border-green-500/20 disabled:opacity-50"
                >
                  {validationLoading ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Validation...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Valider
                    </span>
                  )}
                </button>
              )}

              {validationStatus !== "rejected" && (
                <button
                  onClick={() => handleValidation("rejected")}
                  disabled={validationLoading}
                  className="btn btn-sm bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/20 disabled:opacity-50"
                >
                  {validationLoading ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Rejet...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Rejeter
                    </span>
                  )}
                </button>
              )}

              {(validationStatus === "validated" || validationStatus === "rejected") && (
                <button
                  onClick={handleResetValidation}
                  disabled={validationLoading}
                  className="btn btn-sm bg-white/5 text-text-muted hover:bg-white/10 hover:text-text border border-white/10 disabled:opacity-50"
                >
                  <span className="flex items-center gap-2">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M3 3v5h5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Reinitialiser
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="text-sm text-error">{error}</p>
      )}
    </div>
  );
}
