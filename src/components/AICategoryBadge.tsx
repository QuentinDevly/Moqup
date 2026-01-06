"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAICategorize } from "@/hooks/useAI";
import type { AnnotationCategory } from "@/lib/ai";

// Category badge component
interface AICategoryBadgeProps {
  category: AnnotationCategory;
  size?: "sm" | "md";
  removable?: boolean;
  onRemove?: () => void;
}

export function AICategoryBadge({
  category,
  size = "sm",
  removable = false,
  onRemove,
}: AICategoryBadgeProps) {
  const { getCategoryColor, getCategoryLabel } = useAICategorize();

  const sizeClasses = {
    sm: "px-1.5 py-0.5 text-xs",
    md: "px-2 py-1 text-sm",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded ${sizeClasses[size]} ${getCategoryColor(
        category
      )}`}
    >
      {getCategoryLabel(category)}
      {removable && onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="hover:text-white transition-colors"
        >
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </span>
  );
}

// Category filter component
interface AICategoryFilterProps {
  selectedCategories: AnnotationCategory[];
  onChange: (categories: AnnotationCategory[]) => void;
  availableCategories?: AnnotationCategory[];
}

export function AICategoryFilter({
  selectedCategories,
  onChange,
  availableCategories = ["design", "content", "technical", "urgent", "bug", "feature", "typo"],
}: AICategoryFilterProps) {
  const { getCategoryColor, getCategoryLabel } = useAICategorize();

  const toggleCategory = useCallback(
    (category: AnnotationCategory) => {
      if (selectedCategories.includes(category)) {
        onChange(selectedCategories.filter((c) => c !== category));
      } else {
        onChange([...selectedCategories, category]);
      }
    },
    [selectedCategories, onChange]
  );

  const clearAll = useCallback(() => {
    onChange([]);
  }, [onChange]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-white/60">Filtrer par categorie</span>
        {selectedCategories.length > 0 && (
          <button
            onClick={clearAll}
            className="text-xs text-orange hover:text-orange/80 transition-colors"
          >
            Effacer
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {availableCategories.map((category) => {
          const isSelected = selectedCategories.includes(category);
          return (
            <button
              key={category}
              onClick={() => toggleCategory(category)}
              className={`px-2 py-1 text-xs rounded-lg border transition-colors ${
                isSelected
                  ? `${getCategoryColor(category)} border-current`
                  : "text-white/40 border-white/10 hover:border-white/20 hover:text-white/60"
              }`}
            >
              {getCategoryLabel(category)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Auto-categorize button for an annotation
interface AutoCategorizeButtonProps {
  annotationId: string;
  onCategorized?: (categories: AnnotationCategory[]) => void;
  existingCategories?: AnnotationCategory[];
}

export function AutoCategorizeButton({
  annotationId,
  onCategorized,
  existingCategories = [],
}: AutoCategorizeButtonProps) {
  const [showCategories, setShowCategories] = useState(false);
  const { categorizeAnnotation, isLoading, getCategoryColor, getCategoryLabel } = useAICategorize();
  const [categories, setCategories] = useState<AnnotationCategory[]>(existingCategories);

  const handleCategorize = useCallback(async () => {
    const result = await categorizeAnnotation(annotationId);
    if (result) {
      setCategories(result.categories);
      setShowCategories(true);
      onCategorized?.(result.categories);
    }
  }, [annotationId, categorizeAnnotation, onCategorized]);

  if (categories.length > 0 || showCategories) {
    return (
      <div className="flex flex-wrap gap-1">
        {categories.map((category) => (
          <AICategoryBadge key={category} category={category} size="sm" />
        ))}
        <button
          onClick={handleCategorize}
          disabled={isLoading}
          className="text-xs text-white/30 hover:text-white/50 transition-colors ml-1"
          title="Recategoriser"
        >
          {isLoading ? (
            <div className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          )}
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleCategorize}
      disabled={isLoading}
      className="flex items-center gap-1 text-xs text-white/40 hover:text-orange transition-colors"
    >
      {isLoading ? (
        <div className="w-3 h-3 border border-orange/30 border-t-orange rounded-full animate-spin" />
      ) : (
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z"
          />
        </svg>
      )}
      Auto-tag
    </button>
  );
}

// Bulk categorize button
interface BulkCategorizeButtonProps {
  fileId: string;
  onComplete?: () => void;
}

export function BulkCategorizeButton({ fileId, onComplete }: BulkCategorizeButtonProps) {
  const { categorizeFile, isLoading, categorizations } = useAICategorize();
  const [isDone, setIsDone] = useState(false);

  const handleCategorize = useCallback(async () => {
    await categorizeFile(fileId);
    setIsDone(true);
    onComplete?.();
  }, [fileId, categorizeFile, onComplete]);

  return (
    <button
      onClick={handleCategorize}
      disabled={isLoading || isDone}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
        isDone
          ? "bg-green-500/20 text-green-400"
          : "bg-orange/20 hover:bg-orange/30 text-orange"
      }`}
    >
      {isLoading ? (
        <>
          <div className="w-4 h-4 border-2 border-orange/30 border-t-orange rounded-full animate-spin" />
          Categorisation...
        </>
      ) : isDone ? (
        <>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          {categorizations.length} annotations categorisees
        </>
      ) : (
        <>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z"
            />
          </svg>
          Categoriser tout
        </>
      )}
    </button>
  );
}

// Category stats component
interface CategoryStatsProps {
  stats: Record<AnnotationCategory, number>;
}

export function CategoryStats({ stats }: CategoryStatsProps) {
  const { getCategoryColor, getCategoryLabel } = useAICategorize();
  const total = Object.values(stats).reduce((sum, count) => sum + count, 0);

  if (total === 0) {
    return (
      <p className="text-sm text-white/40 text-center py-4">
        Aucune annotation categorisee
      </p>
    );
  }

  const sortedCategories = (Object.entries(stats) as [AnnotationCategory, number][])
    .filter(([, count]) => count > 0)
    .sort(([, a], [, b]) => b - a);

  return (
    <div className="space-y-3">
      {sortedCategories.map(([category, count]) => {
        const percentage = Math.round((count / total) * 100);
        return (
          <div key={category} className="space-y-1">
            <div className="flex items-center justify-between">
              <span className={`text-sm ${getCategoryColor(category).split(" ")[1]}`}>
                {getCategoryLabel(category)}
              </span>
              <span className="text-sm text-white/60">
                {count} ({percentage}%)
              </span>
            </div>
            <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${percentage}%` }}
                transition={{ delay: 0.1, duration: 0.5 }}
                className={`h-full rounded-full ${getCategoryColor(category).split(" ")[0]}`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
