"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useId,
  ReactNode,
} from "react";

/**
 * LiveRegion Component - WCAG 2.1 AA Compliant
 *
 * Provides ARIA live regions for announcing dynamic content changes
 * to screen reader users. Supports different politeness levels
 * and announcement types.
 *
 * @see https://www.w3.org/WAI/WCAG21/Understanding/status-messages.html
 * @see https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/ARIA_Live_Regions
 */

type LivePoliteness = "polite" | "assertive" | "off";
type LiveAtomic = boolean;

interface Announcement {
  id: string;
  message: string;
  politeness: LivePoliteness;
  timestamp: number;
}

interface LiveRegionContextType {
  announce: (message: string, politeness?: LivePoliteness) => void;
  announcePolite: (message: string) => void;
  announceAssertive: (message: string) => void;
  clearAnnouncements: () => void;
}

const LiveRegionContext = createContext<LiveRegionContextType | null>(null);

/**
 * Provider component that manages live region announcements globally
 */
interface LiveRegionProviderProps {
  children: ReactNode;
  clearDelay?: number; // Time in ms before clearing announcements
}

export function LiveRegionProvider({
  children,
  clearDelay = 5000,
}: LiveRegionProviderProps) {
  const [politeAnnouncement, setPoliteAnnouncement] = useState("");
  const [assertiveAnnouncement, setAssertiveAnnouncement] = useState("");
  const id = useId();

  const announce = useCallback(
    (message: string, politeness: LivePoliteness = "polite") => {
      if (politeness === "assertive") {
        setAssertiveAnnouncement(message);
      } else if (politeness === "polite") {
        setPoliteAnnouncement(message);
      }
    },
    []
  );

  const announcePolite = useCallback(
    (message: string) => announce(message, "polite"),
    [announce]
  );

  const announceAssertive = useCallback(
    (message: string) => announce(message, "assertive"),
    [announce]
  );

  const clearAnnouncements = useCallback(() => {
    setPoliteAnnouncement("");
    setAssertiveAnnouncement("");
  }, []);

  // Auto-clear announcements after delay
  useEffect(() => {
    if (politeAnnouncement || assertiveAnnouncement) {
      const timer = setTimeout(() => {
        clearAnnouncements();
      }, clearDelay);
      return () => clearTimeout(timer);
    }
  }, [politeAnnouncement, assertiveAnnouncement, clearDelay, clearAnnouncements]);

  return (
    <LiveRegionContext.Provider
      value={{
        announce,
        announcePolite,
        announceAssertive,
        clearAnnouncements,
      }}
    >
      {children}

      {/* Polite live region - waits for user pause */}
      <div
        id={`${id}-live-polite`}
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {politeAnnouncement}
      </div>

      {/* Assertive live region - interrupts user */}
      <div
        id={`${id}-live-assertive`}
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
      >
        {assertiveAnnouncement}
      </div>
    </LiveRegionContext.Provider>
  );
}

/**
 * Hook to access live region announcements
 */
export function useLiveRegion() {
  const context = useContext(LiveRegionContext);

  if (!context) {
    // Return no-op functions if not within provider
    return {
      announce: () => {},
      announcePolite: () => {},
      announceAssertive: () => {},
      clearAnnouncements: () => {},
    };
  }

  return context;
}

/**
 * Standalone LiveRegion component for specific content areas
 */
interface LiveRegionProps {
  children: ReactNode;
  "aria-live"?: LivePoliteness;
  "aria-atomic"?: LiveAtomic;
  "aria-relevant"?: "additions" | "removals" | "text" | "all" | "additions text";
  role?: "status" | "alert" | "log" | "timer" | "marquee";
  className?: string;
  visuallyHidden?: boolean;
}

export default function LiveRegion({
  children,
  "aria-live": ariaLive = "polite",
  "aria-atomic": ariaAtomic = true,
  "aria-relevant": ariaRelevant = "additions text",
  role = "status",
  className = "",
  visuallyHidden = true,
}: LiveRegionProps) {
  return (
    <div
      role={role}
      aria-live={ariaLive}
      aria-atomic={ariaAtomic}
      aria-relevant={ariaRelevant}
      className={visuallyHidden ? "sr-only" : className}
    >
      {children}
    </div>
  );
}

/**
 * Alert component - immediately announces important messages
 */
interface AlertProps {
  children: ReactNode;
  type?: "error" | "warning" | "success" | "info";
  className?: string;
  visuallyHidden?: boolean;
}

export function Alert({
  children,
  type = "info",
  className = "",
  visuallyHidden = false,
}: AlertProps) {
  const typeLabels = {
    error: "Erreur: ",
    warning: "Attention: ",
    success: "Succes: ",
    info: "",
  };

  const typeStyles = {
    error: "bg-error/15 text-error border-error/30",
    warning: "bg-warning/15 text-warning border-warning/30",
    success: "bg-success/15 text-success border-success/30",
    info: "bg-orange-subtle text-orange border-orange/30",
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      className={
        visuallyHidden
          ? "sr-only"
          : `p-4 rounded-lg border ${typeStyles[type]} ${className}`
      }
    >
      {type !== "info" && (
        <span className="sr-only">{typeLabels[type]}</span>
      )}
      {children}
    </div>
  );
}

/**
 * Status component - politely announces status updates
 */
interface StatusProps {
  children: ReactNode;
  className?: string;
  visuallyHidden?: boolean;
}

export function Status({
  children,
  className = "",
  visuallyHidden = true,
}: StatusProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={visuallyHidden ? "sr-only" : className}
    >
      {children}
    </div>
  );
}

/**
 * Log component - for dynamic lists like chat messages
 */
interface LogProps {
  children: ReactNode;
  className?: string;
}

export function Log({ children, className = "" }: LogProps) {
  return (
    <div
      role="log"
      aria-live="polite"
      aria-atomic="false"
      aria-relevant="additions"
      className={className}
    >
      {children}
    </div>
  );
}

/**
 * Timer component - for countdowns and timers
 */
interface TimerProps {
  children: ReactNode;
  label?: string;
  className?: string;
}

export function Timer({ children, label, className = "" }: TimerProps) {
  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={label}
      className={className}
    >
      {children}
    </div>
  );
}

/**
 * Progress announcer - announces progress at intervals
 */
interface ProgressAnnouncerProps {
  progress: number;
  label?: string;
  announceInterval?: number; // Announce every X percent
}

export function ProgressAnnouncer({
  progress,
  label = "Progression",
  announceInterval = 25,
}: ProgressAnnouncerProps) {
  const { announcePolite } = useLiveRegion();
  const [lastAnnounced, setLastAnnounced] = useState(0);

  useEffect(() => {
    const roundedProgress = Math.floor(progress / announceInterval) * announceInterval;

    if (roundedProgress > lastAnnounced && roundedProgress <= 100) {
      announcePolite(`${label}: ${roundedProgress} pour cent`);
      setLastAnnounced(roundedProgress);
    }

    // Special announcement for completion
    if (progress >= 100 && lastAnnounced < 100) {
      announcePolite(`${label}: termine`);
      setLastAnnounced(100);
    }
  }, [progress, label, announceInterval, lastAnnounced, announcePolite]);

  return null;
}
