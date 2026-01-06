"use client";

import { motion, HTMLMotionProps } from "framer-motion";
import { forwardRef, ReactNode } from "react";
import { buttonVariants, primaryButtonVariants, springTransition } from "@/lib/animations";
import { usePrefersReducedMotion } from "@/hooks/useReducedMotion";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  iconPosition?: "left" | "right";
  fullWidth?: boolean;
  /** Loading state text for screen readers */
  loadingText?: string;
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-4 py-2 text-sm gap-1.5",
  md: "px-6 py-3 text-base gap-2",
  lg: "px-8 py-4 text-lg gap-2.5",
};

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-orange text-black font-medium",
  secondary: "bg-transparent text-text border border-border-light hover:border-orange",
  ghost: "bg-transparent text-text-secondary hover:text-orange hover:bg-orange-subtle",
  danger: "bg-error/15 text-error border border-error/30 hover:bg-error/25",
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = "primary",
      size = "md",
      loading = false,
      icon,
      iconPosition = "left",
      fullWidth = false,
      disabled,
      className = "",
      loadingText = "Chargement...",
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;
    const prefersReducedMotion = usePrefersReducedMotion();
    const animationVariants = variant === "primary" ? primaryButtonVariants : buttonVariants;

    // Get motion-safe variants
    const safeVariants = prefersReducedMotion
      ? {
          initial: {},
          hover: {},
          tap: {},
          disabled: { opacity: 0.5 },
        }
      : animationVariants;

    return (
      <motion.button
        ref={ref}
        variants={safeVariants}
        initial="initial"
        whileHover={!isDisabled ? "hover" : undefined}
        whileTap={!isDisabled ? "tap" : undefined}
        animate={isDisabled ? "disabled" : "initial"}
        disabled={isDisabled}
        aria-busy={loading}
        aria-disabled={isDisabled}
        className={`
          relative inline-flex items-center justify-center
          rounded-full font-medium
          transition-colors duration-200
          focus:outline-none focus-visible:ring-2 focus-visible:ring-orange focus-visible:ring-offset-2 focus-visible:ring-offset-bg
          disabled:cursor-not-allowed disabled:opacity-50
          ${sizeClasses[size]}
          ${variantClasses[variant]}
          ${fullWidth ? "w-full" : ""}
          ${className}
        `}
        {...props}
      >
        {/* Loading spinner overlay */}
        {loading && (
          <motion.div
            initial={prefersReducedMotion ? {} : { opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 flex items-center justify-center"
            aria-hidden="true"
          >
            <Spinner size={size} variant={variant} />
          </motion.div>
        )}

        {/* Screen reader loading text */}
        {loading && (
          <span className="sr-only" role="status" aria-live="polite">
            {loadingText}
          </span>
        )}

        {/* Content */}
        <motion.span
          animate={{ opacity: loading ? 0 : 1 }}
          className="flex items-center justify-center gap-inherit"
          style={{ gap: "inherit" }}
          aria-hidden={loading}
        >
          {icon && iconPosition === "left" && (
            <motion.span
              aria-hidden="true"
              initial={{ scale: 1 }}
              whileHover={prefersReducedMotion ? {} : { scale: 1.1 }}
              transition={prefersReducedMotion ? { duration: 0 } : springTransition}
            >
              {icon}
            </motion.span>
          )}
          {children}
          {icon && iconPosition === "right" && (
            <motion.span
              aria-hidden="true"
              initial={{ scale: 1 }}
              whileHover={prefersReducedMotion ? {} : { scale: 1.1 }}
              transition={prefersReducedMotion ? { duration: 0 } : springTransition}
            >
              {icon}
            </motion.span>
          )}
        </motion.span>

        {/* Glow effect for primary variant */}
        {variant === "primary" && !isDisabled && !prefersReducedMotion && (
          <motion.span
            className="absolute inset-0 rounded-full pointer-events-none"
            initial={{ opacity: 0 }}
            whileHover={{ opacity: 1 }}
            aria-hidden="true"
            style={{
              background: "radial-gradient(circle at center, rgba(255,102,0,0.3) 0%, transparent 70%)",
            }}
          />
        )}
      </motion.button>
    );
  }
);

Button.displayName = "Button";

// Spinner component for loading state
function Spinner({
  size,
  variant,
}: {
  size: ButtonSize;
  variant: ButtonVariant;
}) {
  const spinnerSizes: Record<ButtonSize, number> = {
    sm: 14,
    md: 18,
    lg: 22,
  };

  const spinnerSize = spinnerSizes[size];
  const strokeColor = variant === "primary" ? "#000000" : "var(--orange)";

  return (
    <motion.svg
      width={spinnerSize}
      height={spinnerSize}
      viewBox="0 0 24 24"
      animate={{ rotate: 360 }}
      transition={{
        duration: 1,
        repeat: Infinity,
        ease: "linear",
      }}
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke={strokeColor}
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeDasharray="60"
        strokeDashoffset="20"
        opacity="0.3"
      />
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke={strokeColor}
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeDasharray="60"
        strokeDashoffset="45"
      />
    </motion.svg>
  );
}

// Icon button variant
interface IconButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  icon: ReactNode;
  size?: ButtonSize;
  variant?: ButtonVariant;
  loading?: boolean;
  /** Required: Accessible label for screen readers */
  "aria-label": string;
  /** Loading state text for screen readers */
  loadingText?: string;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      icon,
      size = "md",
      variant = "ghost",
      loading = false,
      disabled,
      className = "",
      loadingText = "Chargement...",
      "aria-label": ariaLabel,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;
    const prefersReducedMotion = usePrefersReducedMotion();

    const iconSizeClasses: Record<ButtonSize, string> = {
      sm: "w-8 h-8 min-w-[44px] min-h-[44px]",
      md: "w-10 h-10 min-w-[44px] min-h-[44px]",
      lg: "w-12 h-12 min-w-[44px] min-h-[44px]",
    };

    // Motion-safe variants
    const safeVariants = prefersReducedMotion
      ? { initial: {}, hover: {}, tap: {} }
      : {
          initial: { scale: 1 },
          hover: { scale: 1.1, transition: springTransition },
          tap: { scale: 0.9, transition: { duration: 0.1 } },
        };

    return (
      <motion.button
        ref={ref}
        variants={safeVariants}
        initial="initial"
        whileHover={!isDisabled ? "hover" : undefined}
        whileTap={!isDisabled ? "tap" : undefined}
        disabled={isDisabled}
        aria-label={ariaLabel}
        aria-busy={loading}
        aria-disabled={isDisabled}
        className={`
          relative inline-flex items-center justify-center
          rounded-full
          transition-colors duration-200
          focus:outline-none focus-visible:ring-2 focus-visible:ring-orange focus-visible:ring-offset-2 focus-visible:ring-offset-bg
          disabled:cursor-not-allowed disabled:opacity-50
          ${iconSizeClasses[size]}
          ${variantClasses[variant]}
          ${className}
        `}
        {...props}
      >
        {loading ? (
          <>
            <Spinner size={size} variant={variant} />
            <span className="sr-only" role="status" aria-live="polite">
              {loadingText}
            </span>
          </>
        ) : (
          <motion.span
            aria-hidden="true"
            initial={{ scale: 1 }}
            whileHover={prefersReducedMotion ? {} : { rotate: 5 }}
            transition={prefersReducedMotion ? { duration: 0 } : springTransition}
          >
            {icon}
          </motion.span>
        )}
      </motion.button>
    );
  }
);

IconButton.displayName = "IconButton";

export default Button;
