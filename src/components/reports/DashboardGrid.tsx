"use client";

import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import type { WidgetConfig, ReportData } from "@/lib/reports-types";
import StatWidget from "./widgets/StatWidget";
import ChartWidget from "./widgets/ChartWidget";
import TableWidget from "./widgets/TableWidget";
import HeatmapWidget from "./widgets/HeatmapWidget";
import ProgressRingWidget from "./widgets/ProgressRingWidget";
import ActivityWidget from "./widgets/ActivityWidget";

interface DashboardGridProps {
  widgets: WidgetConfig[];
  data: ReportData;
  editable?: boolean;
  onWidgetsChange?: (widgets: WidgetConfig[]) => void;
  columns?: number;
  rowHeight?: number;
  gap?: number;
}

interface DragState {
  widgetId: string | null;
  initialPos: { x: number; y: number };
  currentPos: { x: number; y: number };
  offset: { x: number; y: number };
}

interface ResizeState {
  widgetId: string | null;
  direction: "e" | "s" | "se" | null;
  initialSize: { w: number; h: number };
  initialMouse: { x: number; y: number };
}

export default function DashboardGrid({
  widgets,
  data,
  editable = false,
  onWidgetsChange,
  columns = 12,
  rowHeight = 80,
  gap = 16,
}: DashboardGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<DragState>({
    widgetId: null,
    initialPos: { x: 0, y: 0 },
    currentPos: { x: 0, y: 0 },
    offset: { x: 0, y: 0 },
  });
  const [resizeState, setResizeState] = useState<ResizeState>({
    widgetId: null,
    direction: null,
    initialSize: { w: 0, h: 0 },
    initialMouse: { x: 0, y: 0 },
  });
  const [hoveredWidget, setHoveredWidget] = useState<string | null>(null);

  // Calculate grid cell width
  const getCellWidth = useCallback(() => {
    if (!gridRef.current) return 100;
    return (gridRef.current.offsetWidth - (columns - 1) * gap) / columns;
  }, [columns, gap]);

  // Convert pixel position to grid position
  const pixelToGrid = useCallback(
    (px: number, cellSize: number) => {
      return Math.max(0, Math.round(px / (cellSize + gap)));
    },
    [gap]
  );

  // Handle drag start
  const handleDragStart = useCallback(
    (e: React.MouseEvent, widget: WidgetConfig) => {
      if (!editable) return;
      e.preventDefault();

      const rect = (e.target as HTMLElement).closest(".widget-container")?.getBoundingClientRect();
      if (!rect) return;

      setDragState({
        widgetId: widget.id,
        initialPos: { x: widget.position.x, y: widget.position.y },
        currentPos: { x: widget.position.x, y: widget.position.y },
        offset: { x: e.clientX - rect.left, y: e.clientY - rect.top },
      });
    },
    [editable]
  );

  // Handle drag move
  useEffect(() => {
    if (!dragState.widgetId) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!gridRef.current) return;

      const gridRect = gridRef.current.getBoundingClientRect();
      const cellWidth = getCellWidth();

      const x = pixelToGrid(e.clientX - gridRect.left - dragState.offset.x, cellWidth);
      const y = pixelToGrid(e.clientY - gridRect.top - dragState.offset.y, rowHeight);

      const widget = widgets.find((w) => w.id === dragState.widgetId);
      if (!widget) return;

      const maxX = columns - widget.position.w;
      const clampedX = Math.max(0, Math.min(x, maxX));
      const clampedY = Math.max(0, y);

      setDragState((prev) => ({
        ...prev,
        currentPos: { x: clampedX, y: clampedY },
      }));
    };

    const handleMouseUp = () => {
      if (dragState.widgetId && onWidgetsChange) {
        const updatedWidgets = widgets.map((w) =>
          w.id === dragState.widgetId
            ? { ...w, position: { ...w.position, x: dragState.currentPos.x, y: dragState.currentPos.y } }
            : w
        );
        onWidgetsChange(updatedWidgets);
      }
      setDragState({
        widgetId: null,
        initialPos: { x: 0, y: 0 },
        currentPos: { x: 0, y: 0 },
        offset: { x: 0, y: 0 },
      });
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [dragState, widgets, columns, getCellWidth, pixelToGrid, rowHeight, onWidgetsChange]);

  // Handle resize start
  const handleResizeStart = useCallback(
    (e: React.MouseEvent, widget: WidgetConfig, direction: "e" | "s" | "se") => {
      if (!editable) return;
      e.preventDefault();
      e.stopPropagation();

      setResizeState({
        widgetId: widget.id,
        direction,
        initialSize: { w: widget.position.w, h: widget.position.h },
        initialMouse: { x: e.clientX, y: e.clientY },
      });
    },
    [editable]
  );

  // Handle resize move
  useEffect(() => {
    if (!resizeState.widgetId) return;

    const handleMouseMove = (e: MouseEvent) => {
      const cellWidth = getCellWidth();

      const deltaX = e.clientX - resizeState.initialMouse.x;
      const deltaY = e.clientY - resizeState.initialMouse.y;

      const widget = widgets.find((w) => w.id === resizeState.widgetId);
      if (!widget) return;

      let newW = resizeState.initialSize.w;
      let newH = resizeState.initialSize.h;

      if (resizeState.direction === "e" || resizeState.direction === "se") {
        const deltaCols = Math.round(deltaX / (cellWidth + gap));
        newW = Math.max(2, Math.min(columns - widget.position.x, resizeState.initialSize.w + deltaCols));
      }

      if (resizeState.direction === "s" || resizeState.direction === "se") {
        const deltaRows = Math.round(deltaY / (rowHeight + gap));
        newH = Math.max(2, resizeState.initialSize.h + deltaRows);
      }

      if (onWidgetsChange) {
        const updatedWidgets = widgets.map((w) =>
          w.id === resizeState.widgetId ? { ...w, position: { ...w.position, w: newW, h: newH } } : w
        );
        onWidgetsChange(updatedWidgets);
      }
    };

    const handleMouseUp = () => {
      setResizeState({
        widgetId: null,
        direction: null,
        initialSize: { w: 0, h: 0 },
        initialMouse: { x: 0, y: 0 },
      });
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [resizeState, widgets, columns, getCellWidth, gap, rowHeight, onWidgetsChange]);

  // Calculate grid height
  const gridHeight = useMemo(() => {
    if (widgets.length === 0) return 400;
    const maxBottom = Math.max(...widgets.map((w) => w.position.y + w.position.h));
    return maxBottom * rowHeight + (maxBottom - 1) * gap + 40;
  }, [widgets, rowHeight, gap]);

  // Render widget content based on type
  const renderWidget = (widget: WidgetConfig) => {
    const commonProps = {
      title: widget.title,
      data,
      settings: widget.settings,
    };

    switch (widget.type) {
      case "stat":
        return <StatWidget metric={widget.metric} {...commonProps} />;
      case "line_chart":
      case "bar_chart":
      case "pie_chart":
        return <ChartWidget type={widget.type} metric={widget.metric} {...commonProps} />;
      case "table":
        return <TableWidget metric={widget.metric} {...commonProps} />;
      case "heatmap":
        return <HeatmapWidget {...commonProps} />;
      case "progress_ring":
        return <ProgressRingWidget metric={widget.metric} {...commonProps} />;
      case "activity_feed":
        return <ActivityWidget {...commonProps} />;
      default:
        return <div className="p-4 text-text-muted">Widget non supporte</div>;
    }
  };

  return (
    <div
      ref={gridRef}
      className="relative w-full"
      style={{ minHeight: gridHeight }}
    >
      {/* Grid background (visible in edit mode) */}
      {editable && (
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage: `
              repeating-linear-gradient(0deg, var(--border) 0px, var(--border) 1px, transparent 1px, transparent ${rowHeight + gap}px),
              repeating-linear-gradient(90deg, var(--border) 0px, var(--border) 1px, transparent 1px, transparent calc((100% - ${(columns - 1) * gap}px) / ${columns} + ${gap}px))
            `,
          }}
        />
      )}

      {/* Widgets */}
      {widgets.map((widget) => {
        const isDragging = dragState.widgetId === widget.id;
        const isResizing = resizeState.widgetId === widget.id;
        const isHovered = hoveredWidget === widget.id;

        const position = isDragging ? dragState.currentPos : widget.position;

        const cellWidth = getCellWidth();
        const left = position.x * (cellWidth + gap);
        const top = position.y * (rowHeight + gap);
        const width = widget.position.w * cellWidth + (widget.position.w - 1) * gap;
        const height = widget.position.h * rowHeight + (widget.position.h - 1) * gap;

        return (
          <div
            key={widget.id}
            className={`widget-container absolute transition-shadow ${
              isDragging ? "z-50 shadow-2xl" : "z-10"
            } ${isResizing ? "z-50" : ""} ${editable ? "cursor-move" : ""}`}
            style={{
              left,
              top,
              width,
              height,
              transition: isDragging || isResizing ? "none" : "all 0.2s ease",
            }}
            onMouseEnter={() => editable && setHoveredWidget(widget.id)}
            onMouseLeave={() => setHoveredWidget(null)}
          >
            <div
              className={`w-full h-full rounded-xl bg-bg-card border transition-all overflow-hidden ${
                isDragging || isResizing
                  ? "border-orange shadow-[0_8px_30px_rgba(255,102,0,0.2)]"
                  : isHovered && editable
                  ? "border-orange/50"
                  : "border-border"
              }`}
            >
              {/* Drag handle */}
              {editable && (
                <div
                  className="absolute top-0 left-0 right-0 h-8 flex items-center justify-center cursor-move z-20 opacity-0 hover:opacity-100 transition-opacity bg-gradient-to-b from-bg-card/80 to-transparent"
                  onMouseDown={(e) => handleDragStart(e, widget)}
                >
                  <div className="flex gap-1">
                    <div className="w-1 h-1 rounded-full bg-text-muted" />
                    <div className="w-1 h-1 rounded-full bg-text-muted" />
                    <div className="w-1 h-1 rounded-full bg-text-muted" />
                  </div>
                </div>
              )}

              {/* Widget content */}
              <div className="w-full h-full">{renderWidget(widget)}</div>

              {/* Resize handles */}
              {editable && (
                <>
                  {/* Right edge */}
                  <div
                    className="absolute top-2 right-0 bottom-2 w-2 cursor-e-resize opacity-0 hover:opacity-100 hover:bg-orange/20 transition-all rounded-r-lg"
                    onMouseDown={(e) => handleResizeStart(e, widget, "e")}
                  />
                  {/* Bottom edge */}
                  <div
                    className="absolute left-2 right-2 bottom-0 h-2 cursor-s-resize opacity-0 hover:opacity-100 hover:bg-orange/20 transition-all rounded-b-lg"
                    onMouseDown={(e) => handleResizeStart(e, widget, "s")}
                  />
                  {/* Corner */}
                  <div
                    className="absolute right-0 bottom-0 w-4 h-4 cursor-se-resize opacity-0 hover:opacity-100 hover:bg-orange/30 transition-all rounded-br-lg"
                    onMouseDown={(e) => handleResizeStart(e, widget, "se")}
                  >
                    <svg
                      className="absolute right-1 bottom-1 w-2 h-2 text-text-muted"
                      viewBox="0 0 6 6"
                    >
                      <path d="M6 0L0 6M6 3L3 6M6 6L6 6" stroke="currentColor" strokeWidth="1" />
                    </svg>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })}

      {/* Drag placeholder */}
      {dragState.widgetId && (
        <div
          className="absolute rounded-xl bg-orange/10 border-2 border-dashed border-orange/50 pointer-events-none"
          style={{
            left: dragState.currentPos.x * (getCellWidth() + gap),
            top: dragState.currentPos.y * (rowHeight + gap),
            width:
              widgets.find((w) => w.id === dragState.widgetId)!.position.w * getCellWidth() +
              (widgets.find((w) => w.id === dragState.widgetId)!.position.w - 1) * gap,
            height:
              widgets.find((w) => w.id === dragState.widgetId)!.position.h * rowHeight +
              (widgets.find((w) => w.id === dragState.widgetId)!.position.h - 1) * gap,
          }}
        />
      )}
    </div>
  );
}
