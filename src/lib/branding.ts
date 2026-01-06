// =====================================================
// BRANDING LIBRARY
// White-label branding utilities and types
// =====================================================

import { createClient } from "@/lib/supabase/server";

// Google Fonts available for white-label
export const GOOGLE_FONTS = [
  { name: "Inter", value: "Inter", category: "sans-serif" },
  { name: "Roboto", value: "Roboto", category: "sans-serif" },
  { name: "Open Sans", value: "Open Sans", category: "sans-serif" },
  { name: "Lato", value: "Lato", category: "sans-serif" },
  { name: "Montserrat", value: "Montserrat", category: "sans-serif" },
  { name: "Poppins", value: "Poppins", category: "sans-serif" },
  { name: "Source Sans Pro", value: "Source Sans 3", category: "sans-serif" },
  { name: "Nunito", value: "Nunito", category: "sans-serif" },
  { name: "Raleway", value: "Raleway", category: "sans-serif" },
  { name: "Work Sans", value: "Work Sans", category: "sans-serif" },
  { name: "DM Sans", value: "DM Sans", category: "sans-serif" },
  { name: "Plus Jakarta Sans", value: "Plus Jakarta Sans", category: "sans-serif" },
  { name: "Manrope", value: "Manrope", category: "sans-serif" },
  { name: "Space Grotesk", value: "Space Grotesk", category: "sans-serif" },
  { name: "Outfit", value: "Outfit", category: "sans-serif" },
  { name: "Playfair Display", value: "Playfair Display", category: "serif" },
  { name: "Merriweather", value: "Merriweather", category: "serif" },
  { name: "Lora", value: "Lora", category: "serif" },
  { name: "PT Serif", value: "PT Serif", category: "serif" },
  { name: "Libre Baskerville", value: "Libre Baskerville", category: "serif" },
  { name: "Fira Code", value: "Fira Code", category: "monospace" },
  { name: "JetBrains Mono", value: "JetBrains Mono", category: "monospace" },
  { name: "Source Code Pro", value: "Source Code Pro", category: "monospace" },
] as const;

export type GoogleFont = typeof GOOGLE_FONTS[number];

// Default branding configuration
export const DEFAULT_BRANDING: BrandingConfig = {
  primaryColor: "#ff6600",
  secondaryColor: "#1a1a1a",
  accentColor: "#ff8533",
  successColor: "#10b981",
  warningColor: "#f59e0b",
  errorColor: "#ef4444",
  fontHeading: "Inter",
  fontBody: "Inter",
  fontMono: "Fira Code",
  logoUrl: null,
  logoDarkUrl: null,
  logoLightUrl: null,
  logoIconUrl: null,
  faviconUrl: null,
  showPoweredBy: true,
  loginTitle: null,
  loginSubtitle: null,
  loginBackgroundUrl: null,
  loginBackgroundOverlay: 0.7,
  loginLogoSize: "medium",
  portalTitle: null,
  portalWelcomeMessage: null,
  portalFooterText: null,
  reportLogoUrl: null,
  reportHeaderText: null,
  reportFooterText: null,
  customCss: null,
  customHeadScripts: null,
  emailFromName: null,
  emailFromAddress: null,
  emailReplyTo: null,
  emailLogoUrl: null,
  emailFooterText: null,
};

// Branding configuration type
export interface BrandingConfig {
  // Colors
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string | null;
  successColor?: string;
  warningColor?: string;
  errorColor?: string;

  // Typography
  fontHeading: string;
  fontBody: string;
  fontMono?: string;

  // Logos
  logoUrl: string | null;
  logoDarkUrl?: string | null;
  logoLightUrl?: string | null;
  logoIconUrl?: string | null;
  faviconUrl?: string | null;

  // Powered by
  showPoweredBy: boolean;

  // Login page
  loginTitle?: string | null;
  loginSubtitle?: string | null;
  loginBackgroundUrl?: string | null;
  loginBackgroundOverlay?: number;
  loginLogoSize?: "small" | "medium" | "large";

  // Portal customization
  portalTitle?: string | null;
  portalWelcomeMessage?: string | null;
  portalFooterText?: string | null;

  // Report customization
  reportLogoUrl?: string | null;
  reportHeaderText?: string | null;
  reportFooterText?: string | null;

  // Custom code (Enterprise)
  customCss?: string | null;
  customHeadScripts?: string | null;

  // Email branding
  emailFromName?: string | null;
  emailFromAddress?: string | null;
  emailReplyTo?: string | null;
  emailLogoUrl?: string | null;
  emailFooterText?: string | null;
}

// Domain configuration
export interface DomainConfig {
  subdomain?: string | null;
  customDomain?: string | null;
  domainVerified: boolean;
  domainSslStatus?: "pending" | "provisioning" | "active" | "error";
  verificationToken?: string;
}

// Full white-label configuration
export interface WhiteLabelConfig {
  workspaceId: string;
  workspaceName: string;
  plan: "free" | "solo" | "team" | "enterprise";
  branding: BrandingConfig;
  domain: DomainConfig;
  features: WhiteLabelFeatures;
}

// Feature flags based on plan
export interface WhiteLabelFeatures {
  hasBasicBranding: boolean;
  hasFullBranding: boolean;
  hasCustomDomain: boolean;
  hasSubdomain: boolean;
  canHidePoweredBy: boolean;
  hasCustomCss: boolean;
  hasEmailBranding: boolean;
  hasReportBranding: boolean;
  hasMultiWorkspace: boolean;
}

// Get features based on plan
export function getWhiteLabelFeatures(plan: string): WhiteLabelFeatures {
  switch (plan) {
    case "enterprise":
      return {
        hasBasicBranding: true,
        hasFullBranding: true,
        hasCustomDomain: true,
        hasSubdomain: true,
        canHidePoweredBy: true,
        hasCustomCss: true,
        hasEmailBranding: true,
        hasReportBranding: true,
        hasMultiWorkspace: true,
      };
    case "team":
      return {
        hasBasicBranding: true,
        hasFullBranding: true,
        hasCustomDomain: true,
        hasSubdomain: true,
        canHidePoweredBy: false,
        hasCustomCss: false,
        hasEmailBranding: true,
        hasReportBranding: true,
        hasMultiWorkspace: true,
      };
    case "solo":
      return {
        hasBasicBranding: true,
        hasFullBranding: false,
        hasCustomDomain: true,
        hasSubdomain: true,
        canHidePoweredBy: false,
        hasCustomCss: false,
        hasEmailBranding: false,
        hasReportBranding: false,
        hasMultiWorkspace: false,
      };
    default:
      return {
        hasBasicBranding: false,
        hasFullBranding: false,
        hasCustomDomain: false,
        hasSubdomain: false,
        canHidePoweredBy: false,
        hasCustomCss: false,
        hasEmailBranding: false,
        hasReportBranding: false,
        hasMultiWorkspace: false,
      };
  }
}

// Generate CSS variables from branding config
export function generateCssVariables(branding: Partial<BrandingConfig>): string {
  const vars: Record<string, string> = {};

  if (branding.primaryColor) {
    vars["--brand-primary"] = branding.primaryColor;
    vars["--orange"] = branding.primaryColor;
    // Generate tints/shades
    vars["--brand-primary-light"] = adjustColorBrightness(branding.primaryColor, 20);
    vars["--brand-primary-dark"] = adjustColorBrightness(branding.primaryColor, -20);
    vars["--orange-muted"] = `${branding.primaryColor}15`;
    vars["--orange-subtle"] = `${branding.primaryColor}10`;
  }

  if (branding.secondaryColor) {
    vars["--brand-secondary"] = branding.secondaryColor;
  }

  if (branding.accentColor) {
    vars["--brand-accent"] = branding.accentColor;
  }

  if (branding.successColor) {
    vars["--success"] = branding.successColor;
  }

  if (branding.warningColor) {
    vars["--warning"] = branding.warningColor;
  }

  if (branding.errorColor) {
    vars["--error"] = branding.errorColor;
  }

  return Object.entries(vars)
    .map(([key, value]) => `${key}: ${value};`)
    .join("\n");
}

// Generate font import URLs
export function generateFontImports(fonts: string[]): string {
  const uniqueFonts = [...new Set(fonts.filter(Boolean))];
  const fontParams = uniqueFonts
    .map((font) => `family=${encodeURIComponent(font)}:wght@400;500;600;700`)
    .join("&");

  if (!fontParams) return "";

  return `https://fonts.googleapis.com/css2?${fontParams}&display=swap`;
}

// Adjust color brightness
function adjustColorBrightness(color: string, percent: number): string {
  const num = parseInt(color.replace("#", ""), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const G = ((num >> 8) & 0x00ff) + amt;
  const B = (num & 0x0000ff) + amt;

  return (
    "#" +
    (
      0x1000000 +
      (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
      (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
      (B < 255 ? (B < 1 ? 0 : B) : 255)
    )
      .toString(16)
      .slice(1)
  );
}

// Validate color format
export function isValidColor(color: string): boolean {
  return /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color);
}

// Get contrast color (black or white) for text on a given background
export function getContrastColor(hexColor: string): string {
  const hex = hexColor.replace("#", "");
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? "#000000" : "#ffffff";
}

// Fetch workspace branding from database
export async function getWorkspaceBranding(workspaceId: string): Promise<BrandingConfig | null> {
  const supabase = await createClient();

  // Fetch workspace and branding data
  const { data: workspace, error: wsError } = await supabase
    .from("workspaces")
    .select(`
      *,
      workspace_branding:workspace_branding(*)
    `)
    .eq("id", workspaceId)
    .single();

  if (wsError || !workspace) return null;

  const branding = workspace.workspace_branding?.[0];

  return {
    ...DEFAULT_BRANDING,
    primaryColor: branding?.primary_color || workspace.brand_color || DEFAULT_BRANDING.primaryColor,
    secondaryColor: branding?.secondary_color || workspace.secondary_color || DEFAULT_BRANDING.secondaryColor,
    accentColor: branding?.accent_color,
    successColor: branding?.success_color || DEFAULT_BRANDING.successColor,
    warningColor: branding?.warning_color || DEFAULT_BRANDING.warningColor,
    errorColor: branding?.error_color || DEFAULT_BRANDING.errorColor,
    fontHeading: branding?.font_heading || workspace.font_family || DEFAULT_BRANDING.fontHeading,
    fontBody: branding?.font_body || workspace.font_family || DEFAULT_BRANDING.fontBody,
    fontMono: branding?.font_mono || DEFAULT_BRANDING.fontMono,
    logoUrl: workspace.logo_url,
    logoDarkUrl: branding?.logo_dark_url,
    logoLightUrl: branding?.logo_light_url,
    logoIconUrl: branding?.logo_icon_url,
    faviconUrl: workspace.favicon_url,
    showPoweredBy: branding?.show_powered_by ?? !workspace.powered_by_hidden,
    loginTitle: branding?.login_title,
    loginSubtitle: branding?.login_subtitle,
    loginBackgroundUrl: branding?.login_background_url || workspace.login_background_url,
    loginBackgroundOverlay: branding?.login_background_overlay ?? 0.7,
    loginLogoSize: branding?.login_logo_size || "medium",
    portalTitle: branding?.portal_title,
    portalWelcomeMessage: branding?.portal_welcome_message,
    portalFooterText: branding?.portal_footer_text,
    reportLogoUrl: branding?.report_logo_url,
    reportHeaderText: branding?.report_header_text,
    reportFooterText: branding?.report_footer_text || workspace.report_footer,
    customCss: branding?.custom_css || workspace.custom_css,
    customHeadScripts: branding?.custom_head_scripts,
    emailFromName: branding?.email_from_name || workspace.email_from_name,
    emailFromAddress: branding?.email_from_address,
    emailReplyTo: branding?.email_reply_to || workspace.email_reply_to,
    emailLogoUrl: branding?.email_logo_url,
    emailFooterText: branding?.email_footer_text,
  };
}

// Save workspace branding to database
export async function saveWorkspaceBranding(
  workspaceId: string,
  branding: Partial<BrandingConfig>
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  // Check if branding record exists
  const { data: existing } = await supabase
    .from("workspace_branding")
    .select("id")
    .eq("workspace_id", workspaceId)
    .single();

  const brandingData = {
    workspace_id: workspaceId,
    primary_color: branding.primaryColor,
    secondary_color: branding.secondaryColor,
    accent_color: branding.accentColor,
    success_color: branding.successColor,
    warning_color: branding.warningColor,
    error_color: branding.errorColor,
    font_heading: branding.fontHeading,
    font_body: branding.fontBody,
    font_mono: branding.fontMono,
    logo_dark_url: branding.logoDarkUrl,
    logo_light_url: branding.logoLightUrl,
    logo_icon_url: branding.logoIconUrl,
    show_powered_by: branding.showPoweredBy,
    login_title: branding.loginTitle,
    login_subtitle: branding.loginSubtitle,
    login_background_url: branding.loginBackgroundUrl,
    login_background_overlay: branding.loginBackgroundOverlay,
    login_logo_size: branding.loginLogoSize,
    portal_title: branding.portalTitle,
    portal_welcome_message: branding.portalWelcomeMessage,
    portal_footer_text: branding.portalFooterText,
    report_logo_url: branding.reportLogoUrl,
    report_header_text: branding.reportHeaderText,
    report_footer_text: branding.reportFooterText,
    custom_css: branding.customCss,
    custom_head_scripts: branding.customHeadScripts,
    email_from_name: branding.emailFromName,
    email_from_address: branding.emailFromAddress,
    email_reply_to: branding.emailReplyTo,
    email_logo_url: branding.emailLogoUrl,
    email_footer_text: branding.emailFooterText,
  };

  let error;

  if (existing) {
    const result = await supabase
      .from("workspace_branding")
      .update(brandingData)
      .eq("workspace_id", workspaceId);
    error = result.error;
  } else {
    const result = await supabase.from("workspace_branding").insert(brandingData);
    error = result.error;
  }

  // Also update basic fields on workspace table
  await supabase
    .from("workspaces")
    .update({
      logo_url: branding.logoUrl,
      brand_color: branding.primaryColor,
      favicon_url: branding.faviconUrl,
      powered_by_hidden: branding.showPoweredBy === false,
    })
    .eq("id", workspaceId);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

// Get full white-label config for a workspace
export async function getWhiteLabelConfig(workspaceId: string): Promise<WhiteLabelConfig | null> {
  const supabase = await createClient();

  const { data: workspace, error } = await supabase
    .from("workspaces")
    .select(`
      *,
      workspace_branding:workspace_branding(*)
    `)
    .eq("id", workspaceId)
    .single();

  if (error || !workspace) return null;

  const branding = await getWorkspaceBranding(workspaceId);
  const features = getWhiteLabelFeatures(workspace.plan);
  const brandingRecord = workspace.workspace_branding?.[0];

  return {
    workspaceId: workspace.id,
    workspaceName: workspace.name,
    plan: workspace.plan,
    branding: branding || DEFAULT_BRANDING,
    domain: {
      subdomain: brandingRecord?.subdomain || workspace.subdomain,
      customDomain: brandingRecord?.custom_domain || workspace.custom_domain,
      domainVerified: brandingRecord?.domain_verified || workspace.domain_verified || false,
      domainSslStatus: brandingRecord?.domain_ssl_status || "pending",
      verificationToken: brandingRecord?.domain_verification_token,
    },
    features,
  };
}

// Validate subdomain format
export function isValidSubdomain(subdomain: string): boolean {
  const regex = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
  return regex.test(subdomain) && subdomain.length >= 3 && subdomain.length <= 63;
}

// Reserved subdomains that cannot be used
export const RESERVED_SUBDOMAINS = [
  "www",
  "api",
  "app",
  "admin",
  "dashboard",
  "login",
  "signup",
  "auth",
  "mail",
  "email",
  "support",
  "help",
  "docs",
  "blog",
  "status",
  "cdn",
  "static",
  "assets",
  "images",
  "files",
  "media",
  "demo",
  "test",
  "staging",
  "dev",
  "prod",
  "production",
  "moqup",
  "reviewflow",
];

// Check if subdomain is available
export async function isSubdomainAvailable(
  subdomain: string,
  excludeWorkspaceId?: string
): Promise<boolean> {
  if (RESERVED_SUBDOMAINS.includes(subdomain.toLowerCase())) {
    return false;
  }

  const supabase = await createClient();

  let query = supabase
    .from("workspaces")
    .select("id")
    .eq("subdomain", subdomain);

  if (excludeWorkspaceId) {
    query = query.neq("id", excludeWorkspaceId);
  }

  const { data } = await query.single();

  if (data) return false;

  // Also check workspace_branding table
  let brandingQuery = supabase
    .from("workspace_branding")
    .select("workspace_id")
    .eq("subdomain", subdomain);

  if (excludeWorkspaceId) {
    brandingQuery = brandingQuery.neq("workspace_id", excludeWorkspaceId);
  }

  const { data: brandingData } = await brandingQuery.single();

  return !brandingData;
}

// Generate style tag content for branding
export function generateBrandingStyles(branding: BrandingConfig): string {
  const cssVars = generateCssVariables(branding);
  const fontUrl = generateFontImports([
    branding.fontHeading,
    branding.fontBody,
    branding.fontMono || "",
  ]);

  let styles = `
    :root {
      ${cssVars}
      --font-heading: "${branding.fontHeading}", system-ui, sans-serif;
      --font-body: "${branding.fontBody}", system-ui, sans-serif;
      --font-mono: "${branding.fontMono || "monospace"}", monospace;
    }
  `;

  if (branding.customCss) {
    styles += `\n${branding.customCss}`;
  }

  return styles;
}
