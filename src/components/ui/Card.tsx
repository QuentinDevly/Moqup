"use client";

import { motion, HTMLMotionProps } from "framer-motion";
import { forwardRef, ReactNode } from "react";

interface CardProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  interactive?: boolean;
  glowOnHover?: boolean;
  borderGlow?: boolean;
  className?: string;
  padding?: "none" | "sm" | "md" | "lg";
}

const paddingClasses = {
  none: "",
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
};

const Card = forwardRef<HTMLDivElement, CardProps>(
  (
    {
      children,
      interactive = true,
      glowOnHover = true,
      borderGlow = false,
      className = "",
      padding = "md",
      ...props
    },
    ref
  ) => {
    return (
      <motion.div
        ref={ref}
        initial={{
          y: 0,
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.4)",
        }}
        whileHover={
          interactive
            ? {
                y: -6,
                boxShadow: glowOnHover
                  ? "0 16px 50px rgba(255, 102, 0, 0.2)"
                  : "0 12px 40px rgba(0, 0, 0, 0.5)",
                transition: {
                  type: "spring",
                  stiffness: 300,
                  damping: 25,
                },
              }
            : undefined
        }
        className={`
          relative
          bg-bg-card
          border border-border
          rounded-2xl
          overflow-hidden
          ${paddingClasses[padding]}
          ${interactive ? "cursor-pointer" : ""}
          ${className}
        `}
        {...props}
      >
        {/* Border glow effect */}
        {borderGlow && (
          <motion.div
            className="absolute inset-0 rounded-2xl pointer-events-none"
            initial={{ opacity: 0 }}
            whileHover={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            style={{
              background:
                "linear-gradient(135deg, rgba(255,102,0,0.2) 0%, transparent 50%, rgba(255,102,0,0.1) 100%)",
              border: "1px solid rgba(255, 102, 0, 0.3)",
              borderRadius: "inherit",
            }}
          />
        )}

        {/* Subtle corner glow */}
        {glowOnHover && interactive && (
          <motion.div
            className="absolute -top-20 -right-20 w-40 h-40 rounded-full pointer-events-none"
            initial={{ opacity: 0 }}
            whileHover={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
            style={{
              background: "radial-gradient(circle, rgba(255,102,0,0.15) 0%, transparent 70%)",
            }}
          />
        )}

        {/* Content */}
        <div className="relative z-10">{children}</div>
      </motion.div>
    );
  }
);

Card.displayName = "Card";

// Card Header component
interface CardHeaderProps {
  children: ReactNode;
  className?: string;
}

export function CardHeader({ children, className = "" }: CardHeaderProps) {
  return (
    <div className={`mb-4 ${className}`}>
      {children}
    </div>
  );
}

// Card Title component
interface CardTitleProps {
  children: ReactNode;
  className?: string;
}

export function CardTitle({ children, className = "" }: CardTitleProps) {
  return (
    <h3 className={`font-semibold text-lg text-text ${className}`}>
      {children}
    </h3>
  );
}

// Card Description component
interface CardDescriptionProps {
  children: ReactNode;
  className?: string;
}

export function CardDescription({ children, className = "" }: CardDescriptionProps) {
  return (
    <p className={`text-sm text-text-muted mt-1 ${className}`}>
      {children}
    </p>
  );
}

// Card Content component
interface CardContentProps {
  children: ReactNode;
  className?: string;
}

export function CardContent({ children, className = "" }: CardContentProps) {
  return <div className={className}>{children}</div>;
}

// Card Footer component
interface CardFooterProps {
  children: ReactNode;
  className?: string;
}

export function CardFooter({ children, className = "" }: CardFooterProps) {
  return (
    <div className={`mt-4 pt-4 border-t border-border ${className}`}>
      {children}
    </div>
  );
}

// Animated card group for staggered animations
interface CardGroupProps {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
}

export function CardGroup({
  children,
  className = "",
  staggerDelay = 0.05,
}: CardGroupProps) {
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

// Animated card item for use within CardGroup
interface AnimatedCardProps extends CardProps {}

export const AnimatedCard = forwardRef<HTMLDivElement, AnimatedCardProps>(
  ({ children, ...props }, ref) => {
    return (
      <motion.div
        variants={{
          initial: { opacity: 0, y: 20 },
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
      >
        <Card ref={ref} {...props}>
          {children}
        </Card>
      </motion.div>
    );
  }
);

AnimatedCard.displayName = "AnimatedCard";

export default Card;
