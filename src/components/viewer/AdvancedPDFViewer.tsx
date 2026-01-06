"use client";

import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import type { AnnotationWithReplies } from "@/types/database";
import type { ZoomState } from "./types";
import { clampZoom, ZOOM_PRESETS } from "./types";

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface AdvancedPDFViewerProps {
  file: {
    id: string;
    url: string;
    title: string;
    pageCount?: number | null;
  };
  annotations: AnnotationWithReplies[];
  isOwner: boolean;
  authorName?: string;
  onAnnotationClick?: (annotation: AnnotationWithReplies) => void;
  highlightedAnnotationId?: string | null;
  // Advanced props
  zoom: ZoomState;
  onZoomChange: (zoom: Partial<ZoomState>) => void;
  isFullscreen?: boolean;
}

type ZoomMode = "fit-width" | "fit-page" | "custom";

export default function AdvancedPDFViewer({
  file,
  annotations,
  isOwner,
  authorName = "Client",
  onAnnotationClick,
  highlightedAnnotationId,
  zoom,
  onZoomChange,
  isFullscreen = false,
}: AdvancedPDFViewerProps) {
  const [numPages, setNumPages] = useState<number>(file.pageCount || 0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoomMode, setZoomMode] = useState<ZoomMode>("fit-width");
  const [showForm, setShowForm] = useState(false);
  const [clickPosition, setClickPosition] = useState({ x: 0, y: 0 });
  const [comment, setComment] = useState("");
  const [hoveredAnnotation, setHoveredAnnotation] = useState<string | null>(null);
  const [showThumbnails, setShowThumbnails] = useState(true);
  const [pageInputValue, setPageInputValue] = useState("1");
  const [containerWidth, setContainerWidth] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  const [pdfLoading, setPdfLoading] = useState(true);
  const [thumbnailPages, setThumbnailPages] = useState<number[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const thumbnailsRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const supabase = createClient();

  // Annotations for the current page
  const currentPageAnnotations = useMemo(() => {
    return annotations.filter((a) => a.page_number === currentPage);
  }, [annotations, currentPage]);

  // Count annotations per page
  const annotationCountByPage = useMemo(() => {
    const counts: Record<number, number> = {};
    annotations.forEach((a) => {
      if (a.page_number) {
        counts[a.page_number] = (counts[a.page_number] || 0) + 1;
      }
    });
    return counts;
  }, [annotations]);

  // Generate thumbnail pages to render (virtualized)
  useEffect(() => {
    const visibleCount = 10;
    const start = Math.max(1, currentPage - Math.floor(visibleCount / 2));
    const end = Math.min(numPages, start + visibleCount - 1);
    const pages = [];
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    setThumbnailPages(pages);
  }, [currentPage, numPages]);

  // Measure container size
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setContainerWidth(rect.width);
        setContainerHeight(rect.height);
      }
    };

    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, [showThumbnails, isFullscreen]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showForm) {
        if (e.key === "Escape") {
          setShowForm(false);
        }
        return;
      }

      // Skip if typing in input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      switch (e.key) {
        case "ArrowLeft":
        case "ArrowUp":
        case "PageUp":
          e.preventDefault();
          if (currentPage > 1) setCurrentPage((p) => p - 1);
          break;
        case "ArrowRight":
        case "ArrowDown":
        case "PageDown":
          e.preventDefault();
          if (currentPage < numPages) setCurrentPage((p) => p + 1);
          break;
        case "Home":
          e.preventDefault();
          setCurrentPage(1);
          break;
        case "End":
          e.preventDefault();
          setCurrentPage(numPages);
          break;
        case "+":
        case "=":
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            handleZoomIn();
          }
          break;
        case "-":
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            handleZoomOut();
          }
          break;
        case "t":
          if (!e.ctrlKey && !e.metaKey) {
            setShowThumbnails((prev) => !prev);
          }
          break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [currentPage, numPages, showForm]);

  // Update page input when currentPage changes
  useEffect(() => {
    setPageInputValue(String(currentPage));
  }, [currentPage]);

  // Scroll thumbnail into view
  useEffect(() => {
    if (showThumbnails && thumbnailsRef.current) {
      const thumbnailEl = thumbnailsRef.current.querySelector(
        `[data-page="${currentPage}"]`
      );
      if (thumbnailEl) {
        thumbnailEl.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      }
    }
  }, [currentPage, showThumbnails]);

  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setPdfLoading(false);
  };

  const onDocumentLoadError = (error: Error) => {
    console.error("Error loading PDF:", error);
    setPdfLoading(false);
  };

  const handlePageClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!pageRef.current) return;
      if ((e.target as HTMLElement).closest(".annotation-marker")) return;

      const rect = pageRef.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;

      setClickPosition({ x, y });
      setShowForm(true);
      setComment("");
    },
    []
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const response = await fetch("/api/annotations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        file_id: file.id,
        author_name: user ? "Vous" : authorName,
        x_percent: clickPosition.x,
        y_percent: clickPosition.y,
        page_number: currentPage,
        comment: comment.trim(),
      }),
    });

    if (response.ok) {
      setShowForm(false);
      setComment("");
      router.refresh();
    }
  };

  const handleAnnotationClick = (
    e: React.MouseEvent,
    annotation: AnnotationWithReplies
  ) => {
    e.stopPropagation();
    onAnnotationClick?.(annotation);
  };

  const handleZoomIn = () => {
    setZoomMode("custom");
    const currentIndex = ZOOM_PRESETS.findIndex((p) => p >= zoom.scale * 100);
    const nextIndex = Math.min(currentIndex + 1, ZOOM_PRESETS.length - 1);
    const newScale =
      ZOOM_PRESETS[nextIndex === -1 ? ZOOM_PRESETS.length - 1 : nextIndex] / 100;
    onZoomChange({ scale: clampZoom(newScale, zoom.minScale, zoom.maxScale), mode: "custom" });
  };

  const handleZoomOut = () => {
    setZoomMode("custom");
    const currentIndex = ZOOM_PRESETS.findIndex((p) => p >= zoom.scale * 100);
    const prevIndex = Math.max(
      (currentIndex === -1 ? ZOOM_PRESETS.length : currentIndex) - 1,
      0
    );
    const newScale = ZOOM_PRESETS[prevIndex] / 100;
    onZoomChange({ scale: clampZoom(newScale, zoom.minScale, zoom.maxScale), mode: "custom" });
  };

  const handleZoomFitWidth = () => {
    setZoomMode("fit-width");
    onZoomChange({ scale: 1, mode: "fit" });
  };

  const handleZoomFitPage = () => {
    setZoomMode("fit-page");
    onZoomChange({ scale: 1, mode: "fit" });
  };

  const handleZoomPercent = (percent: number) => {
    setZoomMode("custom");
    onZoomChange({ scale: percent / 100, mode: "custom" });
  };

  const handlePageInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPageInputValue(e.target.value);
  };

  const handlePageInputBlur = () => {
    const pageNum = parseInt(pageInputValue, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= numPages) {
      setCurrentPage(pageNum);
    } else {
      setPageInputValue(String(currentPage));
    }
  };

  const handlePageInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handlePageInputBlur();
    }
  };

  const goToPage = (page: number) => {
    if (page >= 1 && page <= numPages) {
      setCurrentPage(page);
    }
  };

  const getReplyCount = (annotation: AnnotationWithReplies) => {
    return annotation.replies?.length || 0;
  };

  // Calculate width for fit modes
  const getPageWidth = () => {
    const thumbnailWidth = showThumbnails ? 200 : 0;
    const availableWidth = containerWidth - thumbnailWidth - 80;
    const availableHeight = containerHeight - 160;

    if (zoomMode === "fit-width") {
      return availableWidth;
    }
    if (zoomMode === "fit-page") {
      return Math.min(availableWidth, availableHeight * 0.75); // Approximate aspect ratio
    }
    return undefined;
  };

  const getPageScale = () => {
    if (zoomMode === "custom") {
      return zoom.scale;
    }
    return undefined;
  };

  return (
    <div className={`w-full h-full flex ${isFullscreen ? "bg-bg" : "bg-bg-elevated/80"}`}>
      {/* Thumbnails Sidebar */}
      {showThumbnails && (
        <div className="w-52 border-r border-border bg-bg-card overflow-hidden shrink-0 flex flex-col">
          <div className="p-3 border-b border-border sticky top-0 bg-bg-card z-10 shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-text-secondary">
                Pages ({numPages})
              </span>
              <button
                onClick={() => setShowThumbnails(false)}
                className="w-6 h-6 flex items-center justify-center rounded hover:bg-bg-subtle text-text-muted hover:text-text transition-colors"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          <div ref={thumbnailsRef} className="flex-1 overflow-y-auto p-2 space-y-2">
            {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => {
              const annotationCount = annotationCountByPage[pageNum] || 0;
              const isActive = pageNum === currentPage;
              const shouldRender = thumbnailPages.includes(pageNum);

              return (
                <button
                  key={pageNum}
                  data-page={pageNum}
                  onClick={() => goToPage(pageNum)}
                  className={`w-full relative rounded-lg overflow-hidden transition-all ${
                    isActive
                      ? "ring-2 ring-orange shadow-[0_4px_15px_rgba(255,102,0,0.2)]"
                      : "hover:bg-bg-subtle"
                  }`}
                >
                  <div className="bg-white aspect-[3/4] flex items-center justify-center relative">
                    {shouldRender ? (
                      <Document file={file.url} loading={null}>
                        <Page
                          pageNumber={pageNum}
                          width={160}
                          renderTextLayer={false}
                          renderAnnotationLayer={false}
                        />
                      </Document>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-text-muted text-sm">
                        {pageNum}
                      </div>
                    )}

                    {/* Page number badge */}
                    <div
                      className={`absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[10px] font-medium ${
                        isActive ? "bg-orange text-black" : "bg-black/50 text-white"
                      }`}
                    >
                      {pageNum}
                    </div>

                    {/* Annotation count badge */}
                    {annotationCount > 0 && (
                      <div className="absolute top-1 right-1 w-5 h-5 rounded-full bg-orange text-black text-[10px] font-bold flex items-center justify-center shadow-md">
                        {annotationCount}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="shrink-0 px-4 py-2 border-b border-border bg-bg-card/80 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-4">
            {/* Left: Toggle thumbnails & Page navigation */}
            <div className="flex items-center gap-2">
              {!showThumbnails && (
                <button
                  onClick={() => setShowThumbnails(true)}
                  className="p-2 rounded-lg hover:bg-bg-subtle text-text-muted hover:text-text transition-colors"
                  title="Afficher les miniatures (T)"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="3" width="7" height="7" rx="1" />
                    <rect x="14" y="3" width="7" height="7" rx="1" />
                    <rect x="3" y="14" width="7" height="7" rx="1" />
                    <rect x="14" y="14" width="7" height="7" rx="1" />
                  </svg>
                </button>
              )}

              <div className="flex items-center gap-1 bg-bg-subtle rounded-lg px-2 py-1">
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className="p-1.5 rounded hover:bg-bg-elevated disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>

                <div className="flex items-center gap-1 px-2">
                  <input
                    type="text"
                    value={pageInputValue}
                    onChange={handlePageInputChange}
                    onBlur={handlePageInputBlur}
                    onKeyDown={handlePageInputKeyDown}
                    className="w-10 text-center bg-bg-card border border-border rounded px-1 py-0.5 text-sm focus:border-orange focus:outline-none"
                  />
                  <span className="text-text-muted text-sm">/ {numPages}</span>
                </div>

                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage >= numPages}
                  className="p-1.5 rounded hover:bg-bg-elevated disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Center: Zoom controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleZoomOut}
                className="p-2 rounded-lg hover:bg-bg-subtle text-text-muted hover:text-text transition-colors"
                title="Zoom arriere"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="M21 21l-4.35-4.35M8 11h6" />
                </svg>
              </button>

              <div className="flex items-center gap-1 bg-bg-subtle rounded-lg">
                <button
                  onClick={handleZoomFitWidth}
                  className={`px-3 py-1.5 text-sm rounded-l-lg transition-colors ${
                    zoomMode === "fit-width"
                      ? "bg-orange text-black"
                      : "hover:bg-bg-elevated text-text-muted hover:text-text"
                  }`}
                  title="Adapter a la largeur"
                >
                  Largeur
                </button>
                <button
                  onClick={handleZoomFitPage}
                  className={`px-3 py-1.5 text-sm transition-colors ${
                    zoomMode === "fit-page"
                      ? "bg-orange text-black"
                      : "hover:bg-bg-elevated text-text-muted hover:text-text"
                  }`}
                  title="Adapter a la page"
                >
                  Page
                </button>
                <select
                  value={zoomMode === "custom" ? Math.round(zoom.scale * 100) : ""}
                  onChange={(e) => handleZoomPercent(parseInt(e.target.value, 10))}
                  className={`px-2 py-1.5 text-sm rounded-r-lg bg-transparent border-0 focus:outline-none cursor-pointer ${
                    zoomMode === "custom"
                      ? "bg-orange text-black"
                      : "text-text-muted hover:text-text"
                  }`}
                >
                  {zoomMode === "custom" && (
                    <option value={Math.round(zoom.scale * 100)}>
                      {Math.round(zoom.scale * 100)}%
                    </option>
                  )}
                  {ZOOM_PRESETS.map((preset) => (
                    <option key={preset} value={preset}>
                      {preset}%
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={handleZoomIn}
                className="p-2 rounded-lg hover:bg-bg-subtle text-text-muted hover:text-text transition-colors"
                title="Zoom avant"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="M21 21l-4.35-4.35M11 8v6M8 11h6" />
                </svg>
              </button>
            </div>

            {/* Right: Annotation count */}
            <div className="flex items-center gap-2">
              <div className="text-sm text-text-muted">
                <span className="text-orange font-medium">
                  {currentPageAnnotations.length}
                </span>{" "}
                annotation{currentPageAnnotations.length !== 1 ? "s" : ""} sur cette
                page
              </div>
            </div>
          </div>
        </div>

        {/* PDF Content */}
        <div
          ref={containerRef}
          className="flex-1 overflow-auto p-6 flex items-start justify-center"
        >
          {pdfLoading && (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="w-12 h-12 border-4 border-orange/30 border-t-orange rounded-full animate-spin mb-4" />
              <p className="text-text-muted">Chargement du PDF...</p>
            </div>
          )}

          <Document
            file={file.url}
            onLoadSuccess={onDocumentLoadSuccess}
            onLoadError={onDocumentLoadError}
            loading={null}
            className={pdfLoading ? "hidden" : ""}
          >
            <div
              ref={pageRef}
              className="relative cursor-crosshair shadow-2xl rounded-lg overflow-hidden bg-white"
              onClick={handlePageClick}
            >
              <Page
                pageNumber={currentPage}
                width={getPageWidth()}
                scale={getPageScale()}
                renderTextLayer={false}
                renderAnnotationLayer={false}
                loading={null}
              />

              {/* Annotation Markers */}
              {currentPageAnnotations.map((annotation, index) => {
                const replyCount = getReplyCount(annotation);
                const hasReplies = replyCount > 0;
                const isHighlighted = highlightedAnnotationId === annotation.id;
                const annotationIndex =
                  annotations
                    .filter((a) => a.page_number === currentPage)
                    .indexOf(annotation) + 1;

                return (
                  <div
                    key={annotation.id}
                    className={`annotation-marker absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full flex items-center justify-center text-xs font-bold cursor-pointer transition-all z-10
                      ${
                        hoveredAnnotation === annotation.id
                          ? "scale-125 bg-orange shadow-[0_4px_20px_rgba(255,102,0,0.5)]"
                          : hasReplies
                          ? "bg-orange shadow-[0_4px_20px_rgba(255,102,0,0.5)] ring-2 ring-white/30"
                          : "bg-orange shadow-[0_4px_15px_rgba(255,102,0,0.4)]"
                      }
                      ${annotation.resolved ? "opacity-50" : ""}
                      ${isHighlighted ? "animate-pulseScale ring-4 ring-white/50" : ""}
                    `}
                    style={{
                      left: `${annotation.x_percent}%`,
                      top: `${annotation.y_percent}%`,
                    }}
                    onMouseEnter={() => setHoveredAnnotation(annotation.id)}
                    onMouseLeave={() => setHoveredAnnotation(null)}
                    onClick={(e) => handleAnnotationClick(e, annotation)}
                  >
                    <span className="text-black">{annotationIndex}</span>

                    {/* Reply count badge */}
                    {hasReplies && (
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-white text-orange flex items-center justify-center text-[10px] font-bold shadow-md">
                        {replyCount}
                      </div>
                    )}

                    {/* Tooltip */}
                    {hoveredAnnotation === annotation.id && (
                      <div className="absolute left-10 top-0 bg-bg-card border border-border rounded-xl p-4 min-w-[220px] text-left z-20 shadow-xl">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-sm font-semibold text-orange">
                            {annotation.author_name}
                          </p>
                          <span className="text-[10px] text-text-muted px-1.5 py-0.5 bg-bg-subtle rounded">
                            Page {annotation.page_number}
                          </span>
                        </div>
                        <p className="text-sm text-text-secondary line-clamp-3">
                          {annotation.comment}
                        </p>
                        {hasReplies && (
                          <p className="text-xs text-text-muted mt-2 flex items-center gap-1">
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                              <path
                                d="M10.5 5.75a4.19 4.19 0 0 1-.45 1.9A4.25 4.25 0 0 1 6.25 10a4.19 4.19 0 0 1-1.9-.45L1.5 10.5l.95-2.85a4.19 4.19 0 0 1-.45-1.9 4.25 4.25 0 0 1 2.35-3.8A4.19 4.19 0 0 1 6.25 1.5h.25a4.24 4.24 0 0 1 4 4v.25z"
                                stroke="currentColor"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            {replyCount} reponse{replyCount > 1 ? "s" : ""} - Cliquer pour
                            voir
                          </p>
                        )}
                        {!hasReplies && (
                          <p className="text-xs text-text-muted mt-2">
                            Cliquer pour repondre
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* New Annotation Form */}
              {showForm && (
                <div
                  className="absolute z-30"
                  style={{
                    left: `${clickPosition.x}%`,
                    top: `${clickPosition.y}%`,
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="absolute left-4 top-0 bg-bg-card border border-border rounded-xl p-5 w-80 shadow-[0_8px_40px_rgba(0,0,0,0.5)]">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-orange font-semibold text-sm px-3 py-1.5 bg-orange-muted rounded-full flex items-center gap-1.5">
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <rect x="3" y="3" width="18" height="18" rx="2" />
                          <path d="M3 9h18" />
                        </svg>
                        Page {currentPage}
                      </span>
                      <button
                        onClick={() => setShowForm(false)}
                        className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-bg-elevated transition-colors text-text-muted hover:text-text"
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                      </button>
                    </div>

                    <form onSubmit={handleSubmit}>
                      <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Ton commentaire..."
                        className="input text-sm resize-none"
                        rows={3}
                        autoFocus
                      />
                      <div className="flex gap-3 mt-4">
                        <button
                          type="button"
                          onClick={() => setShowForm(false)}
                          className="btn btn-secondary flex-1 py-2.5 text-sm"
                        >
                          Annuler
                        </button>
                        <button
                          type="submit"
                          disabled={!comment.trim()}
                          className="btn btn-primary flex-1 py-2.5 text-sm"
                        >
                          Envoyer
                        </button>
                      </div>
                    </form>

                    {/* Help text */}
                    <p className="text-xs text-text-muted mt-3 text-center">
                      Appuie sur{" "}
                      <kbd className="px-1.5 py-0.5 bg-bg-elevated rounded text-text-secondary">
                        Echap
                      </kbd>{" "}
                      pour annuler
                    </p>
                  </div>
                </div>
              )}
            </div>
          </Document>
        </div>

        {/* Bottom bar */}
        <div className="shrink-0 border-t border-border bg-bg-card/50 backdrop-blur-sm px-4 py-2">
          <div className="flex items-center justify-center gap-4 text-sm text-text-muted">
            <span className="flex items-center gap-2">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              {file.title}
            </span>
            <span className="text-border">|</span>
            <span>
              Page <span className="text-orange font-medium">{currentPage}</span> sur{" "}
              {numPages}
            </span>
            <span className="text-border">|</span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-orange animate-pulse shadow-[0_0_10px_rgba(255,102,0,0.8)]" />
              Clique sur le PDF pour annoter
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
