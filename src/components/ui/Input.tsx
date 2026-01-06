"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  forwardRef,
  InputHTMLAttributes,
  TextareaHTMLAttributes,
  useState,
  ReactNode,
  useId,
} from "react";
import { springTransition } from "@/lib/animations";
import { usePrefersReducedMotion } from "@/hooks/useReducedMotion";

type InputSize = "sm" | "md" | "lg";
type InputState = "default" | "error" | "success";

interface BaseInputProps {
  label?: string;
  error?: string;
  success?: string;
  hint?: string;
  icon?: ReactNode;
  iconPosition?: "left" | "right";
  inputSize?: InputSize;
  state?: InputState;
  fullWidth?: boolean;
  /** Mark field as required with visual indicator */
  required?: boolean;
  /** Additional description for screen readers */
  "aria-describedby"?: string;
}

interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size">,
    BaseInputProps {}

interface TextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "size">,
    BaseInputProps {
  rows?: number;
  autoResize?: boolean;
}

const sizeClasses: Record<InputSize, string> = {
  sm: "px-3 py-2 text-sm",
  md: "px-4 py-3 text-base",
  lg: "px-5 py-4 text-lg",
};

const iconSizeClasses: Record<InputSize, string> = {
  sm: "w-4 h-4",
  md: "w-5 h-5",
  lg: "w-6 h-6",
};

const labelSizeClasses: Record<InputSize, string> = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base",
};

// Input Component
const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      success,
      hint,
      icon,
      iconPosition = "left",
      inputSize = "md",
      state: externalState,
      fullWidth = true,
      className = "",
      onFocus,
      onBlur,
      disabled,
      required,
      id: providedId,
      "aria-describedby": ariaDescribedBy,
      // Exclude props that conflict with Framer Motion
      onDrag: _onDrag,
      onDragStart: _onDragStart,
      onDragEnd: _onDragEnd,
      onDragOver: _onDragOver,
      onDragEnter: _onDragEnter,
      onDragLeave: _onDragLeave,
      onAnimationStart: _onAnimationStart,
      onAnimationEnd: _onAnimationEnd,
      ...props
    },
    ref
  ) => {
    const [isFocused, setIsFocused] = useState(false);
    const generatedId = useId();
    const inputId = providedId || generatedId;
    const errorId = `${inputId}-error`;
    const hintId = `${inputId}-hint`;
    const prefersReducedMotion = usePrefersReducedMotion();

    // Determine state
    const state: InputState = externalState || (error ? "error" : success ? "success" : "default");

    // Build aria-describedby
    const describedByParts = [
      ariaDescribedBy,
      error ? errorId : null,
      hint && !error ? hintId : null,
    ].filter(Boolean);
    const describedBy = describedByParts.length > 0 ? describedByParts.join(" ") : undefined;

    const stateStyles = {
      default: {
        border: isFocused ? "border-orange" : "border-border",
        shadow: isFocused
          ? "shadow-[0_0_0_3px_rgba(255,102,0,0.1)]"
          : "shadow-sm",
        labelColor: isFocused ? "text-orange" : "text-text",
      },
      error: {
        border: "border-error",
        shadow: "shadow-[0_0_0_3px_rgba(255,59,48,0.1)]",
        labelColor: "text-error",
      },
      success: {
        border: "border-success",
        shadow: "shadow-[0_0_0_3px_rgba(0,210,106,0.1)]",
        labelColor: "text-success",
      },
    };

    const styles = stateStyles[state];

    return (
      <div className={`${fullWidth ? "w-full" : ""}`}>
        {/* Label */}
        {label && (
          <motion.label
            htmlFor={inputId}
            animate={prefersReducedMotion ? {} : {
              color: isFocused ? "var(--orange)" : "var(--text)",
            }}
            transition={{ duration: 0.2 }}
            className={`block font-medium mb-2 ${labelSizeClasses[inputSize]} ${styles.labelColor}`}
          >
            {label}
            {required && (
              <span className="text-error ml-1" aria-hidden="true">*</span>
            )}
            {required && (
              <span className="sr-only"> (champ obligatoire)</span>
            )}
          </motion.label>
        )}

        {/* Input wrapper */}
        <div className="relative">
          {/* Left icon */}
          {icon && iconPosition === "left" && (
            <motion.div
              aria-hidden="true"
              animate={prefersReducedMotion ? {} : {
                color: isFocused ? "var(--orange)" : "var(--text-muted)",
              }}
              className={`absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none ${iconSizeClasses[inputSize]}`}
            >
              {icon}
            </motion.div>
          )}

          {/* Input */}
          <motion.input
            ref={ref}
            id={inputId}
            aria-invalid={state === "error"}
            aria-required={required}
            aria-describedby={describedBy}
            animate={prefersReducedMotion ? {} : {
              borderColor: state === "error"
                ? "var(--error)"
                : state === "success"
                ? "var(--success)"
                : isFocused
                ? "var(--orange)"
                : "var(--border)",
            }}
            transition={{ duration: 0.2 }}
            onFocus={(e) => {
              setIsFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setIsFocused(false);
              onBlur?.(e);
            }}
            disabled={disabled}
            required={required}
            className={`
              w-full
              bg-bg-elevated
              border rounded-xl
              text-text
              placeholder:text-text-muted
              transition-shadow duration-200
              focus:outline-none focus-visible:ring-2 focus-visible:ring-orange focus-visible:ring-offset-2
              disabled:opacity-50 disabled:cursor-not-allowed
              ${sizeClasses[inputSize]}
              ${icon && iconPosition === "left" ? "pl-11" : ""}
              ${icon && iconPosition === "right" ? "pr-11" : ""}
              ${styles.border}
              ${styles.shadow}
              ${className}
            `}
            {...props}
          />

          {/* Right icon */}
          {icon && iconPosition === "right" && (
            <motion.div
              aria-hidden="true"
              animate={prefersReducedMotion ? {} : {
                color: isFocused ? "var(--orange)" : "var(--text-muted)",
              }}
              className={`absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none ${iconSizeClasses[inputSize]}`}
            >
              {icon}
            </motion.div>
          )}

          {/* State icons */}
          {(state === "error" || state === "success") && (
            <motion.div
              aria-hidden="true"
              initial={prefersReducedMotion ? {} : { scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className={`absolute right-4 top-1/2 -translate-y-1/2 ${iconSizeClasses[inputSize]}`}
            >
              {state === "error" && (
                <svg viewBox="0 0 20 20" fill="var(--error)" role="img" aria-label="Erreur">
                  <circle cx="10" cy="10" r="9" stroke="var(--error)" strokeWidth="2" fill="none" />
                  <path d="M10 6v5M10 14v0" stroke="var(--error)" strokeWidth="2" strokeLinecap="round" fill="none" />
                </svg>
              )}
              {state === "success" && (
                <svg viewBox="0 0 20 20" fill="var(--success)" role="img" aria-label="Succes">
                  <circle cx="10" cy="10" r="9" stroke="var(--success)" strokeWidth="2" fill="none" />
                  <motion.path
                    d="M6 10l3 3 5-6"
                    stroke="var(--success)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                    initial={prefersReducedMotion ? {} : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.3 }}
                  />
                </svg>
              )}
            </motion.div>
          )}
        </div>

        {/* Error/Success/Hint messages */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.p
              id={errorId}
              role="alert"
              aria-live="polite"
              key="error"
              initial={prefersReducedMotion ? {} : { opacity: 0, y: -5, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={prefersReducedMotion ? {} : { opacity: 0, y: -5, height: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              className="mt-2 text-sm text-error flex items-center gap-2"
            >
              <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="2" fill="none" />
                <path d="M10 6v5M10 14v0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
              </svg>
              {error}
            </motion.p>
          )}
          {success && !error && (
            <motion.p
              key="success"
              role="status"
              initial={prefersReducedMotion ? {} : { opacity: 0, y: -5, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={prefersReducedMotion ? {} : { opacity: 0, y: -5, height: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              className="mt-2 text-sm text-success"
            >
              {success}
            </motion.p>
          )}
          {hint && !error && !success && (
            <motion.p
              id={hintId}
              key="hint"
              initial={prefersReducedMotion ? {} : { opacity: 0, y: -5, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={prefersReducedMotion ? {} : { opacity: 0, y: -5, height: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              className="mt-2 text-sm text-text-muted"
            >
              {hint}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

Input.displayName = "Input";

// Textarea Component
const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      error,
      success,
      hint,
      inputSize = "md",
      state: externalState,
      fullWidth = true,
      rows = 4,
      autoResize = false,
      className = "",
      onFocus,
      onBlur,
      onChange,
      disabled,
      // Exclude props that conflict with Framer Motion
      onDrag: _onDrag2,
      onDragStart: _onDragStart2,
      onDragEnd: _onDragEnd2,
      onDragOver: _onDragOver2,
      onDragEnter: _onDragEnter2,
      onDragLeave: _onDragLeave2,
      onAnimationStart: _onAnimationStart2,
      onAnimationEnd: _onAnimationEnd2,
      ...props
    },
    ref
  ) => {
    const [isFocused, setIsFocused] = useState(false);

    const state: InputState = externalState || (error ? "error" : success ? "success" : "default");

    const stateStyles = {
      default: {
        border: isFocused ? "border-orange" : "border-border",
        shadow: isFocused
          ? "shadow-[0_0_0_3px_rgba(255,102,0,0.1)]"
          : "shadow-sm",
      },
      error: {
        border: "border-error",
        shadow: "shadow-[0_0_0_3px_rgba(255,59,48,0.1)]",
      },
      success: {
        border: "border-success",
        shadow: "shadow-[0_0_0_3px_rgba(0,210,106,0.1)]",
      },
    };

    const styles = stateStyles[state];

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      if (autoResize) {
        e.target.style.height = "auto";
        e.target.style.height = `${e.target.scrollHeight}px`;
      }
      onChange?.(e);
    };

    return (
      <div className={`${fullWidth ? "w-full" : ""}`}>
        {label && (
          <motion.label
            animate={{
              color: isFocused ? "var(--orange)" : "var(--text)",
            }}
            transition={{ duration: 0.2 }}
            className={`block font-medium mb-2 ${labelSizeClasses[inputSize]}`}
          >
            {label}
          </motion.label>
        )}

        <motion.textarea
          ref={ref}
          rows={rows}
          animate={{
            borderColor: state === "error"
              ? "var(--error)"
              : state === "success"
              ? "var(--success)"
              : isFocused
              ? "var(--orange)"
              : "var(--border)",
          }}
          transition={{ duration: 0.2 }}
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          onChange={handleChange}
          disabled={disabled}
          className={`
            w-full
            bg-bg-elevated
            border rounded-xl
            text-text
            placeholder:text-text-muted
            transition-shadow duration-200
            focus:outline-none
            resize-none
            disabled:opacity-50 disabled:cursor-not-allowed
            ${sizeClasses[inputSize]}
            ${styles.border}
            ${styles.shadow}
            ${className}
          `}
          {...props}
        />

        <AnimatePresence mode="wait">
          {(error || success || hint) && (
            <motion.p
              key={error || success || hint}
              initial={{ opacity: 0, y: -5, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -5, height: 0 }}
              transition={{ duration: 0.2 }}
              className={`mt-2 text-sm ${
                error
                  ? "text-error"
                  : success
                  ? "text-success"
                  : "text-text-muted"
              }`}
            >
              {error || success || hint}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

Textarea.displayName = "Textarea";

// Search Input Component
interface SearchInputProps extends Omit<InputProps, "icon" | "iconPosition"> {
  onSearch?: (value: string) => void;
  loading?: boolean;
}

const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ onSearch, loading, ...props }, ref) => {
    return (
      <Input
        ref={ref}
        type="search"
        icon={
          loading ? (
            <motion.svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            >
              <circle
                cx="10"
                cy="10"
                r="8"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeDasharray="50"
                strokeDashoffset="20"
              />
            </motion.svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="2" />
              <path d="M12 12l6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          )
        }
        iconPosition="left"
        {...props}
      />
    );
  }
);

SearchInput.displayName = "SearchInput";

// Password Input with toggle visibility
interface PasswordInputProps extends Omit<InputProps, "type"> {}

const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  (props, ref) => {
    const [showPassword, setShowPassword] = useState(false);

    return (
      <div className="relative">
        <Input
          ref={ref}
          type={showPassword ? "text" : "password"}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-4 top-[calc(50%+0.75rem)] -translate-y-1/2 text-text-muted hover:text-text transition-colors"
          tabIndex={-1}
        >
          {showPassword ? (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                d="M2.5 10s3-6 7.5-6 7.5 6 7.5 6-3 6-7.5 6-7.5-6-7.5-6z"
                stroke="currentColor"
                strokeWidth="2"
              />
              <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="2" />
              <path d="M3 17L17 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                d="M2.5 10s3-6 7.5-6 7.5 6 7.5 6-3 6-7.5 6-7.5-6-7.5-6z"
                stroke="currentColor"
                strokeWidth="2"
              />
              <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="2" />
            </svg>
          )}
        </button>
      </div>
    );
  }
);

PasswordInput.displayName = "PasswordInput";

export { Input, Textarea, SearchInput, PasswordInput };
export default Input;
