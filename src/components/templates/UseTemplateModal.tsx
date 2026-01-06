"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Modal, { ModalHeader, ModalTitle, ModalDescription, ModalContent, ModalFooter } from "@/components/ui/Modal";
import { ProjectTemplate, OfficialTemplate, FolderItem, ChecklistItemTemplate } from "@/types/templates";
import { CATEGORY_LABELS, CATEGORY_COLORS, createProjectFromTemplate, createProjectFromOfficialTemplate } from "@/lib/templates";
import { createClient } from "@/lib/supabase/client";

interface UseTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  template: ProjectTemplate | OfficialTemplate | null;
  isOfficial: boolean;
  workspaceId: string;
  onSuccess?: (projectId: string) => void;
}

interface Client {
  id: string;
  name: string;
  email: string | null;
}

export default function UseTemplateModal({
  isOpen,
  onClose,
  template,
  isOfficial,
  workspaceId,
  onSuccess,
}: UseTemplateModalProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [projectName, setProjectName] = useState("");
  const [clientMode, setClientMode] = useState<"none" | "existing" | "new">("none");
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [newClientName, setNewClientName] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");

  // Clients list
  const [clients, setClients] = useState<Client[]>([]);
  const [loadingClients, setLoadingClients] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Load clients
  useEffect(() => {
    if (!isOpen) return;

    const loadClients = async () => {
      setLoadingClients(true);
      const supabase = createClient();
      const { data } = await supabase
        .from("clients")
        .select("id, name, email")
        .eq("workspace_id", workspaceId)
        .order("name");

      setClients(data || []);
      setLoadingClients(false);
    };

    loadClients();
  }, [isOpen, workspaceId]);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setProjectName(template?.name ? `${template.name} - Nouveau projet` : "");
      setClientMode("none");
      setSelectedClient(null);
      setNewClientName("");
      setNewClientEmail("");
      setSearchQuery("");
      setError(null);
    }
  }, [isOpen, template]);

  const filteredClients = clients.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSubmit = async () => {
    if (!projectName.trim()) {
      setError("Le nom du projet est requis");
      return;
    }

    if (!template) return;

    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      let clientId: string | null = null;
      let clientName: string | null = null;
      let clientEmail: string | null = null;

      // Handle client
      if (clientMode === "existing" && selectedClient) {
        clientId = selectedClient.id;
        clientName = selectedClient.name;
        clientEmail = selectedClient.email;
      } else if (clientMode === "new" && newClientName) {
        // Create new client
        const { data: newClient, error: clientError } = await supabase
          .from("clients")
          .insert({
            workspace_id: workspaceId,
            name: newClientName,
            email: newClientEmail || null,
          })
          .select()
          .single();

        if (clientError) throw clientError;

        clientId = newClient.id;
        clientName = newClient.name;
        clientEmail = newClient.email;
      }

      // Create project from template
      let projectId: string;

      if (isOfficial) {
        const result = await createProjectFromOfficialTemplate(
          template.name,
          workspaceId,
          projectName,
          clientId,
          clientName,
          clientEmail
        );
        projectId = result.projectId;
      } else {
        const result = await createProjectFromTemplate(
          (template as ProjectTemplate).id,
          workspaceId,
          projectName,
          clientId,
          clientName,
          clientEmail
        );
        projectId = result.projectId;
      }

      onSuccess?.(projectId);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

  if (!template) return null;

  const color = template.color || CATEGORY_COLORS[template.category];

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <ModalHeader>
        <ModalTitle>Utiliser ce template</ModalTitle>
        <ModalDescription>
          Creez un nouveau projet a partir de ce template
        </ModalDescription>
      </ModalHeader>

      <ModalContent>
        {/* Template preview */}
        <div className="p-4 rounded-xl bg-bg-subtle border border-border mb-6">
          <div className="flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${color}20` }}
            >
              <span className="text-2xl font-bold" style={{ color }}>
                {template.name.charAt(0)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold truncate">{template.name}</h3>
                {isOfficial && (
                  <span className="px-2 py-0.5 rounded-full text-xs bg-orange/20 text-orange shrink-0">
                    Officiel
                  </span>
                )}
              </div>
              <p className="text-sm text-text-muted truncate">
                {template.description}
              </p>
            </div>
          </div>

          {/* Template contents */}
          <div className="flex gap-4 mt-4 pt-4 border-t border-border">
            {template.folder_structure && template.folder_structure.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-text-muted">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M2 4c0-1.1.9-2 2-2h3l2 2h5c1.1 0 2 .9 2 2v6c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V4z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </svg>
                <span>{countItems(template.folder_structure)} fichiers</span>
              </div>
            )}
            {template.checklist_items && template.checklist_items.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-text-muted">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M3 4h10M3 8h10M3 12h10"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
                <span>{template.checklist_items.length} taches</span>
              </div>
            )}
            <div
              className="flex items-center gap-1.5 text-xs ml-auto"
              style={{ color }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: color }}
              />
              {CATEGORY_LABELS[template.category]}
            </div>
          </div>
        </div>

        {/* Step 1: Project name */}
        {step === 1 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <div>
              <label className="label">Nom du projet *</label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="input"
                placeholder="Ex: Refonte site web Acme"
                autoFocus
              />
            </div>
          </motion.div>
        )}

        {/* Step 2: Client */}
        {step === 2 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <p className="text-sm text-text-muted">
              Associer ce projet a un client (optionnel)
            </p>

            {/* Client mode tabs */}
            <div className="flex gap-2">
              {(["none", "existing", "new"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setClientMode(mode);
                    if (mode !== "existing") setSelectedClient(null);
                    if (mode !== "new") {
                      setNewClientName("");
                      setNewClientEmail("");
                    }
                  }}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    clientMode === mode
                      ? "bg-orange text-black"
                      : "bg-bg-elevated border border-border hover:border-border-light"
                  }`}
                >
                  {mode === "none" && "Aucun"}
                  {mode === "existing" && "Existant"}
                  {mode === "new" && "Nouveau"}
                </button>
              ))}
            </div>

            {/* Existing client selector */}
            {clientMode === "existing" && (
              <div className="space-y-3">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input"
                  placeholder="Rechercher un client..."
                />
                <div className="max-h-48 overflow-y-auto space-y-2">
                  {loadingClients ? (
                    <p className="text-center text-text-muted py-4">Chargement...</p>
                  ) : filteredClients.length === 0 ? (
                    <p className="text-center text-text-muted py-4">
                      {searchQuery ? "Aucun client trouve" : "Aucun client disponible"}
                    </p>
                  ) : (
                    filteredClients.map((client) => (
                      <button
                        key={client.id}
                        type="button"
                        onClick={() => setSelectedClient(client)}
                        className={`w-full p-3 rounded-xl border text-left transition-all ${
                          selectedClient?.id === client.id
                            ? "border-orange bg-orange/10"
                            : "border-border hover:border-border-light"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-orange-muted flex items-center justify-center shrink-0">
                            <span className="text-orange font-semibold text-sm">
                              {client.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium truncate">{client.name}</p>
                            {client.email && (
                              <p className="text-xs text-text-muted truncate">
                                {client.email}
                              </p>
                            )}
                          </div>
                          {selectedClient?.id === client.id && (
                            <svg
                              className="ml-auto text-orange shrink-0"
                              width="20"
                              height="20"
                              viewBox="0 0 20 20"
                              fill="none"
                            >
                              <path
                                d="M4 10l4 4 8-8"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* New client form */}
            {clientMode === "new" && (
              <div className="space-y-4">
                <div>
                  <label className="label">Nom du client</label>
                  <input
                    type="text"
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    className="input"
                    placeholder="Entreprise XYZ"
                  />
                </div>
                <div>
                  <label className="label">Email (optionnel)</label>
                  <input
                    type="email"
                    value={newClientEmail}
                    onChange={(e) => setNewClientEmail(e.target.value)}
                    className="input"
                    placeholder="client@email.com"
                  />
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Step 3: Summary */}
        {step === 3 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <p className="text-sm text-text-muted mb-4">
              Verifiez les informations avant de creer le projet :
            </p>

            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 rounded-lg bg-bg-subtle">
                <span className="text-text-muted">Nom du projet</span>
                <span className="font-medium">{projectName}</span>
              </div>

              <div className="flex justify-between items-center p-3 rounded-lg bg-bg-subtle">
                <span className="text-text-muted">Template</span>
                <span className="font-medium">{template.name}</span>
              </div>

              <div className="flex justify-between items-center p-3 rounded-lg bg-bg-subtle">
                <span className="text-text-muted">Client</span>
                <span className="font-medium">
                  {clientMode === "none" && "Aucun"}
                  {clientMode === "existing" && selectedClient?.name}
                  {clientMode === "new" && newClientName}
                </span>
              </div>

              {template.checklist_items && template.checklist_items.length > 0 && (
                <div className="p-3 rounded-lg bg-bg-subtle">
                  <span className="text-text-muted block mb-2">
                    Checklist ({template.checklist_items.length} taches)
                  </span>
                  <div className="space-y-1">
                    {template.checklist_items.slice(0, 3).map((item) => (
                      <div key={item.id} className="flex items-center gap-2 text-sm">
                        <div className="w-4 h-4 rounded border border-border" />
                        <span className="truncate">{item.text}</span>
                        {item.required && (
                          <span className="text-xs text-orange">*</span>
                        )}
                      </div>
                    ))}
                    {template.checklist_items.length > 3 && (
                      <p className="text-xs text-text-muted pl-6">
                        +{template.checklist_items.length - 3} autres taches
                      </p>
                    )}
                  </div>
                </div>
              )}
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
            disabled={step === 1 && !projectName.trim()}
          >
            Suivant
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? "Creation..." : "Creer le projet"}
          </button>
        )}
      </ModalFooter>
    </Modal>
  );
}

function countItems(items: FolderItem[]): number {
  let count = 0;
  for (const item of items) {
    if (item.type === "file") count++;
    if (item.children) count += countItems(item.children);
  }
  return count;
}
