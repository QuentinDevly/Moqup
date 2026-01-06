"use client";

import {
  createContext,
  useContext,
  useCallback,
  useState,
  ReactNode,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toastVariants } from "@/lib/animations";

// Toast types
export type ToastType = "success" | "error" | "warning" | "info";

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface ToastContextValue {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, "id">) => string;
  removeToast: (id: string) => void;
  success: (title: string, message?: string) => string;
  error: (title: string, message?: string) => string;
  warning: (title: string, message?: string) => string;
  info: (title: string, message?: string) => string;
}

const ToastContext = createContext<ToastContextValue | null>(null);

// Hook to use toast
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

// Toast Provider
interface ToastProviderProps {
  children: ReactNode;
  maxToasts?: number;
  defaultDuration?: number;
}

export function ToastProvider({
  children,
  maxToasts = 5,
  defaultDuration = 5000,
}: ToastProviderProps) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback(
    (toast: Omit<Toast, "id">) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const newToast: Toast = {
        ...toast,
        id,
        duration: toast.duration ?? defaultDuration,
      };

      setToasts((prev) => {
        const updated = [...prev, newToast];
        // Keep only maxToasts
        if (updated.length > maxToasts) {
          return updated.slice(-maxToasts);
        }
        return updated;
      });

      return id;
    },
    [maxToasts, defaultDuration]
  );

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  // Convenience methods
  const success = useCallback(
    (title: string, message?: string) => addToast({ type: "success", title, message }),
    [addToast]
  );

  const error = useCallback(
    (title: string, message?: string) => addToast({ type: "error", title, message }),
    [addToast]
  );

  const warning = useCallback(
    (title: string, message?: string) => addToast({ type: "warning", title, message }),
    [addToast]
  );

  const info = useCallback(
    (title: string, message?: string) => addToast({ type: "info", title, message }),
    [addToast]
  );

  return (
    <ToastContext.Provider
      value={{ toasts, addToast, removeToast, success, error, warning, info }}
    >
      {children}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </ToastContext.Provider>
  );
}

// Toast Container
interface ToastContainerProps {
  toasts: Toast[];
  removeToast: (id: string) => void;
}

function ToastContainer({ toasts, removeToast }: ToastContainerProps) {
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-3 max-w-md w-full pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast, index) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            onDismiss={() => removeToast(toast.id)}
            index={index}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

// Individual Toast Item
interface ToastItemProps {
  toast: Toast;
  onDismiss: () => void;
  index: number;
}

function ToastItem({ toast, onDismiss, index }: ToastItemProps) {
  const [isPaused, setIsPaused] = useState(false);

  // Type-specific styles
  const typeStyles: Record<ToastType, { bg: string; border: string; icon: ReactNode }> = {
    success: {
      bg: "bg-success/10",
      border: "border-success/30",
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-success">
          <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="2" />
          <path d="M6 10l3 3 5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    error: {
      bg: "bg-error/10",
      border: "border-error/30",
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-error">
          <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="2" />
          <path d="M10 6v5M10 14v0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ),
    },
    warning: {
      bg: "bg-warning/10",
      border: "border-warning/30",
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-warning">
          <path d="M10 2L1 18h18L10 2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 8v4M10 15v0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ),
    },
    info: {
      bg: "bg-orange/10",
      border: "border-orange/30",
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-orange">
          <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="2" />
          <path d="M10 9v5M10 6v0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ),
    },
  };

  const styles = typeStyles[toast.type];

  return (
    <motion.div
      layout
      variants={toastVariants}
      initial="initial"
      animate="enter"
      exit="exit"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className={`
        pointer-events-auto
        relative overflow-hidden
        ${styles.bg}
        border ${styles.border}
        backdrop-blur-lg
        rounded-xl
        shadow-lg
      `}
      style={{
        // Stacking effect
        scale: 1 - index * 0.02,
        opacity: 1 - index * 0.1,
      }}
    >
      <div className="p-4 flex items-start gap-3">
        {/* Icon */}
        <div className="shrink-0 mt-0.5">{styles.icon}</div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-text text-sm">{toast.title}</p>
          {toast.message && (
            <p className="text-text-secondary text-sm mt-0.5">{toast.message}</p>
          )}
          {toast.action && (
            <button
              onClick={toast.action.onClick}
              className="mt-2 text-sm font-medium text-orange hover:text-orange-light transition-colors"
            >
              {toast.action.label}
            </button>
          )}
        </div>

        {/* Dismiss button */}
        <button
          onClick={onDismiss}
          className="shrink-0 p-1 rounded-lg text-text-muted hover:text-text hover:bg-white/5 transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M4 4l8 8M12 4l-8 8"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      {/* Auto-dismiss progress bar */}
      {toast.duration && toast.duration > 0 && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10 overflow-hidden">
          <motion.div
            className="h-full bg-current"
            style={{
              backgroundColor:
                toast.type === "success"
                  ? "var(--success)"
                  : toast.type === "error"
                  ? "var(--error)"
                  : toast.type === "warning"
                  ? "var(--warning)"
                  : "var(--orange)",
            }}
            initial={{ width: "100%" }}
            animate={{ width: isPaused ? undefined : "0%" }}
            transition={{
              duration: toast.duration / 1000,
              ease: "linear",
            }}
            onAnimationComplete={() => {
              if (!isPaused) {
                onDismiss();
              }
            }}
          />
        </div>
      )}
    </motion.div>
  );
}

// Standalone toast function (for use outside of React components)
let toastFn: ToastContextValue | null = null;

export function setToastFn(fn: ToastContextValue) {
  toastFn = fn;
}

export const toast = {
  success: (title: string, message?: string) => toastFn?.success(title, message),
  error: (title: string, message?: string) => toastFn?.error(title, message),
  warning: (title: string, message?: string) => toastFn?.warning(title, message),
  info: (title: string, message?: string) => toastFn?.info(title, message),
};

export default ToastProvider;
