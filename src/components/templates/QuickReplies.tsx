"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AnnotationTemplate } from "@/types/templates";
import {
  getAnnotationTemplates,
  createAnnotationTemplate,
  deleteAnnotationTemplate,
  incrementAnnotationTemplateUseCount,
  replaceVariables,
  getDefaultVariableValues,
  TEMPLATE_VARIABLES,
} from "@/lib/templates";
import { DEFAULT_QUICK_REPLIES } from "@/types/templates";
import Modal, { ModalHeader, ModalTitle, ModalContent, ModalFooter } from "@/components/ui/Modal";

interface QuickRepliesProps {
  workspaceId: string;
  onSelect: (text: string) => void;
  context?: {
    clientName?: string;
    projectName?: string;
    fileName?: string;
    authorName?: string;
    version?: number;
  };
}

export default function QuickReplies({
  workspaceId,
  onSelect,
  context = {},
}: QuickRepliesProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [templates, setTemplates] = useState<AnnotationTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load templates
  useEffect(() => {
    if (!isOpen) return;

    const loadTemplates = async () => {
      setLoading(true);
      try {
        const data = await getAnnotationTemplates(workspaceId);
        setTemplates(data);
      } catch (error) {
        console.error("Failed to load templates:", error);
      } finally {
        setLoading(false);
      }
    };

    loadTemplates();
  }, [workspaceId, isOpen]);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Get unique categories
  const categories = [...new Set(templates.map((t) => t.category).filter(Boolean))];

  // Filter templates
  const filteredTemplates = templates.filter((t) => {
    if (selectedCategory && t.category !== selectedCategory) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        t.name.toLowerCase().includes(query) ||
        t.content.toLowerCase().includes(query)
      );
    }
    return true;
  });

  // Get default replies if no custom templates
  const showDefaults = templates.length === 0 && !loading;

  const handleSelectTemplate = async (template: AnnotationTemplate) => {
    // Replace variables with context values
    const values = getDefaultVariableValues(context);
    const text = replaceVariables(template.content, values);

    // Increment use count
    await incrementAnnotationTemplateUseCount(template.id);

    onSelect(text);
    setIsOpen(false);
  };

  const handleSelectDefault = (content: string) => {
    const values = getDefaultVariableValues(context);
    const text = replaceVariables(content, values);
    onSelect(text);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-lg text-text-muted hover:text-orange hover:bg-orange/10 transition-colors"
        title="Reponses rapides"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path
            d="M2 4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2v8c0 1.1-.9 2-2 2H6l-4 4V4z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M6 7h6M6 10h4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute bottom-full right-0 mb-2 w-80 bg-bg-card border border-border rounded-xl shadow-2xl overflow-hidden z-50"
          >
            {/* Header */}
            <div className="p-3 border-b border-border">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-sm">Reponses rapides</h3>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="text-orange text-xs font-medium hover:underline"
                >
                  + Ajouter
                </button>
              </div>

              {/* Search */}
              <div className="relative">
                <svg
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  fill="none"
                >
                  <circle cx="6" cy="6" r="4" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M10 10l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-bg-subtle border border-border rounded-lg focus:outline-none focus:border-orange"
                />
              </div>

              {/* Category filter */}
              {categories.length > 0 && (
                <div className="flex gap-1 mt-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className={`px-2 py-1 rounded text-xs transition-colors ${
                      !selectedCategory
                        ? "bg-orange text-black"
                        : "bg-bg-subtle text-text-muted hover:text-text"
                    }`}
                  >
                    Tous
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat as string)}
                      className={`px-2 py-1 rounded text-xs transition-colors ${
                        selectedCategory === cat
                          ? "bg-orange text-black"
                          : "bg-bg-subtle text-text-muted hover:text-text"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Templates list */}
            <div className="max-h-64 overflow-y-auto">
              {loading ? (
                <div className="p-8 text-center text-text-muted text-sm">
                  Chargement...
                </div>
              ) : showDefaults ? (
                // Show default templates
                <div className="p-2">
                  <p className="text-xs text-text-muted px-2 py-1 mb-1">
                    Templates par defaut
                  </p>
                  {DEFAULT_QUICK_REPLIES.map((reply, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleSelectDefault(reply.content)}
                      className="w-full p-3 text-left rounded-lg hover:bg-bg-subtle transition-colors"
                    >
                      <span className="font-medium text-sm block">{reply.name}</span>
                      <span className="text-xs text-text-muted line-clamp-2">
                        {reply.content}
                      </span>
                    </button>
                  ))}
                </div>
              ) : filteredTemplates.length === 0 ? (
                <div className="p-8 text-center text-text-muted text-sm">
                  {searchQuery ? "Aucun resultat" : "Aucun template"}
                </div>
              ) : (
                <div className="p-2">
                  {filteredTemplates.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      onClick={() => handleSelectTemplate(template)}
                      className="w-full p-3 text-left rounded-lg hover:bg-bg-subtle transition-colors group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <span className="font-medium text-sm block truncate">
                            {template.name}
                          </span>
                          <span className="text-xs text-text-muted line-clamp-2">
                            {template.content}
                          </span>
                        </div>
                        {template.use_count > 0 && (
                          <span className="text-xs text-text-muted shrink-0">
                            {template.use_count}x
                          </span>
                        )}
                      </div>
                      {template.variables && template.variables.length > 0 && (
                        <div className="flex gap-1 mt-1.5">
                          {template.variables.slice(0, 3).map((v) => (
                            <span
                              key={v}
                              className="px-1.5 py-0.5 rounded text-[10px] bg-orange/20 text-orange"
                            >
                              {`{${v}}`}
                            </span>
                          ))}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-border bg-bg-subtle">
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="w-full py-2 text-center text-sm text-orange font-medium hover:bg-orange/10 rounded-lg transition-colors"
              >
                Creer un template de reponse
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create modal */}
      <CreateQuickReplyModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        workspaceId={workspaceId}
        onSuccess={(template) => {
          setTemplates([template, ...templates]);
          setShowCreateModal(false);
        }}
      />
    </div>
  );
}

// Inline quick reply button for annotation forms
interface InlineQuickReplyButtonProps {
  workspaceId: string;
  onSelect: (text: string) => void;
  context?: {
    clientName?: string;
    projectName?: string;
    fileName?: string;
    authorName?: string;
    version?: number;
  };
}

export function InlineQuickReplyButton(props: InlineQuickReplyButtonProps) {
  return <QuickReplies {...props} />;
}

// Create quick reply modal
interface CreateQuickReplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  workspaceId: string;
  onSuccess: (template: AnnotationTemplate) => void;
}

function CreateQuickReplyModal({
  isOpen,
  onClose,
  workspaceId,
  onSuccess,
}: CreateQuickReplyModalProps) {
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setName("");
    setContent("");
    setCategory("");
    setError(null);
  };

  const handleSubmit = async () => {
    if (!name.trim() || !content.trim()) {
      setError("Le nom et le contenu sont requis");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const template = await createAnnotationTemplate({
        workspace_id: workspaceId,
        name: name.trim(),
        content: content.trim(),
        category: category.trim() || null,
      });

      onSuccess(template);
      resetForm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

  const insertVariable = (varName: string) => {
    setContent((prev) => prev + `{${varName}}`);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <ModalHeader>
        <ModalTitle>Nouvelle reponse rapide</ModalTitle>
      </ModalHeader>

      <ModalContent>
        <div className="space-y-4">
          <div>
            <label className="label">Nom *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
              placeholder="Ex: Validation"
            />
          </div>

          <div>
            <label className="label">Contenu *</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="input min-h-[120px]"
              placeholder="Ex: Cette version est validee. Merci !"
            />
            <p className="text-xs text-text-muted mt-1">
              Utilisez des variables pour personnaliser le message
            </p>
          </div>

          {/* Variables */}
          <div>
            <label className="label">Inserer une variable</label>
            <div className="flex flex-wrap gap-2">
              {TEMPLATE_VARIABLES.map((v) => (
                <button
                  key={v.name}
                  type="button"
                  onClick={() => insertVariable(v.name)}
                  className="px-2 py-1 rounded-lg bg-bg-subtle border border-border text-xs hover:border-orange hover:text-orange transition-colors"
                  title={v.description}
                >
                  {`{${v.name}}`}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Categorie (optionnel)</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input"
              placeholder="Ex: Reponses, Demandes, Suivi"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-error/10 border border-error/20 text-error text-sm">
              {error}
            </div>
          )}
        </div>
      </ModalContent>

      <ModalFooter>
        <button type="button" onClick={onClose} className="btn btn-secondary">
          Annuler
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          className="btn btn-primary"
          disabled={loading || !name.trim() || !content.trim()}
        >
          {loading ? "Creation..." : "Creer"}
        </button>
      </ModalFooter>
    </Modal>
  );
}

// Quick Replies manager for settings
interface QuickRepliesManagerProps {
  workspaceId: string;
}

export function QuickRepliesManager({ workspaceId }: QuickRepliesManagerProps) {
  const [templates, setTemplates] = useState<AnnotationTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const data = await getAnnotationTemplates(workspaceId);
        setTemplates(data);
      } catch (error) {
        console.error("Failed to load templates:", error);
      } finally {
        setLoading(false);
      }
    };

    loadTemplates();
  }, [workspaceId]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteAnnotationTemplate(id);
      setTemplates(templates.filter((t) => t.id !== id));
    } catch (error) {
      console.error("Failed to delete template:", error);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="w-6 h-6 border-2 border-orange border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Reponses rapides</h3>
          <p className="text-sm text-text-muted">
            Creez des templates de reponses reutilisables
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary btn-sm"
        >
          + Ajouter
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="p-8 text-center bg-bg-subtle rounded-xl border border-border">
          <p className="text-text-muted">Aucune reponse rapide</p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="text-orange text-sm font-medium hover:underline mt-2"
          >
            Creer ma premiere reponse
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {templates.map((template) => (
            <div
              key={template.id}
              className="p-4 rounded-xl bg-bg-subtle border border-border flex items-start justify-between gap-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{template.name}</span>
                  {template.category && (
                    <span className="px-2 py-0.5 rounded text-xs bg-bg-elevated text-text-muted">
                      {template.category}
                    </span>
                  )}
                </div>
                <p className="text-sm text-text-muted mt-1 line-clamp-2">
                  {template.content}
                </p>
                {template.use_count > 0 && (
                  <p className="text-xs text-text-muted mt-2">
                    Utilise {template.use_count} fois
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleDelete(template.id)}
                disabled={deletingId === template.id}
                className="p-2 text-text-muted hover:text-error transition-colors disabled:opacity-50"
              >
                {deletingId === template.id ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path
                      d="M2 4h12M5 4V3a1 1 0 011-1h4a1 1 0 011 1v1M12 4v9a1 1 0 01-1 1H5a1 1 0 01-1-1V4"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      <CreateQuickReplyModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        workspaceId={workspaceId}
        onSuccess={(template) => {
          setTemplates([template, ...templates]);
          setShowCreateModal(false);
        }}
      />
    </div>
  );
}
