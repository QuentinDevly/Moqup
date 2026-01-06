"use client";

import { useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { ToolType, MoodboardToolbarProps } from "@/types/moodboard";
import { CANVAS_ZOOM_LIMITS, KEYBOARD_SHORTCUTS } from "@/types/moodboard";

// Tool icons
const SelectIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z" />
    <path d="M13 13l6 6" />
  </svg>
);

const TextIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="4 7 4 4 20 4 20 7" />
    <line x1="9" y1="20" x2="15" y2="20" />
    <line x1="12" y1="4" x2="12" y2="20" />
  </svg>
);

const NoteIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <line x1="10" y1="9" x2="8" y2="9" />
  </svg>
);

const HandIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v0" />
    <path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2" />
    <path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8" />
    <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
  </svg>
);

const UploadIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);

const UndoIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 7v6h6" />
    <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
  </svg>
);

const RedoIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 7v6h-6" />
    <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" />
  </svg>
);

const GridIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="7" height="7" />
    <rect x="14" y="3" width="7" height="7" />
    <rect x="14" y="14" width="7" height="7" />
    <rect x="3" y="14" width="7" height="7" />
  </svg>
);

const ZoomInIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
    <line x1="11" y1="8" x2="11" y2="14" />
    <line x1="8" y1="11" x2="14" y2="11" />
  </svg>
);

const ZoomOutIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
    <line x1="8" y1="11" x2="14" y2="11" />
  </svg>
);

const FitIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M8 3H5a2 2 0 0 0-2 2v3" />
    <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
    <path d="M3 16v3a2 2 0 0 0 2 2h3" />
    <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
  </svg>
);

interface ToolButtonProps {
  tool: ToolType;
  activeTool: ToolType;
  icon: React.ReactNode;
  label: string;
  shortcut: string;
  onClick: () => void;
}

function ToolButton({ tool, activeTool, icon, label, shortcut, onClick }: ToolButtonProps) {
  const isActive = tool === activeTool;

  return (
    <motion.button
      onClick={onClick}
      className={`
        relative w-10 h-10 flex items-center justify-center rounded-xl
        transition-colors duration-200 group
        ${isActive
          ? "bg-orange text-black"
          : "text-text-secondary hover:text-text hover:bg-bg-elevated"
        }
      `}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      title={`${label} (${shortcut.toUpperCase()})`}
    >
      {icon}

      {/* Tooltip */}
      <div className="absolute left-full ml-2 px-2 py-1 bg-bg-card border border-border rounded-lg text-xs font-medium text-text whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
        {label}
        <span className="ml-2 text-text-muted">{shortcut.toUpperCase()}</span>
      </div>
    </motion.button>
  );
}

export default function MoodboardToolbar({
  activeTool,
  onToolChange,
  zoom,
  onZoomChange,
  showGrid,
  onToggleGrid,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onUpload,
  onFitToContent,
}: MoodboardToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onUpload();
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [onUpload]);

  const zoomPercentage = Math.round(zoom * 100);

  const handleZoomIn = useCallback(() => {
    const newZoom = Math.min(zoom + CANVAS_ZOOM_LIMITS.step, CANVAS_ZOOM_LIMITS.max);
    onZoomChange(newZoom);
  }, [zoom, onZoomChange]);

  const handleZoomOut = useCallback(() => {
    const newZoom = Math.max(zoom - CANVAS_ZOOM_LIMITS.step, CANVAS_ZOOM_LIMITS.min);
    onZoomChange(newZoom);
  }, [zoom, onZoomChange]);

  return (
    <>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Left toolbar - Tools */}
      <motion.div
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-40"
      >
        <div className="bg-bg-card border border-border rounded-2xl p-2 shadow-lg flex flex-col gap-1">
          <ToolButton
            tool="select"
            activeTool={activeTool}
            icon={<SelectIcon />}
            label="Select"
            shortcut={KEYBOARD_SHORTCUTS.select}
            onClick={() => onToolChange("select")}
          />
          <ToolButton
            tool="hand"
            activeTool={activeTool}
            icon={<HandIcon />}
            label="Hand"
            shortcut={KEYBOARD_SHORTCUTS.hand}
            onClick={() => onToolChange("hand")}
          />

          <div className="h-px bg-border my-1" />

          <ToolButton
            tool="text"
            activeTool={activeTool}
            icon={<TextIcon />}
            label="Text"
            shortcut={KEYBOARD_SHORTCUTS.text}
            onClick={() => onToolChange("text")}
          />
          <ToolButton
            tool="note"
            activeTool={activeTool}
            icon={<NoteIcon />}
            label="Sticky Note"
            shortcut={KEYBOARD_SHORTCUTS.note}
            onClick={() => onToolChange("note")}
          />

          <div className="h-px bg-border my-1" />

          <motion.button
            onClick={handleUploadClick}
            className="w-10 h-10 flex items-center justify-center rounded-xl text-text-secondary hover:text-text hover:bg-bg-elevated transition-colors group"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            title="Upload files"
          >
            <UploadIcon />
            <div className="absolute left-full ml-2 px-2 py-1 bg-bg-card border border-border rounded-lg text-xs font-medium text-text whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
              Upload
            </div>
          </motion.button>
        </div>
      </motion.div>

      {/* Top toolbar - Actions */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="absolute top-4 left-1/2 -translate-x-1/2 z-40"
      >
        <div className="bg-bg-card border border-border rounded-2xl px-3 py-2 shadow-lg flex items-center gap-2">
          {/* Undo/Redo */}
          <div className="flex items-center gap-1">
            <motion.button
              onClick={onUndo}
              disabled={!canUndo}
              className={`
                w-8 h-8 flex items-center justify-center rounded-lg transition-colors
                ${canUndo
                  ? "text-text-secondary hover:text-text hover:bg-bg-elevated"
                  : "text-text-muted cursor-not-allowed"
                }
              `}
              whileHover={canUndo ? { scale: 1.05 } : undefined}
              whileTap={canUndo ? { scale: 0.95 } : undefined}
              title="Undo (Cmd+Z)"
            >
              <UndoIcon />
            </motion.button>
            <motion.button
              onClick={onRedo}
              disabled={!canRedo}
              className={`
                w-8 h-8 flex items-center justify-center rounded-lg transition-colors
                ${canRedo
                  ? "text-text-secondary hover:text-text hover:bg-bg-elevated"
                  : "text-text-muted cursor-not-allowed"
                }
              `}
              whileHover={canRedo ? { scale: 1.05 } : undefined}
              whileTap={canRedo ? { scale: 0.95 } : undefined}
              title="Redo (Cmd+Shift+Z)"
            >
              <RedoIcon />
            </motion.button>
          </div>

          <div className="w-px h-6 bg-border" />

          {/* Grid toggle */}
          <motion.button
            onClick={onToggleGrid}
            className={`
              w-8 h-8 flex items-center justify-center rounded-lg transition-colors
              ${showGrid
                ? "text-orange bg-orange/10"
                : "text-text-secondary hover:text-text hover:bg-bg-elevated"
              }
            `}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            title="Toggle grid"
          >
            <GridIcon />
          </motion.button>
        </div>
      </motion.div>

      {/* Bottom right - Zoom controls */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="absolute bottom-4 right-4 z-40"
      >
        <div className="bg-bg-card border border-border rounded-2xl px-3 py-2 shadow-lg flex items-center gap-2">
          <motion.button
            onClick={handleZoomOut}
            disabled={zoom <= CANVAS_ZOOM_LIMITS.min}
            className={`
              w-8 h-8 flex items-center justify-center rounded-lg transition-colors
              ${zoom > CANVAS_ZOOM_LIMITS.min
                ? "text-text-secondary hover:text-text hover:bg-bg-elevated"
                : "text-text-muted cursor-not-allowed"
              }
            `}
            whileHover={zoom > CANVAS_ZOOM_LIMITS.min ? { scale: 1.05 } : undefined}
            whileTap={zoom > CANVAS_ZOOM_LIMITS.min ? { scale: 0.95 } : undefined}
            title="Zoom out (-)"
          >
            <ZoomOutIcon />
          </motion.button>

          <div className="w-16 text-center">
            <span className="text-sm font-medium text-text">{zoomPercentage}%</span>
          </div>

          <motion.button
            onClick={handleZoomIn}
            disabled={zoom >= CANVAS_ZOOM_LIMITS.max}
            className={`
              w-8 h-8 flex items-center justify-center rounded-lg transition-colors
              ${zoom < CANVAS_ZOOM_LIMITS.max
                ? "text-text-secondary hover:text-text hover:bg-bg-elevated"
                : "text-text-muted cursor-not-allowed"
              }
            `}
            whileHover={zoom < CANVAS_ZOOM_LIMITS.max ? { scale: 1.05 } : undefined}
            whileTap={zoom < CANVAS_ZOOM_LIMITS.max ? { scale: 0.95 } : undefined}
            title="Zoom in (+)"
          >
            <ZoomInIcon />
          </motion.button>

          <div className="w-px h-6 bg-border" />

          <motion.button
            onClick={onFitToContent}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-text-secondary hover:text-text hover:bg-bg-elevated transition-colors"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            title="Fit to content (0)"
          >
            <FitIcon />
          </motion.button>
        </div>
      </motion.div>
    </>
  );
}
