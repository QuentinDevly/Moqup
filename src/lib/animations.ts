/**
 * Framer Motion animation variants for ReviewFlow
 * Reusable animation configurations for consistent micro-interactions
 */

import { Variants, Transition } from "framer-motion";

// ==================== TRANSITIONS ====================

export const springTransition: Transition = {
  type: "spring",
  stiffness: 400,
  damping: 30,
};

export const smoothTransition: Transition = {
  type: "tween",
  ease: [0.25, 0.1, 0.25, 1],
  duration: 0.3,
};

export const bounceTransition: Transition = {
  type: "spring",
  stiffness: 500,
  damping: 25,
};

export const slowTransition: Transition = {
  type: "tween",
  ease: "easeInOut",
  duration: 0.5,
};

// ==================== PAGE TRANSITIONS ====================

export const pageVariants: Variants = {
  initial: {
    opacity: 0,
    y: 8,
  },
  enter: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: [0.25, 0.1, 0.25, 1],
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: {
      duration: 0.3,
      ease: [0.25, 0.1, 0.25, 1],
    },
  },
};

export const fadeVariants: Variants = {
  initial: { opacity: 0 },
  enter: { opacity: 1, transition: { duration: 0.3 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

export const slideUpVariants: Variants = {
  initial: { opacity: 0, y: 20 },
  enter: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.25, 0.1, 0.25, 1] },
  },
  exit: {
    opacity: 0,
    y: -10,
    transition: { duration: 0.3 },
  },
};

export const slideRightVariants: Variants = {
  initial: { opacity: 0, x: -20 },
  enter: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.4, ease: [0.25, 0.1, 0.25, 1] },
  },
  exit: {
    opacity: 0,
    x: 20,
    transition: { duration: 0.3 },
  },
};

// ==================== BUTTON ANIMATIONS ====================

export const buttonVariants: Variants = {
  initial: { scale: 1 },
  hover: {
    scale: 1.02,
    transition: springTransition,
  },
  tap: {
    scale: 0.98,
    transition: { duration: 0.1 },
  },
  disabled: {
    scale: 1,
    opacity: 0.5,
  },
};

export const primaryButtonVariants: Variants = {
  initial: {
    scale: 1,
    boxShadow: "0 4px 30px rgba(255, 102, 0, 0.4)",
  },
  hover: {
    scale: 1.02,
    boxShadow: "0 8px 40px rgba(255, 102, 0, 0.5)",
    transition: springTransition,
  },
  tap: {
    scale: 0.98,
    boxShadow: "0 2px 20px rgba(255, 102, 0, 0.3)",
    transition: { duration: 0.1 },
  },
};

export const iconButtonVariants: Variants = {
  initial: { scale: 1, rotate: 0 },
  hover: {
    scale: 1.1,
    transition: springTransition,
  },
  tap: {
    scale: 0.9,
    transition: { duration: 0.1 },
  },
};

// ==================== CARD ANIMATIONS ====================

export const cardVariants: Variants = {
  initial: {
    y: 0,
    boxShadow: "0 4px 20px rgba(0, 0, 0, 0.4)",
  },
  hover: {
    y: -6,
    boxShadow: "0 12px 40px rgba(255, 102, 0, 0.2)",
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 25,
    },
  },
};

export const cardContentVariants: Variants = {
  initial: { opacity: 0, y: 10 },
  enter: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.3,
      ease: "easeOut",
    },
  },
};

// ==================== LIST ANIMATIONS ====================

export const staggerContainerVariants: Variants = {
  initial: {},
  enter: {
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.1,
    },
  },
  exit: {
    transition: {
      staggerChildren: 0.03,
      staggerDirection: -1,
    },
  },
};

export const staggerItemVariants: Variants = {
  initial: { opacity: 0, y: 10 },
  enter: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.3,
      ease: "easeOut",
    },
  },
  exit: {
    opacity: 0,
    y: -10,
    transition: {
      duration: 0.2,
    },
  },
};

export const listItemVariants: Variants = {
  initial: { opacity: 0, x: -10 },
  enter: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.3, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    x: 10,
    transition: { duration: 0.2 },
  },
};

// ==================== MODAL & OVERLAY ANIMATIONS ====================

export const overlayVariants: Variants = {
  initial: { opacity: 0 },
  enter: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

export const modalVariants: Variants = {
  initial: {
    opacity: 0,
    scale: 0.95,
    y: 10,
  },
  enter: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 400,
      damping: 30,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: 10,
    transition: {
      duration: 0.2,
    },
  },
};

export const drawerVariants: Variants = {
  initial: { x: "100%" },
  enter: {
    x: 0,
    transition: {
      type: "spring",
      stiffness: 400,
      damping: 40,
    },
  },
  exit: {
    x: "100%",
    transition: {
      type: "tween",
      ease: "easeIn",
      duration: 0.25,
    },
  },
};

// ==================== TOAST ANIMATIONS ====================

export const toastVariants: Variants = {
  initial: {
    opacity: 0,
    x: 50,
    y: 0,
    scale: 0.95,
  },
  enter: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 400,
      damping: 30,
    },
  },
  exit: {
    opacity: 0,
    x: 50,
    scale: 0.95,
    transition: {
      duration: 0.2,
      ease: "easeIn",
    },
  },
};

// ==================== SKELETON ANIMATIONS ====================

export const skeletonPulse = {
  initial: { opacity: 0.4 },
  animate: {
    opacity: [0.4, 0.7, 0.4],
    transition: {
      duration: 1.5,
      repeat: Infinity,
      ease: "easeInOut",
    },
  },
};

export const shimmerVariants: Variants = {
  initial: { x: "-100%" },
  animate: {
    x: "100%",
    transition: {
      duration: 1.5,
      repeat: Infinity,
      ease: "linear",
    },
  },
};

// ==================== INPUT ANIMATIONS ====================

export const inputFocusVariants: Variants = {
  initial: {
    borderColor: "var(--border)",
    boxShadow: "0 2px 8px rgba(0, 0, 0, 0.3)",
  },
  focus: {
    borderColor: "var(--orange)",
    boxShadow: "0 0 0 3px rgba(255, 102, 0, 0.1), 0 4px 20px rgba(0, 0, 0, 0.4)",
    transition: { duration: 0.2 },
  },
  error: {
    borderColor: "var(--error)",
    boxShadow: "0 0 0 3px rgba(255, 59, 48, 0.1)",
    transition: { duration: 0.2 },
  },
  success: {
    borderColor: "var(--success)",
    boxShadow: "0 0 0 3px rgba(0, 210, 106, 0.1)",
    transition: { duration: 0.2 },
  },
};

export const labelVariants: Variants = {
  initial: { y: 0, scale: 1 },
  float: {
    y: -24,
    scale: 0.85,
    color: "var(--orange)",
    transition: { duration: 0.2 },
  },
};

// ==================== EMPTY STATE ANIMATIONS ====================

export const emptyStateVariants: Variants = {
  initial: { opacity: 0, scale: 0.9 },
  enter: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.5,
      ease: [0.25, 0.1, 0.25, 1],
    },
  },
};

export const floatVariants: Variants = {
  initial: { y: 0 },
  animate: {
    y: [-5, 5, -5],
    transition: {
      duration: 4,
      repeat: Infinity,
      ease: "easeInOut",
    },
  },
};

export const pulseScaleVariants: Variants = {
  initial: { scale: 1 },
  animate: {
    scale: [1, 1.05, 1],
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: "easeInOut",
    },
  },
};

// ==================== CONFETTI CONFIG ====================

export const confettiConfig = {
  particleCount: 100,
  spread: 70,
  startVelocity: 30,
  decay: 0.95,
  gravity: 0.8,
  colors: ["#FF6600", "#FF8533", "#FFB380", "#FFFFFF", "#00D26A"],
  origin: { y: 0.6 },
};

// ==================== SPINNER ANIMATION ====================

export const spinnerVariants: Variants = {
  initial: { rotate: 0 },
  animate: {
    rotate: 360,
    transition: {
      duration: 1,
      repeat: Infinity,
      ease: "linear",
    },
  },
};

// ==================== NOTIFICATION BADGE ====================

export const badgeBounceVariants: Variants = {
  initial: { scale: 0 },
  enter: {
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 500,
      damping: 20,
    },
  },
  exit: {
    scale: 0,
    transition: { duration: 0.15 },
  },
};

// ==================== PROGRESS BAR ====================

export const progressVariants: Variants = {
  initial: { scaleX: 0, originX: 0 },
  animate: (progress: number) => ({
    scaleX: progress,
    transition: { duration: 0.3, ease: "easeOut" },
  }),
};

// ==================== HOVER REVEAL ====================

export const hoverRevealVariants: Variants = {
  initial: { opacity: 0, y: 5 },
  hover: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2 },
  },
};

// ==================== SUCCESS CHECK ANIMATION ====================

export const checkmarkVariants: Variants = {
  initial: { pathLength: 0, opacity: 0 },
  animate: {
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: { duration: 0.5, ease: "easeOut" },
      opacity: { duration: 0.2 },
    },
  },
};

export const successCircleVariants: Variants = {
  initial: { scale: 0, opacity: 0 },
  animate: {
    scale: 1,
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 400,
      damping: 25,
    },
  },
};
