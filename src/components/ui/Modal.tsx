"use client";

import { motion, AnimatePresence } from "framer-motion";
import { ReactNode, useEffect, useRef, useId } from "react";
import { overlayVariants, modalVariants } from "@/lib/animations";
import FocusTrap from "@/components/accessibility/FocusTrap";
import { usePrefersReducedMotion } from "@/hooks/useReducedMotion";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
  showCloseButton?: boolean;
  className?: string;
  /** Accessible title for screen readers */
  "aria-label"?: string;
  /** ID of the element that labels the modal */
  "aria-labelledby"?: string;
  /** ID of the element that describes the modal */
  "aria-describedby"?: string;
  /** Role of the modal (dialog or alertdialog) */
  role?: "dialog" | "alertdialog";
}

const sizeClasses = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  full: "max-w-4xl",
};

export default function Modal({
  isOpen,
  onClose,
  children,
  size = "md",
  closeOnOverlayClick = true,
  closeOnEscape = true,
  showCloseButton = true,
  className = "",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  role = "dialog",
}: ModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const modalId = useId();
  const titleId = ariaLabelledBy || `${modalId}-title`;
  const descriptionId = ariaDescribedBy || `${modalId}-description`;

  // Handle escape key
  useEffect(() => {
    if (!closeOnEscape) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose, closeOnEscape]);

  // Lock body scroll and manage focus when modal is open
  useEffect(() => {
    if (isOpen) {
      // Save currently focused element
      previousFocusRef.current = document.activeElement as HTMLElement;

      // Lock body scroll
      document.body.style.overflow = "hidden";

      // Mark main content as inert for screen readers
      const mainContent = document.getElementById("main-content");
      if (mainContent) {
        mainContent.setAttribute("inert", "");
        mainContent.setAttribute("aria-hidden", "true");
      }
    } else {
      document.body.style.overflow = "";

      // Remove inert from main content
      const mainContent = document.getElementById("main-content");
      if (mainContent) {
        mainContent.removeAttribute("inert");
        mainContent.removeAttribute("aria-hidden");
      }

      // Restore focus to previously focused element
      if (previousFocusRef.current && document.body.contains(previousFocusRef.current)) {
        previousFocusRef.current.focus();
      }
    }

    return () => {
      document.body.style.overflow = "";
      const mainContent = document.getElementById("main-content");
      if (mainContent) {
        mainContent.removeAttribute("inert");
        mainContent.removeAttribute("aria-hidden");
      }
    };
  }, [isOpen]);

  // Get animation variants based on reduced motion preference
  const getVariants = (variants: typeof overlayVariants) => {
    if (prefersReducedMotion) {
      return {
        initial: { opacity: 0 },
        enter: { opacity: 1, transition: { duration: 0 } },
        exit: { opacity: 0, transition: { duration: 0 } },
      };
    }
    return variants;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="presentation"
        >
          {/* Overlay */}
          <motion.div
            variants={getVariants(overlayVariants)}
            initial="initial"
            animate="enter"
            exit="exit"
            onClick={closeOnOverlayClick ? onClose : undefined}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Modal with Focus Trap */}
          <FocusTrap active={isOpen} onEscape={closeOnEscape ? onClose : undefined}>
            <motion.div
              ref={modalRef}
              role={role}
              aria-modal="true"
              aria-label={ariaLabel}
              aria-labelledby={!ariaLabel ? titleId : undefined}
              aria-describedby={ariaDescribedBy ? descriptionId : undefined}
              variants={getVariants(modalVariants)}
              initial="initial"
              animate="enter"
              exit="exit"
              className={`
                relative w-full ${sizeClasses[size]}
                bg-bg-card
                border border-border
                rounded-2xl
                shadow-2xl
                overflow-hidden
                focus:outline-none
                ${className}
              `}
              onClick={(e) => e.stopPropagation()}
              tabIndex={-1}
            >
              {/* Close button */}
              {showCloseButton && (
                <motion.button
                  whileHover={prefersReducedMotion ? {} : { scale: 1.1 }}
                  whileTap={prefersReducedMotion ? {} : { scale: 0.9 }}
                  onClick={onClose}
                  aria-label="Fermer la fenetre"
                  className="absolute top-4 right-4 z-10 p-2 rounded-xl text-text-muted hover:text-text hover:bg-bg-subtle transition-colors focus-visible:ring-2 focus-visible:ring-orange focus-visible:ring-offset-2"
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path
                      d="M5 5l10 10M15 5l-10 10"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </motion.button>
              )}

              {children}
            </motion.div>
          </FocusTrap>
        </div>
      )}
    </AnimatePresence>
  );
}

// Modal Header
interface ModalHeaderProps {
  children: ReactNode;
  className?: string;
}

export function ModalHeader({ children, className = "" }: ModalHeaderProps) {
  return (
    <div className={`p-6 pb-0 ${className}`}>
      {children}
    </div>
  );
}

// Modal Title
interface ModalTitleProps {
  children: ReactNode;
  className?: string;
  id?: string;
  as?: "h1" | "h2" | "h3" | "h4";
}

export function ModalTitle({
  children,
  className = "",
  id,
  as: Component = "h2",
}: ModalTitleProps) {
  const prefersReducedMotion = usePrefersReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? {} : { opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={prefersReducedMotion ? { duration: 0 } : { delay: 0.1 }}
    >
      <Component
        id={id}
        className={`text-xl font-semibold text-text ${className}`}
      >
        {children}
      </Component>
    </motion.div>
  );
}

// Modal Description
interface ModalDescriptionProps {
  children: ReactNode;
  className?: string;
}

export function ModalDescription({ children, className = "" }: ModalDescriptionProps) {
  return (
    <motion.p
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.15 }}
      className={`text-sm text-text-muted mt-1 ${className}`}
    >
      {children}
    </motion.p>
  );
}

// Modal Content
interface ModalContentProps {
  children: ReactNode;
  className?: string;
}

export function ModalContent({ children, className = "" }: ModalContentProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className={`p-6 ${className}`}
    >
      {children}
    </motion.div>
  );
}

// Modal Footer
interface ModalFooterProps {
  children: ReactNode;
  className?: string;
}

export function ModalFooter({ children, className = "" }: ModalFooterProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.25 }}
      className={`p-6 pt-0 flex items-center justify-end gap-3 ${className}`}
    >
      {children}
    </motion.div>
  );
}
