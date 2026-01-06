"use client";

import { useState } from "react";
import { type BrandingConfig, getContrastColor, generateCssVariables } from "@/lib/branding-client";

interface BrandingPreviewProps {
  branding: Partial<BrandingConfig>;
  workspaceName: string;
  previewMode?: "login" | "portal" | "viewer" | "email";
}

export default function BrandingPreview({
  branding,
  workspaceName,
  previewMode = "portal",
}: BrandingPreviewProps) {
  const [activeMode, setActiveMode] = useState(previewMode);

  const primaryColor = branding.primaryColor || "#ff6600";
  const secondaryColor = branding.secondaryColor || "#1a1a1a";
  const fontHeading = branding.fontHeading || "Inter";
  const fontBody = branding.fontBody || "Inter";
  const buttonTextColor = getContrastColor(primaryColor);

  // Generate dynamic styles
  const dynamicStyles = `
    .preview-container {
      --preview-primary: ${primaryColor};
      --preview-secondary: ${secondaryColor};
      --preview-font-heading: "${fontHeading}", system-ui, sans-serif;
      --preview-font-body: "${fontBody}", system-ui, sans-serif;
    }
  `;

  const modes = [
    { id: "portal", label: "Portail", icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" },
    { id: "login", label: "Login", icon: "M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" },
    { id: "viewer", label: "Viewer", icon: "M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" },
    { id: "email", label: "Email", icon: "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" },
  ];

  return (
    <div className="card overflow-hidden">
      <style>{dynamicStyles}</style>

      {/* Mode tabs */}
      <div className="flex border-b border-border">
        {modes.map((mode) => (
          <button
            key={mode.id}
            onClick={() => setActiveMode(mode.id as any)}
            className={`
              flex-1 px-4 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors
              ${activeMode === mode.id
                ? "text-orange border-b-2 border-orange bg-orange/5"
                : "text-text-muted hover:text-text hover:bg-bg-subtle"
              }
            `}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={mode.icon} />
            </svg>
            {mode.label}
          </button>
        ))}
      </div>

      {/* Preview content */}
      <div
        className="preview-container bg-[#0a0a0a] min-h-[400px] p-4 overflow-hidden"
        style={{
          fontFamily: `"${fontBody}", system-ui, sans-serif`,
        }}
      >
        {activeMode === "portal" && (
          <PortalPreview
            branding={branding}
            workspaceName={workspaceName}
            primaryColor={primaryColor}
            buttonTextColor={buttonTextColor}
          />
        )}

        {activeMode === "login" && (
          <LoginPreview
            branding={branding}
            workspaceName={workspaceName}
            primaryColor={primaryColor}
            buttonTextColor={buttonTextColor}
          />
        )}

        {activeMode === "viewer" && (
          <ViewerPreview
            branding={branding}
            workspaceName={workspaceName}
            primaryColor={primaryColor}
            buttonTextColor={buttonTextColor}
          />
        )}

        {activeMode === "email" && (
          <EmailPreview
            branding={branding}
            workspaceName={workspaceName}
            primaryColor={primaryColor}
          />
        )}
      </div>

      {/* Info */}
      <div className="p-4 bg-bg-subtle border-t border-border">
        <p className="text-xs text-text-muted text-center">
          Apercu en temps reel. Les couleurs et polices seront appliquees a toutes les pages clients.
        </p>
      </div>
    </div>
  );
}

// Portal preview component
function PortalPreview({
  branding,
  workspaceName,
  primaryColor,
  buttonTextColor,
}: {
  branding: Partial<BrandingConfig>;
  workspaceName: string;
  primaryColor: string;
  buttonTextColor: string;
}) {
  return (
    <div className="scale-[0.8] origin-top">
      {/* Header */}
      <div className="bg-[#111] border-b border-[#222] px-4 py-3 flex items-center justify-between rounded-t-xl">
        <div className="flex items-center gap-2">
          {branding.logoUrl ? (
            <img
              src={branding.logoUrl}
              alt=""
              className="w-8 h-8 rounded-lg object-cover"
            />
          ) : (
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold"
              style={{ backgroundColor: primaryColor, color: buttonTextColor }}
            >
              {workspaceName.charAt(0).toUpperCase()}
            </div>
          )}
          <span className="font-semibold text-white text-sm">{workspaceName}</span>
        </div>
        <span
          className="text-xs px-2 py-1 rounded-full"
          style={{ backgroundColor: `${primaryColor}20`, color: primaryColor }}
        >
          Portail client
        </span>
      </div>

      {/* Content */}
      <div className="bg-[#0d0d0d] p-6 rounded-b-xl">
        <div className="text-center mb-6">
          <h1
            className="text-xl font-semibold text-white mb-2"
            style={{ fontFamily: `"${branding.fontHeading || "Inter"}", system-ui` }}
          >
            Bienvenue chez <span style={{ color: primaryColor }}>{workspaceName}</span>
          </h1>
          <p className="text-[#888] text-sm">
            {branding.portalWelcomeMessage || "Retrouvez tous vos projets"}
          </p>
        </div>

        {/* Project cards preview */}
        <div className="grid grid-cols-2 gap-3">
          {["Projet A", "Projet B"].map((name) => (
            <div
              key={name}
              className="bg-[#151515] border border-[#222] rounded-xl p-4 hover:border-[#333] transition-colors"
            >
              <div
                className="w-10 h-10 rounded-lg mb-3 flex items-center justify-center text-sm font-bold"
                style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
              >
                {name.charAt(0)}
              </div>
              <p className="text-white text-sm font-medium mb-3">{name}</p>
              <button
                className="w-full py-2 rounded-full text-xs font-medium transition-colors"
                style={{ backgroundColor: primaryColor, color: buttonTextColor }}
              >
                Voir le projet
              </button>
            </div>
          ))}
        </div>

        {/* Powered by */}
        {branding.showPoweredBy !== false && (
          <p className="text-center text-[#555] text-xs mt-6">
            Propulse par <span className="text-[#ff6600]">Moqup</span>
          </p>
        )}
      </div>
    </div>
  );
}

// Login preview component
function LoginPreview({
  branding,
  workspaceName,
  primaryColor,
  buttonTextColor,
}: {
  branding: Partial<BrandingConfig>;
  workspaceName: string;
  primaryColor: string;
  buttonTextColor: string;
}) {
  return (
    <div
      className="min-h-[350px] flex items-center justify-center rounded-xl relative overflow-hidden"
      style={{
        backgroundImage: branding.loginBackgroundUrl
          ? `url(${branding.loginBackgroundUrl})`
          : "none",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Overlay */}
      {branding.loginBackgroundUrl && (
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: `rgba(0, 0, 0, ${branding.loginBackgroundOverlay || 0.7})`,
          }}
        />
      )}

      <div className="relative z-10 w-full max-w-xs">
        {/* Logo */}
        <div className="text-center mb-6">
          {branding.logoUrl ? (
            <img
              src={branding.logoUrl}
              alt=""
              className={`mx-auto mb-3 object-contain ${
                branding.loginLogoSize === "small" ? "h-8" :
                branding.loginLogoSize === "large" ? "h-16" : "h-12"
              }`}
            />
          ) : (
            <div
              className="w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center font-bold text-xl"
              style={{ backgroundColor: primaryColor, color: buttonTextColor }}
            >
              {workspaceName.charAt(0).toUpperCase()}
            </div>
          )}
          <h1
            className="text-white text-lg font-semibold"
            style={{ fontFamily: `"${branding.fontHeading || "Inter"}", system-ui` }}
          >
            {branding.loginTitle || "Bon retour"}
          </h1>
          <p className="text-[#888] text-sm">
            {branding.loginSubtitle || "Connecte-toi pour acceder a tes projets"}
          </p>
        </div>

        {/* Form preview */}
        <div className="bg-[#111] border border-[#222] rounded-xl p-4 space-y-3">
          <div>
            <label className="text-[#888] text-xs block mb-1">Email</label>
            <div className="bg-[#0a0a0a] border border-[#222] rounded-lg h-9" />
          </div>
          <div>
            <label className="text-[#888] text-xs block mb-1">Mot de passe</label>
            <div className="bg-[#0a0a0a] border border-[#222] rounded-lg h-9" />
          </div>
          <button
            className="w-full py-2.5 rounded-lg font-medium text-sm transition-colors"
            style={{ backgroundColor: primaryColor, color: buttonTextColor }}
          >
            Se connecter
          </button>
        </div>
      </div>
    </div>
  );
}

// Viewer preview component
function ViewerPreview({
  branding,
  workspaceName,
  primaryColor,
  buttonTextColor,
}: {
  branding: Partial<BrandingConfig>;
  workspaceName: string;
  primaryColor: string;
  buttonTextColor: string;
}) {
  return (
    <div className="scale-[0.85] origin-top rounded-xl overflow-hidden border border-[#222]">
      {/* Header */}
      <div className="bg-[#111] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {branding.logoUrl ? (
            <img
              src={branding.logoUrl}
              alt=""
              className="w-7 h-7 rounded-lg object-cover"
            />
          ) : (
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold"
              style={{ backgroundColor: primaryColor, color: buttonTextColor }}
            >
              {workspaceName.charAt(0).toUpperCase()}
            </div>
          )}
          <span className="text-white text-sm font-medium">Design Homepage</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="text-xs px-2 py-1 rounded-full bg-green-500/20 text-green-400"
          >
            Valide
          </span>
        </div>
      </div>

      {/* Image area */}
      <div className="bg-[#0a0a0a] aspect-video relative flex items-center justify-center">
        <div className="text-[#333] text-6xl">
          <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <path d="M21 15l-5-5L5 21" />
          </svg>
        </div>
        {/* Annotation marker */}
        <div
          className="absolute top-1/3 left-1/4 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold animate-pulse"
          style={{ backgroundColor: primaryColor, color: buttonTextColor }}
        >
          1
        </div>
      </div>

      {/* Comments panel */}
      <div className="bg-[#111] p-4">
        <div className="flex items-start gap-3">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
            style={{ backgroundColor: `${primaryColor}30`, color: primaryColor }}
          >
            C
          </div>
          <div className="flex-1">
            <p className="text-white text-sm font-medium">Client</p>
            <p className="text-[#888] text-sm mt-1">
              J'aimerais changer la couleur de ce bouton en bleu.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Email preview component
function EmailPreview({
  branding,
  workspaceName,
  primaryColor,
}: {
  branding: Partial<BrandingConfig>;
  workspaceName: string;
  primaryColor: string;
}) {
  return (
    <div className="bg-white rounded-xl overflow-hidden max-w-md mx-auto scale-[0.85] origin-top">
      {/* Email header */}
      <div className="p-6 text-center" style={{ backgroundColor: primaryColor }}>
        {branding.emailLogoUrl || branding.logoUrl ? (
          <img
            src={branding.emailLogoUrl || branding.logoUrl || ""}
            alt=""
            className="h-10 mx-auto"
          />
        ) : (
          <span
            className="text-2xl font-bold"
            style={{
              color: getContrastColor(primaryColor),
              fontFamily: `"${branding.fontHeading || "Inter"}", system-ui`,
            }}
          >
            {workspaceName}
          </span>
        )}
      </div>

      {/* Email body */}
      <div className="p-6">
        <h1
          className="text-xl font-semibold text-gray-900 mb-4"
          style={{ fontFamily: `"${branding.fontHeading || "Inter"}", system-ui` }}
        >
          Nouveau commentaire sur votre projet
        </h1>
        <p className="text-gray-600 mb-4" style={{ fontFamily: `"${branding.fontBody || "Inter"}", system-ui` }}>
          Un nouveau commentaire a ete ajoute sur le fichier <strong>Homepage Design</strong> du projet <strong>Refonte Site Web</strong>.
        </p>
        <div className="bg-gray-100 p-4 rounded-lg mb-4">
          <p className="text-gray-700 text-sm italic">
            "J'aimerais que le bouton soit plus visible, peut-etre en changeant sa couleur."
          </p>
          <p className="text-gray-500 text-xs mt-2">- Client, il y a 5 minutes</p>
        </div>
        <a
          href="#"
          className="inline-block px-6 py-3 rounded-lg font-medium text-white"
          style={{ backgroundColor: primaryColor }}
        >
          Voir le commentaire
        </a>
      </div>

      {/* Email footer */}
      <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
        <p className="text-gray-500 text-xs text-center">
          {branding.emailFooterText || `Envoye par ${workspaceName}`}
        </p>
        {branding.showPoweredBy !== false && (
          <p className="text-gray-400 text-xs text-center mt-1">
            Propulse par Moqup
          </p>
        )}
      </div>
    </div>
  );
}
