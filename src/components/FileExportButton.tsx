"use client";

import { useState } from "react";
import ExportOptionsModal from "./ExportOptionsModal";
import type { Project, Workspace } from "@/types/database";
import type { FileWithAnnotations } from "@/lib/export";

interface FileExportButtonProps {
  file: FileWithAnnotations;
  project: Project;
  workspace: Workspace;
  allFiles: FileWithAnnotations[];
  variant?: "icon" | "button";
  size?: "sm" | "md";
}

export default function FileExportButton({
  file,
  project,
  workspace,
  allFiles,
  variant = "icon",
  size = "sm",
}: FileExportButtonProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      {variant === "icon" ? (
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsModalOpen(true);
          }}
          className={`p-2 text-text-muted hover:text-orange hover:bg-orange/10 rounded-lg transition-colors ${
            size === "sm" ? "p-1.5" : "p-2"
          }`}
          title={`Exporter les annotations de ${file.title}`}
        >
          <svg
            width={size === "sm" ? 14 : 16}
            height={size === "sm" ? 14 : 16}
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
        </button>
      ) : (
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsModalOpen(true);
          }}
          className={`flex items-center gap-1.5 text-text-muted hover:text-orange hover:bg-orange/5 rounded-lg transition-colors ${
            size === "sm" ? "py-2 px-3 text-xs" : "py-2.5 px-4 text-sm"
          }`}
          title={`Exporter les annotations de ${file.title}`}
        >
          <svg
            width={size === "sm" ? 14 : 16}
            height={size === "sm" ? 14 : 16}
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
          <span className="font-medium">Exporter</span>
        </button>
      )}

      <ExportOptionsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        project={project}
        workspace={workspace}
        files={allFiles}
        singleFileId={file.id}
      />
    </>
  );
}
