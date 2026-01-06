"use client";

import { useEffect, useCallback, useRef } from "react";
import confetti from "canvas-confetti";
import { confettiConfig } from "@/lib/animations";

interface ConfettiOptions {
  particleCount?: number;
  spread?: number;
  startVelocity?: number;
  decay?: number;
  gravity?: number;
  colors?: string[];
  origin?: { x?: number; y?: number };
  shapes?: ("square" | "circle")[];
  scalar?: number;
}

// Hook to trigger confetti
export function useConfetti() {
  const fire = useCallback((options?: ConfettiOptions) => {
    const mergedOptions = {
      ...confettiConfig,
      ...options,
    };

    confetti({
      particleCount: mergedOptions.particleCount,
      spread: mergedOptions.spread,
      startVelocity: mergedOptions.startVelocity,
      decay: mergedOptions.decay,
      gravity: mergedOptions.gravity,
      colors: mergedOptions.colors,
      origin: mergedOptions.origin,
      shapes: mergedOptions.shapes,
      scalar: mergedOptions.scalar,
    });
  }, []);

  // Celebration burst effect
  const celebrate = useCallback(() => {
    const duration = 2000;
    const animationEnd = Date.now() + duration;
    const defaults = {
      startVelocity: 30,
      spread: 360,
      ticks: 60,
      zIndex: 9999,
      colors: confettiConfig.colors,
    };

    const randomInRange = (min: number, max: number) =>
      Math.random() * (max - min) + min;

    const interval = window.setInterval(() => {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);

      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
      });
    }, 250);
  }, []);

  // Side cannons effect
  const sideCannons = useCallback(() => {
    const count = 200;
    const defaults = {
      origin: { y: 0.7 },
      colors: confettiConfig.colors,
    };

    function fire(particleRatio: number, opts: confetti.Options) {
      confetti({
        ...defaults,
        ...opts,
        particleCount: Math.floor(count * particleRatio),
      });
    }

    fire(0.25, {
      spread: 26,
      startVelocity: 55,
    });
    fire(0.2, {
      spread: 60,
    });
    fire(0.35, {
      spread: 100,
      decay: 0.91,
      scalar: 0.8,
    });
    fire(0.1, {
      spread: 120,
      startVelocity: 25,
      decay: 0.92,
      scalar: 1.2,
    });
    fire(0.1, {
      spread: 120,
      startVelocity: 45,
    });
  }, []);

  // Subtle approval effect
  const approvalBurst = useCallback(() => {
    const defaults = {
      spread: 360,
      ticks: 50,
      gravity: 0.5,
      decay: 0.94,
      startVelocity: 20,
      shapes: ["circle" as const],
      colors: ["#FF6600", "#FF8533", "#00D26A", "#FFFFFF"],
    };

    confetti({
      ...defaults,
      particleCount: 40,
      scalar: 1.2,
      origin: { y: 0.5, x: 0.5 },
    });

    setTimeout(() => {
      confetti({
        ...defaults,
        particleCount: 30,
        scalar: 0.75,
        origin: { y: 0.6, x: 0.5 },
      });
    }, 100);
  }, []);

  // Stars burst
  const starBurst = useCallback(() => {
    const defaults = {
      spread: 360,
      ticks: 100,
      gravity: 0.3,
      decay: 0.94,
      startVelocity: 30,
      colors: ["#FFE400", "#FFBD00", "#E89400", "#FF6600", "#FF8533"],
    };

    confetti({
      ...defaults,
      particleCount: 60,
      scalar: 1.5,
      shapes: ["circle"],
      origin: { y: 0.5, x: 0.5 },
    });
  }, []);

  return {
    fire,
    celebrate,
    sideCannons,
    approvalBurst,
    starBurst,
  };
}

// Component that triggers confetti on mount or when triggered
interface ConfettiTriggerProps {
  trigger?: boolean;
  type?: "default" | "celebrate" | "sideCannons" | "approval" | "stars";
  onComplete?: () => void;
}

export function ConfettiTrigger({
  trigger = true,
  type = "approval",
  onComplete,
}: ConfettiTriggerProps) {
  const confetti = useConfetti();
  const hasTriggered = useRef(false);

  useEffect(() => {
    if (trigger && !hasTriggered.current) {
      hasTriggered.current = true;

      switch (type) {
        case "celebrate":
          confetti.celebrate();
          break;
        case "sideCannons":
          confetti.sideCannons();
          break;
        case "approval":
          confetti.approvalBurst();
          break;
        case "stars":
          confetti.starBurst();
          break;
        default:
          confetti.fire();
      }

      if (onComplete) {
        const timeout = type === "celebrate" ? 2100 : 1000;
        setTimeout(onComplete, timeout);
      }
    }
  }, [trigger, type, confetti, onComplete]);

  return null;
}

// Component to trigger confetti on file approval
interface ApprovalConfettiProps {
  status: string;
  previousStatus?: string;
}

export function ApprovalConfetti({ status, previousStatus }: ApprovalConfettiProps) {
  const confetti = useConfetti();
  const hasTriggered = useRef(false);

  useEffect(() => {
    // Trigger only when status changes to approved
    if (status === "approved" && previousStatus !== "approved" && !hasTriggered.current) {
      hasTriggered.current = true;
      confetti.approvalBurst();
    }
  }, [status, previousStatus, confetti]);

  // Reset trigger when status changes away from approved
  useEffect(() => {
    if (status !== "approved") {
      hasTriggered.current = false;
    }
  }, [status]);

  return null;
}

export default ConfettiTrigger;
