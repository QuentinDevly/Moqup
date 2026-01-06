"use client";

import { useState, useCallback, useEffect } from "react";

interface FigmaImport {
  file_id: string;
  file_name: string;
  figma_file_key: string;
  figma_file_name: string;
  figma_node_id: string;
  figma_node_name: string;
  figma_url: string;
  import_scale: number;
  import_format: string;
  last_synced_at: string;
  created_at: string;
}

interface SyncChange {
  file_id: string;
  file_name: string;
  figma_file_key: string;
  figma_node_id: string;
  has_changes: boolean;
  updated?: boolean;
}

interface SyncResult {
  checked: number;
  changes: SyncChange[];
  updated: number;
}

interface UseFigmaSyncOptions {
  projectId?: string;
  autoCheck?: boolean;
  checkInterval?: number; // in milliseconds
}

export function useFigmaSync(options: UseFigmaSyncOptions = {}) {
  const { projectId, autoCheck = false, checkInterval = 300000 } = options; // Default 5 minutes

  const [imports, setImports] = useState<FigmaImport[]>([]);
  const [changes, setChanges] = useState<SyncChange[]>([]);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load Figma imports for the project
  const loadImports = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = projectId ? `?project_id=${projectId}` : "";
      const response = await fetch(`/api/integrations/figma/sync${params}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors du chargement");
      }

      setImports(data.imports || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  // Check for changes in Figma
  const checkForChanges = useCallback(
    async (fileIds?: string[]) => {
      try {
        setChecking(true);
        setError(null);

        const response = await fetch("/api/integrations/figma/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            file_ids: fileIds,
            update: false,
          }),
        });

        const data: SyncResult = await response.json();

        if (!response.ok) {
          throw new Error((data as any).error || "Erreur lors de la verification");
        }

        setChanges(data.changes || []);
        return data;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erreur inconnue");
        return null;
      } finally {
        setChecking(false);
      }
    },
    []
  );

  // Sync files from Figma (update with changes)
  const syncFiles = useCallback(
    async (fileIds?: string[]) => {
      try {
        setSyncing(true);
        setError(null);

        const response = await fetch("/api/integrations/figma/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            file_ids: fileIds,
            update: true,
          }),
        });

        const data: SyncResult = await response.json();

        if (!response.ok) {
          throw new Error((data as any).error || "Erreur lors de la synchronisation");
        }

        // Clear changes for synced files
        if (data.updated > 0) {
          setChanges((prev) =>
            prev.filter((c) => !data.changes.some((dc) => dc.file_id === c.file_id && dc.updated))
          );
        }

        // Reload imports to get updated timestamps
        await loadImports();

        return data;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erreur inconnue");
        return null;
      } finally {
        setSyncing(false);
      }
    },
    [loadImports]
  );

  // Sync a single file
  const syncFile = useCallback(
    async (fileId: string) => {
      return syncFiles([fileId]);
    },
    [syncFiles]
  );

  // Check if a file has changes
  const hasChanges = useCallback(
    (fileId: string) => {
      return changes.some((c) => c.file_id === fileId && c.has_changes);
    },
    [changes]
  );

  // Get import info for a file
  const getImportInfo = useCallback(
    (fileId: string) => {
      return imports.find((i) => i.file_id === fileId) || null;
    },
    [imports]
  );

  // Auto-check for changes on interval
  useEffect(() => {
    if (!autoCheck || imports.length === 0) return;

    const interval = setInterval(() => {
      checkForChanges();
    }, checkInterval);

    return () => clearInterval(interval);
  }, [autoCheck, checkInterval, imports.length, checkForChanges]);

  // Initial load
  useEffect(() => {
    loadImports();
  }, [loadImports]);

  return {
    // Data
    imports,
    changes,

    // State
    loading,
    checking,
    syncing,
    error,

    // Actions
    loadImports,
    checkForChanges,
    syncFiles,
    syncFile,

    // Helpers
    hasChanges,
    getImportInfo,

    // Computed
    hasAnyChanges: changes.length > 0,
    importCount: imports.length,
  };
}
