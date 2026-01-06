"use client";

import { useId } from "react";

/**
 * SkipLinks Component - WCAG 2.1 AA Compliant
 *
 * Provides skip navigation links that become visible on focus,
 * allowing keyboard users to bypass repetitive navigation and
 * jump directly to main content sections.
 *
 * @see https://www.w3.org/WAI/WCAG21/Understanding/bypass-blocks.html
 */

export interface SkipLink {
  href: string;
  label: string;
}

interface SkipLinksProps {
  links?: SkipLink[];
  mainContentId?: string;
  className?: string;
}

const defaultLinks: SkipLink[] = [
  { href: "#main-content", label: "Aller au contenu principal" },
  { href: "#main-nav", label: "Aller a la navigation principale" },
];

export default function SkipLinks({
  links = defaultLinks,
  mainContentId = "main-content",
  className = "",
}: SkipLinksProps) {
  const id = useId();

  return (
    <nav
      aria-label="Liens de navigation rapide"
      className={`skip-links ${className}`}
    >
      {links.map((link, index) => (
        <a
          key={`${id}-${index}`}
          href={link.href}
          className="
            sr-only focus:not-sr-only
            fixed top-4 left-4 z-[9999]
            px-6 py-3
            bg-orange text-black
            font-semibold text-base
            rounded-lg
            shadow-lg
            transform -translate-y-full
            focus:translate-y-0
            transition-transform duration-200
            focus:outline-none focus:ring-4 focus:ring-orange-glow
            focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-glow
          "
          onClick={(e) => {
            // Smooth scroll to target
            const target = document.querySelector(link.href);
            if (target) {
              e.preventDefault();
              target.scrollIntoView({ behavior: "smooth", block: "start" });
              // Focus the target element if it's focusable
              if (target instanceof HTMLElement) {
                target.focus({ preventScroll: true });
              }
            }
          }}
        >
          {link.label}
        </a>
      ))}
    </nav>
  );
}

/**
 * MainContent wrapper component that provides the skip link target
 * Adds proper landmark role and focus management
 */
interface MainContentProps {
  children: React.ReactNode;
  id?: string;
  className?: string;
  as?: "main" | "div";
}

export function MainContent({
  children,
  id = "main-content",
  className = "",
  as: Component = "main",
}: MainContentProps) {
  return (
    <Component
      id={id}
      tabIndex={-1}
      role={Component === "div" ? "main" : undefined}
      className={`outline-none focus:outline-none ${className}`}
      aria-label="Contenu principal"
    >
      {children}
    </Component>
  );
}

/**
 * Navigation wrapper that provides the skip link target
 */
interface MainNavigationProps {
  children: React.ReactNode;
  id?: string;
  className?: string;
  "aria-label"?: string;
}

export function MainNavigation({
  children,
  id = "main-nav",
  className = "",
  "aria-label": ariaLabel = "Navigation principale",
}: MainNavigationProps) {
  return (
    <nav
      id={id}
      tabIndex={-1}
      aria-label={ariaLabel}
      className={`outline-none focus:outline-none ${className}`}
    >
      {children}
    </nav>
  );
}
