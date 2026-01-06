"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  WorkflowStepWithAssignees,
  File,
} from "@/types/database";
import { useWorkflowKanban } from "@/hooks/useWorkflow";
import { formatDeadline, isDeadlineOverdue, isDeadlineApproaching } from "@/lib/workflows";

interface WorkflowKanbanProps {
  projectId: string;
  workflowId: string;
  onFileClick?: (fileId: string) => void;
}

export default function WorkflowKanban({
  projectId,
  workflowId,
  onFileClick,
}: WorkflowKanbanProps) {
  const { steps, filesByStep, loading, error, moveFile } = useWorkflowKanban(
    projectId,
    workflowId
  );

  const [activeFile, setActiveFile] = useState<File | null>(null);
  const [activeStepId, setActiveStepId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { active } = event;
    const fileId = active.id as string;

    // Find the file across all steps
    for (const [stepId, files] of filesByStep.entries()) {
      const file = files.find((f) => f.id === fileId);
      if (file) {
        setActiveFile(file);
        setActiveStepId(stepId);
        break;
      }
    }
  }, [filesByStep]);

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;

      if (over && active.id !== over.id) {
        const fileId = active.id as string;
        const overId = over.id as string;

        // Check if dropping on a step column
        const targetStep = steps.find((s) => s.id === overId);
        if (targetStep) {
          await moveFile(fileId, targetStep.id);
        }
      }

      setActiveFile(null);
      setActiveStepId(null);
    },
    [steps, moveFile]
  );

  const handleDragOver = useCallback((event: DragOverEvent) => {
    const { over } = event;
    if (over) {
      // Highlight column being dragged over
    }
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-error">{error.message}</p>
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 -mx-4 px-4">
        {steps.map((step) => (
          <KanbanColumn
            key={step.id}
            step={step}
            files={filesByStep.get(step.id) || []}
            onFileClick={onFileClick}
          />
        ))}
      </div>

      <DragOverlay>
        {activeFile ? (
          <KanbanCard file={activeFile} isDragging />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

// Kanban column component
interface KanbanColumnProps {
  step: WorkflowStepWithAssignees;
  files: File[];
  onFileClick?: (fileId: string) => void;
}

function KanbanColumn({ step, files, onFileClick }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useSortable({
    id: step.id,
    data: { type: "column" },
  });

  return (
    <div
      ref={setNodeRef}
      className={`
        flex-shrink-0 w-72 bg-surface rounded-xl border transition-all
        ${isOver ? "border-orange bg-orange/5" : "border-border-light"}
      `}
    >
      {/* Column header */}
      <div
        className="p-4 border-b border-border-light"
        style={{ borderColor: `${step.color}30` }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: step.color }}
            />
            <h3 className="font-medium text-text">{step.name}</h3>
          </div>
          <span className="text-sm text-text-muted bg-surface-hover px-2 py-0.5 rounded-lg">
            {files.length}
          </span>
        </div>
      </div>

      {/* Column content */}
      <SortableContext
        items={files.map((f) => f.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="p-2 space-y-2 min-h-[200px] max-h-[calc(100vh-300px)] overflow-y-auto">
          {files.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-text-muted text-sm">
              Aucun fichier
            </div>
          ) : (
            files.map((file) => (
              <SortableCard
                key={file.id}
                file={file}
                onClick={() => onFileClick?.(file.id)}
              />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  );
}

// Sortable card wrapper
interface SortableCardProps {
  file: File;
  onClick?: () => void;
}

function SortableCard({ file, onClick }: SortableCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: file.id,
    data: { type: "card", file },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
    >
      <KanbanCard file={file} isDragging={isDragging} />
    </div>
  );
}

// Kanban card component
interface KanbanCardProps {
  file: File & { workflow_status?: any[] };
  isDragging?: boolean;
  onClick?: () => void;
}

function KanbanCard({ file, isDragging, onClick }: KanbanCardProps) {
  const workflowStatus = file.workflow_status?.[0];
  const deadline = workflowStatus?.deadline_at;
  const isOverdue = isDeadlineOverdue(deadline);
  const isApproaching = isDeadlineApproaching(deadline);

  return (
    <motion.div
      className={`
        p-3 rounded-xl bg-bg border border-border-light cursor-pointer
        transition-all hover:border-orange/50
        ${isDragging ? "opacity-50 shadow-lg" : ""}
      `}
      onClick={onClick}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      {/* Thumbnail */}
      {file.thumbnail_url && (
        <div className="relative aspect-video rounded-lg overflow-hidden mb-3 bg-surface-hover">
          <img
            src={file.thumbnail_url}
            alt={file.title}
            className="w-full h-full object-cover"
          />
          {/* Type badge */}
          <div className="absolute top-2 left-2">
            <span className="badge badge-muted text-xs">
              {file.type === "image" && "Image"}
              {file.type === "video" && "Video"}
              {file.type === "pdf" && "PDF"}
            </span>
          </div>
        </div>
      )}

      {/* Title */}
      <h4 className="font-medium text-text text-sm line-clamp-2 mb-2">
        {file.title}
      </h4>

      {/* Meta info */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-text-muted">v{file.version}</span>

        {/* Deadline */}
        {deadline && (
          <span
            className={`
              flex items-center gap-1 px-2 py-0.5 rounded-lg
              ${isOverdue ? "bg-error/10 text-error" : ""}
              ${isApproaching && !isOverdue ? "bg-warning/10 text-warning" : ""}
              ${!isOverdue && !isApproaching ? "bg-surface-hover text-text-muted" : ""}
            `}
          >
            <svg
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            {formatDeadline(deadline)}
          </span>
        )}
      </div>
    </motion.div>
  );
}

// Kanban filter bar
interface KanbanFiltersProps {
  assignees: { id: string; name: string }[];
  selectedAssignee: string | null;
  onAssigneeChange: (assigneeId: string | null) => void;
}

export function KanbanFilters({
  assignees,
  selectedAssignee,
  onAssigneeChange,
}: KanbanFiltersProps) {
  return (
    <div className="flex items-center gap-4 mb-4">
      <div className="flex items-center gap-2">
        <span className="text-sm text-text-secondary">Assigne:</span>
        <select
          value={selectedAssignee || ""}
          onChange={(e) =>
            onAssigneeChange(e.target.value || null)
          }
          className="input py-1.5 pr-8"
        >
          <option value="">Tous</option>
          {assignees.map((assignee) => (
            <option key={assignee.id} value={assignee.id}>
              {assignee.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

// Empty state component
export function KanbanEmptyState({
  onCreateWorkflow,
}: {
  onCreateWorkflow?: () => void;
}) {
  return (
    <div className="text-center py-12">
      <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-surface-hover flex items-center justify-center">
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--text-muted)"
          strokeWidth="1.5"
        >
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      </div>
      <h3 className="text-title mb-2">Aucun workflow configure</h3>
      <p className="text-text-secondary mb-6 max-w-md mx-auto">
        Configurez un workflow pour suivre l'avancement de vos fichiers de maniere
        visuelle avec la vue Kanban.
      </p>
      {onCreateWorkflow && (
        <button
          onClick={onCreateWorkflow}
          className="btn btn-primary"
        >
          Configurer un workflow
        </button>
      )}
    </div>
  );
}

// Workflow selector for Kanban view
interface WorkflowSelectorProps {
  workflows: { id: string; name: string; is_default: boolean }[];
  selectedId: string | null;
  onChange: (workflowId: string) => void;
}

export function WorkflowSelector({
  workflows,
  selectedId,
  onChange,
}: WorkflowSelectorProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-text-secondary">Workflow:</span>
      <select
        value={selectedId || ""}
        onChange={(e) => onChange(e.target.value)}
        className="input py-1.5 pr-8"
      >
        {workflows.map((workflow) => (
          <option key={workflow.id} value={workflow.id}>
            {workflow.name}
            {workflow.is_default ? " (defaut)" : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
