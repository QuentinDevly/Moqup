"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Activity, File } from "@/types/database";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";

interface DashboardStats {
  totalProjects: number;
  totalFiles: number;
  totalAnnotations: number;
  pendingAnnotations: number;
  resolvedAnnotations: number;
}

interface UseDashboardRealtimeOptions {
  workspaceId: string;
  initialStats?: DashboardStats;
  initialActivities?: Activity[];
  onNewActivity?: (activity: Activity) => void;
  onStatsChange?: (stats: DashboardStats) => void;
  onFileStatusChange?: (file: File) => void;
}

interface UseDashboardRealtimeReturn {
  stats: DashboardStats;
  activities: Activity[];
  loading: boolean;
  error: string | null;
  refreshStats: () => Promise<void>;
}

export function useDashboardRealtime({
  workspaceId,
  initialStats,
  initialActivities = [],
  onNewActivity,
  onStatsChange,
  onFileStatusChange,
}: UseDashboardRealtimeOptions): UseDashboardRealtimeReturn {
  const [stats, setStats] = useState<DashboardStats>(
    initialStats || {
      totalProjects: 0,
      totalFiles: 0,
      totalAnnotations: 0,
      pendingAnnotations: 0,
      resolvedAnnotations: 0,
    }
  );
  const [activities, setActivities] = useState<Activity[]>(initialActivities);
  const [loading, setLoading] = useState(!initialStats);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Fetch dashboard stats
  const fetchStats = useCallback(async () => {
    try {
      setError(null);

      // Get projects count
      const { count: projectsCount, error: projectsError } = await supabase
        .from("projects")
        .select("*", { count: "exact", head: true })
        .eq("workspace_id", workspaceId);

      if (projectsError) throw projectsError;

      // Get files count
      const { count: filesCount, error: filesError } = await supabase
        .from("files")
        .select("*, projects!inner(workspace_id)", { count: "exact", head: true })
        .eq("projects.workspace_id", workspaceId);

      if (filesError) throw filesError;

      // Get annotations counts
      const { data: annotationsData, error: annotationsError } = await supabase
        .from("annotations")
        .select("resolved, files!inner(project_id, projects!inner(workspace_id))")
        .eq("files.projects.workspace_id", workspaceId);

      if (annotationsError) throw annotationsError;

      const totalAnnotations = annotationsData?.length || 0;
      const resolvedAnnotations = annotationsData?.filter((a) => a.resolved).length || 0;
      const pendingAnnotations = totalAnnotations - resolvedAnnotations;

      const newStats: DashboardStats = {
        totalProjects: projectsCount || 0,
        totalFiles: filesCount || 0,
        totalAnnotations,
        pendingAnnotations,
        resolvedAnnotations,
      };

      setStats(newStats);
      onStatsChange?.(newStats);
    } catch (err) {
      console.error("Error fetching dashboard stats:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch stats");
    } finally {
      setLoading(false);
    }
  }, [workspaceId, supabase, onStatsChange]);

  // Handle new activity
  const handleActivityInsert = useCallback(
    (payload: RealtimePostgresChangesPayload<Activity>) => {
      if (payload.eventType !== "INSERT" || !payload.new) return;

      const newActivity = payload.new as Activity;

      // Only add if it belongs to our workspace
      if (newActivity.workspace_id !== workspaceId) return;

      setActivities((prev) => {
        // Avoid duplicates
        if (prev.some((a) => a.id === newActivity.id)) {
          return prev;
        }
        // Add to beginning and limit to 50
        return [newActivity, ...prev].slice(0, 50);
      });

      onNewActivity?.(newActivity);

      // Refresh stats when new activity comes in
      fetchStats();
    },
    [workspaceId, onNewActivity, fetchStats]
  );

  // Handle annotation changes (for stats update)
  const handleAnnotationChange = useCallback(
    (payload: RealtimePostgresChangesPayload<{ resolved: boolean }>) => {
      // Update stats on annotation insert/update/delete
      if (payload.eventType === "INSERT") {
        setStats((prev) => ({
          ...prev,
          totalAnnotations: prev.totalAnnotations + 1,
          pendingAnnotations: prev.pendingAnnotations + 1,
        }));
      } else if (payload.eventType === "DELETE") {
        const wasResolved = (payload.old as { resolved?: boolean })?.resolved;
        setStats((prev) => ({
          ...prev,
          totalAnnotations: Math.max(0, prev.totalAnnotations - 1),
          pendingAnnotations: wasResolved
            ? prev.pendingAnnotations
            : Math.max(0, prev.pendingAnnotations - 1),
          resolvedAnnotations: wasResolved
            ? Math.max(0, prev.resolvedAnnotations - 1)
            : prev.resolvedAnnotations,
        }));
      } else if (payload.eventType === "UPDATE" && payload.new) {
        const newResolved = (payload.new as { resolved: boolean }).resolved;
        const oldResolved = (payload.old as { resolved?: boolean })?.resolved;

        if (newResolved !== oldResolved) {
          setStats((prev) => {
            if (newResolved) {
              // Was pending, now resolved
              return {
                ...prev,
                pendingAnnotations: Math.max(0, prev.pendingAnnotations - 1),
                resolvedAnnotations: prev.resolvedAnnotations + 1,
              };
            } else {
              // Was resolved, now pending
              return {
                ...prev,
                pendingAnnotations: prev.pendingAnnotations + 1,
                resolvedAnnotations: Math.max(0, prev.resolvedAnnotations - 1),
              };
            }
          });
        }
      }
    },
    []
  );

  // Handle file status changes
  const handleFileChange = useCallback(
    (payload: RealtimePostgresChangesPayload<File>) => {
      if (payload.eventType === "UPDATE" && payload.new) {
        onFileStatusChange?.(payload.new as File);
      } else if (payload.eventType === "INSERT") {
        setStats((prev) => ({
          ...prev,
          totalFiles: prev.totalFiles + 1,
        }));
      } else if (payload.eventType === "DELETE") {
        setStats((prev) => ({
          ...prev,
          totalFiles: Math.max(0, prev.totalFiles - 1),
        }));
      }
    },
    [onFileStatusChange]
  );

  // Handle project changes
  const handleProjectChange = useCallback(
    (payload: RealtimePostgresChangesPayload<{ workspace_id: string }>) => {
      const record = (payload.new || payload.old) as { workspace_id?: string } | undefined;
      if (record?.workspace_id !== workspaceId) return;

      if (payload.eventType === "INSERT") {
        setStats((prev) => ({
          ...prev,
          totalProjects: prev.totalProjects + 1,
        }));
      } else if (payload.eventType === "DELETE") {
        setStats((prev) => ({
          ...prev,
          totalProjects: Math.max(0, prev.totalProjects - 1),
        }));
      }
    },
    [workspaceId]
  );

  // Setup realtime subscription
  useEffect(() => {
    // Fetch initial stats if not provided
    if (!initialStats) {
      fetchStats();
    }

    // Create realtime channel for dashboard
    const channel = supabase
      .channel(`dashboard:${workspaceId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "activities",
          filter: `workspace_id=eq.${workspaceId}`,
        },
        handleActivityInsert
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "annotations",
        },
        handleAnnotationChange
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "files",
        },
        handleFileChange
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "projects",
          filter: `workspace_id=eq.${workspaceId}`,
        },
        handleProjectChange
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          console.log(`Dashboard realtime subscribed for workspace ${workspaceId}`);
        }
      });

    channelRef.current = channel;

    // Cleanup on unmount
    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [
    workspaceId,
    supabase,
    fetchStats,
    handleActivityInsert,
    handleAnnotationChange,
    handleFileChange,
    handleProjectChange,
    initialStats,
  ]);

  return {
    stats,
    activities,
    loading,
    error,
    refreshStats: fetchStats,
  };
}

// Hook for realtime activity feed only
interface UseRealtimeActivitiesOptions {
  workspaceId: string;
  projectId?: string;
  initialActivities?: Activity[];
  limit?: number;
  onNewActivity?: (activity: Activity) => void;
}

export function useRealtimeActivities({
  workspaceId,
  projectId,
  initialActivities = [],
  limit = 50,
  onNewActivity,
}: UseRealtimeActivitiesOptions) {
  const [activities, setActivities] = useState<Activity[]>(initialActivities);
  const [loading, setLoading] = useState(!initialActivities.length);

  const supabase = createClient();
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Fetch activities
  const fetchActivities = useCallback(async () => {
    try {
      let query = supabase
        .from("activities")
        .select("*")
        .eq("workspace_id", workspaceId)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (projectId) {
        query = query.eq("project_id", projectId);
      }

      const { data, error } = await query;

      if (error) throw error;

      setActivities(data || []);
    } catch (err) {
      console.error("Error fetching activities:", err);
    } finally {
      setLoading(false);
    }
  }, [workspaceId, projectId, limit, supabase]);

  // Handle new activity
  const handleActivityInsert = useCallback(
    (payload: RealtimePostgresChangesPayload<Activity>) => {
      if (payload.eventType !== "INSERT" || !payload.new) return;

      const newActivity = payload.new as Activity;

      // Filter by workspace and optionally project
      if (newActivity.workspace_id !== workspaceId) return;
      if (projectId && newActivity.project_id !== projectId) return;

      setActivities((prev) => {
        if (prev.some((a) => a.id === newActivity.id)) {
          return prev;
        }
        return [newActivity, ...prev].slice(0, limit);
      });

      onNewActivity?.(newActivity);
    },
    [workspaceId, projectId, limit, onNewActivity]
  );

  useEffect(() => {
    if (!initialActivities.length) {
      fetchActivities();
    }

    const filter = projectId
      ? `workspace_id=eq.${workspaceId}:project_id=eq.${projectId}`
      : `workspace_id=eq.${workspaceId}`;

    const channel = supabase
      .channel(`activities:${workspaceId}:${projectId || "all"}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "activities",
          filter,
        },
        handleActivityInsert
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [
    workspaceId,
    projectId,
    supabase,
    fetchActivities,
    handleActivityInsert,
    initialActivities.length,
  ]);

  return {
    activities,
    loading,
    refetch: fetchActivities,
  };
}
