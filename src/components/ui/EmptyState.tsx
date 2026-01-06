"use client";

import { motion } from "framer-motion";
import { ReactNode } from "react";
import { emptyStateVariants, floatVariants, pulseScaleVariants } from "@/lib/animations";

interface EmptyStateProps {
  icon?: "files" | "projects" | "annotations" | "notifications" | "search" | "error" | "custom";
  customIcon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export default function EmptyState({
  icon = "files",
  customIcon,
  title,
  description,
  action,
  className = "",
}: EmptyStateProps) {
  const IconComponent = customIcon || icons[icon];

  return (
    <motion.div
      variants={emptyStateVariants}
      initial="initial"
      animate="enter"
      className={`flex flex-col items-center justify-center py-16 px-8 text-center ${className}`}
    >
      {/* Animated icon container */}
      <motion.div
        variants={floatVariants}
        initial="initial"
        animate="animate"
        className="relative mb-6"
      >
        {/* Background glow */}
        <motion.div
          variants={pulseScaleVariants}
          initial="initial"
          animate="animate"
          className="absolute inset-0 bg-orange/10 rounded-full blur-xl"
        />

        {/* Icon container */}
        <div className="relative w-24 h-24 rounded-3xl bg-bg-card border border-border flex items-center justify-center shadow-lg">
          {IconComponent}
        </div>
      </motion.div>

      {/* Title */}
      <motion.h3
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-lg font-semibold text-text mb-2"
      >
        {title}
      </motion.h3>

      {/* Description */}
      {description && (
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-sm text-text-muted max-w-sm mb-6"
        >
          {description}
        </motion.p>
      )}

      {/* Action */}
      {action && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          {action}
        </motion.div>
      )}
    </motion.div>
  );
}

// Animated SVG icons
const icons: Record<string, ReactNode> = {
  files: (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      {/* Folder back */}
      <motion.path
        d="M4 14C4 11.79 5.79 10 8 10H18L22 14H40C42.21 14 44 15.79 44 18V36C44 38.21 42.21 40 40 40H8C5.79 40 4 38.21 4 36V14Z"
        fill="var(--bg-subtle)"
        stroke="var(--border-light)"
        strokeWidth="2"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      />
      {/* Folder front flap */}
      <motion.path
        d="M4 18H44V36C44 38.21 42.21 40 40 40H8C5.79 40 4 38.21 4 36V18Z"
        fill="var(--bg-card)"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      />
      {/* Plus icon */}
      <motion.path
        d="M24 24V32M20 28H28"
        stroke="var(--orange)"
        strokeWidth="2.5"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.5 }}
      />
    </svg>
  ),

  projects: (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      {/* Grid of boxes */}
      <motion.rect
        x="6"
        y="6"
        width="16"
        height="16"
        rx="4"
        fill="var(--bg-subtle)"
        stroke="var(--border-light)"
        strokeWidth="2"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0, duration: 0.3 }}
      />
      <motion.rect
        x="26"
        y="6"
        width="16"
        height="16"
        rx="4"
        fill="var(--bg-subtle)"
        stroke="var(--border-light)"
        strokeWidth="2"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.3 }}
      />
      <motion.rect
        x="6"
        y="26"
        width="16"
        height="16"
        rx="4"
        fill="var(--bg-subtle)"
        stroke="var(--border-light)"
        strokeWidth="2"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.3 }}
      />
      {/* Highlighted box with orange */}
      <motion.rect
        x="26"
        y="26"
        width="16"
        height="16"
        rx="4"
        fill="var(--orange-muted)"
        stroke="var(--orange)"
        strokeWidth="2"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.3 }}
      />
      {/* Plus in orange box */}
      <motion.path
        d="M34 30V38M30 34H38"
        stroke="var(--orange)"
        strokeWidth="2"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.5, duration: 0.4 }}
      />
    </svg>
  ),

  annotations: (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      {/* Message bubble */}
      <motion.path
        d="M8 12C8 9.79 9.79 8 12 8H36C38.21 8 40 9.79 40 12V28C40 30.21 38.21 32 36 32H20L12 40V32H12C9.79 32 8 30.21 8 28V12Z"
        fill="var(--bg-subtle)"
        stroke="var(--border-light)"
        strokeWidth="2"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4 }}
      />
      {/* Lines */}
      <motion.path
        d="M16 16H32"
        stroke="var(--text-muted)"
        strokeWidth="2"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.3, duration: 0.3 }}
      />
      <motion.path
        d="M16 22H28"
        stroke="var(--orange)"
        strokeWidth="2"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.4, duration: 0.3 }}
      />
    </svg>
  ),

  notifications: (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      {/* Bell */}
      <motion.path
        d="M24 6C17.37 6 12 11.37 12 18V26L8 32H40L36 26V18C36 11.37 30.63 6 24 6Z"
        fill="var(--bg-subtle)"
        stroke="var(--border-light)"
        strokeWidth="2"
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
      />
      {/* Bell bottom */}
      <motion.path
        d="M20 36C20 38.21 21.79 40 24 40C26.21 40 28 38.21 28 36"
        stroke="var(--border-light)"
        strokeWidth="2"
        strokeLinecap="round"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      />
      {/* Orange dot */}
      <motion.circle
        cx="34"
        cy="12"
        r="6"
        fill="var(--orange)"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.4, type: "spring", stiffness: 500 }}
      />
    </svg>
  ),

  search: (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      {/* Search circle */}
      <motion.circle
        cx="20"
        cy="20"
        r="14"
        fill="var(--bg-subtle)"
        stroke="var(--border-light)"
        strokeWidth="2"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.4 }}
      />
      {/* Search handle */}
      <motion.path
        d="M30 30L42 42"
        stroke="var(--orange)"
        strokeWidth="4"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.3, duration: 0.4 }}
      />
      {/* Question mark */}
      <motion.path
        d="M17 16C17 14.34 18.34 13 20 13C21.66 13 23 14.34 23 16C23 17.66 21.66 19 20 19V22M20 25V25.5"
        stroke="var(--text-muted)"
        strokeWidth="2"
        strokeLinecap="round"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      />
    </svg>
  ),

  error: (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      {/* Circle */}
      <motion.circle
        cx="24"
        cy="24"
        r="18"
        fill="var(--error)"
        fillOpacity="0.1"
        stroke="var(--error)"
        strokeWidth="2"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4 }}
      />
      {/* X mark */}
      <motion.path
        d="M18 18L30 30M30 18L18 30"
        stroke="var(--error)"
        strokeWidth="3"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.3, duration: 0.4 }}
      />
    </svg>
  ),

  custom: null,
};

// Specialized empty states
export function NoFilesEmptyState({ onUpload }: { onUpload?: () => void }) {
  return (
    <EmptyState
      icon="files"
      title="Aucun fichier"
      description="Uploadez vos premiers fichiers pour commencer a collecter des retours clients."
      action={
        onUpload && (
          <button onClick={onUpload} className="btn btn-primary">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Uploader des fichiers
          </button>
        )
      }
    />
  );
}

export function NoProjectsEmptyState({ onCreate }: { onCreate?: () => void }) {
  return (
    <EmptyState
      icon="projects"
      title="Aucun projet"
      description="Creez votre premier projet pour organiser vos fichiers et collaborer avec vos clients."
      action={
        onCreate && (
          <button onClick={onCreate} className="btn btn-primary">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Creer un projet
          </button>
        )
      }
    />
  );
}

export function NoAnnotationsEmptyState() {
  return (
    <EmptyState
      icon="annotations"
      title="Aucune annotation"
      description="Cliquez sur l'image pour ajouter votre premiere annotation."
    />
  );
}

export function NoNotificationsEmptyState() {
  return (
    <EmptyState
      icon="notifications"
      title="Aucune notification"
      description="Vous n'avez pas encore de notifications. Elles apparaitront ici."
    />
  );
}

export function NoSearchResultsEmptyState({ query }: { query: string }) {
  return (
    <EmptyState
      icon="search"
      title="Aucun resultat"
      description={`Aucun resultat trouve pour "${query}". Essayez avec d'autres termes.`}
    />
  );
}

export function ErrorEmptyState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <EmptyState
      icon="error"
      title="Une erreur est survenue"
      description={message || "Impossible de charger les donnees. Veuillez reessayer."}
      action={
        onRetry && (
          <button onClick={onRetry} className="btn btn-secondary">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M2 8a6 6 0 1011.3-2.9M14 2v4h-4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Reessayer
          </button>
        )
      }
    />
  );
}
