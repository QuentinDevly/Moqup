"use client";

import {
  useState,
  useRef,
  useCallback,
  useEffect,
  useMemo,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import type {
  Moodboard,
  MoodboardElement as MoodboardElementType,
  MoodboardCanvasProps,
  ToolType,
  CanvasViewport,
  SelectionBox,
  HistoryState,
} from "@/types/moodboard";
import {
  CANVAS_ZOOM_LIMITS,
  GRID_SIZE,
  KEYBOARD_SHORTCUTS,
} from "@/types/moodboard";
import {
  getMoodboard,
  getMoodboardElements,
  createMoodboard,
  addElement,
  updateElement,
  deleteElement,
  deleteElements,
  duplicateElement,
  bringToFront,
  sendToBack,
  subscribeToMoodboardChanges,
  createDefaultElement,
  isElementInSelectionBox,
  getBoundingBox,
  getNextZIndex,
} from "@/lib/moodboard";
import MoodboardElement from "./MoodboardElement";
import MoodboardToolbar from "./MoodboardToolbar";

// Loading spinner
const LoadingSpinner = () => (
  <div className="w-full h-full flex items-center justify-center bg-bg">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-4 border-orange/30 border-t-orange rounded-full animate-spin" />
      <p className="text-text-secondary">Loading moodboard...</p>
    </div>
  </div>
);

// Empty state
const EmptyState = () => (
  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
    <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-bg-card border border-border flex items-center justify-center">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-muted">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <line x1="12" y1="8" x2="12" y2="16" />
        <line x1="8" y1="12" x2="16" y2="12" />
      </svg>
    </div>
    <h3 className="text-lg font-medium text-text mb-2">Empty Canvas</h3>
    <p className="text-sm text-text-muted max-w-xs mx-auto">
      Drop files here or use the tools on the left to add elements to your moodboard.
    </p>
  </div>
);

export default function MoodboardCanvas({
  spaceId,
  projectId,
  moodboardId: initialMoodboardId,
  onSave,
  readOnly = false,
}: MoodboardCanvasProps) {
  // Refs
  const canvasRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State
  const [moodboard, setMoodboard] = useState<Moodboard | null>(null);
  const [moodboardId, setMoodboardId] = useState<string | null>(initialMoodboardId || null);
  const [elements, setElements] = useState<MoodboardElementType[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeTool, setActiveTool] = useState<ToolType>("select");
  const [showGrid, setShowGrid] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  // Viewport state
  const [viewport, setViewport] = useState<CanvasViewport>({
    x: 0,
    y: 0,
    zoom: 1,
  });

  // Panning state
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, viewportX: 0, viewportY: 0 });

  // Selection box state
  const [selectionBox, setSelectionBox] = useState<SelectionBox | null>(null);
  const selectionStart = useRef({ x: 0, y: 0 });

  // History for undo/redo
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isUndoRedoing = useRef(false);

  // Spacebar pressed for panning
  const [spacePressed, setSpacePressed] = useState(false);

  // ==================== INITIALIZATION ====================

  // Load or create moodboard
  useEffect(() => {
    const initMoodboard = async () => {
      setIsLoading(true);
      setError(null);

      try {
        if (moodboardId) {
          // Load existing moodboard
          const { data: mb, error: mbError } = await getMoodboard(moodboardId);
          if (mbError) throw new Error(mbError);
          if (!mb) throw new Error("Moodboard not found");

          setMoodboard(mb);

          // Load elements
          const { data: els, error: elsError } = await getMoodboardElements(moodboardId);
          if (elsError) throw new Error(elsError);
          setElements(els || []);
        } else {
          // Create new moodboard
          const { data: mb, error: mbError } = await createMoodboard(
            projectId,
            "Untitled Moodboard",
            spaceId
          );
          if (mbError) throw new Error(mbError);
          if (!mb) throw new Error("Failed to create moodboard");

          setMoodboard(mb);
          setMoodboardId(mb.id);
          setElements([]);
        }

        // Initialize history
        setHistory([]);
        setHistoryIndex(-1);
      } catch (err) {
        console.error("Error initializing moodboard:", err);
        setError(err instanceof Error ? err.message : "Failed to load moodboard");
      } finally {
        setIsLoading(false);
      }
    };

    initMoodboard();
  }, [moodboardId, projectId, spaceId]);

  // Subscribe to realtime changes
  useEffect(() => {
    if (!moodboardId) return;

    const unsubscribe = subscribeToMoodboardChanges(moodboardId, {
      onInsert: (element) => {
        if (!isUndoRedoing.current) {
          setElements((prev) => [...prev, element]);
        }
      },
      onUpdate: (element) => {
        if (!isUndoRedoing.current) {
          setElements((prev) =>
            prev.map((el) => (el.id === element.id ? element : el))
          );
        }
      },
      onDelete: (elementId) => {
        if (!isUndoRedoing.current) {
          setElements((prev) => prev.filter((el) => el.id !== elementId));
          setSelectedIds((prev) => prev.filter((id) => id !== elementId));
        }
      },
    });

    return unsubscribe;
  }, [moodboardId]);

  // ==================== HISTORY MANAGEMENT ====================

  // Save state to history
  const saveToHistory = useCallback(() => {
    if (isUndoRedoing.current) return;

    const newState: HistoryState = {
      elements: JSON.parse(JSON.stringify(elements)),
      timestamp: Date.now(),
    };

    setHistory((prev) => {
      const newHistory = prev.slice(0, historyIndex + 1);
      newHistory.push(newState);
      // Keep only last 50 states
      if (newHistory.length > 50) {
        newHistory.shift();
      }
      return newHistory;
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 49));
  }, [elements, historyIndex]);

  // Undo
  const handleUndo = useCallback(() => {
    if (historyIndex < 0) return;

    isUndoRedoing.current = true;
    const prevState = history[historyIndex];
    if (prevState) {
      setElements(prevState.elements);
      setHistoryIndex((prev) => prev - 1);
    }
    setTimeout(() => {
      isUndoRedoing.current = false;
    }, 100);
  }, [history, historyIndex]);

  // Redo
  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;

    isUndoRedoing.current = true;
    const nextState = history[historyIndex + 1];
    if (nextState) {
      setElements(nextState.elements);
      setHistoryIndex((prev) => prev + 1);
    }
    setTimeout(() => {
      isUndoRedoing.current = false;
    }, 100);
  }, [history, historyIndex]);

  // ==================== ELEMENT OPERATIONS ====================

  // Add element
  const handleAddElement = useCallback(
    async (type: ToolType, position: { x: number; y: number }) => {
      if (!moodboardId || readOnly) return;

      // Map tool type to element type
      const elementType = type === "select" || type === "hand" ? "text" : type;
      const defaultElement = createDefaultElement(elementType as any, position);

      // Set z-index
      defaultElement.z_index = getNextZIndex(elements);

      const { data, error } = await addElement(moodboardId, defaultElement);
      if (error) {
        console.error("Failed to add element:", error);
        return;
      }

      if (data) {
        setElements((prev) => [...prev, data]);
        setSelectedIds([data.id]);
        saveToHistory();

        // Switch back to select tool
        setActiveTool("select");
      }
    },
    [moodboardId, elements, readOnly, saveToHistory]
  );

  // Update element
  const handleUpdateElement = useCallback(
    async (id: string, updates: Partial<MoodboardElementType>) => {
      if (readOnly) return;

      // Update locally first for responsiveness
      setElements((prev) =>
        prev.map((el) => (el.id === id ? { ...el, ...updates } : el))
      );

      // Then update in database
      const { error } = await updateElement(id, updates);
      if (error) {
        console.error("Failed to update element:", error);
      }
    },
    [readOnly]
  );

  // Delete element
  const handleDeleteElement = useCallback(
    async (id: string) => {
      if (readOnly) return;

      saveToHistory();
      setElements((prev) => prev.filter((el) => el.id !== id));
      setSelectedIds((prev) => prev.filter((selId) => selId !== id));

      const { error } = await deleteElement(id);
      if (error) {
        console.error("Failed to delete element:", error);
      }
    },
    [readOnly, saveToHistory]
  );

  // Delete selected elements
  const handleDeleteSelected = useCallback(async () => {
    if (readOnly || selectedIds.length === 0) return;

    saveToHistory();
    setElements((prev) => prev.filter((el) => !selectedIds.includes(el.id)));

    const { error } = await deleteElements(selectedIds);
    if (error) {
      console.error("Failed to delete elements:", error);
    }

    setSelectedIds([]);
  }, [readOnly, selectedIds, saveToHistory]);

  // Duplicate element
  const handleDuplicateElement = useCallback(
    async (id: string) => {
      if (readOnly) return;

      const { data, error } = await duplicateElement(id);
      if (error) {
        console.error("Failed to duplicate element:", error);
        return;
      }

      if (data) {
        setElements((prev) => [...prev, data]);
        setSelectedIds([data.id]);
        saveToHistory();
      }
    },
    [readOnly, saveToHistory]
  );

  // Bring to front
  const handleBringToFront = useCallback(
    async (id: string) => {
      if (!moodboardId || readOnly) return;

      const maxZIndex = Math.max(...elements.map((e) => e.z_index), 0) + 1;
      setElements((prev) =>
        prev.map((el) => (el.id === id ? { ...el, z_index: maxZIndex } : el))
      );

      await bringToFront(moodboardId, id);
    },
    [moodboardId, elements, readOnly]
  );

  // Send to back
  const handleSendToBack = useCallback(
    async (id: string) => {
      if (!moodboardId || readOnly) return;

      const minZIndex = Math.min(...elements.map((e) => e.z_index), 0) - 1;
      setElements((prev) =>
        prev.map((el) => (el.id === id ? { ...el, z_index: minZIndex } : el))
      );

      await sendToBack(moodboardId, id);
    },
    [moodboardId, elements, readOnly]
  );

  // Lock/unlock element
  const handleLockElement = useCallback(
    async (id: string) => {
      if (readOnly) return;

      const element = elements.find((e) => e.id === id);
      if (!element) return;

      handleUpdateElement(id, { locked: !element.locked });
    },
    [elements, handleUpdateElement, readOnly]
  );

  // Select element
  const handleSelectElement = useCallback(
    (id: string, addToSelection?: boolean) => {
      if (addToSelection) {
        setSelectedIds((prev) =>
          prev.includes(id) ? prev.filter((selId) => selId !== id) : [...prev, id]
        );
      } else {
        setSelectedIds([id]);
      }
    },
    []
  );

  // ==================== VIEWPORT OPERATIONS ====================

  // Handle zoom
  const handleZoomChange = useCallback((newZoom: number) => {
    setViewport((prev) => ({
      ...prev,
      zoom: Math.max(CANVAS_ZOOM_LIMITS.min, Math.min(CANVAS_ZOOM_LIMITS.max, newZoom)),
    }));
  }, []);

  // Handle wheel zoom
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = -e.deltaY * 0.001;
        const newZoom = Math.max(
          CANVAS_ZOOM_LIMITS.min,
          Math.min(CANVAS_ZOOM_LIMITS.max, viewport.zoom + delta)
        );
        setViewport((prev) => ({ ...prev, zoom: newZoom }));
      } else {
        // Pan with scroll
        setViewport((prev) => ({
          ...prev,
          x: prev.x - e.deltaX,
          y: prev.y - e.deltaY,
        }));
      }
    },
    [viewport.zoom]
  );

  // Fit to content
  const handleFitToContent = useCallback(() => {
    if (!canvasRef.current || elements.length === 0) {
      // Reset to center if no elements
      setViewport({ x: 0, y: 0, zoom: 1 });
      return;
    }

    const boundingBox = getBoundingBox(elements);
    if (!boundingBox) return;

    const canvasRect = canvasRef.current.getBoundingClientRect();
    const padding = 100;

    const scaleX = (canvasRect.width - padding * 2) / boundingBox.width;
    const scaleY = (canvasRect.height - padding * 2) / boundingBox.height;
    const zoom = Math.min(scaleX, scaleY, CANVAS_ZOOM_LIMITS.max);

    const centerX = boundingBox.x + boundingBox.width / 2;
    const centerY = boundingBox.y + boundingBox.height / 2;

    setViewport({
      x: canvasRect.width / 2 - centerX * zoom,
      y: canvasRect.height / 2 - centerY * zoom,
      zoom,
    });
  }, [elements]);

  // ==================== PANNING ====================

  // Start panning
  const handlePanStart = useCallback(
    (e: React.MouseEvent) => {
      // Pan with middle mouse button or when hand tool is active or space is pressed
      if (e.button === 1 || activeTool === "hand" || spacePressed) {
        e.preventDefault();
        setIsPanning(true);
        panStart.current = {
          x: e.clientX,
          y: e.clientY,
          viewportX: viewport.x,
          viewportY: viewport.y,
        };
      }
    },
    [activeTool, spacePressed, viewport]
  );

  // Panning move
  useEffect(() => {
    if (!isPanning) return;

    const handleMouseMove = (e: MouseEvent) => {
      const dx = e.clientX - panStart.current.x;
      const dy = e.clientY - panStart.current.y;
      setViewport((prev) => ({
        ...prev,
        x: panStart.current.viewportX + dx,
        y: panStart.current.viewportY + dy,
      }));
    };

    const handleMouseUp = () => {
      setIsPanning(false);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isPanning]);

  // ==================== SELECTION BOX ====================

  // Handle canvas click (deselect or create element)
  const handleCanvasMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.target !== e.currentTarget && e.target !== viewportRef.current) return;

      // Handle panning
      if (e.button === 1 || activeTool === "hand" || spacePressed) {
        handlePanStart(e);
        return;
      }

      // Left click
      if (e.button === 0) {
        // Get position relative to canvas content
        const rect = viewportRef.current?.getBoundingClientRect();
        if (!rect) return;

        const x = (e.clientX - rect.left - viewport.x) / viewport.zoom;
        const y = (e.clientY - rect.top - viewport.y) / viewport.zoom;

        // Create element if tool is active (hand already handled above)
        if (activeTool !== "select") {
          handleAddElement(activeTool, { x, y });
          return;
        }

        // Start selection box
        setSelectedIds([]);
        selectionStart.current = { x: e.clientX, y: e.clientY };
        setSelectionBox({
          startX: x,
          startY: y,
          endX: x,
          endY: y,
        });
      }
    },
    [activeTool, spacePressed, viewport, handlePanStart, handleAddElement]
  );

  // Selection box dragging
  useEffect(() => {
    if (!selectionBox) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x = (e.clientX - rect.left - viewport.x) / viewport.zoom;
      const y = (e.clientY - rect.top - viewport.y) / viewport.zoom;

      setSelectionBox((prev) =>
        prev ? { ...prev, endX: x, endY: y } : null
      );
    };

    const handleMouseUp = () => {
      if (selectionBox) {
        // Select elements within selection box
        const selected = elements
          .filter((el) => !el.locked && isElementInSelectionBox(el, selectionBox))
          .map((el) => el.id);
        setSelectedIds(selected);
      }
      setSelectionBox(null);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [selectionBox, elements, viewport]);

  // ==================== KEYBOARD SHORTCUTS ====================

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const key = e.key.toLowerCase();

      // Space for panning
      if (e.code === "Space" && !spacePressed) {
        e.preventDefault();
        setSpacePressed(true);
        return;
      }

      // Tool shortcuts
      if (key === KEYBOARD_SHORTCUTS.select) {
        setActiveTool("select");
      } else if (key === KEYBOARD_SHORTCUTS.text) {
        setActiveTool("text");
      } else if (key === KEYBOARD_SHORTCUTS.note) {
        setActiveTool("note");
      } else if (key === KEYBOARD_SHORTCUTS.hand) {
        setActiveTool("hand");
      }

      // Delete
      if (KEYBOARD_SHORTCUTS.delete.includes(e.key)) {
        handleDeleteSelected();
      }

      // Duplicate
      if (KEYBOARD_SHORTCUTS.duplicate.includes(key) && selectedIds.length === 1) {
        handleDuplicateElement(selectedIds[0]);
      }

      // Undo/Redo
      if ((e.metaKey || e.ctrlKey) && key === KEYBOARD_SHORTCUTS.undo) {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      }
      if ((e.metaKey || e.ctrlKey) && KEYBOARD_SHORTCUTS.redo.includes(e.key)) {
        e.preventDefault();
        handleRedo();
      }

      // Select all
      if ((e.metaKey || e.ctrlKey) && key === KEYBOARD_SHORTCUTS.selectAll) {
        e.preventDefault();
        setSelectedIds(elements.filter((el) => !el.locked).map((el) => el.id));
      }

      // Escape - deselect
      if (e.key === KEYBOARD_SHORTCUTS.escape) {
        setSelectedIds([]);
        setActiveTool("select");
      }

      // Zoom
      if (KEYBOARD_SHORTCUTS.zoomIn.includes(key)) {
        handleZoomChange(viewport.zoom + CANVAS_ZOOM_LIMITS.step);
      }
      if (KEYBOARD_SHORTCUTS.zoomOut.includes(key)) {
        handleZoomChange(viewport.zoom - CANVAS_ZOOM_LIMITS.step);
      }
      if (key === KEYBOARD_SHORTCUTS.zoomFit) {
        handleFitToContent();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        setSpacePressed(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("keyup", handleKeyUp);
    };
  }, [
    spacePressed,
    selectedIds,
    elements,
    viewport.zoom,
    handleDeleteSelected,
    handleDuplicateElement,
    handleUndo,
    handleRedo,
    handleZoomChange,
    handleFitToContent,
  ]);

  // ==================== FILE DROP ====================

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFiles(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFiles(false);
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDraggingFiles(false);

      if (readOnly || !moodboardId) return;

      const files = Array.from(e.dataTransfer.files);
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return;

      // Calculate drop position
      const dropX = (e.clientX - rect.left - viewport.x) / viewport.zoom;
      const dropY = (e.clientY - rect.top - viewport.y) / viewport.zoom;

      // Process each file
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const isImage = file.type.startsWith("image/");
        const isVideo = file.type.startsWith("video/");

        if (!isImage && !isVideo) continue;

        // Create a temporary URL for the file
        const url = URL.createObjectURL(file);

        const elementType = isImage ? "image" : "video";
        const defaultElement = createDefaultElement(elementType, {
          x: dropX + i * 20,
          y: dropY + i * 20,
        });

        // Set the content
        if (isImage) {
          defaultElement.content = {
            ...defaultElement.content,
            src: url,
            alt: file.name,
          };
        } else {
          defaultElement.content = {
            ...defaultElement.content,
            videoSrc: url,
          };
        }

        defaultElement.z_index = getNextZIndex(elements) + i;

        const { data, error } = await addElement(moodboardId, defaultElement);
        if (error) {
          console.error("Failed to add dropped element:", error);
          continue;
        }

        if (data) {
          setElements((prev) => [...prev, data]);
        }
      }

      saveToHistory();
    },
    [moodboardId, elements, viewport, readOnly, saveToHistory]
  );

  // Handle upload button click
  const handleUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileInputChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || !moodboardId || readOnly) return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      // Drop in center
      const centerX = (rect.width / 2 - viewport.x) / viewport.zoom;
      const centerY = (rect.height / 2 - viewport.y) / viewport.zoom;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const isImage = file.type.startsWith("image/");
        const isVideo = file.type.startsWith("video/");

        if (!isImage && !isVideo) continue;

        const url = URL.createObjectURL(file);

        const elementType = isImage ? "image" : "video";
        const defaultElement = createDefaultElement(elementType, {
          x: centerX + i * 20 - 150,
          y: centerY + i * 20 - 100,
        });

        if (isImage) {
          defaultElement.content = { ...defaultElement.content, src: url, alt: file.name };
        } else {
          defaultElement.content = { ...defaultElement.content, videoSrc: url };
        }

        defaultElement.z_index = getNextZIndex(elements) + i;

        const { data, error } = await addElement(moodboardId, defaultElement);
        if (error) continue;
        if (data) {
          setElements((prev) => [...prev, data]);
          setSelectedIds([data.id]);
        }
      }

      saveToHistory();

      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [moodboardId, elements, viewport, readOnly, saveToHistory]
  );

  // ==================== MINIMAP ====================

  const minimapElements = useMemo(() => {
    if (elements.length === 0) return [];

    const boundingBox = getBoundingBox(elements);
    if (!boundingBox) return [];

    const scale = Math.min(
      150 / (boundingBox.width + 200),
      100 / (boundingBox.height + 200)
    );

    return elements.map((el) => ({
      id: el.id,
      x: (el.x - boundingBox.x + 100) * scale,
      y: (el.y - boundingBox.y + 100) * scale,
      width: el.width * scale,
      height: el.height * scale,
    }));
  }, [elements]);

  // ==================== RENDER ====================

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-bg">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="btn btn-primary"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={canvasRef}
      className={`
        relative w-full h-full overflow-hidden
        ${isPanning || spacePressed || activeTool === "hand" ? "cursor-grab" : ""}
        ${isPanning ? "cursor-grabbing" : ""}
      `}
      style={{ backgroundColor: moodboard?.background_color || "#1a1a1a" }}
      onWheel={handleWheel}
      onMouseDown={handleCanvasMouseDown}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Grid background */}
      {showGrid && (
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage: `
              linear-gradient(to right, #404040 1px, transparent 1px),
              linear-gradient(to bottom, #404040 1px, transparent 1px)
            `,
            backgroundSize: `${GRID_SIZE * viewport.zoom}px ${GRID_SIZE * viewport.zoom}px`,
            backgroundPosition: `${viewport.x}px ${viewport.y}px`,
          }}
        />
      )}

      {/* Canvas content */}
      <div
        ref={viewportRef}
        className="absolute inset-0"
        style={{
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
          transformOrigin: "0 0",
        }}
      >
        {/* Elements */}
        <AnimatePresence>
          {elements.map((element) => (
            <MoodboardElement
              key={element.id}
              element={element}
              isSelected={selectedIds.includes(element.id)}
              onSelect={handleSelectElement}
              onUpdate={handleUpdateElement}
              onDelete={handleDeleteElement}
              onDuplicate={handleDuplicateElement}
              onBringToFront={handleBringToFront}
              onSendToBack={handleSendToBack}
              onLock={handleLockElement}
              zoom={viewport.zoom}
              readOnly={readOnly}
            />
          ))}
        </AnimatePresence>

        {/* Selection box */}
        {selectionBox && (
          <div
            className="absolute border-2 border-orange bg-orange/10 pointer-events-none"
            style={{
              left: Math.min(selectionBox.startX, selectionBox.endX),
              top: Math.min(selectionBox.startY, selectionBox.endY),
              width: Math.abs(selectionBox.endX - selectionBox.startX),
              height: Math.abs(selectionBox.endY - selectionBox.startY),
            }}
          />
        )}
      </div>

      {/* Empty state */}
      {elements.length === 0 && !isDraggingFiles && <EmptyState />}

      {/* Drop zone overlay */}
      <AnimatePresence>
        {isDraggingFiles && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-orange/10 border-4 border-dashed border-orange flex items-center justify-center z-50 pointer-events-none"
          >
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-orange/20 flex items-center justify-center">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-orange">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>
              <p className="text-lg font-medium text-orange">Drop files here</p>
              <p className="text-sm text-text-muted">Images and videos supported</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toolbar */}
      {!readOnly && (
        <MoodboardToolbar
          activeTool={activeTool}
          onToolChange={setActiveTool}
          zoom={viewport.zoom}
          onZoomChange={handleZoomChange}
          showGrid={showGrid}
          onToggleGrid={() => setShowGrid((prev) => !prev)}
          canUndo={historyIndex >= 0}
          canRedo={historyIndex < history.length - 1}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onUpload={handleUpload}
          onFitToContent={handleFitToContent}
        />
      )}

      {/* Minimap */}
      {elements.length > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute bottom-4 left-4 w-40 h-28 bg-bg-card/90 border border-border rounded-xl overflow-hidden z-40"
        >
          <div className="relative w-full h-full p-2">
            {/* Minimap elements */}
            {minimapElements.map((el) => (
              <div
                key={el.id}
                className="absolute bg-orange/50 rounded-sm"
                style={{
                  left: el.x,
                  top: el.y,
                  width: Math.max(2, el.width),
                  height: Math.max(2, el.height),
                }}
              />
            ))}

            {/* Viewport indicator */}
            {canvasRef.current && elements.length > 0 && (
              <div
                className="absolute border border-white/50 bg-white/10 rounded-sm"
                style={{
                  // Simplified viewport indicator
                  left: "20%",
                  top: "20%",
                  width: "60%",
                  height: "60%",
                }}
              />
            )}
          </div>
        </motion.div>
      )}

      {/* Selection info */}
      {selectedIds.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-2 bg-bg-card border border-border rounded-xl text-sm text-text-secondary z-40"
        >
          {selectedIds.length} element{selectedIds.length > 1 ? "s" : ""} selected
        </motion.div>
      )}
    </div>
  );
}
