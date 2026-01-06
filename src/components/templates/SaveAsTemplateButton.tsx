"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import CreateTemplateModal from "./CreateTemplateModal";

interface SaveAsTemplateButtonProps {
  projectId: string;
  workspaceId: string;
  onSuccess?: (templateId: string) => void;
  variant?: "button" | "dropdown-item";
}

export default function SaveAsTemplateButton({
  projectId,
  workspaceId,
  onSuccess,
  variant = "button",
}: SaveAsTemplateButtonProps) {
  const [showModal, setShowModal] = useState(false);

  const handleSuccess = (templateId: string) => {
    setShowModal(false);
    onSuccess?.(templateId);
  };

  if (variant === "dropdown-item") {
    return (
      <>
        <button
          onClick={() => setShowModal(true)}
          className="w-full px-4 py-2.5 text-left text-sm hover:bg-bg-subtle transition-colors flex items-center gap-3"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-text-muted">
            <rect x="2" y="2" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.5" />
            <rect x="9" y="2" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.5" />
            <rect x="2" y="9" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.5" />
            <path d="M11.5 9v5M9 11.5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span>Sauvegarder comme template</span>
        </button>

        <CreateTemplateModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          projectId={projectId}
          workspaceId={workspaceId}
          onSuccess={handleSuccess}
        />
      </>
    );
  }

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setShowModal(true)}
        className="btn btn-secondary btn-sm flex items-center gap-2"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <rect x="2" y="2" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.5" />
          <rect x="9" y="2" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.5" />
          <rect x="2" y="9" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.5" />
          <path d="M11.5 9v5M9 11.5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span className="hidden sm:inline">Sauvegarder comme template</span>
        <span className="sm:hidden">Template</span>
      </motion.button>

      <CreateTemplateModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        projectId={projectId}
        workspaceId={workspaceId}
        onSuccess={handleSuccess}
      />
    </>
  );
}
