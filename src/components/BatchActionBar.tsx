"use client";

import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useMultiSelectContext, BatchAction, batchActionsConfig } from "./MultiSelectProvider";
import BatchConfirmModal from "./BatchConfirmModal";
import { useToast } from "./ui/Toast";

interface BatchActionBarProps {
  onActionComplete?: (action: BatchAction, success: boolean, count: number) => void;
  customActions?: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    onClick: (selectedIds: string[]) => Promise<void>;
    destructive?: boolean;
  }>;
}

export default function BatchActionBar({
  onActionComplete,
  customActions,
}: BatchActionBarProps) {
  const {
    selectionCount,
    selectedIds,
    context,
    isProcessing,
    progress,
    progressMessage,
    executeBatchAction,
    deselectAll,
    canUndo,
    undo,
    undoStack,
  } = useMultiSelectContext();

  const toast = useToast();

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    action: BatchAction | null;
    title: string;
    message: string;
    destructive: boolean;
  }>({
    isOpen: false,
    action: null,
    title: "",
    message: "",
    destructive: false,
  });

  const [statusSelectOpen, setStatusSelectOpen] = useState(false);
  const [projectSelectOpen, setProjectSelectOpen] = useState(false);
  const [clientSelectOpen, setClientSelectOpen] = useState(false);

  // Get available actions for current context
  const availableActions = batchActionsConfig.filter(action =>
    action.contexts.includes(context)
  );

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectionCount === 0) return;

      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) {
        return;
      }

      // Delete key: trigger delete action
      if (e.key === "Delete" || e.key === "Backspace") {
        const deleteAction = availableActions.find(a => a.id === "delete");
        if (deleteAction) {
          e.preventDefault();
          handleActionClick("delete");
        }
      }

      // E key: Edit (single selection)
      if (e.key === "e" && selectionCount === 1) {
        e.preventDefault();
        // Could emit an edit event here
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectionCount, availableActions]);

  const handleActionClick = useCallback((actionId: BatchAction) => {
    const action = batchActionsConfig.find(a => a.id === actionId);
    if (!action) return;

    // Special handling for actions that need additional input
    if (actionId === "change_status") {
      setStatusSelectOpen(true);
      return;
    }

    if (actionId === "move") {
      setProjectSelectOpen(true);
      return;
    }

    if (actionId === "change_client") {
      setClientSelectOpen(true);
      return;
    }

    // Destructive actions need confirmation
    if (action.requiresConfirmation || action.destructive) {
      const contextLabels = {
        files: "fichiers",
        projects: "projets",
        annotations: "annotations",
        clients: "clients",
      };

      setConfirmModal({
        isOpen: true,
        action: actionId,
        title: `${action.label} ${selectionCount} ${contextLabels[context]}`,
        message: action.destructive
          ? `Cette action est irreversible. Etes-vous sur de vouloir supprimer ${selectionCount} ${contextLabels[context]} ?`
          : `Etes-vous sur de vouloir ${action.label.toLowerCase()} ${selectionCount} ${contextLabels[context]} ?`,
        destructive: action.destructive || false,
      });
      return;
    }

    // Execute action directly
    executeAction(actionId);
  }, [selectionCount, context]);

  const executeAction = useCallback(async (actionId: BatchAction, options?: Record<string, unknown>) => {
    const result = await executeBatchAction(actionId, options);

    if (result.success) {
      toast.success(
        "Action reussie",
        `${result.affectedCount} elements traites`
      );
    } else {
      toast.error(
        "Erreur",
        result.error || "Une erreur est survenue"
      );
    }

    onActionComplete?.(actionId, result.success, result.affectedCount);
  }, [executeBatchAction, toast, onActionComplete]);

  const handleConfirm = useCallback(async () => {
    if (confirmModal.action) {
      await executeAction(confirmModal.action);
    }
    setConfirmModal(prev => ({ ...prev, isOpen: false }));
  }, [confirmModal.action, executeAction]);

  const handleUndo = useCallback(async () => {
    await undo();
    toast.info("Annule", "Action annulee avec succes");
  }, [undo, toast]);

  // Don't render if nothing selected
  if (selectionCount === 0) {
    return null;
  }

  return (
    <>
      <AnimatePresence>
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{
            type: "spring",
            stiffness: 400,
            damping: 30,
          }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50"
        >
          <motion.div
            layout
            className="
              bg-bg-card/95 backdrop-blur-xl
              border border-border
              rounded-2xl
              shadow-2xl
              px-4 py-3
              flex items-center gap-3
            "
          >
            {/* Selection count */}
            <div className="flex items-center gap-2 pr-3 border-r border-border">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-8 h-8 rounded-full bg-orange/20 flex items-center justify-center"
              >
                <span className="text-sm font-bold text-orange">{selectionCount}</span>
              </motion.div>
              <span className="text-sm text-text-muted whitespace-nowrap">
                selectionne{selectionCount > 1 ? "s" : ""}
              </span>
            </div>

            {/* Progress bar (when processing) */}
            {isProcessing && (
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 200, opacity: 1 }}
                className="flex items-center gap-2"
              >
                <div className="w-40 h-2 bg-bg-elevated rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    className="h-full bg-orange rounded-full"
                    transition={{ duration: 0.2 }}
                  />
                </div>
                <span className="text-xs text-text-muted whitespace-nowrap">
                  {progressMessage || `${progress}%`}
                </span>
              </motion.div>
            )}

            {/* Actions */}
            {!isProcessing && (
              <div className="flex items-center gap-1">
                {availableActions.map((action) => (
                  <motion.button
                    key={action.id}
                    onClick={() => handleActionClick(action.id)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`
                      px-3 py-2 rounded-xl
                      flex items-center gap-2
                      text-sm font-medium
                      transition-colors duration-200
                      ${action.destructive
                        ? "text-error hover:bg-error/10"
                        : "text-text-secondary hover:text-text hover:bg-bg-subtle"
                      }
                    `}
                    title={action.label}
                  >
                    {action.icon}
                    <span className="hidden sm:inline">{action.label}</span>
                  </motion.button>
                ))}

                {/* Custom actions */}
                {customActions?.map((action) => (
                  <motion.button
                    key={action.id}
                    onClick={() => action.onClick(Array.from(selectedIds))}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`
                      px-3 py-2 rounded-xl
                      flex items-center gap-2
                      text-sm font-medium
                      transition-colors duration-200
                      ${action.destructive
                        ? "text-error hover:bg-error/10"
                        : "text-text-secondary hover:text-text hover:bg-bg-subtle"
                      }
                    `}
                    title={action.label}
                  >
                    {action.icon}
                    <span className="hidden sm:inline">{action.label}</span>
                  </motion.button>
                ))}
              </div>
            )}

            {/* Undo button */}
            <AnimatePresence>
              {canUndo && !isProcessing && (
                <motion.div
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: "auto", opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <motion.button
                    onClick={handleUndo}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="
                      px-3 py-2 rounded-xl
                      flex items-center gap-2
                      text-sm font-medium
                      text-orange hover:bg-orange/10
                      transition-colors duration-200
                      whitespace-nowrap
                    "
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 7v6h6" />
                      <path d="M21 17a9 9 0 00-9-9 9 9 0 00-6 2.3L3 13" />
                    </svg>
                    <span className="hidden sm:inline">Annuler</span>
                    {/* Countdown timer */}
                    <UndoCountdown
                      startTime={undoStack[undoStack.length - 1]?.timestamp || Date.now()}
                      duration={5000}
                    />
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Close / Deselect button */}
            {!isProcessing && (
              <motion.button
                onClick={deselectAll}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className="
                  ml-2 p-2 rounded-xl
                  text-text-muted hover:text-text hover:bg-bg-subtle
                  transition-colors duration-200
                "
                title="Deselectionner tout (Echap)"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </motion.button>
            )}
          </motion.div>
        </motion.div>
      </AnimatePresence>

      {/* Confirmation modal */}
      <BatchConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={handleConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        destructive={confirmModal.destructive}
        itemCount={selectionCount}
      />

      {/* Status select dropdown */}
      <AnimatePresence>
        {statusSelectOpen && (
          <StatusSelectModal
            onClose={() => setStatusSelectOpen(false)}
            onSelect={(status) => {
              setStatusSelectOpen(false);
              executeAction("change_status", { status });
            }}
          />
        )}
      </AnimatePresence>

      {/* Project select dropdown */}
      <AnimatePresence>
        {projectSelectOpen && (
          <ProjectSelectModal
            onClose={() => setProjectSelectOpen(false)}
            onSelect={(projectId) => {
              setProjectSelectOpen(false);
              executeAction("move", { projectId });
            }}
          />
        )}
      </AnimatePresence>

      {/* Client select dropdown */}
      <AnimatePresence>
        {clientSelectOpen && (
          <ClientSelectModal
            onClose={() => setClientSelectOpen(false)}
            onSelect={(clientId) => {
              setClientSelectOpen(false);
              executeAction("change_client", { clientId });
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

// Undo countdown component
function UndoCountdown({ startTime, duration }: { startTime: number; duration: number }) {
  const [remaining, setRemaining] = useState(duration);

  useEffect(() => {
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const newRemaining = Math.max(0, duration - elapsed);
      setRemaining(newRemaining);
    }, 100);

    return () => clearInterval(interval);
  }, [startTime, duration]);

  const seconds = Math.ceil(remaining / 1000);

  return (
    <span className="text-xs opacity-70">
      {seconds}s
    </span>
  );
}

// Status selection modal
function StatusSelectModal({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (status: string) => void;
}) {
  const statuses = [
    { id: "draft", label: "Brouillon", color: "bg-gray-500" },
    { id: "review", label: "En review", color: "bg-warning" },
    { id: "approved", label: "Approuve", color: "bg-success" },
    { id: "rejected", label: "Rejete", color: "bg-error" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-bg-card border border-border rounded-2xl p-4 min-w-[200px]"
        onClick={e => e.stopPropagation()}
      >
        <h3 className="text-sm font-medium text-text mb-3">Changer le statut</h3>
        <div className="space-y-1">
          {statuses.map(status => (
            <button
              key={status.id}
              onClick={() => onSelect(status.id)}
              className="w-full px-3 py-2 rounded-lg flex items-center gap-2 text-left hover:bg-bg-subtle transition-colors"
            >
              <div className={`w-2 h-2 rounded-full ${status.color}`} />
              <span className="text-sm text-text">{status.label}</span>
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

// Project selection modal (placeholder - would fetch projects)
function ProjectSelectModal({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (projectId: string) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-bg-card border border-border rounded-2xl p-4 min-w-[300px] max-h-[400px] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <h3 className="text-sm font-medium text-text mb-3">Deplacer vers un projet</h3>
        <p className="text-sm text-text-muted">
          Cette fonctionnalite chargera la liste des projets disponibles.
        </p>
        <div className="mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm text-text-muted hover:text-text hover:bg-bg-subtle transition-colors"
          >
            Annuler
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// Client selection modal (placeholder - would fetch clients)
function ClientSelectModal({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (clientId: string) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-bg-card border border-border rounded-2xl p-4 min-w-[300px] max-h-[400px] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <h3 className="text-sm font-medium text-text mb-3">Changer le client</h3>
        <p className="text-sm text-text-muted">
          Cette fonctionnalite chargera la liste des clients disponibles.
        </p>
        <div className="mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm text-text-muted hover:text-text hover:bg-bg-subtle transition-colors"
          >
            Annuler
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
