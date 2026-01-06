"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  WorkflowStepWithAssignees,
  WorkflowTransitionRule,
  WORKFLOW_COLORS,
  WORKFLOW_ICONS,
  WorkflowIcon,
} from "@/types/database";
import { getTransitionRuleLabel } from "@/lib/workflows";

interface WorkflowStepProps {
  step: WorkflowStepWithAssignees;
  isFirst?: boolean;
  isLast?: boolean;
  isActive?: boolean;
  isCompleted?: boolean;
  isDragging?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  showConnector?: boolean;
  compact?: boolean;
}

// Icon components
const StepIcon = ({ icon, className }: { icon: string; className?: string }) => {
  const iconProps = { className: className || "w-5 h-5", strokeWidth: 2 };

  switch (icon) {
    case "file":
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      );
    case "eye":
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "check":
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );
    case "users":
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "user":
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      );
    case "palette":
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <circle cx="13.5" cy="6.5" r="2.5" />
          <circle cx="19" cy="11.5" r="2.5" />
          <circle cx="6.5" cy="12.5" r="2.5" />
          <circle cx="17.5" cy="17.5" r="2.5" />
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.555C21.965 6.012 17.461 2 12 2z" />
        </svg>
      );
    case "shield":
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
    case "stamp":
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M5 22h14" />
          <path d="M19.27 13.73A2.5 2.5 0 0 0 17.5 13h-11A2.5 2.5 0 0 0 4 15.5V17a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1.5a2.5 2.5 0 0 0-.73-1.77z" />
          <path d="M14 13V8.5C14 7 15 7 15 5a3 3 0 0 0-6 0c0 2 1 2 1 3.5V13" />
        </svg>
      );
    case "clock":
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      );
    case "star":
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      );
    case "flag":
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
          <line x1="4" y1="22" x2="4" y2="15" />
        </svg>
      );
    case "lock":
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );
    case "unlock":
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 9.9-1" />
        </svg>
      );
    case "send":
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <line x1="22" y1="2" x2="11" y2="13" />
          <polygon points="22 2 15 22 11 13 2 9 22 2" />
        </svg>
      );
    case "message":
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    default:
      return (
        <svg {...iconProps} viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <circle cx="12" cy="12" r="10" />
        </svg>
      );
  }
};

export default function WorkflowStep({
  step,
  isFirst = false,
  isLast = false,
  isActive = false,
  isCompleted = false,
  isDragging = false,
  onEdit,
  onDelete,
  showConnector = true,
  compact = false,
}: WorkflowStepProps) {
  const [showMenu, setShowMenu] = useState(false);

  const getAssigneeLabel = () => {
    if (!step.assignees || step.assignees.length === 0) {
      return "Non assigne";
    }

    const firstAssignee = step.assignees[0];
    if (firstAssignee.assignee_type === "client") {
      return "Client";
    }
    if (firstAssignee.assignee_type === "role") {
      const roleLabels: Record<string, string> = {
        owner: "Proprietaire",
        admin: "Admin",
        editor: "Editeur",
        viewer: "Lecteur",
      };
      return roleLabels[firstAssignee.assignee_value] || firstAssignee.assignee_value;
    }
    return firstAssignee.assignee_value;
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <div
          className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: `${step.color}20`, color: step.color }}
        >
          <StepIcon icon={step.icon} className="w-3 h-3" />
        </div>
        <span className="text-sm text-text truncate">{step.name}</span>
      </div>
    );
  }

  return (
    <div className="relative flex items-start">
      {/* Connector line */}
      {showConnector && !isFirst && (
        <div
          className="absolute left-5 -top-4 w-0.5 h-4"
          style={{
            backgroundColor: isCompleted ? step.color : "var(--border-light)",
          }}
        />
      )}

      {/* Step card */}
      <motion.div
        layout
        className={`
          relative flex items-start gap-4 p-4 rounded-xl border transition-all
          ${isDragging ? "shadow-lg border-orange" : "border-border-light"}
          ${isActive ? "bg-surface-hover border-orange" : "bg-surface"}
          ${onEdit ? "cursor-pointer hover:border-orange/50" : ""}
        `}
        onClick={onEdit}
        whileHover={onEdit ? { scale: 1.01 } : undefined}
        whileTap={onEdit ? { scale: 0.99 } : undefined}
      >
        {/* Icon */}
        <div
          className={`
            w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0
            ${isCompleted ? "" : isActive ? "" : "opacity-60"}
          `}
          style={{
            backgroundColor: `${step.color}20`,
            color: step.color,
          }}
        >
          <StepIcon icon={step.icon} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="font-medium text-text">{step.name}</h4>
              {step.description && (
                <p className="text-sm text-text-secondary mt-0.5 line-clamp-2">
                  {step.description}
                </p>
              )}
            </div>

            {/* Status badge */}
            {isCompleted && (
              <span className="badge badge-success flex-shrink-0">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
            )}
            {isActive && !isCompleted && (
              <span className="badge badge-orange flex-shrink-0">En cours</span>
            )}
          </div>

          {/* Step details */}
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {/* Transition rule */}
            <span className="text-xs text-text-muted bg-surface-hover px-2 py-1 rounded-lg">
              {getTransitionRuleLabel(step.transition_rule)}
            </span>

            {/* Assignee */}
            <span className="text-xs text-text-muted bg-surface-hover px-2 py-1 rounded-lg">
              {getAssigneeLabel()}
            </span>

            {/* Deadline */}
            {step.deadline_hours && (
              <span className="text-xs text-text-muted bg-surface-hover px-2 py-1 rounded-lg flex items-center gap-1">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                {step.deadline_hours}h
              </span>
            )}

            {/* Email notification */}
            {step.send_email && (
              <span className="text-xs text-text-muted bg-surface-hover px-2 py-1 rounded-lg flex items-center gap-1">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
                Email
              </span>
            )}

            {/* Final step */}
            {step.is_final && (
              <span className="text-xs text-success bg-success/10 px-2 py-1 rounded-lg">
                Etape finale
              </span>
            )}
          </div>
        </div>

        {/* Menu button */}
        {(onEdit || onDelete) && (
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(!showMenu);
              }}
              className="p-1.5 rounded-lg hover:bg-surface-hover text-text-muted hover:text-text transition-colors"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="1" />
                <circle cx="12" cy="5" r="1" />
                <circle cx="12" cy="19" r="1" />
              </svg>
            </button>

            <AnimatePresence>
              {showMenu && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -8 }}
                  className="absolute right-0 top-full mt-1 w-36 bg-surface rounded-xl border border-border-light shadow-lg overflow-hidden z-10"
                  onClick={(e) => e.stopPropagation()}
                >
                  {onEdit && (
                    <button
                      onClick={() => {
                        setShowMenu(false);
                        onEdit();
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm text-text hover:bg-surface-hover transition-colors flex items-center gap-2"
                    >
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
                      Modifier
                    </button>
                  )}
                  {onDelete && (
                    <button
                      onClick={() => {
                        setShowMenu(false);
                        onDelete();
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm text-error hover:bg-error/10 transition-colors flex items-center gap-2"
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                      Supprimer
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </motion.div>

      {/* Connector to next */}
      {showConnector && !isLast && (
        <div
          className="absolute left-5 top-full w-0.5 h-4"
          style={{
            backgroundColor: isCompleted ? step.color : "var(--border-light)",
          }}
        />
      )}
    </div>
  );
}

// Icon picker component
interface IconPickerProps {
  value: string;
  onChange: (icon: string) => void;
}

export function WorkflowIconPicker({ value, onChange }: IconPickerProps) {
  return (
    <div className="grid grid-cols-8 gap-2">
      {WORKFLOW_ICONS.map((icon) => (
        <button
          key={icon}
          type="button"
          onClick={() => onChange(icon)}
          className={`
            w-10 h-10 rounded-lg flex items-center justify-center
            transition-all
            ${
              value === icon
                ? "bg-orange text-black"
                : "bg-surface-hover text-text-secondary hover:text-text"
            }
          `}
        >
          <StepIcon icon={icon} className="w-5 h-5" />
        </button>
      ))}
    </div>
  );
}

// Color picker component
interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
}

export function WorkflowColorPicker({ value, onChange }: ColorPickerProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {WORKFLOW_COLORS.map((color) => (
        <button
          key={color.value}
          type="button"
          onClick={() => onChange(color.value)}
          className={`
            w-8 h-8 rounded-full transition-all
            ${
              value === color.value
                ? "ring-2 ring-offset-2 ring-offset-bg ring-orange scale-110"
                : "hover:scale-105"
            }
          `}
          style={{ backgroundColor: color.value }}
          title={color.name}
        />
      ))}
    </div>
  );
}

// Transition rule selector
interface TransitionRuleSelectorProps {
  value: WorkflowTransitionRule;
  onChange: (rule: WorkflowTransitionRule) => void;
}

export function TransitionRuleSelector({
  value,
  onChange,
}: TransitionRuleSelectorProps) {
  const rules: { value: WorkflowTransitionRule; label: string; description: string }[] = [
    {
      value: "one_approve",
      label: "Un seul approuve",
      description: "Un seul membre doit approuver pour avancer",
    },
    {
      value: "all_approve",
      label: "Tous approuvent",
      description: "Tous les membres assignes doivent approuver",
    },
    {
      value: "auto",
      label: "Automatique",
      description: "Passe automatiquement a l'etape suivante",
    },
  ];

  return (
    <div className="space-y-2">
      {rules.map((rule) => (
        <label
          key={rule.value}
          className={`
            flex items-start gap-3 p-3 rounded-xl cursor-pointer transition-all
            ${
              value === rule.value
                ? "bg-orange/10 border border-orange"
                : "bg-surface-hover border border-transparent hover:border-border-light"
            }
          `}
        >
          <input
            type="radio"
            name="transition_rule"
            value={rule.value}
            checked={value === rule.value}
            onChange={(e) => onChange(e.target.value as WorkflowTransitionRule)}
            className="mt-0.5"
          />
          <div>
            <div className="font-medium text-text">{rule.label}</div>
            <div className="text-sm text-text-secondary">{rule.description}</div>
          </div>
        </label>
      ))}
    </div>
  );
}
