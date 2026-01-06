"use client";

import { useState, useEffect, useRef } from "react";
import { useDND, useDNDStatus } from "@/hooks/useDND";
import { getDNDStatusMessage, isInDNDHours, isWeekend } from "@/lib/notifications-smart";

// =============================================================================
// TYPES
// =============================================================================

interface DNDToggleProps {
  showLabel?: boolean;
  compact?: boolean;
  onStatusChange?: (isActive: boolean) => void;
}

// =============================================================================
// MAIN TOGGLE COMPONENT
// =============================================================================

export default function DNDToggle({
  showLabel = true,
  compact = false,
  onStatusChange,
}: DNDToggleProps) {
  const {
    settings,
    isActive,
    loading,
    enableManualDND,
    disableManualDND,
    toggleManualDND,
  } = useDND();

  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Notify parent of status change
  useEffect(() => {
    onStatusChange?.(isActive);
  }, [isActive, onStatusChange]);

  const handleQuickToggle = async () => {
    await toggleManualDND();
  };

  const handleTimedDND = async (hours: number) => {
    const until = new Date();
    until.setHours(until.getHours() + hours);
    await enableManualDND(until);
    setShowMenu(false);
  };

  const handleUntilTomorrow = async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(8, 0, 0, 0);
    await enableManualDND(tomorrow);
    setShowMenu(false);
  };

  const handleDisable = async () => {
    await disableManualDND();
    setShowMenu(false);
  };

  if (loading) {
    return (
      <div className={`flex items-center gap-2 ${compact ? "" : "p-2"}`}>
        <div className="w-4 h-4 border-2 border-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setShowMenu(!showMenu)}
        className={`flex items-center gap-2 transition-colors ${
          compact
            ? "p-2 rounded-lg hover:bg-bg-subtle"
            : "px-3 py-2 rounded-xl border border-border hover:border-border-light"
        } ${
          isActive
            ? "text-orange"
            : "text-text-muted hover:text-text"
        }`}
        title={isActive ? "Ne pas deranger active" : "Ne pas deranger"}
      >
        {isActive ? (
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2 2l14 14" strokeLinecap="round" />
            <path d="M13 6.5a4.5 4.5 0 00-8.5 2c0 3.5-1 4.5-1 4.5h9" strokeLinecap="round" />
            <path d="M10.5 14a2 2 0 01-3 0" strokeLinecap="round" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M14 6.5a5 5 0 00-10 0c0 4-2 5.5-2 5.5h14s-2-1.5-2-5.5z" />
            <path d="M10.5 14a2 2 0 01-3 0" strokeLinecap="round" />
          </svg>
        )}

        {showLabel && !compact && (
          <span className="text-sm font-medium">
            {isActive ? "DND" : "Notifications"}
          </span>
        )}

        {isActive && (
          <span className="w-2 h-2 rounded-full bg-orange animate-pulse" />
        )}
      </button>

      {/* Dropdown menu */}
      {showMenu && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-bg-card border border-border rounded-xl shadow-lg z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          {/* Header */}
          <div className="px-4 py-3 border-b border-border">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-text">Ne pas deranger</h3>
              <button
                onClick={handleQuickToggle}
                className={`relative w-11 h-6 rounded-full transition-colors ${
                  isActive ? "bg-orange" : "bg-border"
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                    isActive ? "left-5" : "left-0.5"
                  }`}
                />
              </button>
            </div>
            <p className="text-xs text-text-muted mt-1">
              {settings && getDNDStatusMessage(settings)}
            </p>
          </div>

          {/* Quick options */}
          {!isActive ? (
            <div className="py-2">
              <button
                onClick={() => handleTimedDND(1)}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-text-secondary hover:text-text hover:bg-bg-subtle transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="7" cy="7" r="5.5" />
                  <path d="M7 4v3l2 1" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Pendant 1 heure
              </button>
              <button
                onClick={() => handleTimedDND(2)}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-text-secondary hover:text-text hover:bg-bg-subtle transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="7" cy="7" r="5.5" />
                  <path d="M7 4v3l2 1" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Pendant 2 heures
              </button>
              <button
                onClick={handleUntilTomorrow}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-text-secondary hover:text-text hover:bg-bg-subtle transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="7" cy="7" r="5.5" />
                  <path d="M4.5 7l2 2 3-3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Jusqu'a demain matin
              </button>
              <button
                onClick={handleQuickToggle}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-text-secondary hover:text-text hover:bg-bg-subtle transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M2 2l10 10" strokeLinecap="round" />
                  <path d="M10.5 5.5a3.5 3.5 0 00-7 0c0 2.5-1 3.5-1 3.5h6" strokeLinecap="round" />
                </svg>
                Activer indefiniment
              </button>
            </div>
          ) : (
            <div className="py-2">
              <button
                onClick={handleDisable}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-success hover:bg-success/10 transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M11 5a4 4 0 00-8 0c0 3-1.5 4-1.5 4h11s-1.5-1-1.5-4z" />
                  <path d="M8.5 11a1.5 1.5 0 01-3 0" strokeLinecap="round" />
                </svg>
                Reactiver les notifications
              </button>
            </div>
          )}

          {/* Auto settings info */}
          {settings?.auto_enabled && (
            <div className="px-4 py-3 bg-bg-subtle border-t border-border">
              <div className="flex items-center gap-2 text-xs text-text-muted">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="6" cy="6" r="4.5" />
                  <path d="M6 3v3l1.5.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>
                  Auto: {settings.auto_start_hour}h-{settings.auto_end_hour}h
                  {settings.auto_weekends && " + week-ends"}
                </span>
              </div>
            </div>
          )}

          {/* Link to settings */}
          <div className="px-4 py-2 border-t border-border">
            <a
              href="/settings/notifications"
              className="flex items-center gap-2 text-xs text-orange hover:text-orange-light transition-colors"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="6" cy="6" r="2" />
                <path d="M6 1v1.5M6 9.5V11M1 6h1.5M9.5 6H11M2.4 2.4l1 1M8.6 8.6l1 1M2.4 9.6l1-1M8.6 3.4l1-1" />
              </svg>
              Configurer les horaires automatiques
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// COMPACT STATUS INDICATOR
// =============================================================================

interface DNDStatusProps {
  className?: string;
}

export function DNDStatus({ className = "" }: DNDStatusProps) {
  const { isActive, loading } = useDNDStatus();

  if (loading || !isActive) {
    return null;
  }

  return (
    <div
      className={`flex items-center gap-1.5 text-xs text-orange ${className}`}
      title="Ne pas deranger active"
    >
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M1.5 1.5l9 9" strokeLinecap="round" />
        <path d="M9 4.5a3.5 3.5 0 00-6.5 1.5c0 2.5-1 3-1 3h6" strokeLinecap="round" />
        <path d="M7.5 10a1.5 1.5 0 01-3 0" strokeLinecap="round" />
      </svg>
      <span>DND</span>
    </div>
  );
}

// =============================================================================
// DND SETTINGS PANEL (for settings page)
// =============================================================================

interface DNDSettingsPanelProps {
  className?: string;
}

export function DNDSettingsPanel({ className = "" }: DNDSettingsPanelProps) {
  const {
    settings,
    isActive,
    loading,
    error,
    enableAutoDND,
    disableAutoDND,
    updateSettings,
  } = useDND();

  const [autoStartHour, setAutoStartHour] = useState(22);
  const [autoEndHour, setAutoEndHour] = useState(8);
  const [autoWeekends, setAutoWeekends] = useState(true);
  const [allowUrgents, setAllowUrgents] = useState(true);
  const [showStatus, setShowStatus] = useState(true);

  // Sync local state with settings
  useEffect(() => {
    if (settings) {
      setAutoStartHour(settings.auto_start_hour);
      setAutoEndHour(settings.auto_end_hour);
      setAutoWeekends(settings.auto_weekends);
      setAllowUrgents(settings.allow_urgents);
      setShowStatus(settings.show_status_to_team);
    }
  }, [settings]);

  const handleAutoToggle = async () => {
    if (settings?.auto_enabled) {
      await disableAutoDND();
    } else {
      await enableAutoDND(autoStartHour, autoEndHour, autoWeekends);
    }
  };

  const handleSaveAutoSettings = async () => {
    if (settings?.auto_enabled) {
      await enableAutoDND(autoStartHour, autoEndHour, autoWeekends);
    }
    await updateSettings({
      allow_urgents: allowUrgents,
      show_status_to_team: showStatus,
    });
  };

  if (loading) {
    return (
      <div className={`card p-6 ${className}`}>
        <div className="flex items-center justify-center py-8">
          <div className="w-6 h-6 border-2 border-orange border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className={`card p-5 sm:p-8 ${className}`}>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-title mb-1">Ne pas deranger</h2>
          <p className="text-caption text-text-secondary">
            Pause les notifications pendant certaines heures
          </p>
        </div>

        {isActive && (
          <span className="px-3 py-1 bg-orange-muted text-orange text-xs font-medium rounded-full">
            Actif
          </span>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-error/10 border border-error/20 rounded-lg text-sm text-error">
          {error}
        </div>
      )}

      <div className="space-y-6">
        {/* Auto DND toggle */}
        <div className="flex items-center justify-between p-4 bg-bg-elevated rounded-xl border border-border">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-orange-muted flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="var(--orange)" strokeWidth="1.5">
                <circle cx="10" cy="10" r="7" />
                <path d="M10 5v5l3 1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <div className="font-medium">Mode automatique</div>
              <div className="text-sm text-text-muted">Activer selon un horaire</div>
            </div>
          </div>
          <button
            onClick={handleAutoToggle}
            className={`relative w-12 h-7 rounded-full transition-colors ${
              settings?.auto_enabled ? "bg-orange" : "bg-border"
            }`}
          >
            <span
              className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                settings?.auto_enabled ? "left-6" : "left-1"
              }`}
            />
          </button>
        </div>

        {/* Auto settings */}
        {settings?.auto_enabled && (
          <div className="p-4 bg-bg-elevated rounded-xl border border-border space-y-4">
            {/* Hours */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-text-muted block mb-2">
                  Debut (heure)
                </label>
                <select
                  value={autoStartHour}
                  onChange={(e) => setAutoStartHour(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-orange"
                >
                  {Array.from({ length: 24 }, (_, i) => (
                    <option key={i} value={i}>
                      {i.toString().padStart(2, "0")}:00
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm text-text-muted block mb-2">
                  Fin (heure)
                </label>
                <select
                  value={autoEndHour}
                  onChange={(e) => setAutoEndHour(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-orange"
                >
                  {Array.from({ length: 24 }, (_, i) => (
                    <option key={i} value={i}>
                      {i.toString().padStart(2, "0")}:00
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Weekends */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-text">Inclure les week-ends</span>
              <button
                onClick={() => setAutoWeekends(!autoWeekends)}
                className={`relative w-10 h-6 rounded-full transition-colors ${
                  autoWeekends ? "bg-orange" : "bg-border"
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                    autoWeekends ? "left-4" : "left-0.5"
                  }`}
                />
              </button>
            </div>

            {/* Preview */}
            <div className="p-3 bg-bg-subtle rounded-lg">
              <p className="text-xs text-text-muted">
                DND actif de {autoStartHour.toString().padStart(2, "0")}:00 a{" "}
                {autoEndHour.toString().padStart(2, "0")}:00
                {autoWeekends ? " et tous les week-ends" : ""}
              </p>
            </div>
          </div>
        )}

        {/* Other settings */}
        <div className="space-y-4">
          {/* Allow urgents */}
          <div className="flex items-center justify-between p-4 bg-bg-elevated rounded-xl border border-border">
            <div>
              <div className="font-medium text-sm">Autoriser les urgences</div>
              <div className="text-xs text-text-muted">
                Recevoir les mentions et notifications haute priorite
              </div>
            </div>
            <button
              onClick={() => setAllowUrgents(!allowUrgents)}
              className={`relative w-10 h-6 rounded-full transition-colors ${
                allowUrgents ? "bg-orange" : "bg-border"
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                  allowUrgents ? "left-4" : "left-0.5"
                }`}
              />
            </button>
          </div>

          {/* Show status to team */}
          <div className="flex items-center justify-between p-4 bg-bg-elevated rounded-xl border border-border">
            <div>
              <div className="font-medium text-sm">Afficher le statut a l&apos;equipe</div>
              <div className="text-xs text-text-muted">
                Les membres de l&apos;equipe verront que tu es en mode DND
              </div>
            </div>
            <button
              onClick={() => setShowStatus(!showStatus)}
              className={`relative w-10 h-6 rounded-full transition-colors ${
                showStatus ? "bg-orange" : "bg-border"
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                  showStatus ? "left-4" : "left-0.5"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Save button */}
        <button
          onClick={handleSaveAutoSettings}
          className="btn btn-primary w-full"
        >
          Enregistrer les preferences
        </button>
      </div>
    </div>
  );
}
