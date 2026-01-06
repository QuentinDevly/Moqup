"use client";

import { useRouter } from "next/navigation";
import { useOnboarding, OnboardingContext } from "@/hooks/useOnboarding";
import WelcomeModal from "./WelcomeModal";
import GuidedTour from "./GuidedTour";

interface OnboardingProviderProps {
  children: React.ReactNode;
}

export default function OnboardingProvider({ children }: OnboardingProviderProps) {
  const router = useRouter();
  const onboarding = useOnboarding();

  const handleCreateProject = () => {
    router.push("/projects/new");
  };

  const handleExploreDemo = async () => {
    // Create a sample project with demo data
    try {
      const response = await fetch("/api/onboarding/sample-project", {
        method: "POST",
      });

      if (response.ok) {
        const data = await response.json();
        if (data.projectId) {
          router.push(`/projects/${data.projectId}`);
        }
      }
    } catch (error) {
      console.error("Failed to create demo project:", error);
      router.push("/dashboard");
    }
  };

  if (onboarding.loading) {
    return <>{children}</>;
  }

  return (
    <OnboardingContext.Provider value={onboarding}>
      {children}

      {/* Welcome Modal */}
      {onboarding.showWelcomeModal && (
        <WelcomeModal
          onClose={onboarding.dismissWelcomeModal}
          onStartTour={() => {
            onboarding.dismissWelcomeModal();
            onboarding.startTour();
          }}
          onCreateProject={handleCreateProject}
          onExploreDemo={handleExploreDemo}
        />
      )}

      {/* Guided Tour */}
      {onboarding.showTour && (
        <GuidedTour
          steps={onboarding.tourSteps}
          currentStep={onboarding.currentTourStep}
          onNext={onboarding.nextTourStep}
          onPrev={onboarding.prevTourStep}
          onSkip={onboarding.skipTour}
          onComplete={onboarding.completeTour}
        />
      )}
    </OnboardingContext.Provider>
  );
}
