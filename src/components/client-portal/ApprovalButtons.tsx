"use client";

import { useState } from "react";

interface ApprovalButtonsProps {
  fileId: string;
  currentStatus: string;
  onApprove: () => Promise<void>;
  onRequestChanges: (feedback: string) => Promise<void>;
  brandColor?: string;
  disabled?: boolean;
}

export default function ApprovalButtons({
  fileId,
  currentStatus,
  onApprove,
  onRequestChanges,
  brandColor = "#ff6600",
  disabled = false,
}: ApprovalButtonsProps) {
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [showConfirmApprove, setShowConfirmApprove] = useState(false);

  const handleApproveClick = () => {
    setShowConfirmApprove(true);
  };

  const handleConfirmApprove = async () => {
    setIsApproving(true);
    try {
      await onApprove();
      setShowConfirmApprove(false);
    } catch (error) {
      console.error("Approval error:", error);
    } finally {
      setIsApproving(false);
    }
  };

  const handleRequestChangesClick = () => {
    setShowFeedbackModal(true);
  };

  const handleSubmitFeedback = async () => {
    if (!feedback.trim()) return;
    setIsRejecting(true);
    try {
      await onRequestChanges(feedback.trim());
      setShowFeedbackModal(false);
      setFeedback("");
    } catch (error) {
      console.error("Request changes error:", error);
    } finally {
      setIsRejecting(false);
    }
  };

  if (currentStatus === "approved") {
    return (
      <div className="flex items-center gap-3 p-4 rounded-2xl bg-success/10 border border-success/20">
        <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path
              d="M16.5 5.5L7.5 14.5L3.5 10.5"
              stroke="#00d26a"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div>
          <p className="font-semibold text-success">Fichier approuve</p>
          <p className="text-sm text-text-muted">Merci pour votre validation !</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Approve Button */}
        <button
          onClick={handleApproveClick}
          disabled={disabled || isApproving}
          className="flex-1 py-4 px-6 rounded-2xl font-semibold text-black transition-all disabled:opacity-50 flex items-center justify-center gap-3 group"
          style={{
            backgroundColor: "#00d26a",
            boxShadow: "0 8px 30px rgba(0, 210, 106, 0.4)",
          }}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            className="transition-transform group-hover:scale-110"
          >
            <path
              d="M20 6L9 17l-5-5"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-lg">Approuver</span>
        </button>

        {/* Request Changes Button */}
        <button
          onClick={handleRequestChangesClick}
          disabled={disabled || isRejecting}
          className="flex-1 py-4 px-6 rounded-2xl font-semibold transition-all disabled:opacity-50 flex items-center justify-center gap-3 group bg-error/10 text-error border-2 border-error/20 hover:bg-error/20"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            className="transition-transform group-hover:scale-110"
          >
            <path
              d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-lg">Demander des modifications</span>
        </button>
      </div>

      {/* Confirm Approve Modal */}
      {showConfirmApprove && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-bg-card border border-border rounded-3xl p-8 max-w-md w-full shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-success/20 flex items-center justify-center mx-auto mb-6">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <path
                  d="M26.5 9L12 23.5 5.5 17"
                  stroke="#00d26a"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-center mb-2">Confirmer l'approbation</h3>
            <p className="text-text-muted text-center mb-8">
              Etes-vous sur de vouloir approuver ce fichier ? Cette action confirmera que le travail
              vous convient.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirmApprove(false)}
                className="flex-1 py-3 px-4 rounded-xl font-medium bg-bg-subtle text-text-secondary hover:bg-bg-elevated transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleConfirmApprove}
                disabled={isApproving}
                className="flex-1 py-3 px-4 rounded-xl font-medium text-black transition-colors disabled:opacity-50"
                style={{ backgroundColor: "#00d26a" }}
              >
                {isApproving ? "Approbation..." : "Oui, approuver"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {showFeedbackModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-bg-card border border-border rounded-3xl p-8 max-w-lg w-full shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold">Demander des modifications</h3>
              <button
                onClick={() => setShowFeedbackModal(false)}
                className="w-10 h-10 rounded-xl hover:bg-bg-subtle flex items-center justify-center transition-colors"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M18 6L6 18M6 6l12 12"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            <p className="text-text-muted mb-4">
              Decrivez les modifications souhaitees. Vous pouvez egalement ajouter des annotations
              directement sur le fichier.
            </p>

            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Decrivez vos retours..."
              className="input w-full h-40 resize-none mb-6"
              autoFocus
            />

            <div className="flex gap-3">
              <button
                onClick={() => setShowFeedbackModal(false)}
                className="flex-1 py-3 px-4 rounded-xl font-medium bg-bg-subtle text-text-secondary hover:bg-bg-elevated transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleSubmitFeedback}
                disabled={!feedback.trim() || isRejecting}
                className="flex-1 py-3 px-4 rounded-xl font-medium text-white transition-colors disabled:opacity-50"
                style={{ backgroundColor: "#ff3b30" }}
              >
                {isRejecting ? "Envoi..." : "Envoyer les retours"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
