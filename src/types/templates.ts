// Template types for Moqup

import { Json } from "./database";

// ====================================
// ENUMS
// ====================================

export type TemplateCategory = "web" | "mobile" | "print" | "video" | "branding" | "social";

export type TemplateVisibility = "private" | "team" | "public";

// ====================================
// FOLDER STRUCTURE
// ====================================

export interface FolderItem {
  id: string;
  name: string;
  type: "folder" | "file";
  children?: FolderItem[];
  [key: string]: unknown;
}

// ====================================
// WORKFLOW
// ====================================

export interface WorkflowStep {
  id: string;
  name: string;
  description?: string;
  order: number;
}

// ====================================
// CHECKLIST
// ====================================

export interface ChecklistItemTemplate {
  id: string;
  text: string;
  required: boolean;
  [key: string]: unknown;
}

// ====================================
// PROJECT TEMPLATE
// ====================================

export interface ProjectTemplate {
  id: string;
  workspace_id: string;
  created_by: string | null;

  // Basic info
  name: string;
  description: string | null;
  category: TemplateCategory;
  visibility: TemplateVisibility;
  is_official: boolean;

  // Template content
  folder_structure: FolderItem[];
  workflow_steps: WorkflowStep[];
  default_description: string | null;
  checklist_items: ChecklistItemTemplate[];

  // Metadata
  preview_url: string | null;
  icon: string | null;
  color: string;
  tags: string[];

  // Stats
  use_count: number;

  created_at: string;
  updated_at: string;
}

export interface ProjectTemplateInsert {
  workspace_id: string;
  created_by?: string | null;
  name: string;
  description?: string | null;
  category?: TemplateCategory;
  visibility?: TemplateVisibility;
  is_official?: boolean;
  folder_structure?: Json;
  workflow_steps?: Json;
  default_description?: string | null;
  checklist_items?: Json;
  preview_url?: string | null;
  icon?: string | null;
  color?: string;
  tags?: string[];
}

export interface ProjectTemplateUpdate {
  name?: string;
  description?: string | null;
  category?: TemplateCategory;
  visibility?: TemplateVisibility;
  folder_structure?: Json;
  workflow_steps?: Json;
  default_description?: string | null;
  checklist_items?: Json;
  preview_url?: string | null;
  icon?: string | null;
  color?: string;
  tags?: string[];
}

// ====================================
// ANNOTATION TEMPLATE (Quick Reply)
// ====================================

export interface AnnotationTemplate {
  id: string;
  workspace_id: string;
  created_by: string | null;

  name: string;
  content: string;
  category: string | null;
  variables: string[];

  use_count: number;
  sort_order: number;

  created_at: string;
  updated_at: string;
}

export interface AnnotationTemplateInsert {
  workspace_id: string;
  created_by?: string | null;
  name: string;
  content: string;
  category?: string | null;
  variables?: Json;
  sort_order?: number;
}

export interface AnnotationTemplateUpdate {
  name?: string;
  content?: string;
  category?: string | null;
  variables?: Json;
  sort_order?: number;
}

// ====================================
// CHECKLIST
// ====================================

export interface Checklist {
  id: string;
  workspace_id: string;
  created_by: string | null;

  file_id: string | null;
  project_id: string | null;
  is_template: boolean;
  template_name: string | null;
  template_description: string | null;

  name: string;
  description: string | null;

  created_at: string;
  updated_at: string;

  // Relations
  items?: ChecklistItem[];
}

export interface ChecklistInsert {
  workspace_id: string;
  created_by?: string | null;
  file_id?: string | null;
  project_id?: string | null;
  is_template?: boolean;
  template_name?: string | null;
  template_description?: string | null;
  name: string;
  description?: string | null;
}

export interface ChecklistUpdate {
  name?: string;
  description?: string | null;
  template_name?: string | null;
  template_description?: string | null;
}

export interface ChecklistItem {
  id: string;
  checklist_id: string;

  text: string;
  completed: boolean;
  completed_by: string | null;
  completed_at: string | null;

  required: boolean;
  sort_order: number;

  created_at: string;
}

export interface ChecklistItemInsert {
  checklist_id: string;
  text: string;
  completed?: boolean;
  completed_by?: string | null;
  completed_at?: string | null;
  required?: boolean;
  sort_order?: number;
}

export interface ChecklistItemUpdate {
  text?: string;
  completed?: boolean;
  completed_by?: string | null;
  completed_at?: string | null;
  required?: boolean;
  sort_order?: number;
}

// ====================================
// TEMPLATE VARIABLES
// ====================================

export interface TemplateVariable {
  name: string;
  label: string;
  description: string;
  example: string;
}

export const TEMPLATE_VARIABLES: TemplateVariable[] = [
  {
    name: "client_name",
    label: "Nom du client",
    description: "Le nom du client associe au projet",
    example: "Acme Corp",
  },
  {
    name: "project_name",
    label: "Nom du projet",
    description: "Le nom du projet actuel",
    example: "Refonte site web",
  },
  {
    name: "file_name",
    label: "Nom du fichier",
    description: "Le nom du fichier annote",
    example: "homepage-v2.png",
  },
  {
    name: "date",
    label: "Date du jour",
    description: "La date actuelle formatee",
    example: "06/01/2026",
  },
  {
    name: "version",
    label: "Version",
    description: "Le numero de version du fichier",
    example: "v3",
  },
  {
    name: "author_name",
    label: "Nom de l'auteur",
    description: "Votre nom ou celui de l'utilisateur connecte",
    example: "Jean Dupont",
  },
];

// ====================================
// SPACE TEMPLATE
// ====================================

export interface SpaceTemplate {
  name: string;
  icon: "folder" | "file" | "image" | "video" | "check" | "settings" | "star" | "clock" | "send";
  color: string;
  description?: string;
}

// ====================================
// OFFICIAL TEMPLATES DATA
// ====================================

export interface OfficialTemplate {
  id: string;
  name: string;
  description: string;
  category: TemplateCategory;
  icon: string;
  color: string;
  folder_structure: FolderItem[];
  workflow_steps: WorkflowStep[];
  checklist_items: ChecklistItemTemplate[];
  default_description: string;
  tags: string[];
  spaces: SpaceTemplate[];
}

export const OFFICIAL_TEMPLATES: OfficialTemplate[] = [
  {
    id: "blank",
    name: "Projet vide",
    description: "Commencer avec un projet vierge, sans espaces predefinis",
    category: "web",
    icon: "plus",
    color: "#6b7280",
    folder_structure: [],
    workflow_steps: [],
    checklist_items: [],
    default_description: "",
    tags: ["vide", "nouveau"],
    spaces: [],
  },
  {
    id: "web",
    name: "Site web",
    description: "Moodboard, wireframes, design, developpement et livraison",
    category: "web",
    icon: "globe",
    color: "#3b82f6",
    folder_structure: [],
    workflow_steps: [
      { id: "w1", name: "Brief", description: "Collecte des informations client", order: 1 },
      { id: "w2", name: "Wireframes", description: "Structure des pages", order: 2 },
      { id: "w3", name: "Design", description: "Maquettes haute fidelite", order: 3 },
      { id: "w4", name: "Revisions", description: "Ajustements selon retours", order: 4 },
      { id: "w5", name: "Livraison", description: "Export et handoff", order: 5 },
    ],
    checklist_items: [
      { id: "c1", text: "Logo en HD fourni", required: true },
      { id: "c2", text: "Charte graphique validee", required: true },
      { id: "c3", text: "Responsive mobile verifie", required: true },
    ],
    default_description: "Projet de creation du site pour {client_name}.",
    tags: ["web", "vitrine", "responsive"],
    spaces: [
      { name: "Moodboard", icon: "image", color: "#8B5CF6", description: "Inspirations et references visuelles" },
      { name: "Wireframes", icon: "file", color: "#6B7280", description: "Maquettes basse fidelite" },
      { name: "Design", icon: "star", color: "#3B82F6", description: "Maquettes haute fidelite" },
      { name: "Developpement", icon: "settings", color: "#F59E0B", description: "Integration et code" },
      { name: "Livraison", icon: "send", color: "#10B981", description: "Fichiers finaux valides" },
    ],
  },
  {
    id: "branding",
    name: "Identite visuelle",
    description: "Brief, recherches, propositions, declinaisons et livraison",
    category: "branding",
    icon: "palette",
    color: "#8b5cf6",
    folder_structure: [],
    workflow_steps: [
      { id: "w1", name: "Strategie", description: "Positionnement et valeurs", order: 1 },
      { id: "w2", name: "Recherche", description: "Moodboard et inspirations", order: 2 },
      { id: "w3", name: "Concepts", description: "Propositions de logos", order: 3 },
      { id: "w4", name: "Affinement", description: "Logo final et declinaisons", order: 4 },
      { id: "w5", name: "Charte", description: "Document de guidelines", order: 5 },
    ],
    checklist_items: [
      { id: "c1", text: "Logo vectoriel fourni (AI, SVG)", required: true },
      { id: "c2", text: "Versions couleur, N&B, inverse", required: true },
      { id: "c3", text: "Palette couleurs avec codes", required: true },
    ],
    default_description: "Creation de l'identite visuelle pour {client_name}.",
    tags: ["branding", "logo", "identite", "charte"],
    spaces: [
      { name: "Brief", icon: "file", color: "#6B7280", description: "Cahier des charges et objectifs" },
      { name: "Recherches", icon: "image", color: "#8B5CF6", description: "Moodboard et inspirations" },
      { name: "Propositions", icon: "star", color: "#F59E0B", description: "Concepts et pistes creatives" },
      { name: "Declinaisons", icon: "folder", color: "#3B82F6", description: "Applications de la charte" },
      { name: "Livraison", icon: "send", color: "#10B981", description: "Fichiers finaux et charte" },
    ],
  },
  {
    id: "social",
    name: "Social Media",
    description: "Planning, creations, validations et publications",
    category: "social",
    icon: "share2",
    color: "#ec4899",
    folder_structure: [],
    workflow_steps: [
      { id: "w1", name: "Brief campagne", description: "Objectifs et cibles", order: 1 },
      { id: "w2", name: "Concepts", description: "Direction artistique", order: 2 },
      { id: "w3", name: "Creation", description: "Design des visuels", order: 3 },
      { id: "w4", name: "Declinaisons", description: "Adaptation par plateforme", order: 4 },
    ],
    checklist_items: [
      { id: "c1", text: "Formats respectes par plateforme", required: true },
      { id: "c2", text: "Textes integres", required: true },
    ],
    default_description: "Visuels social media pour {client_name}.",
    tags: ["social", "instagram", "facebook", "linkedin"],
    spaces: [
      { name: "Planning", icon: "clock", color: "#6B7280", description: "Calendrier editorial" },
      { name: "Creations", icon: "image", color: "#EC4899", description: "Visuels en cours" },
      { name: "Validations", icon: "check", color: "#F59E0B", description: "En attente de validation" },
      { name: "Publications", icon: "send", color: "#10B981", description: "Contenus publies" },
    ],
  },
  {
    id: "video",
    name: "Video / Motion",
    description: "Storyboard, rushes, montage et exports",
    category: "video",
    icon: "play",
    color: "#f59e0b",
    folder_structure: [],
    workflow_steps: [
      { id: "w1", name: "Brief creatif", description: "Objectifs et ton", order: 1 },
      { id: "w2", name: "Script", description: "Scenario et voix off", order: 2 },
      { id: "w3", name: "Storyboard", description: "Plans et sequences", order: 3 },
      { id: "w4", name: "Production", description: "Tournage/animation", order: 4 },
      { id: "w5", name: "Post-prod", description: "Montage et etalonnage", order: 5 },
    ],
    checklist_items: [
      { id: "c1", text: "Script valide", required: true },
      { id: "c2", text: "Musique/son valides", required: true },
      { id: "c4", text: "Export tous formats", required: true },
    ],
    default_description: "Production video pour {client_name}.",
    tags: ["video", "motion", "animation"],
    spaces: [
      { name: "Storyboard", icon: "file", color: "#6B7280", description: "Script et decoupage" },
      { name: "Rushes", icon: "video", color: "#8B5CF6", description: "Fichiers bruts" },
      { name: "Montage", icon: "settings", color: "#F59E0B", description: "Versions de montage" },
      { name: "Exports", icon: "send", color: "#10B981", description: "Versions finales" },
    ],
  },
  {
    id: "print",
    name: "Print",
    description: "BAT, prepresse et livraison",
    category: "print",
    icon: "printer",
    color: "#06b6d4",
    folder_structure: [],
    workflow_steps: [
      { id: "w1", name: "Brief", description: "Objectifs et format", order: 1 },
      { id: "w2", name: "Maquette", description: "Design initial", order: 2 },
      { id: "w3", name: "Revisions", description: "Ajustements", order: 3 },
      { id: "w4", name: "BAT", description: "Bon a tirer", order: 4 },
    ],
    checklist_items: [
      { id: "c1", text: "CMJN verifie", required: true },
      { id: "c2", text: "Fonds perdus 3mm", required: true },
      { id: "c4", text: "Resolution 300dpi", required: true },
    ],
    default_description: "Support print pour {client_name}.",
    tags: ["print", "flyer", "brochure", "affiche"],
    spaces: [
      { name: "BAT", icon: "file", color: "#06B6D4", description: "Bons a tirer" },
      { name: "Prepresse", icon: "settings", color: "#F59E0B", description: "Fichiers techniques" },
      { name: "Livraison", icon: "send", color: "#10B981", description: "Fichiers finaux" },
    ],
  },
  {
    id: "mobile",
    name: "Application mobile",
    description: "UX, wireframes, UI design et prototype",
    category: "mobile",
    icon: "smartphone",
    color: "#10b981",
    folder_structure: [],
    workflow_steps: [
      { id: "w1", name: "UX Research", description: "Analyse des besoins utilisateurs", order: 1 },
      { id: "w2", name: "User Flows", description: "Parcours utilisateurs", order: 2 },
      { id: "w3", name: "Wireframes", description: "Maquettes basse fidelite", order: 3 },
      { id: "w4", name: "UI Design", description: "Design final", order: 4 },
      { id: "w5", name: "Prototype", description: "Prototype interactif", order: 5 },
    ],
    checklist_items: [
      { id: "c1", text: "Guidelines iOS/Android respectees", required: true },
      { id: "c4", text: "Assets exports @1x, @2x, @3x", required: true },
    ],
    default_description: "Design de l'application mobile pour {client_name}.",
    tags: ["mobile", "app", "ios", "android"],
    spaces: [
      { name: "UX Research", icon: "file", color: "#6B7280", description: "Personas et parcours" },
      { name: "Wireframes", icon: "image", color: "#8B5CF6", description: "Maquettes fil de fer" },
      { name: "UI Design", icon: "star", color: "#10B981", description: "Design final" },
      { name: "Prototype", icon: "video", color: "#F59E0B", description: "Version interactive" },
      { name: "Assets", icon: "send", color: "#3B82F6", description: "Exports et ressources" },
    ],
  },
];

// ====================================
// DEFAULT QUICK REPLIES
// ====================================

export interface DefaultQuickReply {
  name: string;
  content: string;
  category: string;
}

export const DEFAULT_QUICK_REPLIES: DefaultQuickReply[] = [
  {
    name: "Validation",
    content: "Cette version est validee. Merci pour votre retour !",
    category: "Reponses",
  },
  {
    name: "Demande de precision",
    content: "Pourriez-vous preciser ce point ? Je veux m'assurer de bien comprendre votre demande.",
    category: "Reponses",
  },
  {
    name: "Modification prise en compte",
    content: "Modification prise en compte. La nouvelle version sera disponible sous peu.",
    category: "Reponses",
  },
  {
    name: "Besoin de ressources",
    content: "Pour avancer sur ce point, j'aurais besoin de {resource}. Pourriez-vous me le fournir ?",
    category: "Demandes",
  },
  {
    name: "Prochaine etape",
    content: "Super ! Passons a l'etape suivante : {next_step}.",
    category: "Suivi",
  },
  {
    name: "Rappel revision",
    content: "N'oubliez pas de valider cette maquette pour que je puisse avancer sur la suite.",
    category: "Suivi",
  },
];
