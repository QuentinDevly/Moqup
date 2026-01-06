"use client";

import { motion } from "framer-motion";
import { ProjectTemplate, TemplateCategory, OfficialTemplate } from "@/types/templates";
import { CATEGORY_LABELS, CATEGORY_COLORS } from "@/lib/templates";

interface TemplateCardProps {
  template: ProjectTemplate | OfficialTemplate;
  isOfficial?: boolean;
  onSelect?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  showActions?: boolean;
}

export default function TemplateCard({
  template,
  isOfficial = false,
  onSelect,
  onEdit,
  onDelete,
  showActions = true,
}: TemplateCardProps) {
  const isProjectTemplate = "id" in template;
  const color = template.color || CATEGORY_COLORS[template.category];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className="group relative bg-bg-card border border-border rounded-2xl overflow-hidden cursor-pointer"
      onClick={onSelect}
    >
      {/* Header with gradient */}
      <div
        className="h-24 relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${color}20 0%, ${color}05 100%)`,
        }}
      >
        {/* Icon */}
        <div
          className="absolute top-4 left-4 w-12 h-12 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: `${color}20` }}
        >
          <TemplateIcon icon={template.icon || "folder"} color={color} />
        </div>

        {/* Badges */}
        <div className="absolute top-4 right-4 flex gap-2">
          {isOfficial && (
            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-orange/20 text-orange border border-orange/30">
              Officiel
            </span>
          )}
          {isProjectTemplate && (template as ProjectTemplate).visibility === "team" && (
            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-500/20 text-blue-400 border border-blue-500/30">
              Equipe
            </span>
          )}
        </div>

        {/* Category badge */}
        <div className="absolute bottom-4 left-4">
          <span
            className="px-2.5 py-1 rounded-full text-xs font-medium border"
            style={{
              backgroundColor: `${color}15`,
              color: color,
              borderColor: `${color}30`,
            }}
          >
            {CATEGORY_LABELS[template.category]}
          </span>
        </div>

        {/* Decorative elements */}
        <div
          className="absolute -top-8 -right-8 w-24 h-24 rounded-full opacity-20"
          style={{ backgroundColor: color }}
        />
      </div>

      {/* Content */}
      <div className="p-5">
        <h3 className="font-semibold text-text mb-1.5 group-hover:text-orange transition-colors">
          {template.name}
        </h3>
        <p className="text-sm text-text-muted line-clamp-2 mb-4">
          {template.description || "Aucune description"}
        </p>

        {/* Stats & Info */}
        <div className="flex items-center gap-4 text-xs text-text-muted">
          {/* Folder count */}
          {template.folder_structure && template.folder_structure.length > 0 && (
            <div className="flex items-center gap-1.5">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path
                  d="M2 4c0-1.1.9-2 2-2h3l2 2h5c1.1 0 2 .9 2 2v6c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V4z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>
              <span>{countFolderItems(template.folder_structure)} fichiers</span>
            </div>
          )}

          {/* Checklist count */}
          {template.checklist_items && template.checklist_items.length > 0 && (
            <div className="flex items-center gap-1.5">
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

          {/* Use count */}
          {isProjectTemplate && (template as ProjectTemplate).use_count > 0 && (
            <div className="flex items-center gap-1.5 ml-auto">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path
                  d="M8 2v12M4 6l4-4 4 4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>{(template as ProjectTemplate).use_count} utilisations</span>
            </div>
          )}
        </div>

        {/* Tags */}
        {template.tags && template.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {template.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-md text-xs bg-bg-subtle text-text-muted"
              >
                #{tag}
              </span>
            ))}
            {template.tags.length > 3 && (
              <span className="px-2 py-0.5 rounded-md text-xs bg-bg-subtle text-text-muted">
                +{template.tags.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Actions on hover */}
      {showActions && !isOfficial && isProjectTemplate && (
        <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          {onEdit && (
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className="p-2 rounded-lg bg-bg-elevated border border-border text-text-muted hover:text-text hover:border-border-light transition-colors"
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
            </motion.button>
          )}
          {onDelete && (
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="p-2 rounded-lg bg-bg-elevated border border-border text-text-muted hover:text-error hover:border-error/30 transition-colors"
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
            </motion.button>
          )}
        </div>
      )}

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-orange/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
    </motion.div>
  );
}

// Icon component
function TemplateIcon({ icon, color }: { icon: string; color: string }) {
  const iconPaths: Record<string, React.ReactNode> = {
    globe: (
      <path
        d="M8 1a7 7 0 100 14A7 7 0 008 1zM1 8h14M8 1c-1.5 1.5-2.5 4-2.5 7s1 5.5 2.5 7c1.5-1.5 2.5-4 2.5-7s-1-5.5-2.5-7z"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
    ),
    smartphone: (
      <>
        <rect x="4" y="1" width="8" height="14" rx="2" stroke={color} strokeWidth="1.5" fill="none" />
        <circle cx="8" cy="12" r="1" fill={color} />
      </>
    ),
    printer: (
      <path
        d="M4 6V2h8v4M4 10h8v4H4v-4zM2 6h12v6H2V6z"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
    ),
    play: (
      <path
        d="M5 3l9 5-9 5V3z"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    ),
    palette: (
      <path
        d="M8 1a7 7 0 100 14 2 2 0 002-2c0-.5-.2-1-.5-1.4-.3-.3-.5-.8-.5-1.3 0-1.1.9-2 2-2h2a4 4 0 004-4 7 7 0 00-9-6.3M5 8a1 1 0 100-2 1 1 0 000 2zM6 5a1 1 0 100-2 1 1 0 000 2zM10 5a1 1 0 100-2 1 1 0 000 2z"
        stroke={color}
        strokeWidth="1.5"
        fill="none"
      />
    ),
    share2: (
      <path
        d="M11 4a2 2 0 100-4 2 2 0 000 4zM3 10a2 2 0 100-4 2 2 0 000 4zM11 16a2 2 0 100-4 2 2 0 000 4zM4.5 8.5l7-5M4.5 7.5l7 5"
        stroke={color}
        strokeWidth="1.5"
        fill="none"
      />
    ),
    folder: (
      <path
        d="M2 4c0-1.1.9-2 2-2h3l2 2h5c1.1 0 2 .9 2 2v6c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V4z"
        stroke={color}
        strokeWidth="1.5"
        fill="none"
      />
    ),
  };

  return (
    <svg width="24" height="24" viewBox="0 0 16 16" fill="none">
      {iconPaths[icon] || iconPaths.folder}
    </svg>
  );
}

// Helper function to count folder items
import { FolderItem } from "@/types/templates";

function countFolderItems(items: FolderItem[]): number {
  let count = 0;
  for (const item of items) {
    if (item.type === "file") {
      count++;
    }
    if (item.children) {
      count += countFolderItems(item.children);
    }
  }
  return count;
}
