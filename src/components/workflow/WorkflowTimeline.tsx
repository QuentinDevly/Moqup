"use client";

import { motion } from "framer-motion";
import {
  WorkflowHistoryWithSteps,
  WorkflowApproval,
  WorkflowStep,
  FileWorkflowStatusWithDetails,
} from "@/types/database";
import { formatDeadline, isDeadlineOverdue } from "@/lib/workflows";

interface WorkflowTimelineProps {
  status: FileWorkflowStatusWithDetails;
  compact?: boolean;
}

export default function WorkflowTimeline({
  status,
  compact = false,
}: WorkflowTimelineProps) {
  const { history, approvals, current_step, workflow } = status;

  // Combine history and approvals into a single timeline
  const timelineItems: TimelineItem[] = [];

  // Add history items
  for (const item of history || []) {
    timelineItems.push({
      type: "transition",
      timestamp: item.created_at,
      data: item,
    });
  }

  // Add approval items
  for (const approval of approvals || []) {
    timelineItems.push({
      type: "approval",
      timestamp: approval.created_at,
      data: approval,
    });
  }

  // Sort by timestamp descending (most recent first)
  timelineItems.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  if (compact) {
    return (
      <CompactTimeline
        items={timelineItems}
        currentStep={current_step}
        deadline={status.deadline_at}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Current status header */}
      <div className="flex items-center justify-between p-4 rounded-xl bg-surface border border-border-light">
        <div className="flex items-center gap-3">
          {current_step && (
            <>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{
                  backgroundColor: `${current_step.color}20`,
                  color: current_step.color,
                }}
              >
                <StepIcon icon={current_step.icon} />
              </div>
              <div>
                <div className="font-medium text-text">{current_step.name}</div>
                <div className="text-sm text-text-secondary">
                  {status.completed_at ? "Termine" : "En cours"}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Deadline indicator */}
        {status.deadline_at && !status.completed_at && (
          <div
            className={`
              flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm
              ${
                isDeadlineOverdue(status.deadline_at)
                  ? "bg-error/10 text-error"
                  : "bg-surface-hover text-text-secondary"
              }
            `}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            {formatDeadline(status.deadline_at)}
          </div>
        )}

        {status.completed_at && (
          <span className="badge badge-success">Approuve</span>
        )}
      </div>

      {/* Timeline */}
      <div className="relative">
        {/* Vertical line */}
        <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-border-light" />

        {/* Timeline items */}
        <div className="space-y-4">
          {timelineItems.map((item, index) => (
            <TimelineEntry key={`${item.type}-${index}`} item={item} />
          ))}

          {/* Started marker */}
          <div className="relative flex items-start gap-4 pl-2">
            <div className="w-6 h-6 rounded-full bg-surface-hover border-2 border-border-light flex items-center justify-center z-10">
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--text-muted)"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" />
              </svg>
            </div>
            <div className="pt-0.5">
              <div className="text-sm text-text-muted">Workflow demarre</div>
              <div className="text-xs text-text-muted mt-0.5">
                {formatDate(status.started_at)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Timeline item type
interface TimelineItem {
  type: "transition" | "approval";
  timestamp: string;
  data: WorkflowHistoryWithSteps | WorkflowApproval;
}

// Timeline entry component
function TimelineEntry({ item }: { item: TimelineItem }) {
  if (item.type === "transition") {
    return <TransitionEntry data={item.data as WorkflowHistoryWithSteps} />;
  }
  return <ApprovalEntry data={item.data as WorkflowApproval} />;
}

// Transition entry
function TransitionEntry({ data }: { data: WorkflowHistoryWithSteps }) {
  const getActionIcon = () => {
    switch (data.action) {
      case "advance":
        return (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M5 12h14" />
            <path d="M12 5l7 7-7 7" />
          </svg>
        );
      case "reject":
        return (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M19 12H5" />
            <path d="M12 19l-7-7 7-7" />
          </svg>
        );
      case "complete":
        return (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        );
      default:
        return (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10" />
          </svg>
        );
    }
  };

  const getActionLabel = () => {
    switch (data.action) {
      case "advance":
        return "Passe a";
      case "reject":
        return "Rejete vers";
      case "complete":
        return "Workflow termine";
      case "reset":
        return "Reinitialise vers";
      default:
        return "Transition";
    }
  };

  const getActionColor = () => {
    switch (data.action) {
      case "advance":
      case "complete":
        return "var(--success)";
      case "reject":
        return "var(--error)";
      default:
        return "var(--text-muted)";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className="relative flex items-start gap-4 pl-2"
    >
      {/* Icon */}
      <div
        className="w-6 h-6 rounded-full flex items-center justify-center z-10"
        style={{ backgroundColor: `${getActionColor()}20`, color: getActionColor() }}
      >
        {getActionIcon()}
      </div>

      {/* Content */}
      <div className="flex-1 pt-0.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-text">{getActionLabel()}</span>
          {data.to_step && (
            <span
              className="text-sm font-medium"
              style={{ color: data.to_step.color }}
            >
              {data.to_step.name}
            </span>
          )}
        </div>

        {data.triggered_by_name && (
          <div className="text-xs text-text-muted mt-0.5">
            par {data.triggered_by_name}
          </div>
        )}

        {data.comment && (
          <div className="mt-2 p-3 rounded-lg bg-surface-hover text-sm text-text-secondary">
            {data.comment}
          </div>
        )}

        <div className="text-xs text-text-muted mt-1">
          {formatDate(data.created_at)}
        </div>
      </div>
    </motion.div>
  );
}

// Approval entry
function ApprovalEntry({ data }: { data: WorkflowApproval }) {
  const getActionIcon = () => {
    switch (data.action) {
      case "approve":
        return (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
          </svg>
        );
      case "reject":
        return (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17" />
          </svg>
        );
      case "request_changes":
        return (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
        );
      default:
        return null;
    }
  };

  const getActionLabel = () => {
    switch (data.action) {
      case "approve":
        return "Approuve";
      case "reject":
        return "Rejete";
      case "request_changes":
        return "Demande de modifications";
      default:
        return "Action";
    }
  };

  const getActionColor = () => {
    switch (data.action) {
      case "approve":
        return "var(--success)";
      case "reject":
        return "var(--error)";
      case "request_changes":
        return "var(--warning)";
      default:
        return "var(--text-muted)";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className="relative flex items-start gap-4 pl-2"
    >
      {/* Icon */}
      <div
        className="w-6 h-6 rounded-full flex items-center justify-center z-10"
        style={{ backgroundColor: `${getActionColor()}20`, color: getActionColor() }}
      >
        {getActionIcon()}
      </div>

      {/* Content */}
      <div className="flex-1 pt-0.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-text">
            {data.approved_by_name}
          </span>
          <span
            className="text-sm px-2 py-0.5 rounded-lg"
            style={{
              backgroundColor: `${getActionColor()}15`,
              color: getActionColor(),
            }}
          >
            {getActionLabel()}
          </span>
        </div>

        {data.approved_by_email && (
          <div className="text-xs text-text-muted mt-0.5">
            {data.approved_by_email}
          </div>
        )}

        {data.comment && (
          <div className="mt-2 p-3 rounded-lg bg-surface-hover text-sm text-text-secondary">
            "{data.comment}"
          </div>
        )}

        <div className="text-xs text-text-muted mt-1">
          {formatDate(data.created_at)}
        </div>
      </div>
    </motion.div>
  );
}

// Compact timeline for inline display
function CompactTimeline({
  items,
  currentStep,
  deadline,
}: {
  items: TimelineItem[];
  currentStep: WorkflowStep | null;
  deadline: string | null;
}) {
  const recentItems = items.slice(0, 3);

  return (
    <div className="space-y-3">
      {/* Current step indicator */}
      {currentStep && (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-surface-hover">
          <div
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: currentStep.color }}
          />
          <span className="text-sm text-text">{currentStep.name}</span>
          {deadline && (
            <span
              className={`text-xs ml-auto ${
                isDeadlineOverdue(deadline) ? "text-error" : "text-text-muted"
              }`}
            >
              {formatDeadline(deadline)}
            </span>
          )}
        </div>
      )}

      {/* Recent activity */}
      {recentItems.map((item, index) => (
        <div
          key={`${item.type}-${index}`}
          className="flex items-center gap-2 text-sm"
        >
          {item.type === "approval" ? (
            <>
              <span className="text-text-secondary">
                {(item.data as WorkflowApproval).approved_by_name}
              </span>
              <span
                className={`
                  ${
                    (item.data as WorkflowApproval).action === "approve"
                      ? "text-success"
                      : "text-error"
                  }
                `}
              >
                {(item.data as WorkflowApproval).action === "approve"
                  ? "a approuve"
                  : "a rejete"}
              </span>
            </>
          ) : (
            <span className="text-text-secondary">
              Transition vers{" "}
              {(item.data as WorkflowHistoryWithSteps).to_step?.name}
            </span>
          )}
        </div>
      ))}

      {items.length > 3 && (
        <div className="text-xs text-text-muted">
          +{items.length - 3} autres evenements
        </div>
      )}
    </div>
  );
}

// Helper: format date
function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  // Less than 1 minute
  if (diff < 60 * 1000) {
    return "A l'instant";
  }

  // Less than 1 hour
  if (diff < 60 * 60 * 1000) {
    const minutes = Math.floor(diff / (60 * 1000));
    return `Il y a ${minutes} min`;
  }

  // Less than 24 hours
  if (diff < 24 * 60 * 60 * 1000) {
    const hours = Math.floor(diff / (60 * 60 * 1000));
    return `Il y a ${hours}h`;
  }

  // Less than 7 days
  if (diff < 7 * 24 * 60 * 60 * 1000) {
    const days = Math.floor(diff / (24 * 60 * 60 * 1000));
    return `Il y a ${days}j`;
  }

  // Format as date
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

// Step icon component (simplified version)
function StepIcon({ icon }: { icon: string }) {
  const props = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
  };

  switch (icon) {
    case "check":
      return (
        <svg {...props}>
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );
    case "eye":
      return (
        <svg {...props}>
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "file":
      return (
        <svg {...props}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
        </svg>
      );
  }
}

// Workflow progress bar
interface WorkflowProgressBarProps {
  steps: WorkflowStep[];
  currentStepId: string | null;
  completedAt: string | null;
}

export function WorkflowProgressBar({
  steps,
  currentStepId,
  completedAt,
}: WorkflowProgressBarProps) {
  const currentIndex = steps.findIndex((s) => s.id === currentStepId);
  const progress = completedAt
    ? 100
    : currentIndex >= 0
    ? ((currentIndex + 1) / steps.length) * 100
    : 0;

  return (
    <div className="space-y-2">
      {/* Progress bar */}
      <div className="h-2 bg-surface-hover rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-orange to-success rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>

      {/* Step indicators */}
      <div className="flex justify-between">
        {steps.map((step, index) => {
          const isCompleted = completedAt || index < currentIndex;
          const isCurrent = step.id === currentStepId;

          return (
            <div
              key={step.id}
              className="flex flex-col items-center"
              style={{ width: `${100 / steps.length}%` }}
            >
              <div
                className={`
                  w-3 h-3 rounded-full transition-all
                  ${isCompleted ? "" : isCurrent ? "ring-2 ring-offset-2 ring-offset-bg" : "opacity-30"}
                `}
                style={{
                  backgroundColor: step.color,
                  ...(isCurrent && { "--tw-ring-color": step.color }),
                } as React.CSSProperties}
              />
              <span
                className={`
                  text-xs mt-1 text-center truncate max-w-full
                  ${isCurrent ? "text-text font-medium" : "text-text-muted"}
                `}
              >
                {step.name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Approval buttons component
interface ApprovalButtonsProps {
  onApprove: () => void;
  onReject: () => void;
  onRequestChanges?: () => void;
  loading?: boolean;
  disabled?: boolean;
  requireComment?: boolean;
}

export function ApprovalButtons({
  onApprove,
  onReject,
  onRequestChanges,
  loading,
  disabled,
}: ApprovalButtonsProps) {
  return (
    <div className="flex items-center gap-2">
      <motion.button
        onClick={onApprove}
        disabled={disabled || loading}
        className="btn bg-success hover:bg-success/90 text-white disabled:opacity-50"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="mr-1"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
        Approuver
      </motion.button>

      {onRequestChanges && (
        <motion.button
          onClick={onRequestChanges}
          disabled={disabled || loading}
          className="btn bg-warning hover:bg-warning/90 text-black disabled:opacity-50"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="mr-1"
          >
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
          Modifications
        </motion.button>
      )}

      <motion.button
        onClick={onReject}
        disabled={disabled || loading}
        className="btn bg-error hover:bg-error/90 text-white disabled:opacity-50"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="mr-1"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
        Rejeter
      </motion.button>
    </div>
  );
}
