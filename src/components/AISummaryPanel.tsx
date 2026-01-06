"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAISummary, useAICategorize } from "@/hooks/useAI";
import type { AISummary, AIProjectSummary, AnnotationCategory } from "@/lib/ai";

interface AISummaryPanelProps {
  fileId?: string;
  projectId?: string;
  fileName?: string;
  projectName?: string;
  onClose?: () => void;
  isOpen?: boolean;
}

export function AISummaryPanel({
  fileId,
  projectId,
  fileName,
  projectName,
  onClose,
  isOpen = false,
}: AISummaryPanelProps) {
  const [activeTab, setActiveTab] = useState<"summary" | "categories" | "actions">("summary");
  const { summary, isLoading, error, streamedContent, summarizeFile, summarizeProject, reset } =
    useAISummary();
  const { categorizations, isLoading: categorizingLoading, categorizeFile, getCategoryColor, getCategoryLabel } =
    useAICategorize();

  // Fetch summary when panel opens
  useEffect(() => {
    if (isOpen) {
      if (fileId) {
        summarizeFile(fileId);
      } else if (projectId) {
        summarizeProject(projectId);
      }
    } else {
      reset();
    }
  }, [isOpen, fileId, projectId, summarizeFile, summarizeProject, reset]);

  // Auto-categorize when viewing file
  useEffect(() => {
    if (isOpen && fileId && activeTab === "categories") {
      categorizeFile(fileId);
    }
  }, [isOpen, fileId, activeTab, categorizeFile]);

  const isFileSummary = (s: AISummary | AIProjectSummary | null): s is AISummary => {
    return s !== null && "resolvedCount" in s;
  };

  const isProjectSummary = (s: AISummary | AIProjectSummary | null): s is AIProjectSummary => {
    return s !== null && "filesSummaries" in s;
  };

  const getSatisfactionColor = (score: number) => {
    if (score >= 75) return "text-green-400";
    if (score >= 50) return "text-yellow-400";
    return "text-red-400";
  };

  const getSatisfactionEmoji = (score: number) => {
    if (score >= 75) return "Excellent";
    if (score >= 50) return "Correct";
    return "A ameliorer";
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-[100] backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-charcoal border-l border-white/10 z-[110] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange to-orange/60 flex items-center justify-center">
                  <svg
                    className="w-5 h-5 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                    />
                  </svg>
                </div>
                <div>
                  <h2 className="font-semibold text-white">Resume IA</h2>
                  <p className="text-sm text-white/60">
                    {fileName || projectName || "Analyse en cours..."}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-white/5 transition-colors"
              >
                <svg
                  className="w-5 h-5 text-white/60"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-white/10">
              {["summary", "categories", "actions"].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab as typeof activeTab)}
                  className={`flex-1 py-3 text-sm font-medium transition-colors ${
                    activeTab === tab
                      ? "text-orange border-b-2 border-orange"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  {tab === "summary" && "Resume"}
                  {tab === "categories" && "Categories"}
                  {tab === "actions" && "Actions"}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4">
              {/* Loading State */}
              {isLoading && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 border-2 border-orange/30 border-t-orange rounded-full animate-spin" />
                    <span className="text-white/60">Analyse en cours...</span>
                  </div>
                  {streamedContent && (
                    <div className="bg-white/5 rounded-lg p-4">
                      <p className="text-white/80 text-sm whitespace-pre-wrap">{streamedContent}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Error State */}
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                  <p className="text-red-400 text-sm">{error}</p>
                  <button
                    onClick={() => {
                      if (fileId) summarizeFile(fileId);
                      else if (projectId) summarizeProject(projectId);
                    }}
                    className="mt-2 text-sm text-orange hover:text-orange/80 transition-colors"
                  >
                    Reessayer
                  </button>
                </div>
              )}

              {/* Summary Tab */}
              {!isLoading && !error && activeTab === "summary" && summary && (
                <div className="space-y-6">
                  {/* Overview */}
                  <div className="bg-white/5 rounded-lg p-4">
                    <h3 className="text-sm font-medium text-white/60 mb-2">Vue d'ensemble</h3>
                    <p className="text-white">{summary.overview}</p>
                  </div>

                  {/* Satisfaction Score */}
                  <div className="bg-white/5 rounded-lg p-4">
                    <h3 className="text-sm font-medium text-white/60 mb-3">
                      Score de satisfaction
                    </h3>
                    <div className="flex items-center gap-4">
                      <div className="relative w-16 h-16">
                        <svg className="w-full h-full -rotate-90">
                          <circle
                            cx="32"
                            cy="32"
                            r="28"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="4"
                            className="text-white/10"
                          />
                          <circle
                            cx="32"
                            cy="32"
                            r="28"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="4"
                            strokeDasharray={`${(summary.satisfactionScore / 100) * 176} 176`}
                            className={getSatisfactionColor(summary.satisfactionScore)}
                          />
                        </svg>
                        <span
                          className={`absolute inset-0 flex items-center justify-center font-bold ${getSatisfactionColor(
                            summary.satisfactionScore
                          )}`}
                        >
                          {summary.satisfactionScore}
                        </span>
                      </div>
                      <div>
                        <p className={`font-medium ${getSatisfactionColor(summary.satisfactionScore)}`}>
                          {getSatisfactionEmoji(summary.satisfactionScore)}
                        </p>
                        {isFileSummary(summary) && (
                          <p className="text-sm text-white/60">
                            {summary.pendingCount} en attente / {summary.resolvedCount} resolues
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Categories for File Summary */}
                  {isFileSummary(summary) && (
                    <div className="space-y-3">
                      {Object.entries(summary.categories).map(([category, items]) => {
                        if (!items || items.length === 0) return null;
                        return (
                          <div key={category} className="bg-white/5 rounded-lg p-4">
                            <h3 className="text-sm font-medium text-white/60 mb-2 flex items-center gap-2">
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  category === "urgent"
                                    ? "bg-red-400"
                                    : category === "design"
                                    ? "bg-purple-400"
                                    : category === "content"
                                    ? "bg-blue-400"
                                    : "bg-yellow-400"
                                }`}
                              />
                              {category === "design" && "Design"}
                              {category === "content" && "Contenu"}
                              {category === "technical" && "Technique"}
                              {category === "urgent" && "Urgent"}
                            </h3>
                            <ul className="space-y-1">
                              {items.map((item, i) => (
                                <li key={i} className="text-sm text-white/80 flex items-start gap-2">
                                  <span className="text-white/40 mt-0.5">-</span>
                                  {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Trends for Project Summary */}
                  {isProjectSummary(summary) && summary.trends.length > 0 && (
                    <div className="bg-white/5 rounded-lg p-4">
                      <h3 className="text-sm font-medium text-white/60 mb-2">Tendances</h3>
                      <ul className="space-y-2">
                        {summary.trends.map((trend, i) => (
                          <li key={i} className="text-sm text-white/80 flex items-start gap-2">
                            <svg
                              className="w-4 h-4 text-orange mt-0.5 flex-shrink-0"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                              />
                            </svg>
                            {trend}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Files Summaries for Project Summary */}
                  {isProjectSummary(summary) && summary.filesSummaries.length > 0 && (
                    <div className="bg-white/5 rounded-lg p-4">
                      <h3 className="text-sm font-medium text-white/60 mb-3">Par fichier</h3>
                      <div className="space-y-3">
                        {summary.filesSummaries.map((file) => (
                          <div
                            key={file.fileId}
                            className="bg-white/5 rounded-lg p-3"
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-medium text-white">
                                {file.fileName}
                              </span>
                              <span className="text-xs text-white/40">
                                {file.pendingCount} en attente
                              </span>
                            </div>
                            <p className="text-sm text-white/60">{file.summary}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Categories Tab */}
              {!isLoading && !error && activeTab === "categories" && (
                <div className="space-y-4">
                  {categorizingLoading ? (
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 border-2 border-orange/30 border-t-orange rounded-full animate-spin" />
                      <span className="text-white/60">Categorisation en cours...</span>
                    </div>
                  ) : categorizations.length > 0 ? (
                    categorizations.map((cat) => (
                      <div key={cat.annotationId} className="bg-white/5 rounded-lg p-4">
                        <div className="flex flex-wrap gap-2">
                          {cat.categories.map((category) => (
                            <span
                              key={category}
                              className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(
                                category
                              )}`}
                            >
                              {getCategoryLabel(category)}
                            </span>
                          ))}
                        </div>
                        {cat.reasoning && (
                          <p className="mt-2 text-sm text-white/60">{cat.reasoning}</p>
                        )}
                        <div className="mt-2 flex items-center gap-2">
                          <div className="h-1 flex-1 bg-white/10 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-orange rounded-full"
                              style={{ width: `${cat.confidence * 100}%` }}
                            />
                          </div>
                          <span className="text-xs text-white/40">
                            {Math.round(cat.confidence * 100)}% confiance
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-white/60 text-center py-8">
                      Aucune annotation a categoriser
                    </p>
                  )}
                </div>
              )}

              {/* Actions Tab */}
              {!isLoading && !error && activeTab === "actions" && summary && (
                <div className="space-y-4">
                  {/* Priority Actions for File Summary */}
                  {isFileSummary(summary) && summary.priorityActions.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-medium text-white/60">Actions prioritaires</h3>
                      {summary.priorityActions.map((action, i) => (
                        <div
                          key={i}
                          className="bg-white/5 rounded-lg p-3 flex items-start gap-3"
                        >
                          <span className="w-6 h-6 rounded-full bg-orange/20 text-orange flex items-center justify-center text-sm font-medium flex-shrink-0">
                            {i + 1}
                          </span>
                          <p className="text-sm text-white/80">{action}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Top Concerns for Project Summary */}
                  {isProjectSummary(summary) && summary.topConcerns.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-medium text-white/60">Points d'attention</h3>
                      {summary.topConcerns.map((concern, i) => (
                        <div
                          key={i}
                          className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 flex items-start gap-3"
                        >
                          <svg
                            className="w-5 h-5 text-red-400 flex-shrink-0"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                            />
                          </svg>
                          <p className="text-sm text-red-300">{concern}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Recommendations for Project Summary */}
                  {isProjectSummary(summary) && summary.recommendations.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-medium text-white/60">Recommandations</h3>
                      {summary.recommendations.map((rec, i) => (
                        <div
                          key={i}
                          className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 flex items-start gap-3"
                        >
                          <svg
                            className="w-5 h-5 text-green-400 flex-shrink-0"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          <p className="text-sm text-green-300">{rec}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Key Trends */}
                  {isFileSummary(summary) && summary.keyTrends && summary.keyTrends.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-medium text-white/60">Tendances cles</h3>
                      {summary.keyTrends.map((trend, i) => (
                        <div
                          key={i}
                          className="bg-white/5 rounded-lg p-3 flex items-start gap-3"
                        >
                          <svg
                            className="w-5 h-5 text-orange flex-shrink-0"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                            />
                          </svg>
                          <p className="text-sm text-white/80">{trend}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-white/10">
              <button
                onClick={() => {
                  if (fileId) summarizeFile(fileId);
                  else if (projectId) summarizeProject(projectId);
                }}
                disabled={isLoading}
                className="w-full py-2 px-4 bg-orange hover:bg-orange/90 disabled:bg-orange/50 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Analyse en cours...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                    Actualiser l'analyse
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// Trigger button component
export function AISummaryButton({
  onClick,
  size = "md",
}: {
  onClick: () => void;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClasses = {
    sm: "px-2 py-1 text-xs",
    md: "px-3 py-1.5 text-sm",
    lg: "px-4 py-2 text-base",
  };

  return (
    <button
      onClick={onClick}
      className={`${sizeClasses[size]} bg-gradient-to-r from-orange to-orange/80 hover:from-orange/90 hover:to-orange/70 text-white rounded-lg font-medium transition-all flex items-center gap-2 shadow-lg shadow-orange/20`}
    >
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
        />
      </svg>
      Resume IA
    </button>
  );
}
