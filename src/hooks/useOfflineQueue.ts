'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  addToQueue,
  getQueuedActions,
  removeFromQueue,
  clearQueue,
  getQueueCount,
  requestBackgroundSync,
  QueuedAction,
  isOnline,
} from '@/lib/pwa';

interface UseOfflineQueueOptions {
  autoSync?: boolean;
  syncOnReconnect?: boolean;
  onSyncSuccess?: (item: QueuedAction) => void;
  onSyncError?: (item: QueuedAction, error: Error) => void;
}

interface UseOfflineQueueReturn {
  queue: QueuedAction[];
  queueCount: number;
  isOnline: boolean;
  isSyncing: boolean;
  addAction: (action: Omit<QueuedAction, 'id' | 'timestamp' | 'retries'>) => Promise<string>;
  removeAction: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  sync: () => Promise<void>;
  refreshQueue: () => Promise<void>;
}

export function useOfflineQueue(options: UseOfflineQueueOptions = {}): UseOfflineQueueReturn {
  const {
    autoSync = true,
    syncOnReconnect = true,
    onSyncSuccess,
    onSyncError,
  } = options;

  const [queue, setQueue] = useState<QueuedAction[]>([]);
  const [queueCount, setQueueCount] = useState(0);
  const [online, setOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  // Refresh queue from IndexedDB
  const refreshQueue = useCallback(async () => {
    try {
      const actions = await getQueuedActions();
      setQueue(actions);
      setQueueCount(actions.length);
    } catch (error) {
      console.error('[OfflineQueue] Error refreshing queue:', error);
    }
  }, []);

  // Add action to queue
  const addAction = useCallback(async (
    action: Omit<QueuedAction, 'id' | 'timestamp' | 'retries'>
  ): Promise<string> => {
    const id = await addToQueue(action);
    await refreshQueue();
    return id;
  }, [refreshQueue]);

  // Remove action from queue
  const removeAction = useCallback(async (id: string): Promise<void> => {
    await removeFromQueue(id);
    await refreshQueue();
  }, [refreshQueue]);

  // Clear all actions from queue
  const clearAll = useCallback(async (): Promise<void> => {
    await clearQueue();
    await refreshQueue();
  }, [refreshQueue]);

  // Manually sync queued actions
  const sync = useCallback(async (): Promise<void> => {
    if (!isOnline() || isSyncing) return;

    setIsSyncing(true);
    const actions = await getQueuedActions();

    for (const action of actions) {
      try {
        const response = await fetch(action.url, {
          method: action.method,
          headers: action.headers,
          body: action.body ? JSON.stringify(action.body) : undefined,
        });

        if (response.ok) {
          await removeFromQueue(action.id);
          onSyncSuccess?.(action);
        } else {
          throw new Error(`HTTP ${response.status}`);
        }
      } catch (error) {
        onSyncError?.(action, error as Error);
      }
    }

    await refreshQueue();
    setIsSyncing(false);
  }, [isSyncing, onSyncSuccess, onSyncError, refreshQueue]);

  // Initialize
  useEffect(() => {
    setOnline(isOnline());
    refreshQueue();

    // Listen for online/offline events
    const handleOnline = () => {
      setOnline(true);
      if (syncOnReconnect && autoSync) {
        sync();
      }
    };

    const handleOffline = () => {
      setOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Listen for service worker messages
    const handleMessage = async (event: MessageEvent) => {
      if (event.data.type === 'SYNC_SUCCESS') {
        await refreshQueue();
        onSyncSuccess?.(event.data.item);
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleMessage);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleMessage);
      }
    };
  }, [syncOnReconnect, autoSync, sync, refreshQueue, onSyncSuccess]);

  return {
    queue,
    queueCount,
    isOnline: online,
    isSyncing,
    addAction,
    removeAction,
    clearAll,
    sync,
    refreshQueue,
  };
}

// Hook for queuing annotations specifically
interface AnnotationData {
  fileId: string;
  x: number;
  y: number;
  content: string;
  pageNumber?: number;
  timestamp?: number;
}

export function useOfflineAnnotations() {
  const { addAction, ...rest } = useOfflineQueue({
    onSyncSuccess: (item) => {
      console.log('[OfflineAnnotations] Synced:', item.id);
    },
  });

  const queueAnnotation = useCallback(async (
    annotation: AnnotationData,
    apiEndpoint: string = '/api/annotations'
  ): Promise<string> => {
    return addAction({
      type: 'annotation',
      url: apiEndpoint,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: annotation,
      metadata: {
        fileId: annotation.fileId,
        preview: annotation.content.substring(0, 50),
      },
    });
  }, [addAction]);

  const queueReply = useCallback(async (
    annotationId: string,
    content: string,
    apiEndpoint: string = '/api/annotations/replies'
  ): Promise<string> => {
    return addAction({
      type: 'reply',
      url: apiEndpoint,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { annotationId, content },
      metadata: {
        annotationId,
        preview: content.substring(0, 50),
      },
    });
  }, [addAction]);

  const queueUpdate = useCallback(async (
    annotationId: string,
    updates: Partial<AnnotationData>,
    apiEndpoint: string = `/api/annotations/${annotationId}`
  ): Promise<string> => {
    return addAction({
      type: 'update',
      url: apiEndpoint,
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: updates,
      metadata: {
        annotationId,
      },
    });
  }, [addAction]);

  return {
    ...rest,
    queueAnnotation,
    queueReply,
    queueUpdate,
  };
}

// Hook for queuing file uploads
export function useOfflineFileUpload() {
  const { addAction, ...rest } = useOfflineQueue();

  const queueFileUpload = useCallback(async (
    file: File,
    projectId: string,
    apiEndpoint: string = '/api/files/upload'
  ): Promise<string> => {
    // Convert file to base64 for storage
    const base64 = await fileToBase64(file);

    return addAction({
      type: 'file',
      url: apiEndpoint,
      method: 'POST',
      headers: {},
      body: {
        name: file.name,
        type: file.type,
        size: file.size,
        data: base64,
        projectId,
      },
      metadata: {
        fileName: file.name,
        fileSize: file.size,
        projectId,
      },
    });
  }, [addAction]);

  return {
    ...rest,
    queueFileUpload,
  };
}

// Utility function to convert file to base64
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
}
