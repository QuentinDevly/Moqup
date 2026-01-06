"use client";

import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { pageVariants, fadeVariants, slideUpVariants } from "@/lib/animations";

type TransitionType = "fade" | "slide" | "default";

interface PageTransitionProps {
  children: ReactNode;
  type?: TransitionType;
  className?: string;
}

const variants = {
  fade: fadeVariants,
  slide: slideUpVariants,
  default: pageVariants,
};

export default function PageTransition({
  children,
  type = "default",
  className = "",
}: PageTransitionProps) {
  const pathname = usePathname();
  const selectedVariants = variants[type];

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={pathname}
        variants={selectedVariants}
        initial="initial"
        animate="enter"
        exit="exit"
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

// Component for animating individual sections within a page
export function SectionTransition({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay,
        ease: [0.25, 0.1, 0.25, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// Wrapper for staggered children animations
export function StaggeredContainer({
  children,
  className = "",
  staggerDelay = 0.05,
}: {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
}) {
  return (
    <motion.div
      initial="initial"
      animate="enter"
      exit="exit"
      variants={{
        initial: {},
        enter: {
          transition: {
            staggerChildren: staggerDelay,
            delayChildren: 0.1,
          },
        },
        exit: {
          transition: {
            staggerChildren: staggerDelay / 2,
            staggerDirection: -1,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// Individual item for staggered animation
export function StaggeredItem({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        initial: { opacity: 0, y: 15 },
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
          y: -10,
          transition: { duration: 0.2 },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
