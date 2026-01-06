"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import DashboardHeader from "@/components/DashboardHeader";
import Button from "@/components/ui/Button";
import WorkflowBuilder, {
  WorkflowPreview,
  WorkflowWizard,
} from "@/components/workflow/WorkflowBuilder";
import WorkflowStep from "@/components/workflow/WorkflowStep";
import {
  useWorkflows,
  useWorkflowTemplates,
} from "@/hooks/useWorkflow";
import { WorkflowWithSteps, WorkflowTemplate } from "@/types/database";
import { createWorkflowFromTemplate } from "@/lib/workflows";

export default function WorkflowsSettingsPage() {
  const [workspace, setWorkspace] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedWorkflow, setSelectedWorkflow] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showBuilder, setShowBuilder] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();
  const supabase = createClient();

  // Load workspace
  useEffect(() => {
    async function loadData() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data: ws } = await supabase
        .from("workspaces")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (ws) {
        setWorkspace(ws);
      }
      setLoading(false);
    }
    loadData();
  }, [router, supabase]);

  // Workflows hook
  const {
    workflows,
    loading: workflowsLoading,
    error: workflowsError,
    refresh: refreshWorkflows,
    createNewWorkflow,
    updateExistingWorkflow,
    removeWorkflow,
  } = useWorkflows(workspace?.id || null);

  // Templates hook
  const { templates, loading: templatesLoading } = useWorkflowTemplates(
    workspace?.id || null
  );

  const handleCreateFromTemplate = async (
    templateId: string,
    customName?: string
  ) => {
    if (!workspace?.id) return;

    try {
      setCreating(true);
      setError(null);
      const workflow = await createWorkflowFromTemplate(
        supabase,
        workspace.id,
        templateId,
        customName
      );
      await refreshWorkflows();
      setShowCreateModal(false);
      setSelectedWorkflow(workflow.id);
      setShowBuilder(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCreating(false);
    }
  };

  const handleCreateCustom = async (name: string) => {
    try {
      setCreating(true);
      setError(null);
      const workflow = await createNewWorkflow(name, undefined, workflows.length === 0);
      setShowCreateModal(false);
      setSelectedWorkflow(workflow.id);
      setShowBuilder(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteWorkflow = async (workflowId: string) => {
    if (!confirm("Supprimer ce workflow ? Les fichiers utilisant ce workflow seront dissocies.")) {
      return;
    }

    try {
      await removeWorkflow(workflowId);
      if (selectedWorkflow === workflowId) {
        setSelectedWorkflow(null);
        setShowBuilder(false);
      }
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleSetDefault = async (workflowId: string) => {
    try {
      await updateExistingWorkflow(workflowId, { is_default: true });
    } catch (err) {
      setError((err as Error).message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <DashboardHeader
        workspaceName={workspace?.name || "Mon espace"}
        workspaceInitial={workspace?.name?.charAt(0).toUpperCase() || "M"}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Back button */}
        <button
          onClick={() => router.push("/settings")}
          className="flex items-center gap-2 text-text-secondary hover:text-text transition-colors mb-6"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M19 12H5" />
            <path d="M12 19l-7-7 7-7" />
          </svg>
          Retour aux parametres
        </button>

        {/* Page header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-headline mb-2">Workflows d'approbation</h1>
            <p className="text-body text-text-secondary">
              Creez et gerez des workflows personnalises pour vos projets
            </p>
          </div>
          <Button onClick={() => setShowCreateModal(true)}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="mr-2"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Nouveau workflow
          </Button>
        </div>

        {/* Error display */}
        {(error || workflowsError) && (
          <div className="p-4 rounded-xl bg-error/10 border border-error/20 mb-6">
            <p className="text-error text-sm">
              {error || workflowsError?.message}
            </p>
          </div>
        )}

        {/* Main content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Workflows list */}
          <div className="lg:col-span-1 space-y-4">
            <h2 className="text-title">Vos workflows</h2>

            {workflowsLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-6 h-6 border-2 border-orange border-t-transparent rounded-full animate-spin" />
              </div>
            ) : workflows.length === 0 ? (
              <div className="text-center py-12 px-4 rounded-xl bg-surface border border-border-light">
                <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-surface-hover flex items-center justify-center">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="var(--text-muted)"
                    strokeWidth="1.5"
                  >
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                </div>
                <p className="text-text-secondary mb-4">
                  Aucun workflow configure
                </p>
                <Button size="sm" onClick={() => setShowCreateModal(true)}>
                  Creer un workflow
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {workflows.map((workflow) => (
                  <WorkflowCard
                    key={workflow.id}
                    workflow={workflow}
                    isSelected={selectedWorkflow === workflow.id}
                    onClick={() => {
                      setSelectedWorkflow(workflow.id);
                      setShowBuilder(true);
                    }}
                    onDelete={() => handleDeleteWorkflow(workflow.id)}
                    onSetDefault={() => handleSetDefault(workflow.id)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Workflow builder/editor */}
          <div className="lg:col-span-2">
            {showBuilder && selectedWorkflow ? (
              <div className="card p-6">
                <WorkflowBuilder
                  workflowId={selectedWorkflow}
                  onClose={() => {
                    setShowBuilder(false);
                    setSelectedWorkflow(null);
                  }}
                />
              </div>
            ) : (
              <div className="card p-8 flex flex-col items-center justify-center min-h-[400px]">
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
                    <path d="M10 6.5h4" />
                    <path d="M6.5 10v4" />
                    <path d="M17.5 10v4" />
                    <path d="M10 17.5h4" />
                  </svg>
                </div>
                <h3 className="text-title mb-2 text-center">
                  Selectionnez un workflow
                </h3>
                <p className="text-text-secondary text-center max-w-md">
                  Choisissez un workflow dans la liste pour le modifier, ou
                  creez-en un nouveau.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Predefined templates section */}
        <div className="mt-12">
          <h2 className="text-title mb-4">Templates disponibles</h2>
          <p className="text-text-secondary mb-6">
            Utilisez un template pour demarrer rapidement avec un workflow
            preconfigure
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {templatesLoading ? (
              <div className="col-span-full flex items-center justify-center py-8">
                <div className="w-6 h-6 border-2 border-orange border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              templates.map((template) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  onUse={() => handleCreateFromTemplate(template.id)}
                  loading={creating}
                />
              ))
            )}
          </div>
        </div>
      </main>

      {/* Create modal */}
      <AnimatePresence>
        {showCreateModal && (
          <CreateWorkflowModal
            templates={templates}
            onCreateFromTemplate={handleCreateFromTemplate}
            onCreateCustom={handleCreateCustom}
            onCancel={() => setShowCreateModal(false)}
            loading={creating}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// Workflow card component
interface WorkflowCardProps {
  workflow: WorkflowWithSteps;
  isSelected: boolean;
  onClick: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
}

function WorkflowCard({
  workflow,
  isSelected,
  onClick,
  onDelete,
  onSetDefault,
}: WorkflowCardProps) {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <motion.div
      className={`
        relative p-4 rounded-xl border cursor-pointer transition-all
        ${
          isSelected
            ? "border-orange bg-orange/5"
            : "border-border-light hover:border-orange/50"
        }
      `}
      onClick={onClick}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-medium text-text truncate">{workflow.name}</h3>
            {workflow.is_default && (
              <span className="badge badge-orange text-xs">Defaut</span>
            )}
            {workflow.is_template && (
              <span className="badge badge-muted text-xs">Template</span>
            )}
          </div>
          {workflow.description && (
            <p className="text-sm text-text-secondary mt-1 line-clamp-1">
              {workflow.description}
            </p>
          )}
        </div>

        {/* Menu button */}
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
                className="absolute right-0 top-full mt-1 w-44 bg-surface rounded-xl border border-border-light shadow-lg overflow-hidden z-10"
                onClick={(e) => e.stopPropagation()}
              >
                {!workflow.is_default && (
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onSetDefault();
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
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                    Definir par defaut
                  </button>
                )}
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
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Steps preview */}
      <div className="flex items-center gap-1 mt-3 overflow-hidden">
        {workflow.steps.slice(0, 5).map((step, index) => (
          <div key={step.id} className="flex items-center">
            <div
              className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-medium"
              style={{
                backgroundColor: `${step.color}20`,
                color: step.color,
              }}
            >
              {index + 1}
            </div>
            {index < Math.min(workflow.steps.length - 1, 4) && (
              <div className="w-2 h-0.5 bg-border-light" />
            )}
          </div>
        ))}
        {workflow.steps.length > 5 && (
          <span className="text-xs text-text-muted ml-1">
            +{workflow.steps.length - 5}
          </span>
        )}
      </div>
    </motion.div>
  );
}

// Template card component
interface TemplateCardProps {
  template: WorkflowTemplate;
  onUse: () => void;
  loading: boolean;
}

function TemplateCard({ template, onUse, loading }: TemplateCardProps) {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="font-medium text-text">{template.name}</h3>
          {template.description && (
            <p className="text-sm text-text-secondary mt-1">
              {template.description}
            </p>
          )}
        </div>
        <span className="badge badge-muted text-xs">{template.category}</span>
      </div>

      {/* Steps preview */}
      <div className="flex items-center gap-2 mb-4">
        {template.steps_config.map((step, index) => (
          <div key={index} className="flex items-center">
            <div
              className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium"
              style={{
                backgroundColor: `${step.color}20`,
                color: step.color,
              }}
              title={step.name}
            >
              {index + 1}
            </div>
            {index < template.steps_config.length - 1 && (
              <div className="w-3 h-0.5 bg-border-light" />
            )}
          </div>
        ))}
      </div>

      <Button
        variant="secondary"
        size="sm"
        onClick={onUse}
        loading={loading}
        fullWidth
      >
        Utiliser ce template
      </Button>
    </div>
  );
}

// Create workflow modal
interface CreateWorkflowModalProps {
  templates: WorkflowTemplate[];
  onCreateFromTemplate: (templateId: string, customName?: string) => void;
  onCreateCustom: (name: string) => void;
  onCancel: () => void;
  loading: boolean;
}

function CreateWorkflowModal({
  templates,
  onCreateFromTemplate,
  onCreateCustom,
  onCancel,
  loading,
}: CreateWorkflowModalProps) {
  const [step, setStep] = useState<"choose" | "name">("choose");
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [customName, setCustomName] = useState("");

  const handleContinue = () => {
    if (step === "choose") {
      setStep("name");
    } else {
      if (selectedTemplate === "custom") {
        onCreateCustom(customName || "Mon workflow");
      } else if (selectedTemplate) {
        onCreateFromTemplate(selectedTemplate, customName || undefined);
      }
    }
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
        <h3 className="text-headline mb-2">
          {step === "choose" ? "Choisir un type" : "Nommer le workflow"}
        </h3>
        <p className="text-text-secondary mb-6">
          {step === "choose"
            ? "Partez d'un template ou creez un workflow vide"
            : "Donnez un nom a votre workflow"}
        </p>

        {step === "choose" ? (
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

            {/* Custom option */}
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
                  <h4 className="font-medium text-text">Workflow vide</h4>
                  <p className="text-sm text-text-secondary">
                    Creez votre propre workflow
                  </p>
                </div>
              </div>
            </motion.button>
          </div>
        ) : (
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
                  : templates.find((t) => t.id === selectedTemplate)?.name ||
                    "Mon workflow"
              }
              autoFocus
            />
          </div>
        )}

        <div className="flex items-center justify-between pt-6 border-t border-border-light">
          <Button
            variant="ghost"
            onClick={step === "choose" ? onCancel : () => setStep("choose")}
          >
            {step === "choose" ? "Annuler" : "Retour"}
          </Button>
          <Button
            onClick={handleContinue}
            loading={loading}
            disabled={!selectedTemplate}
          >
            {step === "choose" ? "Continuer" : "Creer"}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
