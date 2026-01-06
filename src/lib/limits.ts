import { createClient } from "@/lib/supabase/server";
import {
  PlanType,
  PLAN_LIMITS,
  PlanLimits,
  UsageStats,
  isAtLimit,
  isApproachingLimit,
} from "@/types/billing";

// =====================================================
// PLAN LIMITS & ENFORCEMENT
// =====================================================

// Get limits for a plan
export function getWorkspaceLimits(plan: PlanType): PlanLimits {
  return PLAN_LIMITS[plan] || PLAN_LIMITS.free;
}

// Extended usage stats including files per project
export interface ExtendedUsageStats extends UsageStats {
  filesPerProjectUsed: number;
  filesPerProjectLimit: number;
}

// Get current usage stats for a workspace
export async function getWorkspaceUsage(workspaceId: string): Promise<UsageStats> {
  const supabase = await createClient();

  // Get workspace info
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("plan, storage_used_bytes")
    .eq("id", workspaceId)
    .single();

  const plan = (workspace?.plan as PlanType) || "free";
  const limits = getWorkspaceLimits(plan);

  // Count active projects
  const { count: projectCount } = await supabase
    .from("projects")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .eq("status", "active");

  // Count team members
  const { count: memberCount } = await supabase
    .from("team_members")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .eq("status", "active");

  // Calculate storage from files
  const { data: files } = await supabase
    .from("files")
    .select("size, project_id")
    .in(
      "project_id",
      (
        await supabase.from("projects").select("id").eq("workspace_id", workspaceId)
      ).data?.map((p) => p.id) || []
    );

  const storageUsed = files?.reduce((sum, file) => sum + (file.size || 0), 0) || 0;

  return {
    projectsUsed: projectCount || 0,
    projectsLimit: limits.maxProjects,
    storageUsed,
    storageLimit: limits.maxStorageBytes,
    membersUsed: (memberCount || 0) + 1, // +1 for owner
    membersLimit: limits.maxMembers,
  };
}

// Check if workspace can create a new project
export async function canCreateProject(workspaceId: string): Promise<{
  allowed: boolean;
  reason?: string;
  usage?: UsageStats;
}> {
  const usage = await getWorkspaceUsage(workspaceId);

  // Unlimited projects
  if (usage.projectsLimit < 0) {
    return { allowed: true, usage };
  }

  if (usage.projectsUsed >= usage.projectsLimit) {
    return {
      allowed: false,
      reason: `Tu as atteint la limite de ${usage.projectsLimit} projets. Passe au plan superieur pour en creer plus.`,
      usage,
    };
  }

  return { allowed: true, usage };
}

// Check if workspace can upload a file
export async function canUploadFile(
  workspaceId: string,
  projectId: string,
  fileSizeBytes: number
): Promise<{
  allowed: boolean;
  reason?: string;
  usage?: UsageStats;
}> {
  const supabase = await createClient();
  const usage = await getWorkspaceUsage(workspaceId);

  // Check storage limit (if not unlimited)
  if (usage.storageLimit > 0) {
    const newTotal = usage.storageUsed + fileSizeBytes;
    if (newTotal > usage.storageLimit) {
      const { formatStorageSize } = await import("@/types/billing");
      return {
        allowed: false,
        reason: `Ce fichier depasse ta limite de stockage (${formatStorageSize(usage.storageLimit)}). Passe au plan superieur pour plus d'espace.`,
        usage,
      };
    }
  }

  // Check files per project limit
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("plan")
    .eq("id", workspaceId)
    .single();

  const plan = (workspace?.plan as PlanType) || "free";
  const limits = getWorkspaceLimits(plan);

  // If files per project limit is unlimited, allow
  if (limits.maxFilesPerProject < 0) {
    return { allowed: true, usage };
  }

  // Count existing files in project
  const { count: fileCount } = await supabase
    .from("files")
    .select("*", { count: "exact", head: true })
    .eq("project_id", projectId);

  if ((fileCount || 0) >= limits.maxFilesPerProject) {
    return {
      allowed: false,
      reason: `Tu as atteint la limite de ${limits.maxFilesPerProject} fichiers par projet. Passe au plan superieur pour ajouter plus de fichiers.`,
      usage,
    };
  }

  return { allowed: true, usage };
}

// Check if workspace can add more files to a specific project
export async function canAddFileToProject(
  workspaceId: string,
  projectId: string
): Promise<{
  allowed: boolean;
  reason?: string;
  filesUsed: number;
  filesLimit: number;
}> {
  const supabase = await createClient();

  // Get workspace plan
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("plan")
    .eq("id", workspaceId)
    .single();

  const plan = (workspace?.plan as PlanType) || "free";
  const limits = getWorkspaceLimits(plan);

  // Count existing files in project
  const { count: fileCount } = await supabase
    .from("files")
    .select("*", { count: "exact", head: true })
    .eq("project_id", projectId);

  const filesUsed = fileCount || 0;
  const filesLimit = limits.maxFilesPerProject;

  // If files per project limit is unlimited, allow
  if (filesLimit < 0) {
    return { allowed: true, filesUsed, filesLimit };
  }

  if (filesUsed >= filesLimit) {
    return {
      allowed: false,
      reason: `Tu as atteint la limite de ${filesLimit} fichiers par projet. Passe au plan superieur pour ajouter plus de fichiers.`,
      filesUsed,
      filesLimit,
    };
  }

  return { allowed: true, filesUsed, filesLimit };
}

// Check if workspace can invite a team member
export async function canInviteMember(workspaceId: string): Promise<{
  allowed: boolean;
  reason?: string;
  usage?: UsageStats;
}> {
  const usage = await getWorkspaceUsage(workspaceId);

  if (usage.membersUsed >= usage.membersLimit) {
    return {
      allowed: false,
      reason: `Tu as atteint la limite de ${usage.membersLimit} membres. Passe au plan Team pour ajouter plus de membres.`,
      usage,
    };
  }

  return { allowed: true, usage };
}

// Check if workspace should show branding
export async function shouldShowBranding(workspaceId: string): Promise<boolean> {
  const supabase = await createClient();

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("plan")
    .eq("id", workspaceId)
    .single();

  const plan = (workspace?.plan as PlanType) || "free";
  const limits = getWorkspaceLimits(plan);

  return limits.hasBranding;
}

// Check if workspace can use custom domain
export async function canUseCustomDomain(workspaceId: string): Promise<boolean> {
  const supabase = await createClient();

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("plan")
    .eq("id", workspaceId)
    .single();

  const plan = (workspace?.plan as PlanType) || "free";
  const limits = getWorkspaceLimits(plan);

  return limits.hasCustomDomain;
}

// Get limit status for UI
export async function getLimitStatus(workspaceId: string): Promise<{
  projects: { atLimit: boolean; approaching: boolean };
  storage: { atLimit: boolean; approaching: boolean };
  members: { atLimit: boolean; approaching: boolean };
}> {
  const usage = await getWorkspaceUsage(workspaceId);

  return {
    projects: {
      atLimit: isAtLimit(usage.projectsUsed, usage.projectsLimit),
      approaching: isApproachingLimit(usage.projectsUsed, usage.projectsLimit),
    },
    storage: {
      atLimit: isAtLimit(usage.storageUsed, usage.storageLimit),
      approaching: isApproachingLimit(usage.storageUsed, usage.storageLimit),
    },
    members: {
      atLimit: isAtLimit(usage.membersUsed, usage.membersLimit),
      approaching: isApproachingLimit(usage.membersUsed, usage.membersLimit),
    },
  };
}

// Check if workspace has access to a premium feature
export async function hasFeatureAccess(
  workspaceId: string,
  feature: "customDomain" | "advancedAnalytics" | "apiAccess" | "prioritySupport"
): Promise<boolean> {
  const supabase = await createClient();

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("plan")
    .eq("id", workspaceId)
    .single();

  const plan = (workspace?.plan as PlanType) || "free";
  const limits = getWorkspaceLimits(plan);

  switch (feature) {
    case "customDomain":
      return limits.hasCustomDomain;
    case "advancedAnalytics":
      return limits.hasAdvancedAnalytics;
    case "apiAccess":
      return limits.hasApiAccess;
    case "prioritySupport":
      return limits.hasPrioritySupport;
    default:
      return false;
  }
}

// Re-export helpers from types
export { isAtLimit, isApproachingLimit } from "@/types/billing";
