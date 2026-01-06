"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  type DNDSettings,
  isInDNDHours,
  isWeekend,
  getDNDEndTime,
  getDNDStatusMessage,
} from "@/lib/notifications-smart";

// =============================================================================
// TYPES
// =============================================================================

interface UseDNDOptions {
  autoRefresh?: boolean;
  refreshInterval?: number;
}

interface UseDNDReturn {
  // State
  settings: DNDSettings | null;
  isActive: boolean;
  loading: boolean;
  error: string | null;

  // Computed
  statusMessage: string;
  endTime: Date | null;
  showStatusToTeam: boolean;

  // Actions
  enableManualDND: (until?: Date) => Promise<void>;
  disableManualDND: () => Promise<void>;
  toggleManualDND: () => Promise<void>;
  enableAutoDND: (
    startHour: number,
    endHour: number,
    weekends?: boolean
  ) => Promise<void>;
  disableAutoDND: () => Promise<void>;
  updateSettings: (updates: Partial<DNDSettings>) => Promise<void>;

  // Refresh
  refresh: () => Promise<void>;
}

// =============================================================================
// DEFAULT SETTINGS
// =============================================================================

const DEFAULT_DND_SETTINGS: Omit<DNDSettings, "id" | "user_id" | "created_at" | "updated_at"> = {
  is_enabled: false,
  manual_enabled: false,
  manual_until: null,
  auto_enabled: false,
  auto_start_hour: 22,
  auto_end_hour: 8,
  auto_weekends: true,
  allow_urgents: true,
  show_status_to_team: true,
};

// =============================================================================
// HOOK
// =============================================================================

export function useDND(options: UseDNDOptions = {}): UseDNDReturn {
  const { autoRefresh = true, refreshInterval = 60000 } = options; // 1 minute

  // State
  const [settings, setSettings] = useState<DNDSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();
  const isMountedRef = useRef(true);
  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Calculate if DND is currently active
  const calculateIsActive = useCallback((s: DNDSettings | null): boolean => {
    if (!s) return false;

    // Manual DND takes precedence
    if (s.manual_enabled) {
      if (!s.manual_until) return true;
      return new Date(s.manual_until) > new Date();
    }

    // Auto DND
    if (s.auto_enabled) {
      // Check weekend
      if (s.auto_weekends && isWeekend()) {
        return true;
      }

      // Check hours
      if (isInDNDHours(s.auto_start_hour, s.auto_end_hour)) {
        return true;
      }
    }

    return false;
  }, []);

  const isActive = calculateIsActive(settings);
  const statusMessage = settings ? getDNDStatusMessage(settings) : "Chargement...";
  const endTime = settings ? getDNDEndTime(settings) : null;
  const showStatusToTeam = settings?.show_status_to_team ?? true;

  // Fetch DND settings
  const fetchSettings = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setSettings(null);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("dnd_settings")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (fetchError) {
        if (fetchError.code === "PGRST116") {
          // No settings found, create default
          const { data: newSettings, error: insertError } = await supabase
            .from("dnd_settings")
            .insert({
              user_id: user.id,
              ...DEFAULT_DND_SETTINGS,
            })
            .select()
            .single();

          if (insertError) throw insertError;
          if (isMountedRef.current) {
            setSettings(newSettings);
          }
        } else {
          throw fetchError;
        }
      } else if (isMountedRef.current) {
        setSettings(data);
      }
    } catch (err) {
      if (isMountedRef.current) {
        setError(err instanceof Error ? err.message : "Erreur inconnue");
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [supabase]);

  // Update settings helper
  const updateSettingsInDB = useCallback(
    async (updates: Partial<DNDSettings>) => {
      if (!settings) return;

      try {
        setError(null);

        // Calculate new is_enabled state
        const newManualEnabled = updates.manual_enabled ?? settings.manual_enabled;
        const newAutoEnabled = updates.auto_enabled ?? settings.auto_enabled;
        const newIsEnabled = newManualEnabled || newAutoEnabled;

        const { data, error: updateError } = await supabase
          .from("dnd_settings")
          .update({
            ...updates,
            is_enabled: newIsEnabled,
            updated_at: new Date().toISOString(),
          })
          .eq("id", settings.id)
          .select()
          .single();

        if (updateError) throw updateError;

        if (data && isMountedRef.current) {
          setSettings(data);
        }
      } catch (err) {
        if (isMountedRef.current) {
          setError(err instanceof Error ? err.message : "Erreur de mise a jour");
        }
        throw err;
      }
    },
    [settings, supabase]
  );

  // Enable manual DND
  const enableManualDND = useCallback(
    async (until?: Date) => {
      await updateSettingsInDB({
        manual_enabled: true,
        manual_until: until?.toISOString() || null,
      });
    },
    [updateSettingsInDB]
  );

  // Disable manual DND
  const disableManualDND = useCallback(async () => {
    await updateSettingsInDB({
      manual_enabled: false,
      manual_until: null,
    });
  }, [updateSettingsInDB]);

  // Toggle manual DND
  const toggleManualDND = useCallback(async () => {
    if (settings?.manual_enabled) {
      await disableManualDND();
    } else {
      await enableManualDND();
    }
  }, [settings?.manual_enabled, enableManualDND, disableManualDND]);

  // Enable auto DND
  const enableAutoDND = useCallback(
    async (startHour: number, endHour: number, weekends: boolean = true) => {
      await updateSettingsInDB({
        auto_enabled: true,
        auto_start_hour: startHour,
        auto_end_hour: endHour,
        auto_weekends: weekends,
      });
    },
    [updateSettingsInDB]
  );

  // Disable auto DND
  const disableAutoDND = useCallback(async () => {
    await updateSettingsInDB({
      auto_enabled: false,
    });
  }, [updateSettingsInDB]);

  // General update settings
  const updateSettings = useCallback(
    async (updates: Partial<DNDSettings>) => {
      await updateSettingsInDB(updates);
    },
    [updateSettingsInDB]
  );

  // Refresh
  const refresh = useCallback(async () => {
    setLoading(true);
    await fetchSettings();
  }, [fetchSettings]);

  // Initial fetch
  useEffect(() => {
    isMountedRef.current = true;
    fetchSettings();

    return () => {
      isMountedRef.current = false;
    };
  }, [fetchSettings]);

  // Auto refresh (to update isActive based on time)
  useEffect(() => {
    if (autoRefresh && refreshInterval > 0) {
      refreshTimerRef.current = setInterval(() => {
        // Re-evaluate isActive without fetching from DB
        if (settings) {
          setSettings((s) => (s ? { ...s } : null)); // Force re-render to recalculate
        }
      }, refreshInterval);

      return () => {
        if (refreshTimerRef.current) {
          clearInterval(refreshTimerRef.current);
        }
      };
    }
  }, [autoRefresh, refreshInterval, settings]);

  // Check for expired manual DND
  useEffect(() => {
    if (settings?.manual_enabled && settings.manual_until) {
      const until = new Date(settings.manual_until);
      const now = new Date();

      if (until <= now) {
        // Manual DND has expired, disable it
        disableManualDND();
      } else {
        // Set a timer to disable at expiry
        const timeout = setTimeout(() => {
          disableManualDND();
        }, until.getTime() - now.getTime());

        return () => clearTimeout(timeout);
      }
    }
  }, [settings?.manual_enabled, settings?.manual_until, disableManualDND]);

  return {
    // State
    settings,
    isActive,
    loading,
    error,

    // Computed
    statusMessage,
    endTime,
    showStatusToTeam,

    // Actions
    enableManualDND,
    disableManualDND,
    toggleManualDND,
    enableAutoDND,
    disableAutoDND,
    updateSettings,

    // Refresh
    refresh,
  };
}

// =============================================================================
// SIMPLE DND STATUS HOOK (for displaying in header, etc.)
// =============================================================================

export function useDNDStatus(): {
  isActive: boolean;
  loading: boolean;
} {
  const [isActive, setIsActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    async function checkStatus() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setIsActive(false);
          return;
        }

        const { data } = await supabase
          .from("dnd_settings")
          .select("manual_enabled, manual_until, auto_enabled, auto_start_hour, auto_end_hour, auto_weekends")
          .eq("user_id", user.id)
          .single();

        if (data) {
          // Check manual
          if (data.manual_enabled) {
            if (!data.manual_until || new Date(data.manual_until) > new Date()) {
              setIsActive(true);
              return;
            }
          }

          // Check auto
          if (data.auto_enabled) {
            if (data.auto_weekends && isWeekend()) {
              setIsActive(true);
              return;
            }

            if (isInDNDHours(data.auto_start_hour, data.auto_end_hour)) {
              setIsActive(true);
              return;
            }
          }
        }

        setIsActive(false);
      } catch (err) {
        console.error("Error checking DND status:", err);
        setIsActive(false);
      } finally {
        setLoading(false);
      }
    }

    checkStatus();

    // Re-check every minute
    const interval = setInterval(checkStatus, 60000);
    return () => clearInterval(interval);
  }, [supabase]);

  return { isActive, loading };
}

// =============================================================================
// TEAM DND STATUS HOOK (for seeing team members' DND status)
// =============================================================================

export interface TeamMemberDNDStatus {
  userId: string;
  email: string;
  name: string;
  isActive: boolean;
}

export function useTeamDNDStatus(workspaceId: string): {
  teamStatus: TeamMemberDNDStatus[];
  loading: boolean;
} {
  const [teamStatus, setTeamStatus] = useState<TeamMemberDNDStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    async function fetchTeamStatus() {
      try {
        // Get team members
        const { data: members } = await supabase
          .from("team_members")
          .select("user_id, email")
          .eq("workspace_id", workspaceId)
          .eq("status", "active");

        if (!members || members.length === 0) {
          setTeamStatus([]);
          return;
        }

        const userIds = members.map((m) => m.user_id).filter(Boolean);

        // Get DND settings for team members who show status
        const { data: dndSettings } = await supabase
          .from("dnd_settings")
          .select("user_id, manual_enabled, manual_until, auto_enabled, auto_start_hour, auto_end_hour, auto_weekends, show_status_to_team")
          .in("user_id", userIds)
          .eq("show_status_to_team", true);

        const status: TeamMemberDNDStatus[] = members.map((member) => {
          const dnd = dndSettings?.find((d) => d.user_id === member.user_id);
          let isActive = false;

          if (dnd) {
            // Check manual
            if (dnd.manual_enabled) {
              if (!dnd.manual_until || new Date(dnd.manual_until) > new Date()) {
                isActive = true;
              }
            }

            // Check auto
            if (!isActive && dnd.auto_enabled) {
              if (dnd.auto_weekends && isWeekend()) {
                isActive = true;
              } else if (isInDNDHours(dnd.auto_start_hour, dnd.auto_end_hour)) {
                isActive = true;
              }
            }
          }

          return {
            userId: member.user_id || "",
            email: member.email,
            name: member.email.split("@")[0], // Simple name extraction
            isActive,
          };
        });

        setTeamStatus(status);
      } catch (err) {
        console.error("Error fetching team DND status:", err);
        setTeamStatus([]);
      } finally {
        setLoading(false);
      }
    }

    fetchTeamStatus();

    // Refresh every 5 minutes
    const interval = setInterval(fetchTeamStatus, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [workspaceId, supabase]);

  return { teamStatus, loading };
}

export default useDND;
