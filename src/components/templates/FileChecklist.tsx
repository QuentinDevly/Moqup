"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Checklist, ChecklistItem } from "@/types/templates";
import {
  getChecklists,
  createChecklist,
  addChecklistItem,
  toggleChecklistItem,
  deleteChecklistItem,
  deleteChecklist,
  getChecklistTemplates,
  createChecklistFromTemplate,
} from "@/lib/templates";

interface FileChecklistProps {
  fileId: string;
  workspaceId: string;
  userId?: string;
}

export default function FileChecklist({ fileId, workspaceId, userId }: FileChecklistProps) {
  const [checklists, setChecklists] = useState<Checklist[]>([]);
  const [templates, setTemplates] = useState<Checklist[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [newChecklistName, setNewChecklistName] = useState("");
  const [newItemText, setNewItemText] = useState<Record<string, string>>({});
  const [addingItem, setAddingItem] = useState<Record<string, boolean>>({});
  const [togglingItem, setTogglingItem] = useState<Record<string, boolean>>({});

  // Load checklists
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [checklistsData, templatesData] = await Promise.all([
          getChecklists({ fileId }),
          getChecklistTemplates(workspaceId),
        ]);
        setChecklists(checklistsData);
        setTemplates(templatesData);
      } catch (error) {
        console.error("Failed to load checklists:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [fileId, workspaceId]);

  const handleCreateChecklist = async () => {
    if (!newChecklistName.trim()) return;

    try {
      const checklist = await createChecklist({
        workspace_id: workspaceId,
        file_id: fileId,
        name: newChecklistName.trim(),
        is_template: false,
      });
      setChecklists([checklist, ...checklists]);
      setNewChecklistName("");
      setShowCreateForm(false);
    } catch (error) {
      console.error("Failed to create checklist:", error);
    }
  };

  const handleCreateFromTemplate = async (templateId: string) => {
    try {
      const checklist = await createChecklistFromTemplate(templateId, {
        workspaceId,
        fileId,
      });
      setChecklists([checklist, ...checklists]);
      setShowTemplateSelector(false);
    } catch (error) {
      console.error("Failed to create from template:", error);
    }
  };

  const handleAddItem = async (checklistId: string) => {
    const text = newItemText[checklistId];
    if (!text?.trim()) return;

    setAddingItem({ ...addingItem, [checklistId]: true });
    try {
      const item = await addChecklistItem({
        checklist_id: checklistId,
        text: text.trim(),
      });

      setChecklists(
        checklists.map((c) =>
          c.id === checklistId
            ? { ...c, items: [...(c.items || []), item] }
            : c
        )
      );
      setNewItemText({ ...newItemText, [checklistId]: "" });
    } catch (error) {
      console.error("Failed to add item:", error);
    } finally {
      setAddingItem({ ...addingItem, [checklistId]: false });
    }
  };

  const handleToggleItem = async (checklistId: string, itemId: string) => {
    setTogglingItem({ ...togglingItem, [itemId]: true });
    try {
      const updatedItem = await toggleChecklistItem(itemId, userId);

      setChecklists(
        checklists.map((c) =>
          c.id === checklistId
            ? {
                ...c,
                items: c.items?.map((i) =>
                  i.id === itemId ? updatedItem : i
                ),
              }
            : c
        )
      );
    } catch (error) {
      console.error("Failed to toggle item:", error);
    } finally {
      setTogglingItem({ ...togglingItem, [itemId]: false });
    }
  };

  const handleDeleteItem = async (checklistId: string, itemId: string) => {
    try {
      await deleteChecklistItem(itemId);
      setChecklists(
        checklists.map((c) =>
          c.id === checklistId
            ? { ...c, items: c.items?.filter((i) => i.id !== itemId) }
            : c
        )
      );
    } catch (error) {
      console.error("Failed to delete item:", error);
    }
  };

  const handleDeleteChecklist = async (checklistId: string) => {
    if (!confirm("Supprimer cette checklist ?")) return;

    try {
      await deleteChecklist(checklistId);
      setChecklists(checklists.filter((c) => c.id !== checklistId));
    } catch (error) {
      console.error("Failed to delete checklist:", error);
    }
  };

  const getProgress = (checklist: Checklist) => {
    const items = checklist.items || [];
    if (items.length === 0) return 0;
    const completed = items.filter((i) => i.completed).length;
    return Math.round((completed / items.length) * 100);
  };

  if (loading) {
    return (
      <div className="p-4 text-center">
        <div className="w-5 h-5 border-2 border-orange border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="font-semibold flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="text-orange">
            <path
              d="M3 5h12M3 9h12M3 13h8"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          Checklists
        </h3>
        <div className="flex gap-2">
          {templates.length > 0 && (
            <button
              onClick={() => setShowTemplateSelector(!showTemplateSelector)}
              className="text-xs text-text-muted hover:text-orange transition-colors"
            >
              Depuis template
            </button>
          )}
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="text-xs text-orange hover:underline"
          >
            + Nouvelle
          </button>
        </div>
      </div>

      {/* Template selector */}
      <AnimatePresence>
        {showTemplateSelector && templates.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-3 rounded-xl bg-bg-subtle border border-border space-y-2">
              <p className="text-xs text-text-muted mb-2">Choisir un template :</p>
              {templates.map((template) => (
                <button
                  key={template.id}
                  onClick={() => handleCreateFromTemplate(template.id)}
                  className="w-full p-2 rounded-lg bg-bg-card border border-border hover:border-orange/50 text-left text-sm transition-colors"
                >
                  <span className="font-medium">{template.template_name || template.name}</span>
                  {template.items && (
                    <span className="text-text-muted ml-2">
                      ({template.items.length} taches)
                    </span>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create form */}
      <AnimatePresence>
        {showCreateForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-3 rounded-xl bg-bg-subtle border border-border">
              <input
                type="text"
                value={newChecklistName}
                onChange={(e) => setNewChecklistName(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleCreateChecklist()}
                placeholder="Nom de la checklist..."
                className="w-full px-3 py-2 bg-bg-card border border-border rounded-lg text-sm focus:outline-none focus:border-orange"
                autoFocus
              />
              <div className="flex justify-end gap-2 mt-2">
                <button
                  onClick={() => {
                    setShowCreateForm(false);
                    setNewChecklistName("");
                  }}
                  className="px-3 py-1.5 text-xs text-text-muted hover:text-text"
                >
                  Annuler
                </button>
                <button
                  onClick={handleCreateChecklist}
                  disabled={!newChecklistName.trim()}
                  className="px-3 py-1.5 text-xs bg-orange text-black rounded-lg disabled:opacity-50"
                >
                  Creer
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Checklists */}
      {checklists.length === 0 ? (
        <div className="p-6 text-center bg-bg-subtle rounded-xl border border-dashed border-border">
          <p className="text-sm text-text-muted">Aucune checklist</p>
          <button
            onClick={() => setShowCreateForm(true)}
            className="text-orange text-sm mt-2 hover:underline"
          >
            Creer une checklist
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {checklists.map((checklist) => {
            const progress = getProgress(checklist);
            const items = checklist.items || [];
            const completedCount = items.filter((i) => i.completed).length;

            return (
              <motion.div
                key={checklist.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl bg-bg-card border border-border overflow-hidden"
              >
                {/* Checklist header */}
                <div className="p-3 border-b border-border flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-sm">{checklist.name}</span>
                    <span className="text-xs text-text-muted">
                      {completedCount}/{items.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* Progress badge */}
                    {items.length > 0 && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          progress === 100
                            ? "bg-green-500/20 text-green-400"
                            : progress > 0
                            ? "bg-orange/20 text-orange"
                            : "bg-bg-subtle text-text-muted"
                        }`}
                      >
                        {progress}%
                      </span>
                    )}
                    <button
                      onClick={() => handleDeleteChecklist(checklist.id)}
                      className="p-1 text-text-muted hover:text-error transition-colors"
                    >
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path
                          d="M2 3.5h10M4.5 3.5V3a1 1 0 011-1h3a1 1 0 011 1v.5M10.5 3.5v8a1 1 0 01-1 1h-5a1 1 0 01-1-1v-8"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Progress bar */}
                {items.length > 0 && (
                  <div className="h-1 bg-bg-subtle">
                    <motion.div
                      className="h-full bg-orange"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                )}

                {/* Items */}
                <div className="p-2">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2 p-2 rounded-lg hover:bg-bg-subtle group"
                    >
                      <button
                        onClick={() => handleToggleItem(checklist.id, item.id)}
                        disabled={togglingItem[item.id]}
                        className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${
                          item.completed
                            ? "bg-orange border-orange"
                            : "border-border hover:border-orange"
                        }`}
                      >
                        {togglingItem[item.id] ? (
                          <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
                        ) : item.completed ? (
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                            <path
                              d="M2 6l3 3 5-5"
                              stroke="black"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : null}
                      </button>
                      <span
                        className={`flex-1 text-sm ${
                          item.completed ? "text-text-muted line-through" : ""
                        }`}
                      >
                        {item.text}
                        {item.required && !item.completed && (
                          <span className="text-orange ml-1">*</span>
                        )}
                      </span>
                      <button
                        onClick={() => handleDeleteItem(checklist.id, item.id)}
                        className="p-1 text-text-muted hover:text-error opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <path
                            d="M2 2l8 8M10 2l-8 8"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          />
                        </svg>
                      </button>
                    </div>
                  ))}

                  {/* Add item input */}
                  <div className="flex items-center gap-2 p-2">
                    <div className="w-5 h-5 rounded border border-dashed border-border shrink-0" />
                    <input
                      type="text"
                      value={newItemText[checklist.id] || ""}
                      onChange={(e) =>
                        setNewItemText({ ...newItemText, [checklist.id]: e.target.value })
                      }
                      onKeyPress={(e) => e.key === "Enter" && handleAddItem(checklist.id)}
                      placeholder="Ajouter une tache..."
                      className="flex-1 text-sm bg-transparent focus:outline-none placeholder:text-text-muted"
                    />
                    {newItemText[checklist.id] && (
                      <button
                        onClick={() => handleAddItem(checklist.id)}
                        disabled={addingItem[checklist.id]}
                        className="px-2 py-1 text-xs bg-orange text-black rounded disabled:opacity-50"
                      >
                        {addingItem[checklist.id] ? "..." : "Ajouter"}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
