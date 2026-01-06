"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import { Workspace } from "@/types/database";
import { ProjectTemplate, OfficialTemplate } from "@/types/templates";
import {
  TemplateGallery,
  CreateTemplateModal,
  UseTemplateModal,
} from "@/components/templates";
import { deleteProjectTemplate } from "@/lib/templates";

interface TemplatesPageClientProps {
  workspace: Workspace;
  initialTemplates: ProjectTemplate[];
}

export default function TemplatesPageClient({
  workspace,
  initialTemplates,
}: TemplatesPageClientProps) {
  const router = useRouter();
  const [templates, setTemplates] = useState(initialTemplates);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUseModal, setShowUseModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<
    ProjectTemplate | OfficialTemplate | null
  >(null);
  const [isSelectedOfficial, setIsSelectedOfficial] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleSelectTemplate = (
    template: ProjectTemplate | OfficialTemplate,
    isOfficial: boolean
  ) => {
    setSelectedTemplate(template);
    setIsSelectedOfficial(isOfficial);
    setShowUseModal(true);
  };

  const handleEditTemplate = (template: ProjectTemplate) => {
    router.push(`/templates/${template.id}`);
  };

  const handleDeleteTemplate = async (template: ProjectTemplate) => {
    if (!confirm(`Supprimer le template "${template.name}" ?`)) return;

    setDeletingId(template.id);
    try {
      await deleteProjectTemplate(template.id);
      setTemplates(templates.filter((t) => t.id !== template.id));
    } catch (error) {
      console.error("Failed to delete template:", error);
      alert("Erreur lors de la suppression");
    } finally {
      setDeletingId(null);
    }
  };

  const handleProjectCreated = (projectId: string) => {
    router.push(`/projects/${projectId}`);
  };

  const handleTemplateCreated = (templateId: string) => {
    router.refresh();
    setShowCreateModal(false);
  };

  return (
    <div className="min-h-screen bg-bg">
      {/* Header */}
      <header className="border-b border-border bg-bg-elevated/80 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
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
              <span className="hidden sm:inline">Retour</span>
            </Link>
            <span className="text-border hidden sm:inline">|</span>
            <h1 className="text-lg font-semibold">Templates</h1>
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary btn-sm"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M8 3v10M3 8h10"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            Creer un template
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Hero section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange/20 via-orange/5 to-transparent border border-orange/20 p-6 sm:p-8">
            {/* Decorative elements */}
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-orange/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-orange/5 rounded-full blur-2xl" />

            <div className="relative">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-xl bg-orange/20 flex items-center justify-center">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <rect
                      x="3"
                      y="3"
                      width="7"
                      height="7"
                      rx="2"
                      stroke="var(--orange)"
                      strokeWidth="2"
                    />
                    <rect
                      x="14"
                      y="3"
                      width="7"
                      height="7"
                      rx="2"
                      stroke="var(--orange)"
                      strokeWidth="2"
                    />
                    <rect
                      x="3"
                      y="14"
                      width="7"
                      height="7"
                      rx="2"
                      stroke="var(--orange)"
                      strokeWidth="2"
                    />
                    <path
                      d="M17.5 14v7M14 17.5h7"
                      stroke="var(--orange)"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold">
                    Templates de projets
                  </h2>
                  <p className="text-text-muted">
                    Gagnez du temps avec des structures pretes a l'emploi
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 mt-4">
                <Link
                  href="/projects/new"
                  className="btn btn-secondary btn-sm"
                >
                  Nouveau projet vide
                </Link>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="btn btn-primary btn-sm"
                >
                  Creer depuis un projet
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8"
        >
          <div className="p-4 rounded-xl bg-bg-card border border-border">
            <p className="text-2xl font-bold text-orange">
              {templates.filter((t) => !t.is_official).length}
            </p>
            <p className="text-sm text-text-muted">Mes templates</p>
          </div>
          <div className="p-4 rounded-xl bg-bg-card border border-border">
            <p className="text-2xl font-bold">6</p>
            <p className="text-sm text-text-muted">Templates officiels</p>
          </div>
          <div className="p-4 rounded-xl bg-bg-card border border-border">
            <p className="text-2xl font-bold">
              {templates.filter((t) => t.visibility === "team").length}
            </p>
            <p className="text-sm text-text-muted">Partages equipe</p>
          </div>
          <div className="p-4 rounded-xl bg-bg-card border border-border">
            <p className="text-2xl font-bold">
              {templates.reduce((sum, t) => sum + (t.use_count || 0), 0)}
            </p>
            <p className="text-sm text-text-muted">Utilisations totales</p>
          </div>
        </motion.div>

        {/* Template gallery */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <TemplateGallery
            templates={templates.filter((t) => !t.is_official)}
            showOfficial={true}
            showFilters={true}
            onSelectTemplate={handleSelectTemplate}
            onEditTemplate={handleEditTemplate}
            onDeleteTemplate={handleDeleteTemplate}
          />
        </motion.div>

        {/* Tips section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-12 grid sm:grid-cols-3 gap-4"
        >
          <div className="p-5 rounded-xl bg-bg-card border border-border">
            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center mb-3">
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                className="text-blue-400"
              >
                <path
                  d="M10 2v16M2 10h16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <h3 className="font-semibold mb-1">Creez vos templates</h3>
            <p className="text-sm text-text-muted">
              Sauvegardez n'importe quel projet comme template reutilisable
            </p>
          </div>

          <div className="p-5 rounded-xl bg-bg-card border border-border">
            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center mb-3">
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                className="text-green-400"
              >
                <path
                  d="M7 10l2 2 4-4M10 18a8 8 0 100-16 8 8 0 000 16z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h3 className="font-semibold mb-1">Checklists integrees</h3>
            <p className="text-sm text-text-muted">
              Incluez des listes de taches pour ne rien oublier
            </p>
          </div>

          <div className="p-5 rounded-xl bg-bg-card border border-border">
            <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center mb-3">
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                className="text-purple-400"
              >
                <path
                  d="M14 2H6a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V4a2 2 0 00-2-2zM8 6h4M8 10h4M8 14h2"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <h3 className="font-semibold mb-1">Partagez avec l'equipe</h3>
            <p className="text-sm text-text-muted">
              Rendez vos templates accessibles a toute votre equipe
            </p>
          </div>
        </motion.div>
      </main>

      {/* Create template modal */}
      <CreateTemplateModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        workspaceId={workspace.id}
        onSuccess={handleTemplateCreated}
      />

      {/* Use template modal */}
      <UseTemplateModal
        isOpen={showUseModal}
        onClose={() => {
          setShowUseModal(false);
          setSelectedTemplate(null);
        }}
        template={selectedTemplate}
        isOfficial={isSelectedOfficial}
        workspaceId={workspace.id}
        onSuccess={handleProjectCreated}
      />
    </div>
  );
}
