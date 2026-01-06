"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ProjectTemplate, TemplateCategory, OfficialTemplate } from "@/types/templates";
import { CATEGORY_LABELS, CATEGORY_COLORS, OFFICIAL_TEMPLATES } from "@/lib/templates";
import TemplateCard from "./TemplateCard";
import EmptyState from "@/components/ui/EmptyState";

interface TemplateGalleryProps {
  templates: ProjectTemplate[];
  showOfficial?: boolean;
  showFilters?: boolean;
  onSelectTemplate: (template: ProjectTemplate | OfficialTemplate, isOfficial: boolean) => void;
  onEditTemplate?: (template: ProjectTemplate) => void;
  onDeleteTemplate?: (template: ProjectTemplate) => void;
}

type FilterTab = "all" | "official" | "personal" | "team";

export default function TemplateGallery({
  templates,
  showOfficial = true,
  showFilters = true,
  onSelectTemplate,
  onEditTemplate,
  onDeleteTemplate,
}: TemplateGalleryProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [activeCategory, setActiveCategory] = useState<TemplateCategory | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Categories for filter
  const categories: (TemplateCategory | "all")[] = [
    "all",
    "web",
    "mobile",
    "branding",
    "social",
    "video",
    "print",
  ];

  // Filter templates
  const filteredTemplates = useMemo(() => {
    let result = templates;

    // Filter by tab
    if (activeTab === "personal") {
      result = result.filter((t) => t.visibility === "private");
    } else if (activeTab === "team") {
      result = result.filter((t) => t.visibility === "team");
    }

    // Filter by category
    if (activeCategory !== "all") {
      result = result.filter((t) => t.category === activeCategory);
    }

    // Filter by search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.name.toLowerCase().includes(query) ||
          t.description?.toLowerCase().includes(query) ||
          t.tags?.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    return result;
  }, [templates, activeTab, activeCategory, searchQuery]);

  // Filter official templates
  const filteredOfficialTemplates = useMemo(() => {
    if (activeTab === "personal" || activeTab === "team") return [];

    let result = OFFICIAL_TEMPLATES;

    if (activeCategory !== "all") {
      result = result.filter((t) => t.category === activeCategory);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.name.toLowerCase().includes(query) ||
          t.description.toLowerCase().includes(query) ||
          t.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    return result;
  }, [activeTab, activeCategory, searchQuery]);

  const showOfficialSection = showOfficial && (activeTab === "all" || activeTab === "official");
  const hasResults = filteredTemplates.length > 0 || (showOfficialSection && filteredOfficialTemplates.length > 0);

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      {showFilters && (
        <div className="space-y-4">
          {/* Search bar */}
          <div className="relative">
            <svg
              className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
            >
              <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.5" />
              <path d="M14 14l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              placeholder="Rechercher un template..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input pl-12 w-full"
            />
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap gap-2">
            {(["all", "official", "personal", "team"] as FilterTab[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  activeTab === tab
                    ? "bg-orange text-black"
                    : "bg-bg-elevated border border-border text-text-secondary hover:border-border-light"
                }`}
              >
                {tab === "all" && "Tous"}
                {tab === "official" && "Officiels"}
                {tab === "personal" && "Personnels"}
                {tab === "team" && "Equipe"}
              </button>
            ))}
          </div>

          {/* Category filter */}
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  activeCategory === category
                    ? "bg-bg-elevated border-2"
                    : "bg-bg-subtle border border-transparent hover:border-border"
                }`}
                style={{
                  borderColor: activeCategory === category && category !== "all"
                    ? CATEGORY_COLORS[category as TemplateCategory]
                    : undefined,
                  color: category !== "all" ? CATEGORY_COLORS[category as TemplateCategory] : undefined,
                }}
              >
                {category === "all" ? (
                  <span className="text-text-secondary">Toutes categories</span>
                ) : (
                  <>
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: CATEGORY_COLORS[category] }}
                    />
                    {CATEGORY_LABELS[category]}
                  </>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {!hasResults ? (
        <EmptyState
          icon="search"
          title="Aucun template trouve"
          description={
            searchQuery
              ? `Aucun resultat pour "${searchQuery}". Essayez avec d'autres termes.`
              : "Aucun template disponible dans cette categorie."
          }
        />
      ) : (
        <div className="space-y-8">
          {/* Official templates */}
          {showOfficialSection && filteredOfficialTemplates.length > 0 && (
            <section>
              <div className="flex items-center gap-3 mb-4">
                <h2 className="text-lg font-semibold">Templates officiels</h2>
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-orange/20 text-orange">
                  Moqup
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatePresence>
                  {filteredOfficialTemplates.map((template, index) => (
                    <motion.div
                      key={template.name}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <TemplateCard
                        template={template}
                        isOfficial={true}
                        onSelect={() => onSelectTemplate(template, true)}
                        showActions={false}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </section>
          )}

          {/* Personal/Team templates */}
          {filteredTemplates.length > 0 && (
            <section>
              {(showOfficialSection && filteredOfficialTemplates.length > 0) || activeTab === "personal" || activeTab === "team" ? (
                <h2 className="text-lg font-semibold mb-4">
                  {activeTab === "team" ? "Templates equipe" : "Mes templates"}
                </h2>
              ) : null}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatePresence>
                  {filteredTemplates.map((template, index) => (
                    <motion.div
                      key={template.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <TemplateCard
                        template={template}
                        onSelect={() => onSelectTemplate(template, false)}
                        onEdit={onEditTemplate ? () => onEditTemplate(template) : undefined}
                        onDelete={onDeleteTemplate ? () => onDeleteTemplate(template) : undefined}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

// Compact version for modals/selectors
export function TemplateSelector({
  templates,
  showOfficial = true,
  onSelect,
}: {
  templates: ProjectTemplate[];
  showOfficial?: boolean;
  onSelect: (template: ProjectTemplate | OfficialTemplate, isOfficial: boolean) => void;
}) {
  const [activeCategory, setActiveCategory] = useState<TemplateCategory | "all">("all");

  const categories: (TemplateCategory | "all")[] = [
    "all",
    "web",
    "mobile",
    "branding",
    "social",
    "video",
    "print",
  ];

  const filteredTemplates = useMemo(() => {
    if (activeCategory === "all") return templates;
    return templates.filter((t) => t.category === activeCategory);
  }, [templates, activeCategory]);

  const filteredOfficial = useMemo(() => {
    if (activeCategory === "all") return OFFICIAL_TEMPLATES;
    return OFFICIAL_TEMPLATES.filter((t) => t.category === activeCategory);
  }, [activeCategory]);

  return (
    <div className="space-y-4">
      {/* Category pills */}
      <div className="flex flex-wrap gap-2">
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => setActiveCategory(category)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              activeCategory === category
                ? "bg-orange text-black"
                : "bg-bg-subtle text-text-muted hover:text-text"
            }`}
          >
            {category === "all" ? "Tous" : CATEGORY_LABELS[category]}
          </button>
        ))}
      </div>

      {/* Templates list */}
      <div className="max-h-[400px] overflow-y-auto space-y-2">
        {/* Official */}
        {showOfficial && filteredOfficial.map((template) => (
          <button
            key={template.name}
            onClick={() => onSelect(template, true)}
            className="w-full p-3 rounded-xl border border-border hover:border-orange/50 hover:bg-orange/5 transition-all text-left flex items-center gap-3"
          >
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${template.color}20` }}
            >
              <span style={{ color: template.color }}>
                {template.icon === "globe" && "W"}
                {template.icon === "smartphone" && "M"}
                {template.icon === "palette" && "B"}
                {template.icon === "share2" && "S"}
                {template.icon === "play" && "V"}
                {template.icon === "printer" && "P"}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-text truncate">{template.name}</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-orange/20 text-orange shrink-0">
                  Officiel
                </span>
              </div>
              <p className="text-xs text-text-muted truncate">{template.description}</p>
            </div>
          </button>
        ))}

        {/* User templates */}
        {filteredTemplates.map((template) => (
          <button
            key={template.id}
            onClick={() => onSelect(template, false)}
            className="w-full p-3 rounded-xl border border-border hover:border-orange/50 hover:bg-orange/5 transition-all text-left flex items-center gap-3"
          >
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${template.color}20` }}
            >
              <span className="font-semibold" style={{ color: template.color }}>
                {template.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <span className="font-medium text-text block truncate">{template.name}</span>
              <p className="text-xs text-text-muted truncate">
                {template.description || "Template personnel"}
              </p>
            </div>
          </button>
        ))}

        {filteredTemplates.length === 0 && (!showOfficial || filteredOfficial.length === 0) && (
          <p className="text-center text-text-muted py-8">
            Aucun template dans cette categorie
          </p>
        )}
      </div>
    </div>
  );
}
