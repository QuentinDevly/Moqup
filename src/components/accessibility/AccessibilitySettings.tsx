"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useAccessibility } from "@/hooks/useAccessibility";
import { usePrefersReducedMotion } from "@/hooks/useReducedMotion";

/**
 * AccessibilitySettings Component - WCAG 2.1 AA Compliant
 *
 * A settings panel for users to customize their accessibility preferences.
 * All settings are persisted to localStorage.
 *
 * Features:
 * - High contrast mode toggle
 * - Reduced motion toggle
 * - Accessibility mode (larger targets, simplified UI)
 * - Font size adjustment
 * - Enhanced focus indicators
 */

interface AccessibilitySettingsProps {
  className?: string;
}

export default function AccessibilitySettings({
  className = "",
}: AccessibilitySettingsProps) {
  const {
    settings,
    toggleHighContrast,
    toggleReducedMotion,
    toggleAccessibilityMode,
    setFontSize,
    updateSettings,
    resetSettings,
    isSystemReducedMotion,
  } = useAccessibility();

  const prefersReducedMotion = usePrefersReducedMotion();

  const fontSizeOptions = [
    { value: 1, label: "Normal" },
    { value: 1.25, label: "Grand" },
    { value: 1.5, label: "Tres grand" },
    { value: 2, label: "Maximum" },
  ];

  return (
    <div className={`space-y-6 ${className}`} role="region" aria-label="Parametres d'accessibilite">
      <div>
        <h3 className="text-lg font-semibold text-text mb-4">
          Accessibilite
        </h3>
        <p className="text-sm text-text-muted mb-6">
          Personnalisez l'interface pour repondre a vos besoins d'accessibilite.
        </p>
      </div>

      {/* Accessibility Mode Toggle */}
      <SettingToggle
        label="Mode accessibilite"
        description="Active les cibles de toucher elargies (44x44px min), simplifie l'interface et ameliore les indicateurs de focus."
        checked={settings.accessibilityMode}
        onChange={toggleAccessibilityMode}
        prefersReducedMotion={prefersReducedMotion}
      />

      {/* High Contrast Mode */}
      <SettingToggle
        label="Contraste eleve"
        description="Augmente le contraste des couleurs pour une meilleure lisibilite. Ratio minimum de 7:1."
        checked={settings.highContrastMode}
        onChange={toggleHighContrast}
        prefersReducedMotion={prefersReducedMotion}
      />

      {/* Reduced Motion */}
      <SettingToggle
        label="Reduire les animations"
        description={
          isSystemReducedMotion
            ? "Active par defaut selon vos preferences systeme."
            : "Desactive les animations et transitions pour reduire les distractions."
        }
        checked={settings.reducedMotion}
        onChange={toggleReducedMotion}
        prefersReducedMotion={prefersReducedMotion}
        systemDefault={isSystemReducedMotion}
      />

      {/* Enhanced Focus Indicator */}
      <SettingToggle
        label="Indicateurs de focus ameliores"
        description="Affiche des indicateurs de focus plus visibles lors de la navigation au clavier."
        checked={settings.enhancedFocusIndicator}
        onChange={() =>
          updateSettings({ enhancedFocusIndicator: !settings.enhancedFocusIndicator })
        }
        prefersReducedMotion={prefersReducedMotion}
      />

      {/* Always Show Focus */}
      <SettingToggle
        label="Toujours afficher le focus"
        description="Affiche les indicateurs de focus meme lors de l'utilisation de la souris."
        checked={settings.alwaysShowFocus}
        onChange={() =>
          updateSettings({ alwaysShowFocus: !settings.alwaysShowFocus })
        }
        prefersReducedMotion={prefersReducedMotion}
      />

      {/* Screen Reader Optimized */}
      <SettingToggle
        label="Optimise pour lecteur d'ecran"
        description="Ajoute des descriptions supplementaires et annonce les changements de contenu."
        checked={settings.screenReaderOptimized}
        onChange={() =>
          updateSettings({ screenReaderOptimized: !settings.screenReaderOptimized })
        }
        prefersReducedMotion={prefersReducedMotion}
      />

      {/* Font Size */}
      <div className="py-4 border-t border-border">
        <div className="flex items-center justify-between mb-3">
          <div>
            <label
              id="font-size-label"
              className="text-sm font-medium text-text"
            >
              Taille du texte
            </label>
            <p className="text-xs text-text-muted mt-1">
              Ajustez la taille du texte dans l'application.
            </p>
          </div>
        </div>
        <div
          role="radiogroup"
          aria-labelledby="font-size-label"
          className="grid grid-cols-4 gap-2"
        >
          {fontSizeOptions.map((option) => (
            <button
              key={option.value}
              role="radio"
              aria-checked={settings.fontSizeMultiplier === option.value}
              onClick={() => setFontSize(option.value)}
              className={`
                px-3 py-2 rounded-lg text-sm font-medium
                transition-colors duration-200
                focus:outline-none focus-visible:ring-2 focus-visible:ring-orange focus-visible:ring-offset-2
                ${
                  settings.fontSizeMultiplier === option.value
                    ? "bg-orange text-black"
                    : "bg-bg-subtle text-text hover:bg-bg-card-hover"
                }
              `}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Minimum Target Size */}
      <div className="py-4 border-t border-border">
        <div className="flex items-center justify-between mb-3">
          <div>
            <label
              id="target-size-label"
              className="text-sm font-medium text-text"
            >
              Taille des cibles tactiles
            </label>
            <p className="text-xs text-text-muted mt-1">
              Taille minimum des boutons et liens.
            </p>
          </div>
          <span className="text-sm font-mono text-text-secondary">
            {settings.minimumTargetSize}px
          </span>
        </div>
        <input
          type="range"
          min="44"
          max="64"
          step="4"
          value={settings.minimumTargetSize}
          onChange={(e) =>
            updateSettings({ minimumTargetSize: parseInt(e.target.value, 10) })
          }
          aria-labelledby="target-size-label"
          className="w-full h-2 bg-bg-subtle rounded-lg appearance-none cursor-pointer accent-orange"
        />
        <div className="flex justify-between text-xs text-text-muted mt-1">
          <span>44px (min)</span>
          <span>64px (max)</span>
        </div>
      </div>

      {/* Reset Button */}
      <div className="pt-4 border-t border-border">
        <button
          onClick={resetSettings}
          className="w-full px-4 py-2 text-sm font-medium text-text-secondary border border-border rounded-lg hover:bg-bg-subtle transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-orange"
        >
          Reinitialiser les parametres
        </button>
      </div>

      {/* Info */}
      <div className="p-4 bg-bg-subtle rounded-lg">
        <p className="text-xs text-text-muted">
          Ces parametres sont sauvegardes localement et respectent les recommandations WCAG 2.1 niveau AA.
          Les preferences systeme comme "Reduire les animations" sont automatiquement detectees.
        </p>
      </div>
    </div>
  );
}

/**
 * Toggle component for settings
 */
interface SettingToggleProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: () => void;
  prefersReducedMotion?: boolean;
  systemDefault?: boolean;
}

function SettingToggle({
  label,
  description,
  checked,
  onChange,
  prefersReducedMotion = false,
  systemDefault,
}: SettingToggleProps) {
  return (
    <div className="flex items-start gap-4 py-4 border-t border-border first:border-t-0 first:pt-0">
      <div className="flex-1">
        <label className="text-sm font-medium text-text cursor-pointer" onClick={onChange}>
          {label}
          {systemDefault && (
            <span className="ml-2 text-xs text-orange">(par defaut systeme)</span>
          )}
        </label>
        <p className="text-xs text-text-muted mt-1">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        className={`
          relative inline-flex h-6 w-11 items-center rounded-full
          transition-colors duration-200
          focus:outline-none focus-visible:ring-2 focus-visible:ring-orange focus-visible:ring-offset-2
          ${checked ? "bg-orange" : "bg-bg-subtle"}
        `}
      >
        <span className="sr-only">{label}</span>
        <motion.span
          initial={false}
          animate={{ x: checked ? 20 : 2 }}
          transition={prefersReducedMotion ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 30 }}
          className={`
            inline-block h-5 w-5 rounded-full bg-white shadow-sm
            ${checked ? "" : "bg-text-muted"}
          `}
        />
      </button>
    </div>
  );
}
