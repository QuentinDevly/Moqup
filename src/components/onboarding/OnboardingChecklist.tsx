"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { OnboardingStep, OnboardingProgress } from "@/types/database";

interface OnboardingChecklistProps {
  progress: OnboardingProgress;
  isStepCompleted: (step: OnboardingStep) => boolean;
  getStepLabel: (step: OnboardingStep) => string;
  getAllSteps: () => OnboardingStep[];
  onStepClick?: (step: OnboardingStep) => void;
}

interface StepInfo {
  step: OnboardingStep;
  label: string;
  description: string;
  href?: string;
  icon: React.ReactNode;
}

const STEP_INFO: Record<OnboardingStep, Omit<StepInfo, "step" | "label">> = {
  create_project: {
    description: "Cree ton premier projet pour organiser tes fichiers",
    href: "/projects/new",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <rect x="2" y="3" width="12" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M2 6h12" stroke="currentColor" strokeWidth="1.5"/>
      </svg>
    ),
  },
  add_client: {
    description: "Associe un client a tes projets",
    href: "/clients/new",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="5" r="2.5" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M3 14c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
  },
  upload_file: {
    description: "Upload tes maquettes, videos ou PDFs",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M8 10V3M8 3l3 3M8 3L5 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M3 10v2a2 2 0 002 2h6a2 2 0 002-2v-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
  },
  create_annotation: {
    description: "Clique sur un fichier pour ajouter une annotation",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M2 11V13h2l7-7-2-2-7 7z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
        <circle cx="12" cy="4" r="1.5" fill="currentColor"/>
      </svg>
    ),
  },
  invite_collaborator: {
    description: "Invite des membres de ton equipe",
    href: "/team",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="6" cy="5" r="2" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M2 13c0-2.2 1.8-4 4-4s4 1.8 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M12 5v4M10 7h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
  },
};

// Confetti component
function Confetti({ active }: { active: boolean }) {
  const [particles, setParticles] = useState<Array<{
    id: number;
    x: number;
    y: number;
    color: string;
    rotation: number;
    scale: number;
  }>>([]);

  useEffect(() => {
    if (active) {
      const colors = ["#FF6600", "#FFB800", "#00D1B2", "#FF3860", "#7C3AED"];
      const newParticles = Array.from({ length: 50 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        scale: 0.5 + Math.random() * 0.5,
      }));
      setParticles(newParticles);

      // Clear after animation
      const timeout = setTimeout(() => {
        setParticles([]);
      }, 3000);

      return () => clearTimeout(timeout);
    }
  }, [active]);

  if (particles.length === 0) return null;

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((particle) => (
        <div
          key={particle.id}
          className="absolute animate-confetti"
          style={{
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            transform: `rotate(${particle.rotation}deg) scale(${particle.scale})`,
            backgroundColor: particle.color,
            width: "8px",
            height: "8px",
            borderRadius: Math.random() > 0.5 ? "50%" : "0",
          }}
        />
      ))}
      <style jsx>{`
        @keyframes confetti {
          0% {
            opacity: 1;
            transform: translateY(0) rotate(0deg);
          }
          100% {
            opacity: 0;
            transform: translateY(100vh) rotate(720deg);
          }
        }
        .animate-confetti {
          animation: confetti 3s ease-out forwards;
        }
      `}</style>
    </div>
  );
}

export default function OnboardingChecklist({
  progress,
  isStepCompleted,
  getStepLabel,
  getAllSteps,
  onStepClick,
}: OnboardingChecklistProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showConfetti, setShowConfetti] = useState(false);
  const [prevCompletedCount, setPrevCompletedCount] = useState(progress.completedCount);

  const steps = getAllSteps();
  const percentage = Math.round((progress.completedCount / progress.totalSteps) * 100);

  // Check for 100% completion
  useEffect(() => {
    if (progress.isComplete && prevCompletedCount < progress.totalSteps) {
      setShowConfetti(true);
    }
    setPrevCompletedCount(progress.completedCount);
  }, [progress.isComplete, progress.completedCount, progress.totalSteps, prevCompletedCount]);

  // Don't show if all complete and user has dismissed
  if (progress.isComplete && !showConfetti) {
    return null;
  }

  return (
    <div className="relative">
      <Confetti active={showConfetti} />

      <div className="card overflow-hidden">
        {/* Header */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full p-4 flex items-center justify-between hover:bg-bg-subtle/50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-muted flex items-center justify-center">
              {progress.isComplete ? (
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-orange">
                  <path d="M4 10l4 4 8-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-orange">
                  <path d="M10 3v7l4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="2"/>
                </svg>
              )}
            </div>
            <div className="text-left">
              <h3 className="font-semibold text-sm">
                {progress.isComplete ? "Bravo, tu as tout complete!" : "Premiers pas"}
              </h3>
              <p className="text-xs text-text-muted">
                {progress.completedCount}/{progress.totalSteps} complete
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Circular progress */}
            <div className="relative w-10 h-10">
              <svg className="w-10 h-10 -rotate-90">
                <circle
                  cx="20"
                  cy="20"
                  r="16"
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="3"
                />
                <circle
                  cx="20"
                  cy="20"
                  r="16"
                  fill="none"
                  stroke="var(--orange)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={`${percentage} ${100 - percentage}`}
                  strokeDashoffset="0"
                  style={{
                    strokeDasharray: `${(percentage / 100) * 100.53} 100.53`,
                  }}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold">
                {percentage}%
              </span>
            </div>
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              className={`text-text-muted transition-transform ${isExpanded ? "rotate-180" : ""}`}
            >
              <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </button>

        {/* Progress bar */}
        <div className="h-1 bg-border">
          <div
            className="h-full bg-orange transition-all duration-500 ease-out"
            style={{ width: `${percentage}%` }}
          />
        </div>

        {/* Steps list */}
        {isExpanded && (
          <div className="p-4 space-y-2">
            {steps.map((step) => {
              const info = STEP_INFO[step];
              const completed = isStepCompleted(step);
              const label = getStepLabel(step);

              const content = (
                <div
                  className={`flex items-start gap-3 p-3 rounded-xl transition-all ${
                    completed
                      ? "bg-success/10"
                      : "bg-bg-subtle hover:bg-bg-elevated cursor-pointer"
                  }`}
                  onClick={() => !completed && onStepClick?.(step)}
                >
                  {/* Checkbox */}
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${
                      completed
                        ? "bg-success border-success"
                        : "border-border"
                    }`}
                  >
                    {completed && (
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5l2 2 4-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-text-muted ${completed ? "text-success" : ""}`}>
                        {info.icon}
                      </span>
                      <span
                        className={`font-medium text-sm ${
                          completed ? "text-success line-through" : ""
                        }`}
                      >
                        {label}
                      </span>
                    </div>
                    {!completed && (
                      <p className="text-xs text-text-muted mt-1">
                        {info.description}
                      </p>
                    )}
                  </div>

                  {/* Arrow for actionable items */}
                  {!completed && info.href && (
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-text-muted flex-shrink-0 mt-0.5">
                      <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </div>
              );

              if (!completed && info.href) {
                return (
                  <Link key={step} href={info.href}>
                    {content}
                  </Link>
                );
              }

              return <div key={step}>{content}</div>;
            })}
          </div>
        )}

        {/* Completion message */}
        {progress.isComplete && isExpanded && (
          <div className="p-4 border-t border-border bg-success/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-success">
                  <path d="M10 2l2.09 4.26L17 6.75l-3.5 3.4.83 4.85L10 12.82 5.67 15l.83-4.85L3 6.75l4.91-.49L10 2z" fill="currentColor"/>
                </svg>
              </div>
              <div>
                <p className="font-semibold text-success text-sm">Felicitations!</p>
                <p className="text-xs text-text-secondary">
                  Tu maitrises maintenant les bases de Moqup
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
