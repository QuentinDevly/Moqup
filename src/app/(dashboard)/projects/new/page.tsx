"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import UpgradePrompt from "@/components/UpgradePrompt";
import { PlanType, PLAN_LIMITS } from "@/types/billing";
import { OFFICIAL_TEMPLATES, OfficialTemplate, SpaceTemplate } from "@/types/templates";
import { SPACE_COLORS, type SpaceIcon } from "@/types/database";

interface Client {
  id: string;
  name: string;
  email: string | null;
}

interface ExistingProject {
  id: string;
  name: string;
  spaces: Array<{
    name: string;
    icon: SpaceIcon;
    color: string;
    description: string | null;
  }>;
}

// Template icons mapping
const templateIcons: Record<string, React.ReactNode> = {
  plus: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 5v14M5 12h14" strokeLinecap="round" />
    </svg>
  ),
  globe: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
    </svg>
  ),
  palette: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="8" r="1.5" fill="currentColor" />
      <circle cx="8" cy="12" r="1.5" fill="currentColor" />
      <circle cx="16" cy="12" r="1.5" fill="currentColor" />
      <circle cx="12" cy="16" r="1.5" fill="currentColor" />
    </svg>
  ),
  share2: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" />
    </svg>
  ),
  play: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="10" />
      <path d="M10 8l6 4-6 4V8z" fill="currentColor" />
    </svg>
  ),
  printer: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="6" y="14" width="12" height="6" rx="1" />
      <rect x="6" y="4" width="12" height="4" />
      <rect x="2" y="8" width="20" height="8" rx="1" />
    </svg>
  ),
  smartphone: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <path d="M12 18h.01" strokeLinecap="round" />
    </svg>
  ),
  copy: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
    </svg>
  ),
};

// Space icons
const spaceIconComponents: Record<SpaceIcon, React.ReactNode> = {
  folder: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
    </svg>
  ),
  file: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" />
      <path d="M14 2v6h6" />
    </svg>
  ),
  image: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="M21 15l-5-5L5 21" />
    </svg>
  ),
  video: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M10 9l5 3-5 3V9z" fill="currentColor" />
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  settings: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
    </svg>
  ),
  star: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  ),
  clock: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  ),
  send: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
    </svg>
  ),
};

export default function NewProjectPage() {
  const [step, setStep] = useState<"template" | "details">("template");
  const [selectedTemplate, setSelectedTemplate] = useState<OfficialTemplate | null>(null);
  const [selectedExistingProject, setSelectedExistingProject] = useState<ExistingProject | null>(null);
  const [spaces, setSpaces] = useState<SpaceTemplate[]>([]);

  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingLimits, setCheckingLimits] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [workspace, setWorkspace] = useState<{ id: string; plan: PlanType } | null>(null);
  const router = useRouter();
  const supabase = createClient();

  // Client selection state
  const [clients, setClients] = useState<Client[]>([]);
  const [loadingClients, setLoadingClients] = useState(true);
  const [clientMode, setClientMode] = useState<"existing" | "new" | "none">("none");
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [newClientName, setNewClientName] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");

  // Existing projects for copy feature
  const [existingProjects, setExistingProjects] = useState<ExistingProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [showProjectSelector, setShowProjectSelector] = useState(false);

  // Search dropdown state
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Date fields
  const [startedAt, setStartedAt] = useState<string>(new Date().toISOString().split("T")[0]);
  const [deadlineAt, setDeadlineAt] = useState<string>("");

  // Fetch data on mount
  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data: workspaceData } = await supabase
        .from("workspaces")
        .select("id, plan")
        .eq("user_id", user.id)
        .single();

      if (!workspaceData) {
        router.push("/dashboard");
        return;
      }

      setWorkspace({ id: workspaceData.id, plan: workspaceData.plan as PlanType });

      // Check project limits
      const plan = workspaceData.plan as PlanType;
      const limits = PLAN_LIMITS[plan];

      if (limits.maxProjects > 0) {
        const { count: projectCount } = await supabase
          .from("projects")
          .select("*", { count: "exact", head: true })
          .eq("workspace_id", workspaceData.id)
          .eq("status", "active");

        if ((projectCount || 0) >= limits.maxProjects) {
          setShowUpgrade(true);
        }
      }

      setCheckingLimits(false);

      // Fetch clients
      const { data: clientsData } = await supabase
        .from("clients")
        .select("id, name, email")
        .eq("workspace_id", workspaceData.id)
        .order("name", { ascending: true });

      setClients(clientsData || []);
      setLoadingClients(false);

      // Fetch existing projects with their spaces
      const { data: projectsData } = await supabase
        .from("projects")
        .select(`
          id,
          name,
          project_spaces (
            name,
            icon,
            color,
            description
          )
        `)
        .eq("workspace_id", workspaceData.id)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(20);

      const projectsWithSpaces = (projectsData || [])
        .filter((p) => p.project_spaces && p.project_spaces.length > 0)
        .map((p) => ({
          id: p.id,
          name: p.name,
          spaces: (p.project_spaces as Array<{
            name: string;
            icon: SpaceIcon;
            color: string;
            description: string | null;
          }>),
        }));

      setExistingProjects(projectsWithSpaces);
      setLoadingProjects(false);
    };

    fetchData();
  }, [supabase, router]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter clients based on search query
  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (client.email && client.email.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleSelectClient = (client: Client) => {
    setSelectedClient(client);
    setSearchQuery(client.name);
    setIsDropdownOpen(false);
  };

  const handleClearSelection = () => {
    setSelectedClient(null);
    setSearchQuery("");
    inputRef.current?.focus();
  };

  // Template selection
  const handleSelectTemplate = (template: OfficialTemplate) => {
    setSelectedTemplate(template);
    setSelectedExistingProject(null);
    setSpaces([...template.spaces]);
    setStep("details");
  };

  // Copy from existing project
  const handleSelectExistingProject = (project: ExistingProject) => {
    setSelectedExistingProject(project);
    setSelectedTemplate(null);
    setSpaces(project.spaces.map(s => ({
      name: s.name,
      icon: s.icon,
      color: s.color,
      description: s.description || undefined,
    })));
    setShowProjectSelector(false);
    setStep("details");
  };

  // Remove space from preview
  const handleRemoveSpace = (index: number) => {
    setSpaces(spaces.filter((_, i) => i !== index));
  };

  // Add new space
  const handleAddSpace = () => {
    setSpaces([
      ...spaces,
      {
        name: `Espace ${spaces.length + 1}`,
        icon: "folder",
        color: SPACE_COLORS[spaces.length % SPACE_COLORS.length].value,
        description: undefined,
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    if (!workspace) {
      setError("Workspace non trouve");
      setLoading(false);
      return;
    }

    // Double-check limits before creating
    const plan = workspace.plan;
    const limits = PLAN_LIMITS[plan];

    if (limits.maxProjects > 0) {
      const { count: projectCount } = await supabase
        .from("projects")
        .select("*", { count: "exact", head: true })
        .eq("workspace_id", workspace.id)
        .eq("status", "active");

      if ((projectCount || 0) >= limits.maxProjects) {
        setShowUpgrade(true);
        setLoading(false);
        return;
      }
    }

    let clientId: string | null = null;
    let clientName: string | null = null;
    let clientEmail: string | null = null;

    // Handle client based on mode
    if (clientMode === "existing" && selectedClient) {
      clientId = selectedClient.id;
      clientName = selectedClient.name;
      clientEmail = selectedClient.email;
    } else if (clientMode === "new" && newClientName) {
      // Create new client first
      const { data: newClient, error: clientError } = await supabase
        .from("clients")
        .insert({
          workspace_id: workspace.id,
          name: newClientName,
          email: newClientEmail || null,
        })
        .select()
        .single();

      if (clientError) {
        setError(`Erreur creation client: ${clientError.message}`);
        setLoading(false);
        return;
      }

      clientId = newClient.id;
      clientName = newClient.name;
      clientEmail = newClient.email;
    }

    // Create project
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .insert({
        workspace_id: workspace.id,
        name,
        client_id: clientId,
        client_name: clientName,
        client_email: clientEmail,
        started_at: startedAt ? new Date(startedAt).toISOString() : new Date().toISOString(),
        deadline_at: deadlineAt ? new Date(deadlineAt).toISOString() : null,
      })
      .select()
      .single();

    if (projectError) {
      setError(projectError.message);
      setLoading(false);
      return;
    }

    // Create spaces if any
    if (spaces.length > 0) {
      const spacesData = spaces.map((s, index) => ({
        project_id: project.id,
        name: s.name,
        icon: s.icon,
        color: s.color,
        description: s.description || null,
        position: index,
      }));

      const { error: spacesError } = await supabase
        .from("project_spaces")
        .insert(spacesData);

      if (spacesError) {
        console.error("Error creating spaces:", spacesError);
        // Don't fail the whole creation, just log the error
      }
    }

    router.push(`/projects/${project.id}`);
  };

  // Loading state
  if (checkingLimits) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Show upgrade prompt if at limit
  if (showUpgrade && workspace) {
    return (
      <div className="min-h-screen bg-bg">
        <header className="border-b border-border bg-bg">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center">
            <Link href="/dashboard" className="flex items-center gap-2 text-text-muted hover:text-text transition-colors">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Retour
            </Link>
          </div>
        </header>
        <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
          <div className="card p-6">
            <UpgradePrompt
              workspaceId={workspace.id}
              currentPlan={workspace.plan}
              limitType="projects"
              variant="inline"
            />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      {/* Header */}
      <header className="border-b border-border bg-bg">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2 text-text-muted hover:text-text transition-colors">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Retour
          </Link>

          {/* Step indicator */}
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${step === "template" ? "bg-orange" : "bg-white/20"}`} />
            <span className={`w-2 h-2 rounded-full ${step === "details" ? "bg-orange" : "bg-white/20"}`} />
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        {/* Step 1: Template Selection */}
        {step === "template" && (
          <div>
            <div className="mb-8">
              <h1 className="text-2xl font-semibold mb-2">Nouveau projet</h1>
              <p className="text-text-secondary">Choisis un template pour demarrer rapidement</p>
            </div>

            {/* Official Templates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              {OFFICIAL_TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  onClick={() => handleSelectTemplate(template)}
                  className="card p-5 text-left group hover:border-white/20 transition-all"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${template.color}20`, color: template.color }}
                    >
                      {templateIcons[template.icon] || templateIcons.plus}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-lg mb-1 group-hover:text-orange transition-colors">
                        {template.name}
                      </h3>
                      <p className="text-sm text-text-muted line-clamp-2">
                        {template.description}
                      </p>
                      {template.spaces.length > 0 && (
                        <p className="text-xs text-text-muted mt-2">
                          {template.spaces.length} espace{template.spaces.length > 1 ? "s" : ""}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Copy from existing project */}
            {existingProjects.length > 0 && (
              <div>
                <h2 className="text-lg font-medium mb-4">Ou copier un projet existant</h2>
                <div className="relative">
                  <button
                    onClick={() => setShowProjectSelector(!showProjectSelector)}
                    className="card p-5 w-full text-left group hover:border-white/20 transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-text-muted group-hover:text-orange transition-colors">
                        {templateIcons.copy}
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg group-hover:text-orange transition-colors">
                          Copier depuis un projet
                        </h3>
                        <p className="text-sm text-text-muted">
                          Reprendre la structure d'espaces d'un ancien projet
                        </p>
                      </div>
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 20 20"
                        fill="none"
                        className={`ml-auto text-text-muted transition-transform ${showProjectSelector ? "rotate-180" : ""}`}
                      >
                        <path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  </button>

                  {/* Project selector dropdown */}
                  {showProjectSelector && (
                    <div className="mt-2 card p-2 max-h-80 overflow-y-auto">
                      {existingProjects.map((project) => (
                        <button
                          key={project.id}
                          onClick={() => handleSelectExistingProject(project)}
                          className="w-full p-3 text-left rounded-xl hover:bg-white/5 transition-colors"
                        >
                          <p className="font-medium">{project.name}</p>
                          <div className="flex flex-wrap gap-1 mt-2">
                            {project.spaces.slice(0, 4).map((space, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded text-xs"
                                style={{ backgroundColor: `${space.color}20`, color: space.color }}
                              >
                                {space.name}
                              </span>
                            ))}
                            {project.spaces.length > 4 && (
                              <span className="px-2 py-0.5 rounded text-xs bg-white/5 text-text-muted">
                                +{project.spaces.length - 4}
                              </span>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Project Details */}
        {step === "details" && (
          <div>
            <div className="mb-8">
              <button
                onClick={() => setStep("template")}
                className="flex items-center gap-2 text-text-muted hover:text-text transition-colors mb-4"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Changer de template
              </button>
              <h1 className="text-2xl font-semibold mb-2">
                {selectedTemplate ? selectedTemplate.name : selectedExistingProject?.name}
              </h1>
              <p className="text-text-secondary">
                {selectedTemplate?.description || "Copie depuis un projet existant"}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Project name */}
              <div className="card p-6">
                <h2 className="font-semibold mb-2">Nom du projet</h2>
                <p className="text-sm text-text-muted mb-4">Choisis un nom descriptif pour ce projet</p>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input"
                  placeholder="Refonte homepage, Video promo, Logo v2..."
                  required
                  autoFocus
                />
              </div>

              {/* Dates */}
              <div className="card p-6">
                <h2 className="font-semibold mb-2">Dates du projet</h2>
                <p className="text-sm text-text-muted mb-5">Definis les dates de debut et de fin prevues</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Date de debut</label>
                    <div className="relative">
                      <input
                        type="date"
                        value={startedAt}
                        onChange={(e) => setStartedAt(e.target.value)}
                        className="input pr-10"
                      />
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
                      >
                        <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5"/>
                        <path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                      </svg>
                    </div>
                  </div>
                  <div>
                    <label className="label">Deadline</label>
                    <div className="relative">
                      <input
                        type="date"
                        value={deadlineAt}
                        onChange={(e) => setDeadlineAt(e.target.value)}
                        min={startedAt}
                        className="input pr-10"
                        placeholder="Optionnel"
                      />
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
                      >
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5"/>
                        <path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                      </svg>
                    </div>
                    <p className="text-xs text-text-muted mt-1">Optionnel - Date limite du projet</p>
                  </div>
                </div>
              </div>

              {/* Spaces preview */}
              <div className="card p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="font-semibold">Espaces</h2>
                    <p className="text-sm text-text-muted">
                      {spaces.length === 0
                        ? "Aucun espace predefini"
                        : `${spaces.length} espace${spaces.length > 1 ? "s" : ""} seront crees`
                      }
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddSpace}
                    className="text-sm text-orange hover:text-orange/80 transition-colors"
                  >
                    + Ajouter
                  </button>
                </div>

                {spaces.length > 0 ? (
                  <div className="space-y-2">
                    {spaces.map((space, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-3 p-3 rounded-xl bg-white/5"
                      >
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${space.color}20`, color: space.color }}
                        >
                          {spaceIconComponents[space.icon]}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{space.name}</p>
                          {space.description && (
                            <p className="text-xs text-text-muted truncate">{space.description}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveSpace(index)}
                          className="p-1.5 rounded-lg hover:bg-white/10 text-text-muted hover:text-text transition-colors"
                        >
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M12 4L4 12M4 4l8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-text-muted text-sm py-4 text-center">
                    Tu pourras ajouter des espaces plus tard
                  </p>
                )}
              </div>

              {/* Client info */}
              <div className="card p-6">
                <h2 className="font-semibold mb-2">Client</h2>
                <p className="text-sm text-text-muted mb-5">Associe ce projet a un client pour mieux t'organiser</p>

                {/* Client mode selector */}
                <div className="flex flex-wrap gap-2 mb-5">
                  <button
                    type="button"
                    onClick={() => {
                      setClientMode("none");
                      setSelectedClient(null);
                      setSearchQuery("");
                    }}
                    className={`px-3 py-1.5 rounded text-sm transition-colors ${
                      clientMode === "none"
                        ? "bg-text text-bg"
                        : "bg-bg-subtle text-text-muted hover:text-text"
                    }`}
                  >
                    Aucun
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setClientMode("existing");
                      setNewClientName("");
                      setNewClientEmail("");
                    }}
                    disabled={loadingClients || clients.length === 0}
                    className={`px-3 py-1.5 rounded text-sm transition-colors disabled:opacity-50 ${
                      clientMode === "existing"
                        ? "bg-text text-bg"
                        : "bg-bg-subtle text-text-muted hover:text-text"
                    }`}
                  >
                    Existant
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setClientMode("new");
                      setSelectedClient(null);
                      setSearchQuery("");
                    }}
                    className={`px-3 py-1.5 rounded text-sm transition-colors ${
                      clientMode === "new"
                        ? "bg-text text-bg"
                        : "bg-bg-subtle text-text-muted hover:text-text"
                    }`}
                  >
                    Nouveau
                  </button>
                </div>

                {/* Existing client selector */}
                {clientMode === "existing" && (
                  <div className="space-y-4">
                    <div ref={dropdownRef} className="relative">
                      <label className="label">Selectionner un client</label>
                      <div className="relative">
                        <input
                          ref={inputRef}
                          type="text"
                          value={searchQuery}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setSelectedClient(null);
                            setIsDropdownOpen(true);
                          }}
                          onFocus={() => setIsDropdownOpen(true)}
                          className="input pr-10"
                          placeholder="Rechercher un client..."
                        />
                        {selectedClient ? (
                          <button
                            type="button"
                            onClick={handleClearSelection}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-bg-subtle transition-colors"
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                              <path d="M12 4L4 12M4 4l8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                            </svg>
                          </button>
                        ) : (
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 18 18"
                            fill="none"
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
                          >
                            <circle cx="8" cy="8" r="5" stroke="currentColor" strokeWidth="1.5"/>
                            <path d="M12 12l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                          </svg>
                        )}
                      </div>

                      {/* Dropdown */}
                      {isDropdownOpen && !selectedClient && (
                        <div className="absolute z-50 mt-2 w-full bg-bg-card border border-border rounded-xl shadow-lg overflow-hidden">
                          {filteredClients.length > 0 ? (
                            <div className="max-h-60 overflow-y-auto">
                              {filteredClients.map((client) => (
                                <button
                                  key={client.id}
                                  type="button"
                                  onClick={() => handleSelectClient(client)}
                                  className="w-full px-4 py-3 text-left hover:bg-bg-subtle transition-colors border-b border-border last:border-b-0"
                                >
                                  <p className="font-medium truncate">{client.name}</p>
                                  {client.email && (
                                    <p className="text-sm text-text-muted truncate">{client.email}</p>
                                  )}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className="px-4 py-6 text-center">
                              <p className="text-text-muted text-sm">
                                {searchQuery ? "Aucun client trouve" : "Aucun client disponible"}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setClientMode("new");
                                  setNewClientName(searchQuery);
                                  setIsDropdownOpen(false);
                                }}
                                className="mt-3 text-text-secondary text-sm hover:text-text transition-colors"
                              >
                                Creer un nouveau client
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Selected client preview */}
                    {selectedClient && (
                      <div className="flex items-center justify-between p-3 rounded-lg bg-bg-subtle">
                        <div className="min-w-0">
                          <p className="font-medium">{selectedClient.name}</p>
                          {selectedClient.email && (
                            <p className="text-sm text-text-muted truncate">{selectedClient.email}</p>
                          )}
                        </div>
                        <span className="text-xs text-success">Selectionne</span>
                      </div>
                    )}
                  </div>
                )}

                {/* New client form */}
                {clientMode === "new" && (
                  <div className="space-y-5">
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
                      <label className="label">Email du client</label>
                      <input
                        type="email"
                        value={newClientEmail}
                        onChange={(e) => setNewClientEmail(e.target.value)}
                        className="input"
                        placeholder="client@email.com"
                      />
                      <p className="text-text-muted text-xs mt-2">
                        Pour les notifications (bientot disponible)
                      </p>
                    </div>

                    {/* Hint to use existing client */}
                    {clients.length > 0 && (
                      <p className="text-sm text-text-muted">
                        Tu as deja des clients ?{" "}
                        <button
                          type="button"
                          onClick={() => setClientMode("existing")}
                          className="text-text-secondary hover:text-text transition-colors"
                        >
                          Selectionner un existant
                        </button>
                      </p>
                    )}
                  </div>
                )}

                {/* No client selected hint */}
                {clientMode === "none" && clients.length > 0 && (
                  <p className="text-sm text-text-muted">
                    Tu peux associer ce projet a un{" "}
                    <button
                      type="button"
                      onClick={() => setClientMode("existing")}
                      className="text-text-secondary hover:text-text transition-colors"
                    >
                      client existant
                    </button>
                    {" "}ou{" "}
                    <button
                      type="button"
                      onClick={() => setClientMode("new")}
                      className="text-text-secondary hover:text-text transition-colors"
                    >
                      en creer un nouveau
                    </button>
                  </p>
                )}
              </div>

              {error && (
                <p className="text-error text-sm">{error}</p>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep("template")}
                  className="btn btn-secondary"
                >
                  Retour
                </button>
                <button
                  type="submit"
                  disabled={loading || !name}
                  className="btn btn-primary"
                >
                  {loading ? "Creation..." : "Creer le projet"}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
