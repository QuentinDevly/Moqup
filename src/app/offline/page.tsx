'use client';

import { useEffect, useState } from 'react';

export default function OfflinePage() {
  const [isOnline, setIsOnline] = useState(false);
  const [queueCount, setQueueCount] = useState(0);

  useEffect(() => {
    setIsOnline(navigator.onLine);

    const handleOnline = () => {
      setIsOnline(true);
      // Redirect to dashboard when back online
      window.location.href = '/dashboard';
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Get queue count from service worker
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'GET_QUEUE_COUNT' });

      const handleMessage = (event: MessageEvent) => {
        if (event.data.type === 'QUEUE_COUNT') {
          setQueueCount(event.data.count);
        }
      };

      navigator.serviceWorker.addEventListener('message', handleMessage);

      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
        navigator.serviceWorker.removeEventListener('message', handleMessage);
      };
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center">
        {/* Offline icon */}
        <div className="mb-8">
          <div className="w-24 h-24 mx-auto bg-neutral-900 rounded-full flex items-center justify-center">
            <svg
              className="w-12 h-12 text-neutral-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a5 5 0 01-.354-7.072m0 0L7.05 8.464m-.172.171L3 3"
              />
            </svg>
          </div>
        </div>

        {/* Title */}
        <h1 className="text-2xl font-semibold text-white mb-2">
          Mode hors ligne
        </h1>

        {/* Description */}
        <p className="text-neutral-400 mb-8">
          Vous etes actuellement hors ligne. Certaines fonctionnalites peuvent etre limitees.
        </p>

        {/* Queue status */}
        {queueCount > 0 && (
          <div className="bg-neutral-900 rounded-xl p-4 mb-8">
            <div className="flex items-center justify-center gap-2 text-violet-400">
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              <span className="text-sm font-medium">
                {queueCount} action{queueCount > 1 ? 's' : ''} en attente de synchronisation
              </span>
            </div>
            <p className="text-xs text-neutral-500 mt-2">
              Vos modifications seront synchronisees automatiquement lorsque vous serez de nouveau en ligne.
            </p>
          </div>
        )}

        {/* Available actions */}
        <div className="space-y-3">
          <button
            onClick={() => window.location.reload()}
            className="w-full py-3 px-4 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-medium transition-colors"
          >
            Reessayer
          </button>

          <button
            onClick={() => window.history.back()}
            className="w-full py-3 px-4 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg font-medium transition-colors"
          >
            Retour
          </button>
        </div>

        {/* Tips */}
        <div className="mt-8 pt-8 border-t border-neutral-800">
          <p className="text-xs text-neutral-500">
            Conseil : Les pages que vous avez visitees recemment sont disponibles hors ligne.
          </p>
        </div>

        {/* Online indicator */}
        {isOnline && (
          <div className="mt-4 flex items-center justify-center gap-2 text-green-400">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <span className="text-sm">Connexion retablie ! Redirection...</span>
          </div>
        )}
      </div>
    </div>
  );
}
