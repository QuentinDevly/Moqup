"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Workspace } from "@/types/database";
import {
  ProjectTemplate,
  TemplateCategory,
  TemplateVisibility,
  FolderItem,
  ChecklistItemTemplate,
} from "@/types/templates";
import {
  CATEGORY_LABELS,
  CATEGORY_COLORS,
  updateProjectTemplate,
  deleteProjectTemplate,
  exportTemplate,
} from "@/lib/templates";
import { UseTemplateModal } from "@/components/templates";
import Modal, { ModalHeader, ModalTitle, ModalContent, ModalFooter } from "@/components/ui/Modal";

interface TemplateDetailClientProps {
  template: ProjectTemplate;
  workspace: Workspace;
  isOwner: boolean;
}

export default function TemplateDetailClient({
  template: initialTemplate,
  workspace,
  isOwner,
}: TemplateDetailClientProps) {
  const router = useRouter();
  const [template, setTemplate] = useState(initialTemplate);
  const [isEditing, setIsEditing] = useState(false);
  const [showUseModal, setShowUseModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Edit form state
  const [editName, setEditName] = useState(template.name);
  const [editDescription, setEditDescription] = useState(template.description || "");
  const [editCategory, setEditCategory] = useState(template.category);
  const [editVisibility, setEditVisibility] = useState(template.visibility);
  const [editColor, setEditColor] = useState(template.color);
  const [editTags, setEditTags] = useState(template.tags?.join(", ") || "");
  const [editChecklistItems, setEditChecklistItems] = useState<ChecklistItemTemplate[]>(
    template.checklist_items || []
  );
  const [newChecklistItem, setNewChecklistItem] = useState("");

  const color = template.color || CATEGORY_COLORS[template.category];

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateProjectTemplate(template.id, {
        name: editName,
        description: editDescription || null,
        category: editCategory,
        visibility: editVisibility,
        color: editColor,
        tags: editTags.split(",").map((t) => t.trim()).filter(Boolean),
        checklist_items: editChecklistItems as unknown as import("@/types/database").Json,
      });
      setTemplate(updated);
      setIsEditing(false);
    } catch (error) {
      console.error("Failed to save:", error);
      alert("Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteProjectTemplate(template.id);
      router.push("/templates");
    } catch (error) {
      console.error("Failed to delete:", error);
      alert("Erreur lors de la suppression");
      setDeleting(false);
    }
  };

  const handleExport = () => {
    const json = exportTemplate(template, "project");
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `template-${template.name.toLowerCase().replace(/\s+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const addChecklistItem = () => {
    if (!newChecklistItem.trim()) return;
    setEditChecklistItems([
      ...editChecklistItems,
      {
        id: `item-${Date.now()}`,
        text: newChecklistItem.trim(),
        required: false,
      },
    ]);
    setNewChecklistItem("");
  };

  const removeChecklistItem = (id: string) => {
    setEditChecklistItems(editChecklistItems.filter((item) => item.id !== id));
  };

  const toggleItemRequired = (id: string) => {
    setEditChecklistItems(
      editChecklistItems.map((item) =>
        item.id === id ? { ...item, required: !item.required } : item
      )
    );
  };

  const categories: TemplateCategory[] = ["web", "mobile", "branding", "social", "video", "print"];

  return (
    <div className="min-h-screen bg-bg">
      {/* Header */}
      <header className="border-b border-border bg-bg-elevated/80 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/templates"
              className="flex items-center gap-2 text-text-secondary hover:text-orange transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M10 12L6 8l4-4"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="hidden sm:inline">Templates</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={handleExport} className="btn btn-secondary btn-sm">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M8 2v8M4 6l4 4 4-4M2 12v2h12v-2"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Exporter
            </button>
            <button
              onClick={() => setShowUseModal(true)}
              className="btn btn-primary btn-sm"
            >
              Utiliser ce template
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {/* Template header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div
            className="h-32 rounded-2xl relative overflow-hidden mb-6"
            style={{
              background: `linear-gradient(135deg, ${color}30 0%, ${color}05 100%)`,
            }}
          >
            <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full opacity-30" style={{ backgroundColor: color }} />
            <div className="absolute bottom-4 left-6 flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-xl flex items-center justify-center shadow-lg"
                style={{ backgroundColor: `${color}20`, border: `2px solid ${color}` }}
              >
                <span className="text-3xl font-bold" style={{ color }}>
                  {template.name.charAt(0)}
                </span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="px-2.5 py-1 rounded-full text-xs font-medium border"
                    style={{
                      backgroundColor: `${color}15`,
                      color,
                      borderColor: `${color}30`,
                    }}
                  >
                    {CATEGORY_LABELS[template.category]}
                  </span>
                  {template.is_official && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-orange/20 text-orange border border-orange/30">
                      Officiel
                    </span>
                  )}
                  {template.visibility === "team" && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-500/20 text-blue-400 border border-blue-500/30">
                      Equipe
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Title and description */}
          {isEditing ? (
            <div className="space-y-4">
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="input text-2xl font-bold"
                placeholder="Nom du template"
              />
              <textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="input min-h-[100px]"
                placeholder="Description..."
              />
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold mb-2">{template.name}</h1>
              <p className="text-text-muted">
                {template.description || "Aucune description"}
              </p>
            </>
          )}

          {/* Stats */}
          <div className="flex items-center gap-6 mt-4 text-sm text-text-muted">
            <div className="flex items-center gap-1.5">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M8 2v12M4 6l4-4 4 4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>{template.use_count || 0} utilisations</span>
            </div>
            <div className="flex items-center gap-1.5">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" />
                <path d="M5 8h6M8 5v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span>
                Cree le {new Date(template.created_at).toLocaleDateString("fr-FR")}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Content sections */}
        <div className="space-y-6">
          {/* Checklist */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card p-6"
          >
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-orange">
                <path
                  d="M4 5h12M4 10h12M4 15h8"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              Checklist ({(isEditing ? editChecklistItems : template.checklist_items)?.length || 0} taches)
            </h2>

            {isEditing ? (
              <div className="space-y-3">
                {editChecklistItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-3 rounded-lg bg-bg-subtle"
                  >
                    <button
                      type="button"
                      onClick={() => toggleItemRequired(item.id)}
                      className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                        item.required
                          ? "border-orange bg-orange text-black"
                          : "border-border hover:border-border-light"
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
                    <span className="flex-1">{item.text}</span>
                    {item.required && (
                      <span className="text-xs text-orange">Obligatoire</span>
                    )}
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
                    className="btn btn-secondary"
                  >
                    Ajouter
                  </button>
                </div>
              </div>
            ) : template.checklist_items && template.checklist_items.length > 0 ? (
              <div className="space-y-2">
                {template.checklist_items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-3 rounded-lg bg-bg-subtle"
                  >
                    <div className="w-5 h-5 rounded border border-border shrink-0" />
                    <span className="flex-1">{item.text}</span>
                    {item.required && (
                      <span className="text-xs text-orange">Obligatoire</span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-text-muted">Aucune tache definie</p>
            )}
          </motion.div>

          {/* Settings */}
          {isEditing && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="card p-6"
            >
              <h2 className="text-lg font-semibold mb-4">Parametres</h2>

              <div className="space-y-4">
                <div>
                  <label className="label">Categorie</label>
                  <div className="grid grid-cols-3 gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setEditCategory(cat)}
                        className={`p-3 rounded-xl border text-sm font-medium transition-all flex items-center gap-2 ${
                          editCategory === cat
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

                <div>
                  <label className="label">Visibilite</label>
                  <div className="flex gap-2">
                    {(["private", "team"] as TemplateVisibility[]).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setEditVisibility(v)}
                        className={`flex-1 p-3 rounded-xl border text-sm font-medium transition-all ${
                          editVisibility === v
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
                        onClick={() => setEditColor(c)}
                        className={`w-10 h-10 rounded-xl transition-all ${
                          editColor === c ? "ring-2 ring-offset-2 ring-offset-bg-card" : ""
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
                    value={editTags}
                    onChange={(e) => setEditTags(e.target.value)}
                    className="input"
                    placeholder="web, responsive, landing (separes par virgule)"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* Tags */}
          {!isEditing && template.tags && template.tags.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="card p-6"
            >
              <h2 className="text-lg font-semibold mb-4">Tags</h2>
              <div className="flex flex-wrap gap-2">
                {template.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1.5 rounded-lg bg-bg-subtle text-text-muted text-sm"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </motion.div>
          )}

          {/* Actions */}
          {isOwner && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex justify-between items-center pt-4"
            >
              {isEditing ? (
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setIsEditing(false);
                      // Reset form
                      setEditName(template.name);
                      setEditDescription(template.description || "");
                      setEditCategory(template.category);
                      setEditVisibility(template.visibility);
                      setEditColor(template.color);
                      setEditTags(template.tags?.join(", ") || "");
                      setEditChecklistItems(template.checklist_items || []);
                    }}
                    className="btn btn-secondary"
                    disabled={saving}
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleSave}
                    className="btn btn-primary"
                    disabled={saving}
                  >
                    {saving ? "Sauvegarde..." : "Sauvegarder"}
                  </button>
                </div>
              ) : (
                <div className="flex gap-3">
                  <button
                    onClick={() => setIsEditing(true)}
                    className="btn btn-secondary"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M11.5 2.5l2 2M2 14l1-4 9-9 2 2-9 9-4 1z"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    Modifier
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="btn btn-secondary text-error hover:bg-error/10 hover:border-error/30"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M2 4h12M5 4V3a1 1 0 011-1h4a1 1 0 011 1v1M12 4v9a1 1 0 01-1 1H5a1 1 0 01-1-1V4"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    Supprimer
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </main>

      {/* Use template modal */}
      <UseTemplateModal
        isOpen={showUseModal}
        onClose={() => setShowUseModal(false)}
        template={template}
        isOfficial={template.is_official}
        workspaceId={workspace.id}
        onSuccess={(projectId) => router.push(`/projects/${projectId}`)}
      />

      {/* Delete confirmation modal */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        size="sm"
      >
        <ModalHeader>
          <ModalTitle>Supprimer le template ?</ModalTitle>
        </ModalHeader>
        <ModalContent>
          <p className="text-text-muted">
            Cette action est irreversible. Le template "{template.name}" sera
            definitivement supprime.
          </p>
        </ModalContent>
        <ModalFooter>
          <button
            onClick={() => setShowDeleteConfirm(false)}
            className="btn btn-secondary"
            disabled={deleting}
          >
            Annuler
          </button>
          <button
            onClick={handleDelete}
            className="btn bg-error text-white hover:bg-error/90"
            disabled={deleting}
          >
            {deleting ? "Suppression..." : "Supprimer"}
          </button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
