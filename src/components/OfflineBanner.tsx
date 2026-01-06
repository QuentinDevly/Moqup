'use client';

import { useState, useEffect } from 'react';
import { usePWA } from './PWAProvider';
import { getQueueCount } from '@/lib/pwa';

interface OfflineBannerProps {
  position?: 'top' | 'bottom';
  className?: string;
}

export function OfflineBanner({ position = 'top', className = '' }: OfflineBannerProps) {
  const { isOnline } = usePWA();
  const [queueCount, setQueueCount] = useState(0);
  const [showReconnected, setShowReconnected] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  // Track queue count
  useEffect(() => {
    if (!isOnline) {
      const interval = setInterval(async () => {
        const count = await getQueueCount();
        setQueueCount(count);
      }, 2000);

      return () => clearInterval(interval);
    }
  }, [isOnline]);

  // Show reconnected message briefly
  useEffect(() => {
    if (!isOnline) {
      setWasOffline(true);
    } else if (wasOffline) {
      setShowReconnected(true);
      const timer = setTimeout(() => {
        setShowReconnected(false);
        setWasOffline(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isOnline, wasOffline]);

  // Don't render if online and no reconnected message
  if (isOnline && !showReconnected) {
    return null;
  }

  const positionClasses = position === 'top'
    ? 'top-0 left-0 right-0'
    : 'bottom-0 left-0 right-0 safe-area-pb';

  // Reconnected state
  if (showReconnected) {
    return (
      <div className={`fixed ${positionClasses} z-50 ${className}`}>
        <div className="bg-green-600 text-white px-4 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span className="text-sm font-medium">
              Connexion retablie
              {queueCount > 0 && ` - Synchronisation de ${queueCount} element${queueCount > 1 ? 's' : ''}...`}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Offline state
  return (
    <div className={`fixed ${positionClasses} z-50 ${className}`}>
      <div className="bg-amber-600 text-white px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a5 5 0 01-.354-7.072" />
            </svg>
            <span className="text-sm font-medium">Mode hors ligne</span>
          </div>
          {queueCount > 0 && (
            <span className="text-sm opacity-90">
              {queueCount} action{queueCount > 1 ? 's' : ''} en attente
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// Compact offline indicator (for use in headers, etc.)
export function OfflineIndicator({ className = '' }: { className?: string }) {
  const { isOnline } = usePWA();
  const [queueCount, setQueueCount] = useState(0);

  useEffect(() => {
    if (!isOnline) {
      const updateCount = async () => {
        const count = await getQueueCount();
        setQueueCount(count);
      };

      updateCount();
      const interval = setInterval(updateCount, 5000);
      return () => clearInterval(interval);
    }
  }, [isOnline]);

  if (isOnline) {
    return null;
  }

  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 text-amber-400 rounded-full text-sm ${className}`}>
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
      </span>
      <span>
        Hors ligne
        {queueCount > 0 && ` (${queueCount})`}
      </span>
    </div>
  );
}

// Full-screen offline overlay (for critical operations)
export function OfflineOverlay({
  show,
  message = "Cette action necessite une connexion internet.",
  onRetry,
}: {
  show: boolean;
  message?: string;
  onRetry?: () => void;
}) {
  const { isOnline } = usePWA();

  // Auto-hide when back online
  useEffect(() => {
    if (isOnline && onRetry) {
      onRetry();
    }
  }, [isOnline, onRetry]);

  if (!show) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-neutral-900 rounded-2xl p-8 max-w-sm w-full text-center">
        <div className="w-16 h-16 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a5 5 0 01-.354-7.072" />
          </svg>
        </div>
        <h2 className="text-xl font-semibold text-white mb-2">
          Connexion requise
        </h2>
        <p className="text-neutral-400 text-sm mb-6">
          {message}
        </p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="w-full py-3 px-4 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-medium transition-colors"
          >
            Reessayer
          </button>
        )}
      </div>
    </div>
  );
}

// Sync status component
export function SyncStatus({ className = '' }: { className?: string }) {
  const { isOnline } = usePWA();
  const [queueCount, setQueueCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const updateCount = async () => {
      const count = await getQueueCount();
      setQueueCount(count);
    };

    updateCount();

    // Listen for sync events from service worker
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'SYNC_SUCCESS') {
        updateCount();
        setIsSyncing(false);
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleMessage);
    }

    // Poll for updates when online
    if (isOnline && queueCount > 0) {
      setIsSyncing(true);
      const interval = setInterval(updateCount, 2000);
      return () => {
        clearInterval(interval);
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.removeEventListener('message', handleMessage);
        }
      };
    }

    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleMessage);
      }
    };
  }, [isOnline, queueCount]);

  if (queueCount === 0 && !isSyncing) {
    return null;
  }

  return (
    <div className={`flex items-center gap-2 text-sm ${className}`}>
      {isSyncing ? (
        <>
          <svg className="w-4 h-4 text-violet-400 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span className="text-neutral-400">Synchronisation...</span>
        </>
      ) : (
        <>
          <svg className="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-neutral-400">
            {queueCount} en attente
          </span>
        </>
      )}
    </div>
  );
}
