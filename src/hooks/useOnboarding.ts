"use client";

import { useState, useEffect, useCallback, createContext, useContext } from "react";
import { createClient } from "@/lib/supabase/client";
import type { OnboardingStep, OnboardingProgress } from "@/types/database";

const ALL_STEPS: OnboardingStep[] = [
  "create_project",
  "add_client",
  "upload_file",
  "create_annotation",
  "invite_collaborator",
];

const STEP_LABELS: Record<OnboardingStep, string> = {
  create_project: "Creer votre premier projet",
  add_client: "Ajouter un client",
  upload_file: "Uploader un fichier",
  create_annotation: "Creer une annotation",
  invite_collaborator: "Inviter un collaborateur",
};

interface OnboardingState {
  progress: OnboardingProgress;
  loading: boolean;
  showWelcomeModal: boolean;
  showTour: boolean;
  currentTourStep: number;
  tourSteps: TourStep[];
}

export interface TourStep {
  id: string;
  target: string; // CSS selector
  title: string;
  description: string;
  position: "top" | "bottom" | "left" | "right";
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
}

const DEFAULT_TOUR_STEPS: TourStep[] = [
  {
    id: "dashboard",
    target: "[data-tour='dashboard']",
    title: "Bienvenue sur ton Dashboard",
    description: "Ici tu retrouves tous tes projets et l'activite recente. C'est ton point de depart pour gerer tes reviews.",
    position: "bottom",
  },
  {
    id: "new-project",
    target: "[data-tour='new-project']",
    title: "Creer un nouveau projet",
    description: "Clique ici pour creer ton premier projet. Un projet correspond a une mission client.",
    position: "bottom",
    action: {
      label: "Creer un projet",
      href: "/projects/new",
    },
  },
  {
    id: "upload",
    target: "[data-tour='upload']",
    title: "Uploader des fichiers",
    description: "Ajoute tes maquettes, videos ou PDFs. Tes clients pourront les consulter et annoter.",
    position: "right",
  },
  {
    id: "annotation",
    target: "[data-tour='annotation']",
    title: "Les annotations",
    description: "Clique n'importe ou sur un fichier pour ajouter une annotation. Tes clients peuvent faire pareil!",
    position: "left",
  },
];

interface UseOnboardingReturn {
  // State
  progress: OnboardingProgress;
  loading: boolean;
  showWelcomeModal: boolean;
  showTour: boolean;
  currentTourStep: number;
  tourSteps: TourStep[];

  // Actions
  completeStep: (step: OnboardingStep) => Promise<void>;
  dismissWelcomeModal: () => Promise<void>;
  startTour: () => void;
  nextTourStep: () => void;
  prevTourStep: () => void;
  skipTour: () => Promise<void>;
  completeTour: () => Promise<void>;
  reset: () => Promise<void>;

  // Helpers
  isStepCompleted: (step: OnboardingStep) => boolean;
  getStepLabel: (step: OnboardingStep) => string;
  getAllSteps: () => OnboardingStep[];
}

const defaultProgress: OnboardingProgress = {
  stepsCompleted: [],
  tourCompleted: false,
  welcomeModalSeen: false,
  totalSteps: ALL_STEPS.length,
  completedCount: 0,
  isComplete: false,
};

// Context for sharing onboarding state
interface OnboardingContextValue extends UseOnboardingReturn {}

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function useOnboardingContext(): OnboardingContextValue {
  const context = useContext(OnboardingContext);
  if (!context) {
    throw new Error("useOnboardingContext must be used within OnboardingProvider");
  }
  return context;
}

export { OnboardingContext };

export function useOnboarding(): UseOnboardingReturn {
  const supabase = createClient();

  const [state, setState] = useState<OnboardingState>({
    progress: defaultProgress,
    loading: true,
    showWelcomeModal: false,
    showTour: false,
    currentTourStep: 0,
    tourSteps: DEFAULT_TOUR_STEPS,
  });

  // Fetch onboarding progress on mount
  useEffect(() => {
    async function fetchProgress() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setState(prev => ({ ...prev, loading: false }));
          return;
        }

        const { data: onboarding } = await supabase
          .from("user_onboarding")
          .select("*")
          .eq("user_id", user.id)
          .single();

        if (onboarding) {
          const stepsCompleted = (onboarding.steps_completed || []) as OnboardingStep[];
          const completedCount = stepsCompleted.length;

          setState(prev => ({
            ...prev,
            progress: {
              stepsCompleted,
              tourCompleted: onboarding.tour_completed,
              welcomeModalSeen: onboarding.welcome_modal_seen,
              totalSteps: ALL_STEPS.length,
              completedCount,
              isComplete: completedCount === ALL_STEPS.length,
            },
            showWelcomeModal: !onboarding.welcome_modal_seen,
            loading: false,
          }));
        } else {
          // First time user - create onboarding record
          const { data: newOnboarding } = await supabase
            .from("user_onboarding")
            .insert({
              user_id: user.id,
              steps_completed: [],
              tour_completed: false,
              welcome_modal_seen: false,
            })
            .select()
            .single();

          if (newOnboarding) {
            setState(prev => ({
              ...prev,
              progress: defaultProgress,
              showWelcomeModal: true,
              loading: false,
            }));
          }
        }
      } catch (error) {
        console.error("Error fetching onboarding progress:", error);
        setState(prev => ({ ...prev, loading: false }));
      }
    }

    fetchProgress();
  }, [supabase]);

  // Complete a step
  const completeStep = useCallback(async (step: OnboardingStep) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Don't add if already completed
    if (state.progress.stepsCompleted.includes(step)) return;

    const newStepsCompleted = [...state.progress.stepsCompleted, step];
    const completedCount = newStepsCompleted.length;

    await supabase
      .from("user_onboarding")
      .update({
        steps_completed: newStepsCompleted,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    setState(prev => ({
      ...prev,
      progress: {
        ...prev.progress,
        stepsCompleted: newStepsCompleted,
        completedCount,
        isComplete: completedCount === ALL_STEPS.length,
      },
    }));
  }, [supabase, state.progress.stepsCompleted]);

  // Dismiss welcome modal
  const dismissWelcomeModal = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from("user_onboarding")
      .update({
        welcome_modal_seen: true,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    setState(prev => ({
      ...prev,
      showWelcomeModal: false,
      progress: {
        ...prev.progress,
        welcomeModalSeen: true,
      },
    }));
  }, [supabase]);

  // Start the guided tour
  const startTour = useCallback(() => {
    setState(prev => ({
      ...prev,
      showTour: true,
      currentTourStep: 0,
    }));
  }, []);

  // Navigate tour steps
  const nextTourStep = useCallback(() => {
    setState(prev => {
      if (prev.currentTourStep < prev.tourSteps.length - 1) {
        return { ...prev, currentTourStep: prev.currentTourStep + 1 };
      }
      return prev;
    });
  }, []);

  const prevTourStep = useCallback(() => {
    setState(prev => {
      if (prev.currentTourStep > 0) {
        return { ...prev, currentTourStep: prev.currentTourStep - 1 };
      }
      return prev;
    });
  }, []);

  // Skip tour
  const skipTour = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from("user_onboarding")
      .update({
        tour_completed: true,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    setState(prev => ({
      ...prev,
      showTour: false,
      currentTourStep: 0,
      progress: {
        ...prev.progress,
        tourCompleted: true,
      },
    }));
  }, [supabase]);

  // Complete tour
  const completeTour = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from("user_onboarding")
      .update({
        tour_completed: true,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    setState(prev => ({
      ...prev,
      showTour: false,
      currentTourStep: 0,
      progress: {
        ...prev.progress,
        tourCompleted: true,
      },
    }));
  }, [supabase]);

  // Reset onboarding (for testing)
  const reset = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from("user_onboarding")
      .update({
        steps_completed: [],
        tour_completed: false,
        welcome_modal_seen: false,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    setState(prev => ({
      ...prev,
      progress: defaultProgress,
      showWelcomeModal: true,
      showTour: false,
      currentTourStep: 0,
    }));
  }, [supabase]);

  // Helper functions
  const isStepCompleted = useCallback((step: OnboardingStep) => {
    return state.progress.stepsCompleted.includes(step);
  }, [state.progress.stepsCompleted]);

  const getStepLabel = useCallback((step: OnboardingStep) => {
    return STEP_LABELS[step];
  }, []);

  const getAllSteps = useCallback(() => {
    return ALL_STEPS;
  }, []);

  return {
    progress: state.progress,
    loading: state.loading,
    showWelcomeModal: state.showWelcomeModal,
    showTour: state.showTour,
    currentTourStep: state.currentTourStep,
    tourSteps: state.tourSteps,
    completeStep,
    dismissWelcomeModal,
    startTour,
    nextTourStep,
    prevTourStep,
    skipTour,
    completeTour,
    reset,
    isStepCompleted,
    getStepLabel,
    getAllSteps,
  };
}
