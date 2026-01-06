"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import Button from "./ui/Button";

interface BatchConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  title: string;
  message: string;
  destructive?: boolean;
  itemCount: number;
  confirmLabel?: string;
  cancelLabel?: string;
  requiresTypedConfirmation?: boolean;
  confirmationText?: string;
}

export default function BatchConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  destructive = false,
  itemCount,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  requiresTypedConfirmation = false,
  confirmationText = "SUPPRIMER",
}: BatchConfirmModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [typedText, setTypedText] = useState("");
  const [canConfirm, setCanConfirm] = useState(!requiresTypedConfirmation);

  // Reset typed text when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setTypedText("");
    }
  }, [isOpen]);

  // Check if typed confirmation matches
  useEffect(() => {
    if (requiresTypedConfirmation) {
      setCanConfirm(typedText.toUpperCase() === confirmationText.toUpperCase());
    }
  }, [typedText, requiresTypedConfirmation, confirmationText]);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isLoading) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen, isLoading, onClose]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleConfirm = async () => {
    if (!canConfirm) return;

    setIsLoading(true);
    try {
      await onConfirm();
    } finally {
      setIsLoading(false);
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={!isLoading ? onClose : undefined}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{
              type: "spring",
              stiffness: 400,
              damping: 30,
            }}
            className="
              relative w-full max-w-md
              bg-bg-card
              border border-border
              rounded-2xl
              shadow-2xl
              overflow-hidden
            "
            onClick={(e) => e.stopPropagation()}
          >
            {/* Icon header */}
            <div className="pt-6 pb-4 flex justify-center">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{
                  type: "spring",
                  stiffness: 400,
                  damping: 20,
                  delay: 0.1,
                }}
                className={`
                  w-16 h-16 rounded-full
                  flex items-center justify-center
                  ${destructive ? "bg-error/15" : "bg-warning/15"}
                `}
              >
                {destructive ? (
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="text-error"
                  >
                    <path
                      d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M10 11v6M14 11v6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="text-warning"
                  >
                    <path
                      d="M12 9v4M12 17h.01"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </motion.div>
            </div>

            {/* Content */}
            <div className="px-6 pb-4 text-center">
              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="text-lg font-semibold text-text"
              >
                {title}
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="mt-2 text-sm text-text-muted"
              >
                {message}
              </motion.p>

              {/* Item count badge */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.25 }}
                className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-bg-subtle"
              >
                <span className={`text-sm font-medium ${destructive ? "text-error" : "text-warning"}`}>
                  {itemCount}
                </span>
                <span className="text-sm text-text-muted">
                  element{itemCount > 1 ? "s" : ""} concerne{itemCount > 1 ? "s" : ""}
                </span>
              </motion.div>

              {/* Typed confirmation input */}
              {requiresTypedConfirmation && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-4"
                >
                  <p className="text-xs text-text-muted mb-2">
                    Tapez <span className="font-mono font-bold text-error">{confirmationText}</span> pour confirmer
                  </p>
                  <input
                    type="text"
                    value={typedText}
                    onChange={(e) => setTypedText(e.target.value)}
                    placeholder={confirmationText}
                    className="
                      w-full px-4 py-2
                      bg-bg-elevated
                      border border-border
                      rounded-lg
                      text-center font-mono
                      text-text
                      placeholder:text-text-muted/50
                      focus:outline-none focus:border-error
                      transition-colors
                    "
                    autoFocus
                  />
                </motion.div>
              )}
            </div>

            {/* Actions */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="p-6 pt-2 flex items-center gap-3"
            >
              <Button
                variant="secondary"
                onClick={onClose}
                disabled={isLoading}
                fullWidth
              >
                {cancelLabel}
              </Button>
              <Button
                variant={destructive ? "danger" : "primary"}
                onClick={handleConfirm}
                loading={isLoading}
                disabled={!canConfirm}
                fullWidth
              >
                {confirmLabel}
              </Button>
            </motion.div>

            {/* Progress indicator when loading */}
            <AnimatePresence>
              {isLoading && (
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  exit={{ scaleX: 0 }}
                  transition={{ duration: 0.3 }}
                  className={`
                    absolute bottom-0 left-0 right-0 h-1
                    origin-left
                    ${destructive ? "bg-error" : "bg-warning"}
                  `}
                />
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// Smaller inline confirmation for quick actions
interface InlineConfirmProps {
  onConfirm: () => void;
  onCancel: () => void;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
}

export function InlineConfirm({
  onConfirm,
  onCancel,
  message,
  confirmLabel = "Confirmer",
  destructive = false,
}: InlineConfirmProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="flex items-center gap-3 px-4 py-2 bg-bg-subtle rounded-xl"
    >
      <span className="text-sm text-text-muted">{message}</span>
      <div className="flex items-center gap-2">
        <button
          onClick={onCancel}
          className="px-3 py-1 text-sm text-text-muted hover:text-text transition-colors"
        >
          Annuler
        </button>
        <button
          onClick={onConfirm}
          className={`
            px-3 py-1 rounded-lg text-sm font-medium
            ${destructive
              ? "bg-error/15 text-error hover:bg-error/25"
              : "bg-orange/15 text-orange hover:bg-orange/25"
            }
            transition-colors
          `}
        >
          {confirmLabel}
        </button>
      </div>
    </motion.div>
  );
}
