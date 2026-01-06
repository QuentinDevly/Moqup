"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Modal, { ModalHeader, ModalTitle, ModalDescription, ModalContent, ModalFooter } from "@/components/ui/Modal";
import { TemplateCategory, TemplateVisibility, ChecklistItemTemplate, FolderItem } from "@/types/templates";
import { CATEGORY_LABELS, CATEGORY_COLORS, createTemplateFromProject } from "@/lib/templates";

interface CreateTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId?: string;
  workspaceId: string;
  onSuccess?: (templateId: string) => void;
}

export default function CreateTemplateModal({
  isOpen,
  onClose,
  projectId,
  workspaceId,
  onSuccess,
}: CreateTemplateModalProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<TemplateCategory>("web");
  const [visibility, setVisibility] = useState<TemplateVisibility>("private");
  const [icon, setIcon] = useState("");
  const [color, setColor] = useState("#ff6600");
  const [tags, setTags] = useState("");

  // Include options
  const [includeStructure, setIncludeStructure] = useState(true);
  const [includeWorkflow, setIncludeWorkflow] = useState(false);
  const [includeChecklist, setIncludeChecklist] = useState(true);

  // Manual items (when not from project)
  const [checklistItems, setChecklistItems] = useState<ChecklistItemTemplate[]>([]);
  const [newChecklistItem, setNewChecklistItem] = useState("");

  const categories: TemplateCategory[] = ["web", "mobile", "branding", "social", "video", "print"];

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError("Le nom du template est requis");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (projectId) {
        // Create from existing project
        const template = await createTemplateFromProject(projectId, workspaceId, {
          name,
          description,
          category,
          visibility,
          includeStructure,
          includeWorkflow,
          includeChecklist,
          icon,
          color,
          tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        });

        onSuccess?.(template.id);
      } else {
        // Create standalone template via API
        const response = await fetch("/api/templates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workspace_id: workspaceId,
            name,
            description,
            category,
            visibility,
            checklist_items: checklistItems,
            icon,
            color,
            tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
          }),
        });

        if (!response.ok) {
          throw new Error("Erreur lors de la creation du template");
        }

        const data = await response.json();
        onSuccess?.(data.id);
      }

      onClose();
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setStep(1);
    setName("");
    setDescription("");
    setCategory("web");
    setVisibility("private");
    setIcon("");
    setColor("#ff6600");
    setTags("");
    setIncludeStructure(true);
    setIncludeWorkflow(false);
    setIncludeChecklist(true);
    setChecklistItems([]);
    setNewChecklistItem("");
  };

  const addChecklistItem = () => {
    if (!newChecklistItem.trim()) return;
    setChecklistItems([
      ...checklistItems,
      {
        id: `item-${Date.now()}`,
        text: newChecklistItem.trim(),
        required: false,
      },
    ]);
    setNewChecklistItem("");
  };

  const removeChecklistItem = (id: string) => {
    setChecklistItems(checklistItems.filter((item) => item.id !== id));
  };

  const toggleItemRequired = (id: string) => {
    setChecklistItems(
      checklistItems.map((item) =>
        item.id === id ? { ...item, required: !item.required } : item
      )
    );
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <ModalHeader>
        <ModalTitle>
          {projectId ? "Sauvegarder comme template" : "Creer un template"}
        </ModalTitle>
        <ModalDescription>
          {projectId
            ? "Creez un template reutilisable a partir de ce projet"
            : "Creez un nouveau template de projet"}
        </ModalDescription>
      </ModalHeader>

      <ModalContent>
        {/* Step indicators */}
        <div className="flex items-center gap-2 mb-6">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`flex-1 h-1 rounded-full transition-colors ${
                s <= step ? "bg-orange" : "bg-border"
              }`}
            />
          ))}
        </div>

        {/* Step 1: Basic info */}
        {step === 1 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <div>
              <label className="label">Nom du template *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input"
                placeholder="Ex: Site vitrine standard"
              />
            </div>

            <div>
              <label className="label">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="input min-h-[100px]"
                placeholder="Decrivez ce template..."
              />
            </div>

            <div>
              <label className="label">Categorie</label>
              <div className="grid grid-cols-3 gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`p-3 rounded-xl border text-sm font-medium transition-all flex items-center gap-2 ${
                      category === cat
                        ? "border-orange bg-orange/10 text-orange"
                        : "border-border hover:border-border-light"
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                    />
                    {CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* Step 2: Options */}
        {step === 2 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            {projectId && (
              <>
                <p className="text-sm text-text-muted mb-4">
                  Choisissez ce que vous voulez inclure dans le template :
                </p>

                <label className="flex items-center gap-3 p-4 rounded-xl border border-border hover:border-border-light cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={includeStructure}
                    onChange={(e) => setIncludeStructure(e.target.checked)}
                    className="w-5 h-5 rounded border-border text-orange focus:ring-orange"
                  />
                  <div>
                    <span className="font-medium">Structure des fichiers</span>
                    <p className="text-sm text-text-muted">
                      Organisation des dossiers et fichiers (sans le contenu)
                    </p>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-4 rounded-xl border border-border hover:border-border-light cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={includeChecklist}
                    onChange={(e) => setIncludeChecklist(e.target.checked)}
                    className="w-5 h-5 rounded border-border text-orange focus:ring-orange"
                  />
                  <div>
                    <span className="font-medium">Checklist de taches</span>
                    <p className="text-sm text-text-muted">
                      Liste des taches a accomplir pour ce type de projet
                    </p>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-4 rounded-xl border border-border hover:border-border-light cursor-pointer transition-colors opacity-50">
                  <input
                    type="checkbox"
                    checked={includeWorkflow}
                    onChange={(e) => setIncludeWorkflow(e.target.checked)}
                    className="w-5 h-5 rounded border-border text-orange focus:ring-orange"
                    disabled
                  />
                  <div>
                    <span className="font-medium">Workflow</span>
                    <p className="text-sm text-text-muted">
                      Etapes de travail predefinies (bientot disponible)
                    </p>
                  </div>
                </label>
              </>
            )}

            {!projectId && (
              <div className="space-y-4">
                <div>
                  <label className="label">Checklist de taches</label>
                  <div className="space-y-2 mb-3">
                    {checklistItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-2 p-2 rounded-lg bg-bg-subtle"
                      >
                        <button
                          type="button"
                          onClick={() => toggleItemRequired(item.id)}
                          className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                            item.required
                              ? "border-orange bg-orange text-black"
                              : "border-border"
                          }`}
                        >
                          {item.required && (
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                              <path
                                d="M2 6l3 3 5-5"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </button>
                        <span className="flex-1 text-sm">{item.text}</span>
                        <button
                          type="button"
                          onClick={() => removeChecklistItem(item.id)}
                          className="p-1 text-text-muted hover:text-error transition-colors"
                        >
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path
                              d="M4 4l8 8M12 4l-8 8"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                            />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newChecklistItem}
                      onChange={(e) => setNewChecklistItem(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && addChecklistItem()}
                      className="input flex-1"
                      placeholder="Ajouter une tache..."
                    />
                    <button
                      type="button"
                      onClick={addChecklistItem}
                      className="btn btn-secondary px-4"
                    >
                      Ajouter
                    </button>
                  </div>
                  <p className="text-xs text-text-muted mt-2">
                    Cliquez sur la case pour marquer comme obligatoire
                  </p>
                </div>
              </div>
            )}

            <div>
              <label className="label">Visibilite</label>
              <div className="flex gap-2">
                {(["private", "team"] as TemplateVisibility[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVisibility(v)}
                    className={`flex-1 p-3 rounded-xl border text-sm font-medium transition-all ${
                      visibility === v
                        ? "border-orange bg-orange/10 text-orange"
                        : "border-border hover:border-border-light"
                    }`}
                  >
                    {v === "private" && "Personnel"}
                    {v === "team" && "Equipe"}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* Step 3: Customization */}
        {step === 3 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <div>
              <label className="label">Couleur</label>
              <div className="flex gap-2 flex-wrap">
                {[
                  "#ff6600",
                  "#3b82f6",
                  "#10b981",
                  "#8b5cf6",
                  "#ec4899",
                  "#f59e0b",
                  "#06b6d4",
                  "#ef4444",
                ].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-10 h-10 rounded-xl transition-all ${
                      color === c ? "ring-2 ring-offset-2 ring-offset-bg-card" : ""
                    }`}
                    style={{ backgroundColor: c, "--tw-ring-color": c } as React.CSSProperties}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="label">Tags</label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="input"
                placeholder="web, responsive, landing (separes par virgule)"
              />
            </div>

            {/* Preview */}
            <div className="mt-6 p-4 rounded-xl bg-bg-subtle border border-border">
              <p className="text-xs text-text-muted mb-3">Apercu</p>
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${color}20` }}
                >
                  <span className="text-xl font-bold" style={{ color }}>
                    {name.charAt(0).toUpperCase() || "T"}
                  </span>
                </div>
                <div>
                  <p className="font-medium">{name || "Nom du template"}</p>
                  <div className="flex gap-2 mt-1">
                    <span
                      className="px-2 py-0.5 rounded-full text-xs"
                      style={{ backgroundColor: `${CATEGORY_COLORS[category]}20`, color: CATEGORY_COLORS[category] }}
                    >
                      {CATEGORY_LABELS[category]}
                    </span>
                    {visibility === "team" && (
                      <span className="px-2 py-0.5 rounded-full text-xs bg-blue-500/20 text-blue-400">
                        Equipe
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-error/10 border border-error/20 text-error text-sm">
            {error}
          </div>
        )}
      </ModalContent>

      <ModalFooter>
        {step > 1 && (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className="btn btn-secondary"
            disabled={loading}
          >
            Retour
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="btn btn-secondary"
          disabled={loading}
        >
          Annuler
        </button>
        {step < 3 ? (
          <button
            type="button"
            onClick={() => setStep(step + 1)}
            className="btn btn-primary"
            disabled={step === 1 && !name.trim()}
          >
            Suivant
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            className="btn btn-primary"
            disabled={loading || !name.trim()}
          >
            {loading ? "Creation..." : "Creer le template"}
          </button>
        )}
      </ModalFooter>
    </Modal>
  );
}
