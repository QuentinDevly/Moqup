"use client";

import { ReactNode, ElementType, ComponentPropsWithoutRef } from "react";

/**
 * VisuallyHidden Component - WCAG 2.1 AA Compliant
 *
 * Hides content visually while keeping it accessible to screen readers.
 * Uses the proven CSS clip pattern that works across all browsers
 * and assistive technologies.
 *
 * Use cases:
 * - Icon-only buttons that need accessible labels
 * - Skip links (when not focused)
 * - Form field descriptions only for screen readers
 * - Table headers for visual designs without visible headers
 * - Additional context for links like "Read more about X"
 *
 * @see https://www.w3.org/WAI/WCAG21/Techniques/css/C7.html
 * @see https://www.a11yproject.com/posts/how-to-hide-content/
 */

type AsProp<C extends ElementType> = {
  as?: C;
};

type PropsToOmit<C extends ElementType, P> = keyof (AsProp<C> & P);

type PolymorphicComponentProp<
  C extends ElementType,
  Props = object
> = React.PropsWithChildren<Props & AsProp<C>> &
  Omit<ComponentPropsWithoutRef<C>, PropsToOmit<C, Props>>;

interface VisuallyHiddenBaseProps {
  /**
   * If true, content becomes visible when focused
   * Useful for skip links
   */
  focusable?: boolean;
  className?: string;
}

type VisuallyHiddenProps<C extends ElementType = "span"> = PolymorphicComponentProp<
  C,
  VisuallyHiddenBaseProps
>;

/**
 * CSS for visually hiding content while keeping it accessible
 * This is the recommended pattern from multiple accessibility resources
 */
const visuallyHiddenStyles = {
  position: "absolute" as const,
  width: "1px",
  height: "1px",
  padding: "0",
  margin: "-1px",
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap" as const,
  border: "0",
};

export default function VisuallyHidden<C extends ElementType = "span">({
  as,
  children,
  focusable = false,
  className = "",
  ...props
}: VisuallyHiddenProps<C>) {
  const Component = as || "span";

  if (focusable) {
    return (
      <Component
        className={`
          sr-only focus:not-sr-only focus:absolute focus:z-50
          focus:p-4 focus:bg-bg-card focus:text-text
          focus:rounded-lg focus:shadow-lg
          focus:outline-none focus:ring-2 focus:ring-orange
          ${className}
        `}
        {...props}
      >
        {children}
      </Component>
    );
  }

  return (
    <Component className={`sr-only ${className}`} style={visuallyHiddenStyles} {...props}>
      {children}
    </Component>
  );
}

/**
 * Inline hidden text for icon buttons
 */
interface IconLabelProps {
  children: ReactNode;
}

export function IconLabel({ children }: IconLabelProps) {
  return <VisuallyHidden>{children}</VisuallyHidden>;
}

/**
 * Hidden text that provides additional context for links
 * Example: "Read more" becomes "Read more about Product Name"
 */
interface LinkContextProps {
  children: ReactNode;
}

export function LinkContext({ children }: LinkContextProps) {
  return (
    <VisuallyHidden>
      <span> - </span>
      {children}
    </VisuallyHidden>
  );
}

/**
 * Hidden heading for sections that don't have visible headings
 * Important for screen reader navigation
 */
interface HiddenHeadingProps {
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  children: ReactNode;
}

export function HiddenHeading({
  level = 2,
  children,
}: HiddenHeadingProps) {
  const HeadingTag = `h${level}` as ElementType;

  return (
    <VisuallyHidden as={HeadingTag}>
      {children}
    </VisuallyHidden>
  );
}

/**
 * Description text for form fields, visible only to screen readers
 */
interface FieldDescriptionProps {
  id: string;
  children: ReactNode;
}

export function FieldDescription({ id, children }: FieldDescriptionProps) {
  return (
    <VisuallyHidden as="span" id={id}>
      {children}
    </VisuallyHidden>
  );
}

/**
 * Loading state announcement
 */
interface LoadingAnnouncementProps {
  isLoading: boolean;
  loadingText?: string;
  loadedText?: string;
}

export function LoadingAnnouncement({
  isLoading,
  loadingText = "Chargement en cours",
  loadedText = "Chargement termine",
}: LoadingAnnouncementProps) {
  return (
    <VisuallyHidden role="status" aria-live="polite" aria-atomic="true">
      {isLoading ? loadingText : loadedText}
    </VisuallyHidden>
  );
}

/**
 * Selection count announcement for lists
 */
interface SelectionAnnouncementProps {
  count: number;
  singular?: string;
  plural?: string;
}

export function SelectionAnnouncement({
  count,
  singular = "element selectionne",
  plural = "elements selectionnes",
}: SelectionAnnouncementProps) {
  if (count === 0) return null;

  return (
    <VisuallyHidden role="status" aria-live="polite">
      {count} {count === 1 ? singular : plural}
    </VisuallyHidden>
  );
}

/**
 * Table caption for visual designs without visible captions
 */
interface HiddenCaptionProps {
  children: ReactNode;
}

export function HiddenCaption({ children }: HiddenCaptionProps) {
  return (
    <caption className="sr-only">
      {children}
    </caption>
  );
}

/**
 * Decorative content marker - hides from assistive technology
 * Use for purely decorative images, icons, or separators
 */
interface DecorativeProps {
  children: ReactNode;
}

export function Decorative({ children }: DecorativeProps) {
  return (
    <span aria-hidden="true" role="presentation">
      {children}
    </span>
  );
}

/**
 * External link indicator for screen readers
 */
export function ExternalLinkIndicator() {
  return (
    <VisuallyHidden>
      (ouvre dans un nouvel onglet)
    </VisuallyHidden>
  );
}
