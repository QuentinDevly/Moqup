"use client";

import {
  createContext,
  useContext,
  ReactNode,
  useState,
  useCallback,
  useRef,
  useEffect,
} from "react";
import { useMultiSelect, SelectionContext } from "@/hooks/useMultiSelect";

// Types for batch actions
export type BatchAction =
  | "approve"
  | "reject"
  | "change_status"
  | "move"
  | "download"
  | "delete"
  | "export"
  | "archive"
  | "change_client"
  | "duplicate"
  | "mark_resolved"
  | "mark_unresolved"
  | "merge"
  | "export_contacts";

export interface BatchActionConfig {
  id: BatchAction;
  label: string;
  icon: ReactNode;
  destructive?: boolean;
  requiresConfirmation?: boolean;
  contexts: SelectionContext[];
}

export interface UndoAction {
  id: string;
  action: BatchAction;
  itemIds: string[];
  context: SelectionContext;
  timestamp: number;
  revertData?: Record<string, unknown>;
}

interface MultiSelectContextValue<T extends { id: string }> {
  // Selection state
  selectedIds: Set<string>;
  selectedItems: T[];
  selectionCount: number;
  isAllSelected: boolean;
  isPartiallySelected: boolean;
  context: SelectionContext;

  // Selection actions
  selectItem: (id: string) => void;
  deselectItem: (id: string) => void;
  toggleItem: (id: string, event?: MouseEvent | React.MouseEvent) => void;
  selectAll: () => void;
  deselectAll: () => void;
  selectRange: (startId: string, endId: string) => void;
  isSelected: (id: string) => boolean;

  // Shift+click support
  lastSelectedId: string | null;
  setLastSelectedId: (id: string | null) => void;

  // Batch action state
  isProcessing: boolean;
  progress: number;
  progressMessage: string;

  // Batch action methods
  executeBatchAction: (
    action: BatchAction,
    options?: Record<string, unknown>
  ) => Promise<{ success: boolean; affectedCount: number; error?: string }>;
  cancelBatchAction: () => void;

  // Undo support
  undoStack: UndoAction[];
  canUndo: boolean;
  undo: () => Promise<void>;
  clearUndoStack: () => void;

  // Items setter (for updating the list)
  setItems: (items: T[]) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const MultiSelectContext = createContext<MultiSelectContextValue<any> | null>(null);

export function useMultiSelectContext<T extends { id: string }>() {
  const context = useContext(MultiSelectContext);
  if (!context) {
    throw new Error("useMultiSelectContext must be used within a MultiSelectProvider");
  }
  return context as MultiSelectContextValue<T>;
}

interface MultiSelectProviderProps<T extends { id: string }> {
  children: ReactNode;
  items: T[];
  context: SelectionContext;
  onBatchAction?: (
    action: BatchAction,
    itemIds: string[],
    options?: Record<string, unknown>
  ) => Promise<{ success: boolean; affectedCount: number; error?: string; revertData?: Record<string, unknown> }>;
  undoTimeout?: number;
}

export function MultiSelectProvider<T extends { id: string }>({
  children,
  items: initialItems,
  context,
  onBatchAction,
  undoTimeout = 5000,
}: MultiSelectProviderProps<T>) {
  const [items, setItems] = useState<T[]>(initialItems);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState("");
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);
  const cancelRef = useRef(false);

  // Update items when initialItems change
  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  const multiSelect = useMultiSelect({
    items,
    context,
  });

  // Clear old undo actions
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setUndoStack(prev => prev.filter(action => now - action.timestamp < undoTimeout));
    }, 1000);

    return () => clearInterval(interval);
  }, [undoTimeout]);

  const executeBatchAction = useCallback(
    async (
      action: BatchAction,
      options?: Record<string, unknown>
    ): Promise<{ success: boolean; affectedCount: number; error?: string }> => {
      if (!onBatchAction) {
        return { success: false, affectedCount: 0, error: "No batch action handler configured" };
      }

      const itemIds = Array.from(multiSelect.selectedIds);
      if (itemIds.length === 0) {
        return { success: false, affectedCount: 0, error: "No items selected" };
      }

      setIsProcessing(true);
      setProgress(0);
      setProgressMessage(`Processing ${itemIds.length} items...`);
      cancelRef.current = false;

      try {
        // Simulate progress for better UX
        const progressInterval = setInterval(() => {
          if (cancelRef.current) {
            clearInterval(progressInterval);
            return;
          }
          setProgress(prev => Math.min(prev + 10, 90));
        }, 200);

        const result = await onBatchAction(action, itemIds, options);

        clearInterval(progressInterval);

        if (cancelRef.current) {
          return { success: false, affectedCount: 0, error: "Action cancelled" };
        }

        setProgress(100);
        setProgressMessage(
          result.success
            ? `Successfully processed ${result.affectedCount} items`
            : result.error || "Action failed"
        );

        // Add to undo stack if successful and action is undoable
        if (result.success && isUndoableAction(action)) {
          const undoAction: UndoAction = {
            id: `undo-${Date.now()}`,
            action,
            itemIds,
            context,
            timestamp: Date.now(),
            revertData: result.revertData,
          };
          setUndoStack(prev => [...prev, undoAction]);
        }

        // Clear selection after successful action
        if (result.success) {
          multiSelect.deselectAll();
        }

        return result;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        setProgressMessage(`Error: ${errorMessage}`);
        return { success: false, affectedCount: 0, error: errorMessage };
      } finally {
        setTimeout(() => {
          setIsProcessing(false);
          setProgress(0);
          setProgressMessage("");
        }, 1500);
      }
    },
    [onBatchAction, multiSelect, context]
  );

  const cancelBatchAction = useCallback(() => {
    cancelRef.current = true;
    setIsProcessing(false);
    setProgress(0);
    setProgressMessage("Action cancelled");
  }, []);

  const undo = useCallback(async () => {
    const lastAction = undoStack[undoStack.length - 1];
    if (!lastAction || !onBatchAction) return;

    // Remove from undo stack
    setUndoStack(prev => prev.slice(0, -1));

    // Execute undo
    await onBatchAction(
      getUndoAction(lastAction.action),
      lastAction.itemIds,
      { revertData: lastAction.revertData }
    );
  }, [undoStack, onBatchAction]);

  const clearUndoStack = useCallback(() => {
    setUndoStack([]);
  }, []);

  const value: MultiSelectContextValue<T> = {
    ...multiSelect,
    isProcessing,
    progress,
    progressMessage,
    executeBatchAction,
    cancelBatchAction,
    undoStack,
    canUndo: undoStack.length > 0,
    undo,
    clearUndoStack,
    setItems,
  };

  return (
    <MultiSelectContext.Provider value={value}>
      {children}
    </MultiSelectContext.Provider>
  );
}

// Helper to determine if an action can be undone
function isUndoableAction(action: BatchAction): boolean {
  const undoableActions: BatchAction[] = [
    "approve",
    "reject",
    "change_status",
    "archive",
    "mark_resolved",
    "mark_unresolved",
  ];
  return undoableActions.includes(action);
}

// Helper to get the undo action for a given action
function getUndoAction(action: BatchAction): BatchAction {
  const undoMap: Partial<Record<BatchAction, BatchAction>> = {
    approve: "change_status",
    reject: "change_status",
    archive: "change_status",
    mark_resolved: "mark_unresolved",
    mark_unresolved: "mark_resolved",
  };
  return undoMap[action] || action;
}

// Predefined batch actions configuration
export const batchActionsConfig: BatchActionConfig[] = [
  {
    id: "approve",
    label: "Approuver",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M20 6L9 17l-5-5" />
      </svg>
    ),
    contexts: ["files"],
  },
  {
    id: "reject",
    label: "Rejeter",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M18 6L6 18M6 6l12 12" />
      </svg>
    ),
    contexts: ["files"],
  },
  {
    id: "change_status",
    label: "Changer le statut",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </svg>
    ),
    contexts: ["files", "projects"],
  },
  {
    id: "move",
    label: "Deplacer",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M5 12h14M12 5l7 7-7 7" />
      </svg>
    ),
    contexts: ["files"],
  },
  {
    id: "download",
    label: "Telecharger (ZIP)",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
      </svg>
    ),
    contexts: ["files"],
  },
  {
    id: "export",
    label: "Exporter annotations",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
        <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" />
      </svg>
    ),
    contexts: ["files", "projects", "annotations"],
  },
  {
    id: "archive",
    label: "Archiver",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="2" y="4" width="20" height="5" rx="1" />
        <path d="M4 9v9a2 2 0 002 2h12a2 2 0 002-2V9M10 13h4" />
      </svg>
    ),
    contexts: ["projects"],
  },
  {
    id: "change_client",
    label: "Changer le client",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
    contexts: ["projects"],
  },
  {
    id: "duplicate",
    label: "Dupliquer",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="9" y="9" width="13" height="13" rx="2" />
        <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
      </svg>
    ),
    contexts: ["projects"],
  },
  {
    id: "mark_resolved",
    label: "Marquer comme resolues",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
    contexts: ["annotations"],
  },
  {
    id: "mark_unresolved",
    label: "Marquer comme non resolues",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
    ),
    contexts: ["annotations"],
  },
  {
    id: "merge",
    label: "Fusionner",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M8 6l4-4 4 4M12 2v10.3a4 4 0 01-1.172 2.828L4 22M12 12.3a4 4 0 001.172 2.828L20 22" />
      </svg>
    ),
    contexts: ["clients"],
  },
  {
    id: "export_contacts",
    label: "Exporter les contacts",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
        <path d="M22 6l-10 7L2 6" />
      </svg>
    ),
    contexts: ["clients"],
  },
  {
    id: "delete",
    label: "Supprimer",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
      </svg>
    ),
    destructive: true,
    requiresConfirmation: true,
    contexts: ["files", "projects", "annotations", "clients"],
  },
];

export default MultiSelectProvider;
