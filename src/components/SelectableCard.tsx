"use client";

import { motion, AnimatePresence } from "framer-motion";
import { ReactNode, useCallback, MouseEvent } from "react";
import { useMultiSelectContext } from "./MultiSelectProvider";

interface SelectableCardProps {
  id: string;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  showCheckbox?: boolean;
}

export default function SelectableCard({
  id,
  children,
  className = "",
  onClick,
  disabled = false,
  showCheckbox = true,
}: SelectableCardProps) {
  const {
    isSelected,
    toggleItem,
    selectionCount,
  } = useMultiSelectContext();

  const selected = isSelected(id);
  const isInSelectionMode = selectionCount > 0;

  const handleClick = useCallback((e: MouseEvent<HTMLDivElement>) => {
    // If in selection mode or using modifier keys, toggle selection
    if (isInSelectionMode || e.shiftKey || e.metaKey || e.ctrlKey) {
      e.preventDefault();
      e.stopPropagation();
      toggleItem(id, e);
      return;
    }

    // Otherwise, call the normal onClick handler
    onClick?.();
  }, [isInSelectionMode, toggleItem, id, onClick]);

  const handleCheckboxClick = useCallback((e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    toggleItem(id, e);
  }, [toggleItem, id]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`
        relative group
        ${selected ? "ring-2 ring-orange ring-offset-2 ring-offset-bg" : ""}
        ${disabled ? "opacity-50 pointer-events-none" : ""}
        ${className}
      `}
      onClick={handleClick}
    >
      {/* Selection checkbox */}
      {showCheckbox && (
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{
              opacity: isInSelectionMode || selected ? 1 : 0,
              scale: isInSelectionMode || selected ? 1 : 0.5,
            }}
            className={`
              absolute top-3 left-3 z-20
              ${!isInSelectionMode && !selected ? "group-hover:opacity-100 group-hover:scale-100" : ""}
              transition-all duration-200
            `}
          >
            <motion.button
              onClick={handleCheckboxClick}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className={`
                w-6 h-6 rounded-lg
                flex items-center justify-center
                border-2 transition-all duration-200
                ${selected
                  ? "bg-orange border-orange text-black"
                  : "bg-bg-card/80 backdrop-blur-sm border-border-light hover:border-orange"
                }
              `}
            >
              <AnimatePresence mode="wait">
                {selected && (
                  <motion.svg
                    key="check"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 6L9 17l-5-5" />
                  </motion.svg>
                )}
              </AnimatePresence>
            </motion.button>
          </motion.div>
        </AnimatePresence>
      )}

      {/* Selected overlay */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-orange/5 rounded-2xl pointer-events-none z-10"
          />
        )}
      </AnimatePresence>

      {children}
    </motion.div>
  );
}

// Selection header component for "Select All" functionality
interface SelectionHeaderProps {
  className?: string;
}

export function SelectionHeader({ className = "" }: SelectionHeaderProps) {
  const {
    selectionCount,
    isAllSelected,
    isPartiallySelected,
    selectAll,
    deselectAll,
    context,
  } = useMultiSelectContext();

  const contextLabels = {
    files: { singular: "fichier", plural: "fichiers" },
    projects: { singular: "projet", plural: "projets" },
    annotations: { singular: "annotation", plural: "annotations" },
    clients: { singular: "client", plural: "clients" },
  };

  const labels = contextLabels[context];

  return (
    <div className={`flex items-center gap-4 ${className}`}>
      {/* Select All checkbox */}
      <motion.button
        onClick={isAllSelected ? deselectAll : selectAll}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={`
          w-6 h-6 rounded-lg
          flex items-center justify-center
          border-2 transition-all duration-200
          ${isAllSelected
            ? "bg-orange border-orange text-black"
            : isPartiallySelected
              ? "bg-orange/30 border-orange text-orange"
              : "bg-bg-card border-border-light hover:border-orange"
          }
        `}
      >
        <AnimatePresence mode="wait">
          {isAllSelected && (
            <motion.svg
              key="check"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
            >
              <path d="M20 6L9 17l-5-5" />
            </motion.svg>
          )}
          {isPartiallySelected && !isAllSelected && (
            <motion.div
              key="partial"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="w-3 h-0.5 bg-orange rounded-full"
            />
          )}
        </AnimatePresence>
      </motion.button>

      {/* Selection count */}
      <AnimatePresence mode="wait">
        {selectionCount > 0 ? (
          <motion.div
            key="count"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            className="flex items-center gap-2"
          >
            <span className="text-sm font-medium text-orange">
              {selectionCount} {selectionCount === 1 ? labels.singular : labels.plural} selectionne{selectionCount > 1 ? "s" : ""}
            </span>
            <button
              onClick={deselectAll}
              className="text-xs text-text-muted hover:text-text transition-colors"
            >
              Deselectionner
            </button>
          </motion.div>
        ) : (
          <motion.span
            key="select-all"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            className="text-sm text-text-muted"
          >
            Tout selectionner
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
