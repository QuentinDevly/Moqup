"use client";

import { useState, useCallback, useEffect, useRef } from "react";

export type SelectionContext = "files" | "projects" | "annotations" | "clients";

interface UseMultiSelectOptions<T extends { id: string }> {
  items: T[];
  context: SelectionContext;
  onSelectionChange?: (selectedIds: string[]) => void;
}

interface UseMultiSelectReturn<T extends { id: string }> {
  // Selection state
  selectedIds: Set<string>;
  selectedItems: T[];
  selectionCount: number;
  isAllSelected: boolean;
  isPartiallySelected: boolean;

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

  // Context
  context: SelectionContext;
}

export function useMultiSelect<T extends { id: string }>({
  items,
  context,
  onSelectionChange,
}: UseMultiSelectOptions<T>): UseMultiSelectReturn<T> {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [lastSelectedId, setLastSelectedId] = useState<string | null>(null);
  const itemsRef = useRef(items);

  // Update items ref when items change
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Clean up selected items that are no longer in the list
  useEffect(() => {
    const itemIds = new Set(items.map(item => item.id));
    setSelectedIds(prev => {
      const newSelection = new Set<string>();
      prev.forEach(id => {
        if (itemIds.has(id)) {
          newSelection.add(id);
        }
      });
      if (newSelection.size !== prev.size) {
        return newSelection;
      }
      return prev;
    });
  }, [items]);

  // Call onSelectionChange when selection changes
  useEffect(() => {
    onSelectionChange?.(Array.from(selectedIds));
  }, [selectedIds, onSelectionChange]);

  const selectItem = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    setLastSelectedId(id);
  }, []);

  const deselectItem = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const toggleItem = useCallback((id: string, event?: MouseEvent | React.MouseEvent) => {
    const isShiftClick = event?.shiftKey;
    const isMetaOrCtrlClick = event?.metaKey || event?.ctrlKey;

    if (isShiftClick && lastSelectedId) {
      // Shift+click: select range
      const currentItems = itemsRef.current;
      const startIndex = currentItems.findIndex(item => item.id === lastSelectedId);
      const endIndex = currentItems.findIndex(item => item.id === id);

      if (startIndex !== -1 && endIndex !== -1) {
        const [start, end] = startIndex < endIndex
          ? [startIndex, endIndex]
          : [endIndex, startIndex];

        setSelectedIds(prev => {
          const next = new Set(prev);
          for (let i = start; i <= end; i++) {
            next.add(currentItems[i].id);
          }
          return next;
        });
      }
    } else if (isMetaOrCtrlClick) {
      // Cmd/Ctrl+click: toggle individual
      setSelectedIds(prev => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        return next;
      });
      setLastSelectedId(id);
    } else {
      // Regular click: toggle individual
      setSelectedIds(prev => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        return next;
      });
      setLastSelectedId(id);
    }
  }, [lastSelectedId]);

  const selectAll = useCallback(() => {
    setSelectedIds(new Set(items.map(item => item.id)));
  }, [items]);

  const deselectAll = useCallback(() => {
    setSelectedIds(new Set());
    setLastSelectedId(null);
  }, []);

  const selectRange = useCallback((startId: string, endId: string) => {
    const startIndex = items.findIndex(item => item.id === startId);
    const endIndex = items.findIndex(item => item.id === endId);

    if (startIndex === -1 || endIndex === -1) return;

    const [start, end] = startIndex < endIndex
      ? [startIndex, endIndex]
      : [endIndex, startIndex];

    setSelectedIds(prev => {
      const next = new Set(prev);
      for (let i = start; i <= end; i++) {
        next.add(items[i].id);
      }
      return next;
    });
  }, [items]);

  const isSelected = useCallback((id: string) => {
    return selectedIds.has(id);
  }, [selectedIds]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Only handle if not in an input/textarea
      const target = event.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) {
        return;
      }

      // Cmd/Ctrl+A: Select all
      if ((event.metaKey || event.ctrlKey) && event.key === "a") {
        event.preventDefault();
        selectAll();
        return;
      }

      // Escape: Deselect all
      if (event.key === "Escape" && selectedIds.size > 0) {
        event.preventDefault();
        deselectAll();
        return;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectAll, deselectAll, selectedIds.size]);

  const selectedItems = items.filter(item => selectedIds.has(item.id));
  const isAllSelected = items.length > 0 && selectedIds.size === items.length;
  const isPartiallySelected = selectedIds.size > 0 && selectedIds.size < items.length;

  return {
    selectedIds,
    selectedItems,
    selectionCount: selectedIds.size,
    isAllSelected,
    isPartiallySelected,
    selectItem,
    deselectItem,
    toggleItem,
    selectAll,
    deselectAll,
    selectRange,
    isSelected,
    lastSelectedId,
    setLastSelectedId,
    context,
  };
}

export default useMultiSelect;
