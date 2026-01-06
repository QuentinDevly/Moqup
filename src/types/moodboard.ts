// Moodboard TypeScript Types

export type MoodboardElementType =
  | "image"
  | "video"
  | "text"
  | "shape"
  | "note"
  | "link";

export type ShapeType =
  | "rectangle"
  | "circle"
  | "triangle"
  | "line"
  | "arrow";

export type TextAlignment = "left" | "center" | "right";

export type NoteFontSize = "small" | "medium" | "large";

export type ToolType =
  | "select"
  | "text"
  | "note"
  | "shape"
  | "hand";

// Database schema types
export interface Moodboard {
  id: string;
  space_id: string | null;
  project_id: string;
  name: string;
  description: string | null;
  background_color: string;
  canvas_width: number;
  canvas_height: number;
  created_at: string;
  updated_at: string;
}

export interface MoodboardElementContent {
  // Image content
  src?: string;
  alt?: string;
  fit?: "contain" | "cover" | "fill";

  // Video content
  videoSrc?: string;
  poster?: string;
  autoPlay?: boolean;
  loop?: boolean;
  muted?: boolean;

  // Text content
  text?: string;
  fontSize?: number;
  fontWeight?: number;
  fontFamily?: string;
  textAlign?: TextAlignment;
  lineHeight?: number;

  // Note content
  noteText?: string;
  noteFontSize?: NoteFontSize;

  // Shape content
  shapeType?: ShapeType;

  // Link content
  url?: string;
  linkTitle?: string;
  linkDescription?: string;
  linkImage?: string;
}

export interface MoodboardElementStyle {
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  opacity?: number;
  color?: string;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
}

export interface MoodboardElement {
  id: string;
  moodboard_id: string;
  type: MoodboardElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  z_index: number;
  content: MoodboardElementContent;
  style: MoodboardElementStyle;
  locked: boolean;
  visible: boolean;
  created_at: string;
  updated_at: string;
}

// UI State types
export interface CanvasViewport {
  x: number;
  y: number;
  zoom: number;
}

export interface SelectionBox {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export interface ResizeHandle {
  position:
    | "top-left"
    | "top"
    | "top-right"
    | "right"
    | "bottom-right"
    | "bottom"
    | "bottom-left"
    | "left";
  cursor: string;
}

export interface DragState {
  isDragging: boolean;
  startX: number;
  startY: number;
  elementStartX: number;
  elementStartY: number;
}

export interface ResizeState {
  isResizing: boolean;
  handle: ResizeHandle["position"] | null;
  startX: number;
  startY: number;
  startWidth: number;
  startHeight: number;
  startElementX: number;
  startElementY: number;
}

export interface RotateState {
  isRotating: boolean;
  startAngle: number;
  centerX: number;
  centerY: number;
}

// History for undo/redo
export interface HistoryState {
  elements: MoodboardElement[];
  timestamp: number;
}

// Canvas state
export interface MoodboardState {
  moodboard: Moodboard | null;
  elements: MoodboardElement[];
  selectedIds: string[];
  viewport: CanvasViewport;
  activeTool: ToolType;
  showGrid: boolean;
  isLoading: boolean;
  error: string | null;
  history: HistoryState[];
  historyIndex: number;
}

// Props types for components
export interface MoodboardCanvasProps {
  spaceId?: string;
  projectId: string;
  moodboardId?: string;
  onSave?: () => void;
  readOnly?: boolean;
}

export interface MoodboardElementProps {
  element: MoodboardElement;
  isSelected: boolean;
  onSelect: (id: string, addToSelection?: boolean) => void;
  onUpdate: (id: string, updates: Partial<MoodboardElement>) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onLock: (id: string) => void;
  zoom: number;
  readOnly?: boolean;
}

export interface ElementComponentProps {
  element: MoodboardElement;
  isEditing: boolean;
  onStartEdit: () => void;
  onEndEdit: () => void;
  onContentChange: (content: Partial<MoodboardElementContent>) => void;
  onStyleChange: (style: Partial<MoodboardElementStyle>) => void;
}

export interface MoodboardToolbarProps {
  activeTool: ToolType;
  onToolChange: (tool: ToolType) => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onUpload: () => void;
  onFitToContent: () => void;
}

// Context menu
export interface ContextMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  shortcut?: string;
  disabled?: boolean;
  danger?: boolean;
  onClick: () => void;
}

export interface ContextMenuState {
  isOpen: boolean;
  x: number;
  y: number;
  items: ContextMenuItem[];
}

// Default values
export const DEFAULT_MOODBOARD: Omit<Moodboard, "id" | "created_at" | "updated_at"> = {
  space_id: null,
  project_id: "",
  name: "Untitled Moodboard",
  description: null,
  background_color: "#1a1a1a",
  canvas_width: 4000,
  canvas_height: 3000,
};

export const DEFAULT_ELEMENT_STYLE: MoodboardElementStyle = {
  backgroundColor: "transparent",
  borderColor: "transparent",
  borderWidth: 0,
  borderRadius: 0,
  opacity: 1,
  color: "#ffffff",
};

export const NOTE_COLORS = [
  { name: "Yellow", value: "#fef3c7", textColor: "#92400e" },
  { name: "Green", value: "#d1fae5", textColor: "#065f46" },
  { name: "Blue", value: "#dbeafe", textColor: "#1e40af" },
  { name: "Purple", value: "#ede9fe", textColor: "#5b21b6" },
  { name: "Pink", value: "#fce7f3", textColor: "#9d174d" },
  { name: "Orange", value: "#ffedd5", textColor: "#c2410c" },
] as const;

export const CANVAS_ZOOM_LIMITS = {
  min: 0.1,
  max: 4,
  step: 0.1,
};

export const GRID_SIZE = 20;

export const RESIZE_HANDLES: ResizeHandle[] = [
  { position: "top-left", cursor: "nwse-resize" },
  { position: "top", cursor: "ns-resize" },
  { position: "top-right", cursor: "nesw-resize" },
  { position: "right", cursor: "ew-resize" },
  { position: "bottom-right", cursor: "nwse-resize" },
  { position: "bottom", cursor: "ns-resize" },
  { position: "bottom-left", cursor: "nesw-resize" },
  { position: "left", cursor: "ew-resize" },
];

// Keyboard shortcuts
export const KEYBOARD_SHORTCUTS = {
  select: "v",
  text: "t",
  note: "n",
  hand: "h",
  delete: ["Delete", "Backspace"] as string[],
  duplicate: ["d", "D"] as string[],
  undo: "z",
  redo: ["y", "Z"] as string[],
  selectAll: "a",
  escape: "Escape",
  zoomIn: ["+", "="] as string[],
  zoomOut: ["-", "_"] as string[],
  zoomFit: "0",
};
