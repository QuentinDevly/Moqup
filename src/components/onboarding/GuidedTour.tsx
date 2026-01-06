"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import type { TourStep } from "@/hooks/useOnboarding";

interface GuidedTourProps {
  steps: TourStep[];
  currentStep: number;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
  onComplete: () => void;
}

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export default function GuidedTour({
  steps,
  currentStep,
  onNext,
  onPrev,
  onSkip,
  onComplete,
}: GuidedTourProps) {
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });
  const tooltipRef = useRef<HTMLDivElement>(null);

  const step = steps[currentStep];
  const isLastStep = currentStep === steps.length - 1;
  const isFirstStep = currentStep === 0;

  // Find and highlight target element
  const updateTargetRect = useCallback(() => {
    if (!step) return;

    const targetElement = document.querySelector(step.target);
    if (targetElement) {
      const rect = targetElement.getBoundingClientRect();
      setTargetRect({
        top: rect.top + window.scrollY,
        left: rect.left + window.scrollX,
        width: rect.width,
        height: rect.height,
      });

      // Calculate tooltip position
      const padding = 12;
      const tooltipWidth = 320;
      const tooltipHeight = 200;

      let top = 0;
      let left = 0;

      switch (step.position) {
        case "top":
          top = rect.top + window.scrollY - tooltipHeight - padding;
          left = rect.left + window.scrollX + rect.width / 2 - tooltipWidth / 2;
          break;
        case "bottom":
          top = rect.bottom + window.scrollY + padding;
          left = rect.left + window.scrollX + rect.width / 2 - tooltipWidth / 2;
          break;
        case "left":
          top = rect.top + window.scrollY + rect.height / 2 - tooltipHeight / 2;
          left = rect.left + window.scrollX - tooltipWidth - padding;
          break;
        case "right":
          top = rect.top + window.scrollY + rect.height / 2 - tooltipHeight / 2;
          left = rect.right + window.scrollX + padding;
          break;
      }

      // Keep tooltip in viewport
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      if (left < 16) left = 16;
      if (left + tooltipWidth > viewportWidth - 16) {
        left = viewportWidth - tooltipWidth - 16;
      }
      if (top < 16) top = 16;
      if (top + tooltipHeight > viewportHeight + window.scrollY - 16) {
        top = viewportHeight + window.scrollY - tooltipHeight - 16;
      }

      setTooltipPosition({ top, left });

      // Scroll element into view
      targetElement.scrollIntoView({
        behavior: "smooth",
        block: "center",
        inline: "center",
      });
    }
  }, [step]);

  useEffect(() => {
    updateTargetRect();

    // Update on resize
    window.addEventListener("resize", updateTargetRect);
    window.addEventListener("scroll", updateTargetRect);

    return () => {
      window.removeEventListener("resize", updateTargetRect);
      window.removeEventListener("scroll", updateTargetRect);
    };
  }, [updateTargetRect, currentStep]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onSkip();
      } else if (e.key === "ArrowRight" || e.key === "Enter") {
        if (isLastStep) {
          onComplete();
        } else {
          onNext();
        }
      } else if (e.key === "ArrowLeft" && !isFirstStep) {
        onPrev();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFirstStep, isLastStep, onNext, onPrev, onSkip, onComplete]);

  if (!step || !targetRect) return null;

  return (
    <div className="fixed inset-0 z-[9999] pointer-events-none">
      {/* Overlay with hole for target */}
      <svg className="absolute inset-0 w-full h-full pointer-events-auto">
        <defs>
          <mask id="tour-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            <rect
              x={targetRect.left - 8}
              y={targetRect.top - 8}
              width={targetRect.width + 16}
              height={targetRect.height + 16}
              rx="12"
              fill="black"
            />
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(0, 0, 0, 0.75)"
          mask="url(#tour-mask)"
        />
      </svg>

      {/* Highlight border around target */}
      <div
        className="absolute border-2 border-orange rounded-xl pointer-events-none"
        style={{
          top: targetRect.top - 8,
          left: targetRect.left - 8,
          width: targetRect.width + 16,
          height: targetRect.height + 16,
          boxShadow: "0 0 0 4px rgba(255, 102, 0, 0.2), 0 0 30px rgba(255, 102, 0, 0.3)",
        }}
      />

      {/* Pulse animation */}
      <div
        className="absolute rounded-xl pointer-events-none animate-ping"
        style={{
          top: targetRect.top - 8,
          left: targetRect.left - 8,
          width: targetRect.width + 16,
          height: targetRect.height + 16,
          border: "2px solid var(--orange)",
          opacity: 0.5,
        }}
      />

      {/* Tooltip */}
      <div
        ref={tooltipRef}
        className="absolute w-80 bg-bg-card border border-border rounded-2xl shadow-2xl pointer-events-auto animate-in fade-in slide-in-from-bottom-2 duration-300"
        style={{
          top: tooltipPosition.top,
          left: tooltipPosition.left,
        }}
      >
        {/* Arrow indicator */}
        <div
          className={`absolute w-3 h-3 bg-bg-card border-border rotate-45 ${
            step.position === "top" ? "bottom-[-7px] border-r border-b" :
            step.position === "bottom" ? "top-[-7px] border-l border-t" :
            step.position === "left" ? "right-[-7px] border-t border-r" :
            "left-[-7px] border-b border-l"
          }`}
          style={{
            left: step.position === "top" || step.position === "bottom" ? "50%" : undefined,
            top: step.position === "left" || step.position === "right" ? "50%" : undefined,
            transform: step.position === "top" || step.position === "bottom"
              ? "translateX(-50%) rotate(45deg)"
              : "translateY(-50%) rotate(45deg)",
          }}
        />

        {/* Content */}
        <div className="p-5">
          <h3 className="font-semibold text-lg mb-2">{step.title}</h3>
          <p className="text-text-secondary text-sm leading-relaxed">
            {step.description}
          </p>

          {/* Action button if available */}
          {step.action && (
            <div className="mt-4">
              {step.action.href ? (
                <a
                  href={step.action.href}
                  onClick={() => {
                    if (step.action?.onClick) {
                      step.action.onClick();
                    }
                  }}
                  className="btn btn-primary btn-sm w-full"
                >
                  {step.action.label}
                </a>
              ) : (
                <button
                  onClick={step.action.onClick}
                  className="btn btn-primary btn-sm w-full"
                >
                  {step.action.label}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer with navigation */}
        <div className="border-t border-border px-5 py-4 flex items-center justify-between bg-bg-subtle/50 rounded-b-2xl">
          {/* Progress */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-text-muted">
              {currentStep + 1}/{steps.length}
            </span>
            <div className="flex gap-1">
              {steps.map((_, idx) => (
                <div
                  key={idx}
                  className={`w-1.5 h-1.5 rounded-full transition-all ${
                    idx === currentStep ? "bg-orange w-3" :
                    idx < currentStep ? "bg-orange/50" : "bg-border"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Navigation buttons */}
          <div className="flex gap-2">
            <button
              onClick={onSkip}
              className="text-sm text-text-muted hover:text-text-secondary transition-colors"
            >
              Passer
            </button>
            {!isFirstStep && (
              <button
                onClick={onPrev}
                className="btn btn-secondary btn-sm"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M9 11L5 7l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            )}
            <button
              onClick={isLastStep ? onComplete : onNext}
              className="btn btn-primary btn-sm"
            >
              {isLastStep ? (
                <>
                  Terminer
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="ml-1">
                    <path d="M3 7l3 3 5-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </>
              ) : (
                <>
                  Suivant
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="ml-1">
                    <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Keyboard hint */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex gap-4 bg-bg-card/90 backdrop-blur-sm border border-border rounded-full px-6 py-3 pointer-events-auto">
        <span className="text-xs text-text-muted flex items-center gap-2">
          <kbd className="px-2 py-1 bg-bg-subtle rounded text-[10px] font-mono">Esc</kbd>
          Quitter
        </span>
        <span className="text-xs text-text-muted flex items-center gap-2">
          <kbd className="px-2 py-1 bg-bg-subtle rounded text-[10px] font-mono">&#8592;</kbd>
          <kbd className="px-2 py-1 bg-bg-subtle rounded text-[10px] font-mono">&#8594;</kbd>
          Naviguer
        </span>
      </div>
    </div>
  );
}
