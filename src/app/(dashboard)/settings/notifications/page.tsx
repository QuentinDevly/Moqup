"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DashboardHeader from "@/components/DashboardHeader";
import { DNDSettingsPanel } from "@/components/notifications/DNDToggle";
import { TypeFilter } from "@/components/notifications/NotificationFilters";
import type { EmailDigestType } from "@/types/database";

// =============================================================================
// TYPES
// =============================================================================

type DigestFrequency = "realtime" | "hourly" | "daily" | "weekly" | "none";

interface NotificationPreferences {
  // Email preferences by type
  email_on_new_annotation: boolean;
  email_on_reply: boolean;
  email_on_file_upload: boolean;
  email_on_status_change: boolean;
  email_on_team_invite: boolean;
  email_on_mention: boolean;

  // Digest settings
  email_digest: DigestFrequency;
  weekly_digest_day: number;
  digest_start_hour: number;
  digest_end_hour: number;

  // Push notifications
  push_enabled: boolean;
  push_on_high_priority: boolean;
  push_on_mention: boolean;
}

interface ProjectPreference {
  id: string;
  project_id: string;
  project_name: string;
  muted: boolean;
  digest_override: DigestFrequency | null;
}

// =============================================================================
// PAGE COMPONENT
// =============================================================================

export default function NotificationPreferencesPage() {
  const [workspace, setWorkspace] = useState<{ name: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"general" | "dnd" | "projects">("general");

  const [preferences, setPreferences] = useState<NotificationPreferences>({
    email_on_new_annotation: true,
    email_on_reply: true,
    email_on_file_upload: true,
    email_on_status_change: true,
    email_on_team_invite: true,
    email_on_mention: true,
    email_digest: "realtime",
    weekly_digest_day: 1,
    digest_start_hour: 9,
    digest_end_hour: 18,
    push_enabled: true,
    push_on_high_priority: true,
    push_on_mention: true,
  });

  const [projectPreferences, setProjectPreferences] = useState<ProjectPreference[]>([]);
  const [testingSendDigest, setTestingSendDigest] = useState(false);

  const router = useRouter();
  const supabase = createClient();

  // Load data
  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      // Load workspace
      const { data: workspaceData } = await supabase
        .from("workspaces")
        .select("id, name")
        .eq("user_id", user.id)
        .single();

      if (workspaceData) {
        setWorkspace(workspaceData);

        // Load notification preferences
        const { data: prefsData } = await supabase
          .from("notification_preferences")
          .select("*")
          .eq("user_id", user.id)
          .single();

        if (prefsData) {
          setPreferences({
            email_on_new_annotation: prefsData.email_on_new_annotation ?? true,
            email_on_reply: prefsData.email_on_reply ?? true,
            email_on_file_upload: prefsData.email_on_file_upload ?? true,
            email_on_status_change: prefsData.email_on_status_change ?? true,
            email_on_team_invite: prefsData.email_on_team_invite ?? true,
            email_on_mention: prefsData.email_on_mention ?? true,
            email_digest: prefsData.email_digest ?? "realtime",
            weekly_digest_day: prefsData.weekly_digest_day ?? 1,
            digest_start_hour: (prefsData as Record<string, number>).digest_start_hour ?? 9,
            digest_end_hour: (prefsData as Record<string, number>).digest_end_hour ?? 18,
            push_enabled: (prefsData as Record<string, boolean>).push_enabled ?? true,
            push_on_high_priority: (prefsData as Record<string, boolean>).push_on_high_priority ?? true,
            push_on_mention: (prefsData as Record<string, boolean>).push_on_mention ?? true,
          });
        }

        // Load project preferences
        const { data: projects } = await supabase
          .from("projects")
          .select("id, name")
          .eq("workspace_id", workspaceData.id)
          .eq("status", "active")
          .order("name");

        const { data: projPrefs } = await supabase
          .from("project_notification_preferences")
          .select("*")
          .eq("user_id", user.id);

        if (projects) {
          const projectPrefs = projects.map((project) => {
            const pref = projPrefs?.find((p) => p.project_id === project.id);
            return {
              id: pref?.id || "",
              project_id: project.id,
              project_name: project.name,
              muted: pref?.muted ?? false,
              digest_override: pref?.digest_override ?? null,
            };
          });
          setProjectPreferences(projectPrefs);
        }
      }

      setLoading(false);
    }

    loadData();
  }, [router, supabase]);

  // Save preferences
  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(false);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error: updateError } = await supabase
      .from("notification_preferences")
      .upsert({
        user_id: user.id,
        ...preferences,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: "user_id",
      });

    if (updateError) {
      setError(updateError.message);
    } else {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    }

    setSaving(false);
  };

  // Toggle preference
  const togglePreference = (key: keyof NotificationPreferences) => {
    if (typeof preferences[key] === "boolean") {
      setPreferences((prev) => ({
        ...prev,
        [key]: !prev[key],
      }));
    }
  };

  // Set digest frequency
  const setDigest = (value: DigestFrequency) => {
    setPreferences((prev) => ({
      ...prev,
      email_digest: value,
    }));
  };

  // Set digest hours
  const setDigestHours = (start: number, end: number) => {
    setPreferences((prev) => ({
      ...prev,
      digest_start_hour: start,
      digest_end_hour: end,
    }));
  };

  // Toggle project mute
  const toggleProjectMute = async (projectId: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const project = projectPreferences.find((p) => p.project_id === projectId);
    if (!project) return;

    const newMuted = !project.muted;

    await supabase
      .from("project_notification_preferences")
      .upsert({
        user_id: user.id,
        project_id: projectId,
        muted: newMuted,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: "user_id,project_id",
      });

    setProjectPreferences((prev) =>
      prev.map((p) =>
        p.project_id === projectId ? { ...p, muted: newMuted } : p
      )
    );
  };

  // Test digest
  const handleTestDigest = async () => {
    setTestingSendDigest(true);
    try {
      const response = await fetch("/api/email/digest");
      const data = await response.json();
      if (data.success) {
        alert("Apercu du digest disponible dans la console (F12)");
        console.log("Weekly Digest Preview:", data.preview);
      } else {
        alert(`Erreur: ${data.error}`);
      }
    } catch {
      alert("Erreur lors du test");
    }
    setTestingSendDigest(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <DashboardHeader
        workspaceName={workspace?.name || "Mon espace"}
        workspaceInitial={workspace?.name?.charAt(0).toUpperCase() || "M"}
      />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Breadcrumb */}
        <div className="mb-6">
          <Link
            href="/settings"
            className="text-sm text-text-secondary hover:text-orange transition-colors flex items-center gap-2"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M10 12L6 8l4-4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Retour aux parametres
          </Link>
        </div>

        {/* Header */}
        <div className="mb-8 sm:mb-10">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-12 h-12 rounded-xl bg-orange-muted flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </div>
            <div>
              <h1 className="text-headline">Notifications intelligentes</h1>
              <p className="text-body text-text-secondary">
                Configure quand et comment tu recois des notifications
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {[
            { id: "general", label: "General", icon: "bell" },
            { id: "dnd", label: "Ne pas deranger", icon: "moon" },
            { id: "projects", label: "Par projet", icon: "folder" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-orange text-black"
                  : "bg-bg-elevated text-text-muted hover:text-text hover:bg-bg-subtle"
              }`}
            >
              {tab.id === "bell" && <BellIcon />}
              {tab.id === "moon" && <MoonIcon />}
              {tab.id === "folder" && <FolderIcon />}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="space-y-6">
          {activeTab === "general" && (
            <>
              {/* Digest Frequency */}
              <div className="card p-5 sm:p-8">
                <h2 className="text-title mb-1">Frequence des emails</h2>
                <p className="text-caption text-text-secondary mb-6">
                  Choisis quand recevoir les notifications par email
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    { value: "realtime", label: "Temps reel", desc: "Instant" },
                    { value: "hourly", label: "Horaire", desc: "1x/heure" },
                    { value: "daily", label: "Quotidien", desc: "1x/jour" },
                    { value: "weekly", label: "Hebdo", desc: "1x/semaine" },
                    { value: "none", label: "Aucun", desc: "Desactive" },
                  ].map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setDigest(option.value as DigestFrequency)}
                      className={`p-4 rounded-xl border text-left transition-all ${
                        preferences.email_digest === option.value
                          ? "border-orange bg-orange-subtle shadow-[0_0_20px_rgba(255,102,0,0.2)]"
                          : "border-border hover:border-border-light bg-bg-elevated"
                      }`}
                    >
                      <div className={`font-medium mb-1 ${
                        preferences.email_digest === option.value ? "text-orange" : "text-text"
                      }`}>
                        {option.label}
                      </div>
                      <div className="text-xs text-text-muted">{option.desc}</div>
                    </button>
                  ))}
                </div>

                {/* Digest hours */}
                {preferences.email_digest !== "realtime" && preferences.email_digest !== "none" && (
                  <div className="mt-6 pt-6 border-t border-border">
                    <h3 className="text-sm font-medium mb-3">Heures de reception</h3>
                    <p className="text-xs text-text-muted mb-4">
                      Les notifications seront regroupees et envoyees pendant ces heures
                    </p>

                    <div className="grid grid-cols-2 gap-4 max-w-sm">
                      <div>
                        <label className="text-xs text-text-muted block mb-2">De</label>
                        <select
                          value={preferences.digest_start_hour}
                          onChange={(e) => setDigestHours(Number(e.target.value), preferences.digest_end_hour)}
                          className="w-full px-3 py-2 bg-bg-elevated border border-border rounded-lg text-text focus:outline-none focus:border-orange"
                        >
                          {Array.from({ length: 24 }, (_, i) => (
                            <option key={i} value={i}>{i.toString().padStart(2, "0")}:00</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs text-text-muted block mb-2">A</label>
                        <select
                          value={preferences.digest_end_hour}
                          onChange={(e) => setDigestHours(preferences.digest_start_hour, Number(e.target.value))}
                          className="w-full px-3 py-2 bg-bg-elevated border border-border rounded-lg text-text focus:outline-none focus:border-orange"
                        >
                          {Array.from({ length: 24 }, (_, i) => (
                            <option key={i} value={i}>{i.toString().padStart(2, "0")}:00</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Weekly digest day */}
                {preferences.email_digest === "weekly" && (
                  <div className="mt-6 pt-6 border-t border-border">
                    <h3 className="text-sm font-medium mb-3">Jour du resume hebdomadaire</h3>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { value: 1, label: "Lun" },
                        { value: 2, label: "Mar" },
                        { value: 3, label: "Mer" },
                        { value: 4, label: "Jeu" },
                        { value: 5, label: "Ven" },
                        { value: 6, label: "Sam" },
                        { value: 0, label: "Dim" },
                      ].map((day) => (
                        <button
                          key={day.value}
                          onClick={() => setPreferences((p) => ({ ...p, weekly_digest_day: day.value }))}
                          className={`px-4 py-2 rounded-lg text-sm transition-all ${
                            preferences.weekly_digest_day === day.value
                              ? "bg-orange text-black font-medium"
                              : "bg-bg-elevated border border-border hover:border-border-light"
                          }`}
                        >
                          {day.label}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={handleTestDigest}
                      disabled={testingSendDigest}
                      className="mt-4 text-sm text-orange hover:text-orange-light transition-colors"
                    >
                      {testingSendDigest ? "Chargement..." : "Voir un apercu du digest"}
                    </button>
                  </div>
                )}
              </div>

              {/* Notification types */}
              <div className="card p-5 sm:p-8">
                <h2 className="text-title mb-1">Types de notifications email</h2>
                <p className="text-caption text-text-secondary mb-6">
                  Active ou desactive les emails par type
                </p>

                <div className="space-y-4">
                  <NotificationTypeToggle
                    icon={<AnnotationIcon />}
                    label="Nouvelles annotations"
                    description="Quand un client ajoute un commentaire"
                    enabled={preferences.email_on_new_annotation}
                    onToggle={() => togglePreference("email_on_new_annotation")}
                  />

                  <NotificationTypeToggle
                    icon={<ReplyIcon />}
                    label="Reponses"
                    description="Quand quelqu'un repond a une annotation"
                    enabled={preferences.email_on_reply}
                    onToggle={() => togglePreference("email_on_reply")}
                  />

                  <NotificationTypeToggle
                    icon={<UploadIcon />}
                    label="Nouveaux fichiers"
                    description="Quand un fichier est ajoute a un projet"
                    enabled={preferences.email_on_file_upload}
                    onToggle={() => togglePreference("email_on_file_upload")}
                  />

                  <NotificationTypeToggle
                    icon={<StatusIcon />}
                    label="Changements de statut"
                    description="Quand un fichier est approuve ou rejete"
                    enabled={preferences.email_on_status_change}
                    onToggle={() => togglePreference("email_on_status_change")}
                    priority="high"
                  />

                  <NotificationTypeToggle
                    icon={<MentionIcon />}
                    label="Mentions"
                    description="Quand quelqu'un vous mentionne"
                    enabled={preferences.email_on_mention}
                    onToggle={() => togglePreference("email_on_mention")}
                    priority="high"
                  />

                  <NotificationTypeToggle
                    icon={<TeamIcon />}
                    label="Invitations equipe"
                    description="Quand vous etes invite a rejoindre un workspace"
                    enabled={preferences.email_on_team_invite}
                    onToggle={() => togglePreference("email_on_team_invite")}
                  />
                </div>
              </div>

              {/* Push notifications */}
              <div className="card p-5 sm:p-8">
                <h2 className="text-title mb-1">Notifications push</h2>
                <p className="text-caption text-text-secondary mb-6">
                  Notifications dans le navigateur (PWA)
                </p>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-xl bg-bg-elevated border border-border">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-orange-muted flex items-center justify-center">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="var(--orange)" strokeWidth="1.5">
                          <path d="M15 7a5 5 0 00-10 0c0 5-2 6.5-2 6.5h14s-2-1.5-2-6.5z" />
                          <path d="M11.5 15a1.5 1.5 0 01-3 0" strokeLinecap="round" />
                        </svg>
                      </div>
                      <div>
                        <div className="font-medium">Activer les push</div>
                        <div className="text-sm text-text-muted">Notifications en temps reel</div>
                      </div>
                    </div>
                    <ToggleButton
                      enabled={preferences.push_enabled}
                      onToggle={() => togglePreference("push_enabled")}
                    />
                  </div>

                  {preferences.push_enabled && (
                    <>
                      <div className="flex items-center justify-between p-4 rounded-xl bg-bg-elevated border border-border ml-6">
                        <div>
                          <div className="font-medium text-sm">Haute priorite</div>
                          <div className="text-xs text-text-muted">Mentions, rejets, deadlines</div>
                        </div>
                        <ToggleButton
                          enabled={preferences.push_on_high_priority}
                          onToggle={() => togglePreference("push_on_high_priority")}
                        />
                      </div>

                      <div className="flex items-center justify-between p-4 rounded-xl bg-bg-elevated border border-border ml-6">
                        <div>
                          <div className="font-medium text-sm">Mentions uniquement</div>
                          <div className="text-xs text-text-muted">Seulement quand tu es mentionne</div>
                        </div>
                        <ToggleButton
                          enabled={preferences.push_on_mention}
                          onToggle={() => togglePreference("push_on_mention")}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === "dnd" && (
            <DNDSettingsPanel />
          )}

          {activeTab === "projects" && (
            <div className="card p-5 sm:p-8">
              <h2 className="text-title mb-1">Preferences par projet</h2>
              <p className="text-caption text-text-secondary mb-6">
                Personnalise les notifications pour chaque projet
              </p>

              {projectPreferences.length === 0 ? (
                <div className="text-center py-8 text-text-muted">
                  Aucun projet actif
                </div>
              ) : (
                <div className="space-y-3">
                  {projectPreferences.map((project) => (
                    <div
                      key={project.project_id}
                      className="flex items-center justify-between p-4 rounded-xl bg-bg-elevated border border-border"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-bg-subtle flex items-center justify-center">
                          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
                            <path d="M15.5 8.5v6a1 1 0 01-1 1h-11a1 1 0 01-1-1v-9a1 1 0 011-1H6l1.5 2.5h7a1 1 0 011 1z" />
                          </svg>
                        </div>
                        <div>
                          <div className="font-medium text-sm">{project.project_name}</div>
                          <div className="text-xs text-text-muted">
                            {project.muted ? "Notifications desactivees" : "Notifications actives"}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => toggleProjectMute(project.project_id)}
                          className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${
                            project.muted
                              ? "bg-error/10 text-error hover:bg-error/20"
                              : "bg-success/10 text-success hover:bg-success/20"
                          }`}
                        >
                          {project.muted ? "Mute" : "Actif"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Save button */}
          {activeTab === "general" && (
            <div className="flex items-center gap-4">
              <button
                onClick={handleSave}
                disabled={saving}
                className="btn btn-primary"
              >
                {saving ? "Enregistrement..." : "Enregistrer les preferences"}
              </button>

              {success && (
                <span className="text-success text-sm flex items-center gap-2">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M13 4L6 11l-3-3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Preferences enregistrees
                </span>
              )}

              {error && (
                <span className="text-error text-sm">{error}</span>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// =============================================================================
// HELPER COMPONENTS
// =============================================================================

interface NotificationTypeToggleProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
  priority?: "high" | "normal";
}

function NotificationTypeToggle({
  icon,
  label,
  description,
  enabled,
  onToggle,
  priority,
}: NotificationTypeToggleProps) {
  return (
    <div className="flex items-center justify-between p-4 rounded-xl bg-bg-elevated border border-border">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-orange-muted flex items-center justify-center text-orange">
          {icon}
        </div>
        <div>
          <div className="font-medium flex items-center gap-2">
            {label}
            {priority === "high" && (
              <span className="px-1.5 py-0.5 text-[10px] font-bold bg-error/10 text-error rounded">
                PRIORITE
              </span>
            )}
          </div>
          <div className="text-sm text-text-muted">{description}</div>
        </div>
      </div>
      <ToggleButton enabled={enabled} onToggle={onToggle} />
    </div>
  );
}

function ToggleButton({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`relative w-12 h-7 rounded-full transition-colors ${
        enabled ? "bg-orange" : "bg-border"
      }`}
    >
      <span
        className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
          enabled ? "left-6" : "left-1"
        }`}
      />
    </button>
  );
}

// Icons
function BellIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 5.5a4 4 0 00-8 0c0 4-1.5 5-1.5 5h11s-1.5-1-1.5-5z" />
      <path d="M9.5 12.5a1.5 1.5 0 01-3 0" strokeLinecap="round" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M13.5 8.5a5.5 5.5 0 11-6-6 4.5 4.5 0 006 6z" />
    </svg>
  );
}

function FolderIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M14 7v5.5a1 1 0 01-1 1H3a1 1 0 01-1-1v-8a1 1 0 011-1h3l1.5 2H13a1 1 0 011 1v.5z" />
    </svg>
  );
}

function AnnotationIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="10" cy="10" r="3" />
      <path d="M10 3v2M10 15v2M3 10h2M15 10h2" strokeLinecap="round" />
    </svg>
  );
}

function ReplyIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M17 10.5c0 3-3 5.5-7 5.5-.7 0-1.4-.1-2-.2L4 17l1.5-3.5C4.5 12.5 4 11.5 4 10.5 4 7.5 7 5 11 5c3.5 0 6 2.5 6 5.5z" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M10 14V6M10 6l-3 3M10 6l3 3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 14v2a2 2 0 002 2h10a2 2 0 002-2v-2" strokeLinecap="round" />
    </svg>
  );
}

function StatusIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M16.5 7.5L8 16l-4.5-4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MentionIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="10" cy="10" r="3" />
      <path d="M13 10a3 3 0 11-6 0 3 3 0 016 0zM13 10v1.5a2 2 0 004 0V10a7 7 0 10-2.8 5.6" strokeLinecap="round" />
    </svg>
  );
}

function TeamIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M14 8a4 4 0 10-8 0 4 4 0 008 0z" />
      <path d="M2 17c0-2.2 3.6-4 8-4s8 1.8 8 4" strokeLinecap="round" />
      <path d="M16 3v4M14 5h4" strokeLinecap="round" />
    </svg>
  );
}
