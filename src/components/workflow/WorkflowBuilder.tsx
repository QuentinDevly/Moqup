"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import {
  WorkflowWithSteps,
  WorkflowStepWithAssignees,
  WorkflowStepConfig,
  WorkflowTransitionRule,
  WORKFLOW_COLORS,
} from "@/types/database";
import { useWorkflow } from "@/hooks/useWorkflow";
import WorkflowStep, {
  WorkflowIconPicker,
  WorkflowColorPicker,
  TransitionRuleSelector,
} from "./WorkflowStep";
import Button from "@/components/ui/Button";

interface WorkflowBuilderProps {
  workflowId: string;
  onClose?: () => void;
}

export default function WorkflowBuilder({
  workflowId,
  onClose,
}: WorkflowBuilderProps) {
  const {
    workflow,
    loading,
    addStep,
    updateStep,
    removeStep,
    reorderSteps,
    addAssignee,
    removeAssignee,
    saveAsTemplate,
  } = useWorkflow(workflowId);

  const [editingStep, setEditingStep] = useState<WorkflowStepWithAssignees | null>(null);
  const [showAddStep, setShowAddStep] = useState(false);
  const [showStepEditor, setShowStepEditor] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // New step form state
  const [newStep, setNewStep] = useState<Partial<WorkflowStepConfig>>({
    name: "",
    description: "",
    color: "#6366f1",
    icon: "circle",
    transition_rule: "one_approve",
    deadline_hours: undefined,
    notify_assignees: true,
    send_email: false,
    is_final: false,
  });

  const handleAddStep = async () => {
    if (!newStep.name) {
      setError("Le nom de l'etape est requis");
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await addStep(newStep as Omit<WorkflowStepConfig, "position">);
      setShowAddStep(false);
      setNewStep({
        name: "",
        description: "",
        color: "#6366f1",
        icon: "circle",
        transition_rule: "one_approve",
        deadline_hours: undefined,
        notify_assignees: true,
        send_email: false,
        is_final: false,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStep = async () => {
    if (!editingStep) return;

    try {
      setSaving(true);
      setError(null);
      await updateStep(editingStep.id, {
        name: editingStep.name,
        description: editingStep.description,
        color: editingStep.color,
        icon: editingStep.icon,
        transition_rule: editingStep.transition_rule,
        deadline_hours: editingStep.deadline_hours,
        notify_assignees: editingStep.notify_assignees,
        send_email: editingStep.send_email,
        is_final: editingStep.is_final,
      });
      setEditingStep(null);
      setShowStepEditor(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStep = async (stepId: string) => {
    if (!confirm("Supprimer cette etape ?")) return;

    try {
      await removeStep(stepId);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleReorder = useCallback(
    async (newOrder: WorkflowStepWithAssignees[]) => {
      try {
        await reorderSteps(newOrder.map((s) => s.id));
      } catch (err) {
        setError((err as Error).message);
      }
    },
    [reorderSteps]
  );

  const handleSaveAsTemplate = async () => {
    try {
      setSaving(true);
      await saveAsTemplate();
      alert("Workflow sauvegarde comme template !");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!workflow) {
    return (
      <div className="text-center py-12">
        <p className="text-text-secondary">Workflow non trouve</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-title">{workflow.name}</h2>
          {workflow.description && (
            <p className="text-sm text-text-secondary mt-1">
              {workflow.description}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSaveAsTemplate}
            loading={saving}
          >
            Sauvegarder comme template
          </Button>
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose}>
              Fermer
            </Button>
          )}
        </div>
      </div>

      {/* Error display */}
      {error && (
        <div className="p-4 rounded-xl bg-error/10 border border-error/20">
          <p className="text-error text-sm">{error}</p>
        </div>
      )}

      {/* Steps list with drag & drop */}
      <div className="space-y-4">
        <Reorder.Group
          axis="y"
          values={workflow.steps}
          onReorder={handleReorder}
          className="space-y-4"
        >
          {workflow.steps.map((step, index) => (
            <Reorder.Item
              key={step.id}
              value={step}
              className="cursor-grab active:cursor-grabbing"
            >
              <WorkflowStep
                step={step}
                isFirst={index === 0}
                isLast={index === workflow.steps.length - 1}
                onEdit={() => {
                  setEditingStep(step);
                  setShowStepEditor(true);
                }}
                onDelete={() => handleDeleteStep(step.id)}
                showConnector={false}
              />
            </Reorder.Item>
          ))}
        </Reorder.Group>

        {/* Add step button */}
        <motion.button
          onClick={() => setShowAddStep(true)}
          className="w-full p-4 rounded-xl border-2 border-dashed border-border-light hover:border-orange text-text-secondary hover:text-orange transition-all flex items-center justify-center gap-2"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Ajouter une etape
        </motion.button>
      </div>

      {/* Add step modal */}
      <AnimatePresence>
        {showAddStep && (
          <StepEditorModal
            step={newStep}
            onChange={setNewStep}
            onSave={handleAddStep}
            onCancel={() => setShowAddStep(false)}
            saving={saving}
            title="Nouvelle etape"
          />
        )}
      </AnimatePresence>

      {/* Edit step modal */}
      <AnimatePresence>
        {showStepEditor && editingStep && (
          <StepEditorModal
            step={editingStep}
            onChange={(updates) =>
              setEditingStep({ ...editingStep, ...updates })
            }
            onSave={handleUpdateStep}
            onCancel={() => {
              setEditingStep(null);
              setShowStepEditor(false);
            }}
            saving={saving}
            title="Modifier l'etape"
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// Step editor modal component
interface StepEditorModalProps {
  step: Partial<WorkflowStepConfig> | WorkflowStepWithAssignees;
  onChange: (updates: any) => void;
  onSave: () => void;
  onCancel: () => void;
  saving: boolean;
  title: string;
}

function StepEditorModal({
  step,
  onChange,
  onSave,
  onCancel,
  saving,
  title,
}: StepEditorModalProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      onClick={onCancel}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-surface rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-title mb-6">{title}</h3>

        <div className="space-y-6">
          {/* Name */}
          <div>
            <label className="label">Nom de l'etape</label>
            <input
              type="text"
              value={step.name || ""}
              onChange={(e) => onChange({ ...step, name: e.target.value })}
              className="input"
              placeholder="Ex: Revision client"
            />
          </div>

          {/* Description */}
          <div>
            <label className="label">Description (optionnel)</label>
            <textarea
              value={step.description || ""}
              onChange={(e) => onChange({ ...step, description: e.target.value })}
              className="input min-h-[80px]"
              placeholder="Decrivez cette etape..."
            />
          </div>

          {/* Icon */}
          <div>
            <label className="label">Icone</label>
            <WorkflowIconPicker
              value={step.icon || "circle"}
              onChange={(icon) => onChange({ ...step, icon })}
            />
          </div>

          {/* Color */}
          <div>
            <label className="label">Couleur</label>
            <WorkflowColorPicker
              value={step.color || "#6366f1"}
              onChange={(color) => onChange({ ...step, color })}
            />
          </div>

          {/* Transition rule */}
          <div>
            <label className="label">Regle de transition</label>
            <TransitionRuleSelector
              value={step.transition_rule || "one_approve"}
              onChange={(transition_rule) =>
                onChange({ ...step, transition_rule })
              }
            />
          </div>

          {/* Deadline */}
          <div>
            <label className="label">Delai (optionnel)</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={step.deadline_hours || ""}
                onChange={(e) =>
                  onChange({
                    ...step,
                    deadline_hours: e.target.value
                      ? parseInt(e.target.value)
                      : undefined,
                  })
                }
                className="input w-24"
                placeholder="24"
                min={1}
              />
              <span className="text-text-secondary">heures</span>
            </div>
          </div>

          {/* Options */}
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={step.notify_assignees ?? true}
                onChange={(e) =>
                  onChange({ ...step, notify_assignees: e.target.checked })
                }
                className="w-4 h-4 rounded border-border-light text-orange focus:ring-orange"
              />
              <span className="text-sm text-text">
                Notifier les assignes a l'arrivee
              </span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={step.send_email ?? false}
                onChange={(e) =>
                  onChange({ ...step, send_email: e.target.checked })
                }
                className="w-4 h-4 rounded border-border-light text-orange focus:ring-orange"
              />
              <span className="text-sm text-text">
                Envoyer un email aux assignes
              </span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={step.is_final ?? false}
                onChange={(e) =>
                  onChange({ ...step, is_final: e.target.checked })
                }
                className="w-4 h-4 rounded border-border-light text-orange focus:ring-orange"
              />
              <span className="text-sm text-text">
                Etape finale (marque le fichier comme approuve)
              </span>
            </label>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 mt-8 pt-6 border-t border-border-light">
          <Button variant="ghost" onClick={onCancel}>
            Annuler
          </Button>
          <Button onClick={onSave} loading={saving}>
            Enregistrer
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// Workflow preview component for templates
interface WorkflowPreviewProps {
  name: string;
  description?: string | null;
  steps: { name: string; color: string; icon: string }[];
  onClick?: () => void;
  selected?: boolean;
}

export function WorkflowPreview({
  name,
  description,
  steps,
  onClick,
  selected,
}: WorkflowPreviewProps) {
  return (
    <motion.button
      onClick={onClick}
      className={`
        w-full p-4 rounded-xl border text-left transition-all
        ${
          selected
            ? "border-orange bg-orange/5"
            : "border-border-light hover:border-orange/50"
        }
      `}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-text">{name}</h4>
          {description && (
            <p className="text-sm text-text-secondary mt-1 line-clamp-2">
              {description}
            </p>
          )}
        </div>
        {selected && (
          <div className="w-5 h-5 rounded-full bg-orange flex items-center justify-center flex-shrink-0">
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="black"
              strokeWidth="3"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
        )}
      </div>

      {/* Steps preview */}
      <div className="flex items-center gap-2 mt-4">
        {steps.map((step, index) => (
          <div key={index} className="flex items-center">
            <div
              className="w-6 h-6 rounded-full flex items-center justify-center"
              style={{ backgroundColor: `${step.color}20`, color: step.color }}
              title={step.name}
            >
              <span className="text-xs font-medium">{index + 1}</span>
            </div>
            {index < steps.length - 1 && (
              <div className="w-4 h-0.5 bg-border-light" />
            )}
          </div>
        ))}
      </div>
    </motion.button>
  );
}

// Workflow creation wizard
interface WorkflowWizardProps {
  workspaceId: string;
  templates: any[];
  onComplete: (workflowId: string) => void;
  onCancel: () => void;
}

export function WorkflowWizard({
  workspaceId,
  templates,
  onComplete,
  onCancel,
}: WorkflowWizardProps) {
  const [step, setStep] = useState<"choose" | "customize">("choose");
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [customName, setCustomName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    // Implementation depends on whether using template or custom
    setCreating(true);
    // ... create workflow logic
    setCreating(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      onClick={onCancel}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-surface rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-headline mb-2">Creer un workflow</h3>
        <p className="text-text-secondary mb-6">
          Choisissez un template ou creez un workflow personnalise
        </p>

        {error && (
          <div className="p-4 rounded-xl bg-error/10 border border-error/20 mb-6">
            <p className="text-error text-sm">{error}</p>
          </div>
        )}

        {/* Templates grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {templates.map((template) => (
            <WorkflowPreview
              key={template.id}
              name={template.name}
              description={template.description}
              steps={template.steps_config}
              selected={selectedTemplate === template.id}
              onClick={() => setSelectedTemplate(template.id)}
            />
          ))}

          {/* Custom workflow option */}
          <motion.button
            onClick={() => setSelectedTemplate("custom")}
            className={`
              w-full p-4 rounded-xl border text-left transition-all
              ${
                selectedTemplate === "custom"
                  ? "border-orange bg-orange/5"
                  : "border-border-light hover:border-orange/50 border-dashed"
              }
            `}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-surface-hover flex items-center justify-center">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              </div>
              <div>
                <h4 className="font-medium text-text">Workflow personnalise</h4>
                <p className="text-sm text-text-secondary">
                  Creez votre propre workflow
                </p>
              </div>
            </div>
          </motion.button>
        </div>

        {/* Custom name input */}
        {selectedTemplate && (
          <div className="mb-6">
            <label className="label">Nom du workflow</label>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              className="input"
              placeholder={
                selectedTemplate === "custom"
                  ? "Mon workflow"
                  : templates.find((t) => t.id === selectedTemplate)?.name
              }
            />
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-6 border-t border-border-light">
          <Button variant="ghost" onClick={onCancel}>
            Annuler
          </Button>
          <Button
            onClick={handleCreate}
            loading={creating}
            disabled={!selectedTemplate}
          >
            Creer le workflow
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
