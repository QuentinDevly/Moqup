"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import {
  type BrandingConfig,
  DEFAULT_BRANDING,
  generateCssVariables,
  generateFontImports,
} from "@/lib/branding-client";

interface BrandingContextValue {
  branding: BrandingConfig;
  workspaceName: string;
  isLoaded: boolean;
  showPoweredBy: boolean;
  updateBranding: (updates: Partial<BrandingConfig>) => void;
}

const BrandingContext = createContext<BrandingContextValue | null>(null);

interface BrandingProviderProps {
  children: ReactNode;
  initialBranding?: Partial<BrandingConfig>;
  workspaceName?: string;
  showPoweredBy?: boolean;
}

export function BrandingProvider({
  children,
  initialBranding,
  workspaceName = "Moqup",
  showPoweredBy = true,
}: BrandingProviderProps) {
  const [branding, setBranding] = useState<BrandingConfig>({
    ...DEFAULT_BRANDING,
    ...initialBranding,
  });
  const [isLoaded, setIsLoaded] = useState(false);

  // Apply branding styles on mount and update
  useEffect(() => {
    applyBrandingStyles(branding);
    setIsLoaded(true);
  }, [branding]);

  // Load Google Fonts
  useEffect(() => {
    const fonts = [
      branding.fontHeading,
      branding.fontBody,
      branding.fontMono,
    ].filter(Boolean) as string[];

    if (fonts.length > 0) {
      loadGoogleFonts(fonts);
    }
  }, [branding.fontHeading, branding.fontBody, branding.fontMono]);

  const updateBranding = (updates: Partial<BrandingConfig>) => {
    setBranding((prev) => ({ ...prev, ...updates }));
  };

  return (
    <BrandingContext.Provider
      value={{
        branding,
        workspaceName,
        isLoaded,
        showPoweredBy: branding.showPoweredBy ?? showPoweredBy,
        updateBranding,
      }}
    >
      {children}
    </BrandingContext.Provider>
  );
}

export function useBranding() {
  const context = useContext(BrandingContext);
  if (!context) {
    // Return default values if not in provider (for non-branded pages)
    return {
      branding: DEFAULT_BRANDING,
      workspaceName: "Moqup",
      isLoaded: true,
      showPoweredBy: true,
      updateBranding: () => {},
    };
  }
  return context;
}

// Apply CSS variables to document
function applyBrandingStyles(branding: BrandingConfig) {
  const styleId = "branding-styles";
  let styleEl = document.getElementById(styleId) as HTMLStyleElement;

  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }

  const cssVars = generateCssVariables(branding);

  styleEl.textContent = `
    :root {
      ${cssVars}
      --font-heading: "${branding.fontHeading}", system-ui, sans-serif;
      --font-body: "${branding.fontBody}", system-ui, sans-serif;
      --font-mono: "${branding.fontMono || "monospace"}", monospace;
    }

    ${branding.customCss || ""}
  `;
}

// Load Google Fonts dynamically
function loadGoogleFonts(fonts: string[]) {
  const uniqueFonts = [...new Set(fonts)];
  const fontParams = uniqueFonts
    .map((font) => `family=${encodeURIComponent(font)}:wght@400;500;600;700`)
    .join("&");

  if (!fontParams) return;

  const fontUrl = `https://fonts.googleapis.com/css2?${fontParams}&display=swap`;
  const existingLink = document.querySelector(`link[href="${fontUrl}"]`);

  if (!existingLink) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = fontUrl;
    link.setAttribute("data-branding-fonts", "true");
    document.head.appendChild(link);
  }
}

// Server-side helper to generate branding head tags
export function generateBrandingHead(branding: Partial<BrandingConfig>): string {
  const config = { ...DEFAULT_BRANDING, ...branding };
  const cssVars = generateCssVariables(config);
  const fontUrl = generateFontImports([
    config.fontHeading,
    config.fontBody,
    config.fontMono || "",
  ]);

  let head = "";

  // Favicon
  if (config.faviconUrl) {
    head += `<link rel="icon" href="${config.faviconUrl}" />`;
  }

  // Google Fonts
  if (fontUrl) {
    head += `<link rel="preconnect" href="https://fonts.googleapis.com">`;
    head += `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`;
    head += `<link rel="stylesheet" href="${fontUrl}">`;
  }

  // CSS Variables
  head += `<style>
    :root {
      ${cssVars}
      --font-heading: "${config.fontHeading}", system-ui, sans-serif;
      --font-body: "${config.fontBody}", system-ui, sans-serif;
      --font-mono: "${config.fontMono || "monospace"}", monospace;
    }
    ${config.customCss || ""}
  </style>`;

  return head;
}

// Hook to get primary color with good contrast
export function useBrandingColors() {
  const { branding } = useBranding();

  return {
    primary: branding.primaryColor,
    secondary: branding.secondaryColor || "#1a1a1a",
    accent: branding.accentColor || branding.primaryColor,
    success: branding.successColor || "#10b981",
    warning: branding.warningColor || "#f59e0b",
    error: branding.errorColor || "#ef4444",
    // Get text color that contrasts with primary
    primaryText: getContrastColor(branding.primaryColor),
  };
}

function getContrastColor(hexColor: string): string {
  const hex = hexColor.replace("#", "");
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? "#000000" : "#ffffff";
}

// Component to render powered by footer
export function PoweredByMoqup() {
  const { showPoweredBy, branding } = useBranding();

  if (!showPoweredBy) return null;

  return (
    <div className="text-center py-4">
      <a
        href="https://moqup.io"
        target="_blank"
        rel="noopener noreferrer"
        className="text-text-muted hover:text-text text-sm transition-colors inline-flex items-center gap-1"
      >
        Propulse par{" "}
        <span className="font-semibold text-[#ff6600]">Moqup</span>
      </a>
    </div>
  );
}

// Component to apply branding to page
export function BrandedPage({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const { branding, isLoaded } = useBranding();

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div
          className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
          style={{ borderColor: branding.primaryColor }}
        />
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen ${className}`}
      style={{
        fontFamily: `"${branding.fontBody}", system-ui, sans-serif`,
      }}
    >
      {children}
    </div>
  );
}

// Branded button component
export function BrandedButton({
  children,
  variant = "primary",
  className = "",
  ...props
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
  className?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { branding } = useBranding();
  const textColor = getContrastColor(branding.primaryColor);

  const baseStyles = "px-4 py-2 rounded-lg font-medium transition-all";

  const variantStyles = {
    primary: {
      backgroundColor: branding.primaryColor,
      color: textColor,
    },
    secondary: {
      backgroundColor: "transparent",
      border: `1px solid ${branding.primaryColor}`,
      color: branding.primaryColor,
    },
    ghost: {
      backgroundColor: "transparent",
      color: branding.primaryColor,
    },
  };

  return (
    <button
      className={`${baseStyles} ${className}`}
      style={variantStyles[variant]}
      {...props}
    >
      {children}
    </button>
  );
}

// Branded logo component
export function BrandedLogo({
  size = "medium",
  className = "",
}: {
  size?: "small" | "medium" | "large";
  className?: string;
}) {
  const { branding, workspaceName } = useBranding();

  const sizeClasses = {
    small: "w-8 h-8",
    medium: "w-11 h-11",
    large: "w-16 h-16",
  };

  const textColor = getContrastColor(branding.primaryColor);

  if (branding.logoUrl) {
    return (
      <img
        src={branding.logoUrl}
        alt={workspaceName}
        className={`${sizeClasses[size]} rounded-xl object-contain ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClasses[size]} rounded-xl flex items-center justify-center ${className}`}
      style={{
        backgroundColor: branding.primaryColor,
        color: textColor,
      }}
    >
      <span
        className="font-bold"
        style={{
          fontSize: size === "small" ? "1rem" : size === "large" ? "1.75rem" : "1.25rem",
        }}
      >
        {workspaceName.charAt(0).toUpperCase()}
      </span>
    </div>
  );
}
