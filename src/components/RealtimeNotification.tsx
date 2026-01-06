"use client";

import { useState, useEffect, useCallback, createContext, useContext, useRef } from "react";

// Sound configuration
interface SoundConfig {
  enabled: boolean;
  volume: number; // 0-1
}

interface Notification {
  id: string;
  type: "annotation" | "reply" | "status" | "user_joined" | "user_left";
  title: string;
  message: string;
  authorName?: string;
  authorColor?: string;
  timestamp: Date;
  onClick?: () => void;
}

interface NotificationContextValue {
  notifications: Notification[];
  addNotification: (notification: Omit<Notification, "id" | "timestamp">) => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
  soundConfig: SoundConfig;
  setSoundConfig: (config: SoundConfig) => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotifications must be used within NotificationProvider");
  }
  return context;
}

interface NotificationProviderProps {
  children: React.ReactNode;
  maxNotifications?: number;
  autoDismissDelay?: number; // ms
  brandColor?: string;
}

export function NotificationProvider({
  children,
  maxNotifications = 5,
  autoDismissDelay = 5000,
  brandColor = "#ff6600",
}: NotificationProviderProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [soundConfig, setSoundConfig] = useState<SoundConfig>({
    enabled: false,
    volume: 0.5,
  });
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio
  useEffect(() => {
    // Create a simple notification sound using Web Audio API
    try {
      audioRef.current = new Audio(
        "data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU..."
      );
      audioRef.current.volume = soundConfig.volume;
    } catch {
      // Audio not supported
    }
  }, []);

  // Update audio volume when config changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = soundConfig.volume;
    }
  }, [soundConfig.volume]);

  // Play notification sound
  const playSound = useCallback(() => {
    if (soundConfig.enabled && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {
        // Ignore audio play errors (user interaction required)
      });
    }
  }, [soundConfig.enabled]);

  // Add notification
  const addNotification = useCallback(
    (notification: Omit<Notification, "id" | "timestamp">) => {
      const newNotification: Notification = {
        ...notification,
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date(),
      };

      setNotifications((prev) => {
        const updated = [newNotification, ...prev];
        // Limit notifications
        return updated.slice(0, maxNotifications);
      });

      // Play sound
      playSound();

      // Auto-dismiss
      setTimeout(() => {
        removeNotification(newNotification.id);
      }, autoDismissDelay);
    },
    [maxNotifications, autoDismissDelay, playSound]
  );

  // Remove notification
  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Clear all notifications
  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        addNotification,
        removeNotification,
        clearAll,
        soundConfig,
        setSoundConfig,
      }}
    >
      {children}
      <NotificationStack brandColor={brandColor} />
    </NotificationContext.Provider>
  );
}

// Notification stack component
interface NotificationStackProps {
  brandColor?: string;
}

function NotificationStack({ brandColor = "#ff6600" }: NotificationStackProps) {
  const { notifications, removeNotification } = useNotifications();

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {notifications.map((notification, index) => (
        <NotificationToast
          key={notification.id}
          notification={notification}
          onDismiss={() => removeNotification(notification.id)}
          brandColor={brandColor}
          style={{
            transform: `translateY(${index * -4}px)`,
            zIndex: notifications.length - index,
          }}
        />
      ))}
    </div>
  );
}

// Individual notification toast
interface NotificationToastProps {
  notification: Notification;
  onDismiss: () => void;
  brandColor?: string;
  style?: React.CSSProperties;
}

function NotificationToast({
  notification,
  onDismiss,
  brandColor = "#ff6600",
  style,
}: NotificationToastProps) {
  const [isExiting, setIsExiting] = useState(false);

  const handleDismiss = () => {
    setIsExiting(true);
    setTimeout(onDismiss, 200);
  };

  const getIcon = () => {
    switch (notification.type) {
      case "annotation":
        return (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="8" cy="8" r="2" fill="currentColor" />
          </svg>
        );
      case "reply":
        return (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M13 5.5a3.5 3.5 0 0 0-3.5-3.5h-3A3.5 3.5 0 0 0 3 5.5v1A3.5 3.5 0 0 0 6.5 10h1l3 3v-3h.5a2.5 2.5 0 0 0 2.5-2.5v-2z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        );
      case "status":
        return (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M3 8l3 3 7-7"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        );
      case "user_joined":
        return (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="5" r="3" stroke="currentColor" strokeWidth="1.5" />
            <path
              d="M13 14c0-2.5-2.2-4.5-5-4.5S3 11.5 3 14"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        );
      case "user_left":
        return (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="5" r="3" stroke="currentColor" strokeWidth="1.5" />
            <path
              d="M13 14c0-2.5-2.2-4.5-5-4.5S3 11.5 3 14"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M11 11l3 3M14 11l-3 3"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className={`bg-bg-elevated border border-border rounded-xl shadow-xl overflow-hidden transition-all duration-200 ${
        isExiting ? "opacity-0 translate-x-4" : "opacity-100 translate-x-0"
      }`}
      style={style}
      onClick={notification.onClick}
    >
      <div className="p-4 flex items-start gap-3">
        {/* Icon or author avatar */}
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
          style={{
            backgroundColor: notification.authorColor
              ? `${notification.authorColor}20`
              : `${brandColor}20`,
            color: notification.authorColor || brandColor,
          }}
        >
          {notification.authorName ? (
            <span className="font-medium text-sm">
              {notification.authorName.charAt(0).toUpperCase()}
            </span>
          ) : (
            getIcon()
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="font-medium text-text text-sm">{notification.title}</p>
          <p className="text-text-muted text-sm line-clamp-2 mt-0.5">
            {notification.message}
          </p>
        </div>

        {/* Dismiss button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleDismiss();
          }}
          className="text-text-muted hover:text-text transition-colors shrink-0"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M4 4l8 8M12 4l-8 8"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      {/* Progress bar */}
      <div className="h-0.5 bg-border">
        <div
          className="h-full animate-shrink"
          style={{
            backgroundColor: brandColor,
            animationDuration: "5s",
          }}
        />
      </div>
    </div>
  );
}

// Export types for use in other components
export type { Notification, SoundConfig };
