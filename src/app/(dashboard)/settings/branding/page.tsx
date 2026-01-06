"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DashboardHeader from "@/components/DashboardHeader";
import { ColorPicker, LogoUploader, FontSelector, BrandingPreview } from "@/components/branding";
import {
  type BrandingConfig,
  DEFAULT_BRANDING,
  getWhiteLabelFeatures,
  type WhiteLabelFeatures,
} from "@/lib/branding-client";

export default function BrandingSettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [workspace, setWorkspace] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [features, setFeatures] = useState<WhiteLabelFeatures | null>(null);

  // Branding state
  const [branding, setBranding] = useState<Partial<BrandingConfig>>(DEFAULT_BRANDING);

  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setUser(user);

      // Load workspace with branding
      const { data: workspace, error: wsError } = await supabase
        .from("workspaces")
        .select(`
          *,
          workspace_branding:workspace_branding(*)
        `)
        .eq("user_id", user.id)
        .single();

      if (wsError || !workspace) {
        setError("Impossible de charger les donnees");
        setLoading(false);
        return;
      }

      setWorkspace(workspace);
      setFeatures(getWhiteLabelFeatures(workspace.plan));

      // Set initial branding values
      const brandingData = workspace.workspace_branding?.[0];
      setBranding({
        primaryColor: brandingData?.primary_color || workspace.brand_color || DEFAULT_BRANDING.primaryColor,
        secondaryColor: brandingData?.secondary_color || workspace.secondary_color || DEFAULT_BRANDING.secondaryColor,
        accentColor: brandingData?.accent_color,
        fontHeading: brandingData?.font_heading || workspace.font_family || DEFAULT_BRANDING.fontHeading,
        fontBody: brandingData?.font_body || workspace.font_family || DEFAULT_BRANDING.fontBody,
        logoUrl: workspace.logo_url,
        logoDarkUrl: brandingData?.logo_dark_url,
        logoLightUrl: brandingData?.logo_light_url,
        logoIconUrl: brandingData?.logo_icon_url,
        faviconUrl: workspace.favicon_url,
        showPoweredBy: brandingData?.show_powered_by ?? !workspace.powered_by_hidden,
        loginTitle: brandingData?.login_title,
        loginSubtitle: brandingData?.login_subtitle,
        loginBackgroundUrl: brandingData?.login_background_url || workspace.login_background_url,
        loginBackgroundOverlay: brandingData?.login_background_overlay ?? 0.7,
        loginLogoSize: brandingData?.login_logo_size || "medium",
        portalTitle: brandingData?.portal_title,
        portalWelcomeMessage: brandingData?.portal_welcome_message,
        portalFooterText: brandingData?.portal_footer_text,
        customCss: brandingData?.custom_css || workspace.custom_css,
        emailFromName: brandingData?.email_from_name || workspace.email_from_name,
        emailReplyTo: brandingData?.email_reply_to || workspace.email_reply_to,
        emailLogoUrl: brandingData?.email_logo_url,
        emailFooterText: brandingData?.email_footer_text,
        reportLogoUrl: brandingData?.report_logo_url,
        reportHeaderText: brandingData?.report_header_text,
        reportFooterText: brandingData?.report_footer_text || workspace.report_footer,
      });

      setLoading(false);
    }
    loadData();
  }, [router, supabase]);

  const handleSave = async () => {
    if (!workspace) return;

    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      // Update main workspace fields
      const { error: wsError } = await supabase
        .from("workspaces")
        .update({
          logo_url: branding.logoUrl,
          brand_color: branding.primaryColor,
          secondary_color: branding.secondaryColor,
          font_family: branding.fontHeading,
          favicon_url: branding.faviconUrl,
          powered_by_hidden: branding.showPoweredBy === false,
          login_background_url: branding.loginBackgroundUrl,
          login_welcome_message: branding.portalWelcomeMessage,
          email_from_name: branding.emailFromName,
          email_reply_to: branding.emailReplyTo,
          report_footer: branding.reportFooterText,
          custom_css: branding.customCss,
        })
        .eq("id", workspace.id);

      if (wsError) throw wsError;

      // Check if branding record exists
      const { data: existingBranding } = await supabase
        .from("workspace_branding")
        .select("id")
        .eq("workspace_id", workspace.id)
        .single();

      const brandingData = {
        workspace_id: workspace.id,
        primary_color: branding.primaryColor,
        secondary_color: branding.secondaryColor,
        accent_color: branding.accentColor,
        font_heading: branding.fontHeading,
        font_body: branding.fontBody,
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
        custom_css: branding.customCss,
        email_from_name: branding.emailFromName,
        email_reply_to: branding.emailReplyTo,
        email_logo_url: branding.emailLogoUrl,
        email_footer_text: branding.emailFooterText,
        report_logo_url: branding.reportLogoUrl,
        report_header_text: branding.reportHeaderText,
        report_footer_text: branding.reportFooterText,
      };

      if (existingBranding) {
        const { error: brandingError } = await supabase
          .from("workspace_branding")
          .update(brandingData)
          .eq("workspace_id", workspace.id);

        if (brandingError) throw brandingError;
      } else {
        const { error: brandingError } = await supabase
          .from("workspace_branding")
          .insert(brandingData);

        if (brandingError) throw brandingError;
      }

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || "Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  };

  const updateBranding = (key: keyof BrandingConfig, value: any) => {
    setBranding((prev) => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Check if plan supports branding
  const canUseBranding = features?.hasBasicBranding || workspace?.plan !== "free";

  return (
    <div className="min-h-screen bg-bg">
      <DashboardHeader
        workspaceName={workspace?.name || "Mon espace"}
        workspaceInitial={workspace?.name?.charAt(0).toUpperCase() || "M"}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-text-muted mb-6">
          <Link href="/settings" className="hover:text-text transition-colors">
            Parametres
          </Link>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-text">White-label & Branding</span>
        </div>

        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-headline mb-2">White-label & Branding</h1>
          <p className="text-body text-text-secondary">
            Personnalise l'apparence de Moqup aux couleurs de ton agence
          </p>
        </div>

        {!canUseBranding ? (
          // Upgrade prompt
          <div className="card p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-orange-muted flex items-center justify-center mx-auto mb-6">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            </div>
            <h2 className="text-title mb-2">Passe au plan Solo ou Team</h2>
            <p className="text-text-secondary mb-6 max-w-md mx-auto">
              Le white-label est disponible a partir du plan Solo. Personnalise completement l'experience de tes clients avec ton branding.
            </p>
            <Link href="/settings/billing" className="btn btn-primary">
              Voir les plans
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
            {/* Left column - Settings */}
            <div className="space-y-6">
              {/* Logo Section */}
              <div className="card p-6">
                <h2 className="text-title mb-1">Logos</h2>
                <p className="text-caption text-text-secondary mb-6">
                  Tes logos apparaitront sur toutes les pages client
                </p>

                <div className="space-y-6">
                  <LogoUploader
                    value={branding.logoUrl || null}
                    onChange={(url) => updateBranding("logoUrl", url)}
                    label="Logo principal"
                    description="Utilise sur le header et la page de login"
                    variant="square"
                    workspaceId={workspace?.id}
                  />

                  {features?.hasFullBranding && (
                    <>
                      <LogoUploader
                        value={branding.faviconUrl || null}
                        onChange={(url) => updateBranding("faviconUrl", url)}
                        label="Favicon"
                        description="Icone affichee dans l'onglet du navigateur (32x32px)"
                        variant="icon"
                        workspaceId={workspace?.id}
                        maxSizeKb={100}
                      />

                      <LogoUploader
                        value={branding.logoDarkUrl || null}
                        onChange={(url) => updateBranding("logoDarkUrl", url)}
                        label="Logo (fond sombre)"
                        description="Version du logo pour les fonds sombres"
                        variant="wide"
                        workspaceId={workspace?.id}
                      />

                      <LogoUploader
                        value={branding.logoLightUrl || null}
                        onChange={(url) => updateBranding("logoLightUrl", url)}
                        label="Logo (fond clair)"
                        description="Version du logo pour les fonds clairs (emails)"
                        variant="wide"
                        workspaceId={workspace?.id}
                      />
                    </>
                  )}
                </div>
              </div>

              {/* Colors Section */}
              <div className="card p-6">
                <h2 className="text-title mb-1">Couleurs</h2>
                <p className="text-caption text-text-secondary mb-6">
                  Definis ta palette de couleurs
                </p>

                <div className="space-y-6">
                  <ColorPicker
                    value={branding.primaryColor || "#ff6600"}
                    onChange={(color) => updateBranding("primaryColor", color)}
                    label="Couleur primaire"
                    description="Couleur principale de l'interface (boutons, liens, accents)"
                  />

                  {features?.hasFullBranding && (
                    <ColorPicker
                      value={branding.secondaryColor || "#1a1a1a"}
                      onChange={(color) => updateBranding("secondaryColor", color)}
                      label="Couleur secondaire"
                      description="Couleur de fond des elements secondaires"
                    />
                  )}
                </div>
              </div>

              {/* Typography Section */}
              <div className="card p-6">
                <h2 className="text-title mb-1">Typographie</h2>
                <p className="text-caption text-text-secondary mb-6">
                  Choisis les polices de ton interface
                </p>

                <div className="space-y-6">
                  <FontSelector
                    value={branding.fontHeading || "Inter"}
                    onChange={(font) => updateBranding("fontHeading", font)}
                    label="Police des titres"
                    description="Utilisee pour les titres et les boutons"
                  />

                  {features?.hasFullBranding && (
                    <FontSelector
                      value={branding.fontBody || "Inter"}
                      onChange={(font) => updateBranding("fontBody", font)}
                      label="Police du corps"
                      description="Utilisee pour le texte courant"
                    />
                  )}
                </div>
              </div>

              {/* Login Page Section */}
              {features?.hasFullBranding && (
                <div className="card p-6">
                  <h2 className="text-title mb-1">Page de connexion</h2>
                  <p className="text-caption text-text-secondary mb-6">
                    Personnalise la page de login de tes clients
                  </p>

                  <div className="space-y-6">
                    <div>
                      <label className="label">Titre</label>
                      <input
                        type="text"
                        value={branding.loginTitle || ""}
                        onChange={(e) => updateBranding("loginTitle", e.target.value)}
                        className="input"
                        placeholder="Bon retour"
                      />
                    </div>

                    <div>
                      <label className="label">Sous-titre</label>
                      <input
                        type="text"
                        value={branding.loginSubtitle || ""}
                        onChange={(e) => updateBranding("loginSubtitle", e.target.value)}
                        className="input"
                        placeholder="Connecte-toi pour acceder a tes projets"
                      />
                    </div>

                    <LogoUploader
                      value={branding.loginBackgroundUrl || null}
                      onChange={(url) => updateBranding("loginBackgroundUrl", url)}
                      label="Image de fond"
                      description="Image affichee en arriere-plan de la page de login"
                      variant="wide"
                      workspaceId={workspace?.id}
                      maxSizeKb={1000}
                    />

                    {branding.loginBackgroundUrl && (
                      <div>
                        <label className="label">Opacite de l'overlay</label>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          value={branding.loginBackgroundOverlay || 0.7}
                          onChange={(e) => updateBranding("loginBackgroundOverlay", parseFloat(e.target.value))}
                          className="w-full"
                        />
                        <p className="text-text-muted text-xs mt-1">
                          {Math.round((branding.loginBackgroundOverlay || 0.7) * 100)}%
                        </p>
                      </div>
                    )}

                    <div>
                      <label className="label">Taille du logo</label>
                      <select
                        value={branding.loginLogoSize || "medium"}
                        onChange={(e) => updateBranding("loginLogoSize", e.target.value)}
                        className="input"
                      >
                        <option value="small">Petit</option>
                        <option value="medium">Moyen</option>
                        <option value="large">Grand</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Portal Section */}
              {features?.hasFullBranding && (
                <div className="card p-6">
                  <h2 className="text-title mb-1">Portail client</h2>
                  <p className="text-caption text-text-secondary mb-6">
                    Personnalise le portail de tes clients
                  </p>

                  <div className="space-y-6">
                    <div>
                      <label className="label">Message de bienvenue</label>
                      <textarea
                        value={branding.portalWelcomeMessage || ""}
                        onChange={(e) => updateBranding("portalWelcomeMessage", e.target.value)}
                        className="input min-h-[80px]"
                        placeholder="Retrouvez tous vos projets et laissez vos retours"
                      />
                    </div>

                    <div>
                      <label className="label">Texte du footer</label>
                      <input
                        type="text"
                        value={branding.portalFooterText || ""}
                        onChange={(e) => updateBranding("portalFooterText", e.target.value)}
                        className="input"
                        placeholder="Questions ? Contactez-nous"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Powered by Section */}
              {features?.canHidePoweredBy && (
                <div className="card p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-title mb-1">Masquer "Propulse par Moqup"</h2>
                      <p className="text-caption text-text-secondary">
                        Retire la mention Moqup de toutes les pages client
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={branding.showPoweredBy === false}
                        onChange={(e) => updateBranding("showPoweredBy", !e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-bg-subtle rounded-full peer peer-checked:bg-orange transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full" />
                    </label>
                  </div>
                </div>
              )}

              {/* Email Branding Section */}
              {features?.hasEmailBranding && (
                <div className="card p-6">
                  <h2 className="text-title mb-1">Emails</h2>
                  <p className="text-caption text-text-secondary mb-6">
                    Personnalise les emails envoyes a tes clients
                  </p>

                  <div className="space-y-6">
                    <div>
                      <label className="label">Nom de l'expediteur</label>
                      <input
                        type="text"
                        value={branding.emailFromName || ""}
                        onChange={(e) => updateBranding("emailFromName", e.target.value)}
                        className="input"
                        placeholder="Mon Agence"
                      />
                      <p className="text-text-muted text-xs mt-1">
                        Affiche comme: "Mon Agence &lt;noreply@moqup.io&gt;"
                      </p>
                    </div>

                    <div>
                      <label className="label">Reply-to</label>
                      <input
                        type="email"
                        value={branding.emailReplyTo || ""}
                        onChange={(e) => updateBranding("emailReplyTo", e.target.value)}
                        className="input"
                        placeholder="contact@monagence.com"
                      />
                      <p className="text-text-muted text-xs mt-1">
                        Les reponses seront envoyees a cette adresse
                      </p>
                    </div>

                    <LogoUploader
                      value={branding.emailLogoUrl || null}
                      onChange={(url) => updateBranding("emailLogoUrl", url)}
                      label="Logo pour les emails"
                      description="Logo affiche dans l'en-tete des emails"
                      variant="wide"
                      workspaceId={workspace?.id}
                    />

                    <div>
                      <label className="label">Footer des emails</label>
                      <input
                        type="text"
                        value={branding.emailFooterText || ""}
                        onChange={(e) => updateBranding("emailFooterText", e.target.value)}
                        className="input"
                        placeholder="Envoye par Mon Agence"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Custom CSS Section (Enterprise) */}
              {features?.hasCustomCss && (
                <div className="card p-6">
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-title">CSS personnalise</h2>
                    <span className="badge badge-orange">Enterprise</span>
                  </div>
                  <p className="text-caption text-text-secondary mb-6">
                    Injecte du CSS personnalise pour surcharger les styles
                  </p>

                  <div>
                    <textarea
                      value={branding.customCss || ""}
                      onChange={(e) => updateBranding("customCss", e.target.value)}
                      className="input font-mono text-sm min-h-[200px]"
                      placeholder={`/* Exemples de surcharges */
.btn-primary {
  border-radius: 0;
}

.card {
  border-radius: 8px;
}`}
                    />
                    <p className="text-text-muted text-xs mt-2">
                      Ce CSS sera injecte sur toutes les pages client. Utilisez avec precaution.
                    </p>
                  </div>
                </div>
              )}

              {/* Save button */}
              <div className="flex items-center gap-4">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="btn btn-primary"
                >
                  {saving ? "Enregistrement..." : "Enregistrer les modifications"}
                </button>

                {success && (
                  <span className="text-success text-sm flex items-center gap-1">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 8l3.5 3.5L13 5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Enregistre
                  </span>
                )}

                {error && (
                  <span className="text-error text-sm">{error}</span>
                )}
              </div>
            </div>

            {/* Right column - Preview */}
            <div className="lg:sticky lg:top-6 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-title">Apercu en direct</h2>
                <Link
                  href="/settings/domain"
                  className="btn btn-secondary text-sm"
                >
                  Configurer le domaine
                </Link>
              </div>

              <BrandingPreview
                branding={branding}
                workspaceName={workspace?.name || "Mon Agence"}
              />

              {/* Feature list based on plan */}
              <div className="card p-6">
                <h3 className="text-sm font-semibold mb-4">Fonctionnalites incluses</h3>
                <ul className="space-y-3">
                  {[
                    { feature: "Logo personnalise", included: features?.hasBasicBranding },
                    { feature: "Couleur primaire", included: features?.hasBasicBranding },
                    { feature: "Police personnalisee", included: features?.hasBasicBranding },
                    { feature: "Couleurs completes", included: features?.hasFullBranding },
                    { feature: "Page de login personnalisee", included: features?.hasFullBranding },
                    { feature: "Emails personalises", included: features?.hasEmailBranding },
                    { feature: "Rapports personnalises", included: features?.hasReportBranding },
                    { feature: "Masquer 'Propulse par Moqup'", included: features?.canHidePoweredBy },
                    { feature: "CSS personnalise", included: features?.hasCustomCss },
                  ].map(({ feature, included }) => (
                    <li key={feature} className="flex items-center gap-2 text-sm">
                      {included ? (
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="var(--success)" strokeWidth="2">
                          <path d="M3 8l3.5 3.5L13 5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : (
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="var(--text-muted)" strokeWidth="2">
                          <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
                        </svg>
                      )}
                      <span className={included ? "text-text" : "text-text-muted"}>
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>

                {workspace?.plan !== "enterprise" && (
                  <Link
                    href="/settings/billing"
                    className="btn btn-secondary w-full mt-6"
                  >
                    Passer au plan superieur
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
