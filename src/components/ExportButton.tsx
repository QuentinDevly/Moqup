"use client";

import { useState } from "react";
import ExportOptionsModal from "./ExportOptionsModal";
import type { Project, Workspace } from "@/types/database";
import type { FileWithAnnotations } from "@/lib/export";

interface ExportButtonProps {
  project: Project;
  workspace: Workspace;
  files: FileWithAnnotations[];
}

export default function ExportButton({
  project,
  workspace,
  files,
}: ExportButtonProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className="btn-secondary px-3 py-2 text-sm flex items-center gap-2"
        title="Exporter le rapport"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        <span className="hidden sm:inline">Exporter</span>
      </button>

      <ExportOptionsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        project={project}
        workspace={workspace}
        files={files}
      />
    </>
  );
}
