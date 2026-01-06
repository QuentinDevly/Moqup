"use client";

import { useOnboardingContext } from "@/hooks/useOnboarding";
import OnboardingChecklist from "./OnboardingChecklist";

interface OnboardingSidebarProps {
  className?: string;
}

export default function OnboardingSidebar({ className = "" }: OnboardingSidebarProps) {
  const onboarding = useOnboardingContext();

  // Don't show if onboarding is complete
  if (onboarding.progress.isComplete) {
    return null;
  }

  return (
    <div className={`w-80 flex-shrink-0 ${className}`}>
      <div className="sticky top-24">
        <OnboardingChecklist
          progress={onboarding.progress}
          isStepCompleted={onboarding.isStepCompleted}
          getStepLabel={onboarding.getStepLabel}
          getAllSteps={onboarding.getAllSteps}
        />

        {/* Quick actions */}
        <div className="mt-4 card p-4">
          <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-orange">
              <path d="M8 2l1.5 3 3.5.5-2.5 2.5.5 3.5L8 10l-3 1.5.5-3.5L3 5.5l3.5-.5L8 2z" fill="currentColor"/>
            </svg>
            Actions rapides
          </h4>
          <div className="space-y-2">
            <button
              onClick={onboarding.startTour}
              className="w-full text-left px-3 py-2 text-sm text-text-secondary hover:text-text hover:bg-bg-subtle rounded-lg transition-colors flex items-center gap-2"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M7 4v3l2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              Faire le tour guide
            </button>
            <button
              onClick={onboarding.reset}
              className="w-full text-left px-3 py-2 text-sm text-text-muted hover:text-text-secondary hover:bg-bg-subtle rounded-lg transition-colors flex items-center gap-2"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M12 7A5 5 0 112 7a5 5 0 0110 0z" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M12 3v4h-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Recommencer l'onboarding
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
