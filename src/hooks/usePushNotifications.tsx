'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  requestNotificationPermission,
  subscribeToPush,
  unsubscribeFromPush,
  getPushSubscription,
  PushSubscriptionData,
} from '@/lib/pwa';

export type NotificationPermission = 'default' | 'granted' | 'denied';

export interface NotificationSettings {
  enabled: boolean;
  newAnnotations: boolean;
  replies: boolean;
  fileUploads: boolean;
  projectUpdates: boolean;
  mentions: boolean;
}

const DEFAULT_SETTINGS: NotificationSettings = {
  enabled: false,
  newAnnotations: true,
  replies: true,
  fileUploads: true,
  projectUpdates: true,
  mentions: true,
};

const STORAGE_KEY = 'moqup-notification-settings';

interface UsePushNotificationsReturn {
  permission: NotificationPermission;
  isSubscribed: boolean;
  isLoading: boolean;
  settings: NotificationSettings;
  requestPermission: () => Promise<NotificationPermission>;
  subscribe: () => Promise<boolean>;
  unsubscribe: () => Promise<boolean>;
  updateSettings: (settings: Partial<NotificationSettings>) => void;
  showLocalNotification: (title: string, options?: NotificationOptions) => void;
}

export function usePushNotifications(
  vapidPublicKey?: string
): UsePushNotificationsReturn {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_SETTINGS);

  // Initialize
  useEffect(() => {
    const init = async () => {
      // Check permission
      if ('Notification' in window) {
        setPermission(Notification.permission);
      }

      // Check subscription
      const subscription = await getPushSubscription();
      setIsSubscribed(!!subscription);

      // Load settings from localStorage
      const savedSettings = localStorage.getItem(STORAGE_KEY);
      if (savedSettings) {
        try {
          setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(savedSettings) });
        } catch {
          // Invalid JSON, use defaults
        }
      }

      setIsLoading(false);
    };

    init();
  }, []);

  // Request notification permission
  const requestPermission = useCallback(async (): Promise<NotificationPermission> => {
    const result = await requestNotificationPermission();
    setPermission(result);
    return result;
  }, []);

  // Subscribe to push notifications
  const subscribe = useCallback(async (): Promise<boolean> => {
    if (!vapidPublicKey) {
      console.error('[PushNotifications] VAPID public key not provided');
      return false;
    }

    setIsLoading(true);

    // First request permission if needed
    if (permission !== 'granted') {
      const newPermission = await requestPermission();
      if (newPermission !== 'granted') {
        setIsLoading(false);
        return false;
      }
    }

    // Subscribe to push
    const subscription = await subscribeToPush(vapidPublicKey);

    if (subscription) {
      // Send subscription to server
      try {
        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(subscription),
        });

        setIsSubscribed(true);
        updateSettings({ enabled: true });
        setIsLoading(false);
        return true;
      } catch (error) {
        console.error('[PushNotifications] Failed to save subscription:', error);
      }
    }

    setIsLoading(false);
    return false;
  }, [vapidPublicKey, permission, requestPermission]);

  // Unsubscribe from push notifications
  const unsubscribe = useCallback(async (): Promise<boolean> => {
    setIsLoading(true);

    const success = await unsubscribeFromPush();

    if (success) {
      // Notify server
      try {
        await fetch('/api/push/unsubscribe', {
          method: 'POST',
        });
      } catch (error) {
        console.error('[PushNotifications] Failed to notify server:', error);
      }

      setIsSubscribed(false);
      updateSettings({ enabled: false });
    }

    setIsLoading(false);
    return success;
  }, []);

  // Update notification settings
  const updateSettings = useCallback((newSettings: Partial<NotificationSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

      // Sync with server
      fetch('/api/push/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      }).catch((error) => {
        console.error('[PushNotifications] Failed to sync settings:', error);
      });

      return updated;
    });
  }, []);

  // Show local notification (doesn't require push subscription)
  const showLocalNotification = useCallback((
    title: string,
    options?: NotificationOptions
  ) => {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      return;
    }

    new Notification(title, {
      icon: '/icons/icon-192x192.png',
      badge: '/icons/badge-72x72.png',
      ...options,
    });
  }, []);

  return {
    permission,
    isSubscribed,
    isLoading,
    settings,
    requestPermission,
    subscribe,
    unsubscribe,
    updateSettings,
    showLocalNotification,
  };
}

// Component for notification settings UI
export function NotificationSettingsUI({
  className = '',
  vapidPublicKey,
}: {
  className?: string;
  vapidPublicKey?: string;
}) {
  const {
    permission,
    isSubscribed,
    isLoading,
    settings,
    subscribe,
    unsubscribe,
    updateSettings,
  } = usePushNotifications(vapidPublicKey);

  const handleToggle = async () => {
    if (isSubscribed) {
      await unsubscribe();
    } else {
      await subscribe();
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Main toggle */}
      <div className="flex items-center justify-between p-4 bg-neutral-800 rounded-lg">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            isSubscribed ? 'bg-violet-500/20' : 'bg-neutral-700'
          }`}>
            <svg
              className={`w-5 h-5 ${isSubscribed ? 'text-violet-400' : 'text-neutral-400'}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
              />
            </svg>
          </div>
          <div>
            <h3 className="text-white font-medium">Notifications push</h3>
            <p className="text-sm text-neutral-400">
              {permission === 'denied'
                ? 'Bloquees par le navigateur'
                : isSubscribed
                ? 'Activees'
                : 'Desactivees'}
            </p>
          </div>
        </div>
        <button
          onClick={handleToggle}
          disabled={isLoading || permission === 'denied'}
          className={`relative w-12 h-6 rounded-full transition-colors ${
            isSubscribed ? 'bg-violet-600' : 'bg-neutral-600'
          } ${isLoading || permission === 'denied' ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          <div
            className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
              isSubscribed ? 'translate-x-6' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {permission === 'denied' && (
        <p className="text-sm text-amber-400 px-4">
          Les notifications sont bloquees. Modifiez les parametres de votre navigateur pour les autoriser.
        </p>
      )}

      {/* Notification types */}
      {isSubscribed && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-neutral-400 px-4">Types de notifications</h4>

          <NotificationToggle
            label="Nouvelles annotations"
            description="Quand quelqu'un ajoute une annotation"
            enabled={settings.newAnnotations}
            onChange={(enabled) => updateSettings({ newAnnotations: enabled })}
          />

          <NotificationToggle
            label="Reponses"
            description="Quand quelqu'un repond a une annotation"
            enabled={settings.replies}
            onChange={(enabled) => updateSettings({ replies: enabled })}
          />

          <NotificationToggle
            label="Fichiers uploades"
            description="Quand un nouveau fichier est ajoute"
            enabled={settings.fileUploads}
            onChange={(enabled) => updateSettings({ fileUploads: enabled })}
          />

          <NotificationToggle
            label="Mises a jour projet"
            description="Statut et changements du projet"
            enabled={settings.projectUpdates}
            onChange={(enabled) => updateSettings({ projectUpdates: enabled })}
          />

          <NotificationToggle
            label="Mentions"
            description="Quand quelqu'un vous mentionne"
            enabled={settings.mentions}
            onChange={(enabled) => updateSettings({ mentions: enabled })}
          />
        </div>
      )}
    </div>
  );
}

function NotificationToggle({
  label,
  description,
  enabled,
  onChange,
}: {
  label: string;
  description: string;
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between p-3 hover:bg-neutral-800/50 rounded-lg transition-colors">
      <div>
        <p className="text-sm text-white">{label}</p>
        <p className="text-xs text-neutral-500">{description}</p>
      </div>
      <button
        onClick={() => onChange(!enabled)}
        className={`relative w-10 h-5 rounded-full transition-colors ${
          enabled ? 'bg-violet-600' : 'bg-neutral-600'
        }`}
      >
        <div
          className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${
            enabled ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}
