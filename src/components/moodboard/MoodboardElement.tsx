"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type {
  MoodboardElementProps,
  MoodboardElementContent,
  MoodboardElementStyle,
  ResizeHandle,
} from "@/types/moodboard";
import { RESIZE_HANDLES } from "@/types/moodboard";

// Import element components
import ImageElement from "./elements/ImageElement";
import VideoElement from "./elements/VideoElement";
import TextElement from "./elements/TextElement";
import NoteElement from "./elements/NoteElement";

// Rotation handle icon
const RotateIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.3" />
  </svg>
);

// Context menu icons
const DeleteIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

const DuplicateIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

const LockIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const UnlockIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 9.9-1" />
  </svg>
);

const BringFrontIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="8" y="8" width="12" height="12" rx="2" />
    <path d="M4 16V6a2 2 0 0 1 2-2h10" />
  </svg>
);

const SendBackIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="4" y="4" width="12" height="12" rx="2" />
    <path d="M8 20h10a2 2 0 0 0 2-2V8" />
  </svg>
);

interface ContextMenuState {
  isOpen: boolean;
  x: number;
  y: number;
}

export default function MoodboardElement({
  element,
  isSelected,
  onSelect,
  onUpdate,
  onDelete,
  onDuplicate,
  onBringToFront,
  onSendToBack,
  onLock,
  zoom,
  readOnly = false,
}: MoodboardElementProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    isOpen: false,
    x: 0,
    y: 0,
  });

  // Drag state
  const dragState = useRef({
    startX: 0,
    startY: 0,
    elementStartX: 0,
    elementStartY: 0,
  });

  // Resize state
  const resizeState = useRef({
    handle: "" as ResizeHandle["position"],
    startX: 0,
    startY: 0,
    startWidth: 0,
    startHeight: 0,
    startElementX: 0,
    startElementY: 0,
  });

  // Rotation state
  const rotateState = useRef({
    startAngle: 0,
    centerX: 0,
    centerY: 0,
  });

  // Close context menu on click outside
  useEffect(() => {
    const handleClickOutside = () => {
      if (contextMenu.isOpen) {
        setContextMenu({ isOpen: false, x: 0, y: 0 });
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [contextMenu.isOpen]);

  // Handle element click
  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (readOnly || element.locked) return;
      e.stopPropagation();
      onSelect(element.id, e.shiftKey || e.metaKey);
    },
    [element.id, element.locked, onSelect, readOnly]
  );

  // Handle context menu
  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      if (readOnly) return;
      e.preventDefault();
      e.stopPropagation();
      onSelect(element.id);
      setContextMenu({
        isOpen: true,
        x: e.clientX,
        y: e.clientY,
      });
    },
    [element.id, onSelect, readOnly]
  );

  // Handle drag start
  const handleDragStart = useCallback(
    (e: React.MouseEvent) => {
      if (readOnly || element.locked || isEditing) return;
      if (e.button !== 0) return; // Only left click

      e.stopPropagation();
      setIsDragging(true);

      dragState.current = {
        startX: e.clientX,
        startY: e.clientY,
        elementStartX: element.x,
        elementStartY: element.y,
      };

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const dx = (moveEvent.clientX - dragState.current.startX) / zoom;
        const dy = (moveEvent.clientY - dragState.current.startY) / zoom;

        onUpdate(element.id, {
          x: dragState.current.elementStartX + dx,
          y: dragState.current.elementStartY + dy,
        });
      };

      const handleMouseUp = () => {
        setIsDragging(false);
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [element.id, element.x, element.y, element.locked, isEditing, onUpdate, zoom, readOnly]
  );

  // Handle resize start
  const handleResizeStart = useCallback(
    (e: React.MouseEvent, handle: ResizeHandle["position"]) => {
      if (readOnly || element.locked) return;
      e.stopPropagation();
      setIsResizing(true);

      resizeState.current = {
        handle,
        startX: e.clientX,
        startY: e.clientY,
        startWidth: element.width,
        startHeight: element.height,
        startElementX: element.x,
        startElementY: element.y,
      };

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const dx = (moveEvent.clientX - resizeState.current.startX) / zoom;
        const dy = (moveEvent.clientY - resizeState.current.startY) / zoom;
        const { handle, startWidth, startHeight, startElementX, startElementY } = resizeState.current;

        let newWidth = startWidth;
        let newHeight = startHeight;
        let newX = startElementX;
        let newY = startElementY;

        // Handle resize based on handle position
        if (handle.includes("right")) {
          newWidth = Math.max(50, startWidth + dx);
        }
        if (handle.includes("left")) {
          newWidth = Math.max(50, startWidth - dx);
          newX = startElementX + dx;
        }
        if (handle.includes("bottom")) {
          newHeight = Math.max(50, startHeight + dy);
        }
        if (handle.includes("top")) {
          newHeight = Math.max(50, startHeight - dy);
          newY = startElementY + dy;
        }

        onUpdate(element.id, {
          width: newWidth,
          height: newHeight,
          x: newX,
          y: newY,
        });
      };

      const handleMouseUp = () => {
        setIsResizing(false);
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [element.id, element.width, element.height, element.x, element.y, element.locked, onUpdate, zoom, readOnly]
  );

  // Handle rotation start
  const handleRotateStart = useCallback(
    (e: React.MouseEvent) => {
      if (readOnly || element.locked) return;
      e.stopPropagation();
      setIsRotating(true);

      const rect = elementRef.current?.getBoundingClientRect();
      if (!rect) return;

      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const initialAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX);

      rotateState.current = {
        startAngle: initialAngle - (element.rotation * Math.PI) / 180,
        centerX,
        centerY,
      };

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const { startAngle, centerX, centerY } = rotateState.current;
        const angle = Math.atan2(moveEvent.clientY - centerY, moveEvent.clientX - centerX);
        let rotation = ((angle - startAngle) * 180) / Math.PI;

        // Snap to 15 degree increments when shift is held
        if (moveEvent.shiftKey) {
          rotation = Math.round(rotation / 15) * 15;
        }

        onUpdate(element.id, { rotation });
      };

      const handleMouseUp = () => {
        setIsRotating(false);
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [element.id, element.rotation, element.locked, onUpdate, readOnly]
  );

  // Handle double click to edit
  const handleDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      if (readOnly || element.locked) return;
      e.stopPropagation();
      if (["text", "note"].includes(element.type)) {
        setIsEditing(true);
      }
    },
    [element.type, element.locked, readOnly]
  );

  // Handle content change
  const handleContentChange = useCallback(
    (content: Partial<MoodboardElementContent>) => {
      onUpdate(element.id, {
        content: { ...element.content, ...content },
      });
    },
    [element.id, element.content, onUpdate]
  );

  // Handle style change
  const handleStyleChange = useCallback(
    (style: Partial<MoodboardElementStyle>) => {
      onUpdate(element.id, {
        style: { ...element.style, ...style },
      });
    },
    [element.id, element.style, onUpdate]
  );

  // Render element content based on type
  const renderElementContent = () => {
    const props = {
      element,
      isEditing,
      onStartEdit: () => setIsEditing(true),
      onEndEdit: () => setIsEditing(false),
      onContentChange: handleContentChange,
      onStyleChange: handleStyleChange,
    };

    switch (element.type) {
      case "image":
        return <ImageElement {...props} />;
      case "video":
        return <VideoElement {...props} />;
      case "text":
        return <TextElement {...props} />;
      case "note":
        return <NoteElement {...props} />;
      case "shape":
        return (
          <div
            className="w-full h-full"
            style={{
              backgroundColor: element.style.backgroundColor || "#ff6600",
              borderRadius:
                element.content.shapeType === "circle"
                  ? "50%"
                  : element.style.borderRadius || 0,
              opacity: element.style.opacity ?? 1,
            }}
          />
        );
      case "link":
        return (
          <div
            className="w-full h-full p-3 overflow-hidden flex flex-col justify-center"
            style={{
              backgroundColor: element.style.backgroundColor || "#262626",
              borderRadius: element.style.borderRadius || 8,
              border: `1px solid ${element.style.borderColor || "#404040"}`,
            }}
          >
            <p className="text-sm font-medium text-text truncate">
              {element.content.linkTitle || element.content.url || "Link"}
            </p>
            {element.content.linkDescription && (
              <p className="text-xs text-text-muted truncate mt-1">
                {element.content.linkDescription}
              </p>
            )}
            <p className="text-xs text-orange truncate mt-1">
              {element.content.url}
            </p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <motion.div
        ref={elementRef}
        className={`
          absolute select-none
          ${isSelected && !readOnly ? "ring-2 ring-orange" : ""}
          ${isDragging ? "cursor-grabbing" : element.locked ? "cursor-not-allowed" : "cursor-grab"}
          ${!element.visible ? "opacity-30" : ""}
        `}
        style={{
          left: element.x,
          top: element.y,
          width: element.width,
          height: element.height,
          transform: `rotate(${element.rotation}deg)`,
          zIndex: element.z_index,
        }}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        onMouseDown={handleDragStart}
        onDoubleClick={handleDoubleClick}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ duration: 0.15 }}
      >
        {/* Element content */}
        <div className="w-full h-full overflow-hidden">
          {renderElementContent()}
        </div>

        {/* Selection handles (only when selected and not locked) */}
        {isSelected && !element.locked && !readOnly && !isEditing && (
          <>
            {/* Resize handles */}
            {RESIZE_HANDLES.map((handle) => {
              const positionStyles: Record<string, React.CSSProperties> = {
                "top-left": { top: -4, left: -4 },
                top: { top: -4, left: "50%", transform: "translateX(-50%)" },
                "top-right": { top: -4, right: -4 },
                right: { top: "50%", right: -4, transform: "translateY(-50%)" },
                "bottom-right": { bottom: -4, right: -4 },
                bottom: { bottom: -4, left: "50%", transform: "translateX(-50%)" },
                "bottom-left": { bottom: -4, left: -4 },
                left: { top: "50%", left: -4, transform: "translateY(-50%)" },
              };

              return (
                <div
                  key={handle.position}
                  className="absolute w-3 h-3 bg-white border-2 border-orange rounded-sm z-10 hover:bg-orange transition-colors"
                  style={{
                    ...positionStyles[handle.position],
                    cursor: handle.cursor,
                  }}
                  onMouseDown={(e) => handleResizeStart(e, handle.position)}
                />
              );
            })}

            {/* Rotation handle */}
            <div
              className="absolute -top-10 left-1/2 -translate-x-1/2 w-6 h-6 bg-white border-2 border-orange rounded-full flex items-center justify-center cursor-grab hover:bg-orange hover:text-black transition-colors z-10"
              onMouseDown={handleRotateStart}
            >
              <RotateIcon />
            </div>

            {/* Line connecting rotation handle */}
            <div className="absolute -top-7 left-1/2 w-0.5 h-4 bg-orange -translate-x-1/2" />
          </>
        )}

        {/* Lock indicator */}
        {element.locked && isSelected && (
          <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-bg-card border border-border rounded-lg text-xs text-text-muted flex items-center gap-1">
            <LockIcon />
            Locked
          </div>
        )}
      </motion.div>

      {/* Context menu */}
      <AnimatePresence>
        {contextMenu.isOpen && !readOnly && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed z-50 bg-bg-card border border-border rounded-xl py-2 shadow-xl min-w-[160px]"
            style={{
              left: contextMenu.x,
              top: contextMenu.y,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => {
                onDuplicate(element.id);
                setContextMenu({ isOpen: false, x: 0, y: 0 });
              }}
              className="w-full px-3 py-2 flex items-center gap-2 text-sm text-text-secondary hover:text-text hover:bg-bg-elevated transition-colors"
            >
              <DuplicateIcon />
              Duplicate
              <span className="ml-auto text-xs text-text-muted">D</span>
            </button>

            <div className="h-px bg-border my-1" />

            <button
              onClick={() => {
                onBringToFront(element.id);
                setContextMenu({ isOpen: false, x: 0, y: 0 });
              }}
              className="w-full px-3 py-2 flex items-center gap-2 text-sm text-text-secondary hover:text-text hover:bg-bg-elevated transition-colors"
            >
              <BringFrontIcon />
              Bring to front
            </button>
            <button
              onClick={() => {
                onSendToBack(element.id);
                setContextMenu({ isOpen: false, x: 0, y: 0 });
              }}
              className="w-full px-3 py-2 flex items-center gap-2 text-sm text-text-secondary hover:text-text hover:bg-bg-elevated transition-colors"
            >
              <SendBackIcon />
              Send to back
            </button>

            <div className="h-px bg-border my-1" />

            <button
              onClick={() => {
                onLock(element.id);
                setContextMenu({ isOpen: false, x: 0, y: 0 });
              }}
              className="w-full px-3 py-2 flex items-center gap-2 text-sm text-text-secondary hover:text-text hover:bg-bg-elevated transition-colors"
            >
              {element.locked ? <UnlockIcon /> : <LockIcon />}
              {element.locked ? "Unlock" : "Lock"}
            </button>

            <div className="h-px bg-border my-1" />

            <button
              onClick={() => {
                onDelete(element.id);
                setContextMenu({ isOpen: false, x: 0, y: 0 });
              }}
              className="w-full px-3 py-2 flex items-center gap-2 text-sm text-red-500 hover:bg-red-500/10 transition-colors"
            >
              <DeleteIcon />
              Delete
              <span className="ml-auto text-xs">Del</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
