"use client";

import { motion, AnimatePresence } from "framer-motion";
import { ReactNode, useState, useRef, useEffect } from "react";

interface DropdownMenuProps {
  trigger: ReactNode;
  children: ReactNode;
  align?: "left" | "right" | "center";
  className?: string;
}

export default function DropdownMenu({
  trigger,
  children,
  align = "right",
  className = "",
}: DropdownMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  // Close on escape
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
    }
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen]);

  const alignClasses = {
    left: "left-0",
    right: "right-0",
    center: "left-1/2 -translate-x-1/2",
  };

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      {/* Trigger */}
      <div onClick={() => setIsOpen(!isOpen)} className="cursor-pointer">
        {trigger}
      </div>

      {/* Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -5 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -5 }}
            transition={{
              type: "spring",
              stiffness: 400,
              damping: 30,
            }}
            className={`
              absolute z-50 mt-2
              min-w-[180px]
              bg-bg-card
              border border-border
              rounded-xl
              shadow-xl
              py-2
              overflow-hidden
              ${alignClasses[align]}
            `}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Dropdown Menu Item
interface DropdownMenuItemProps {
  children: ReactNode;
  icon?: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  danger?: boolean;
  className?: string;
}

export function DropdownMenuItem({
  children,
  icon,
  onClick,
  disabled = false,
  danger = false,
  className = "",
}: DropdownMenuItemProps) {
  return (
    <motion.button
      whileHover={!disabled ? { backgroundColor: "var(--bg-subtle)" } : undefined}
      whileTap={!disabled ? { scale: 0.98 } : undefined}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      className={`
        w-full px-4 py-2.5
        flex items-center gap-3
        text-sm text-left
        transition-colors
        ${disabled
          ? "opacity-50 cursor-not-allowed"
          : danger
          ? "text-error hover:bg-error/10"
          : "text-text hover:text-orange"
        }
        ${className}
      `}
    >
      {icon && (
        <span className={danger ? "text-error" : "text-text-muted"}>
          {icon}
        </span>
      )}
      {children}
    </motion.button>
  );
}

// Dropdown Menu Separator
export function DropdownMenuSeparator() {
  return <div className="my-2 border-t border-border" />;
}
