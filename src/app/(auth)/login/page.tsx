"use client";

import { Suspense, useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { DEFAULT_BRANDING, getContrastColor } from "@/lib/branding-client";

interface WhiteLabelBranding {
  logoUrl: string | null;
  primaryColor: string;
  fontHeading: string;
  fontBody: string;
  loginTitle: string | null;
  loginSubtitle: string | null;
  loginBackgroundUrl: string | null;
  loginBackgroundOverlay: number;
  loginLogoSize: "small" | "medium" | "large";
  showPoweredBy: boolean;
  workspaceName: string;
}

function LoginContent() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/dashboard";
  const workspaceId = searchParams.get("workspace");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [branding, setBranding] = useState<WhiteLabelBranding | null>(null);
  const [loadingBranding, setLoadingBranding] = useState(!!workspaceId);

  const router = useRouter();
  const supabase = createClient();

  // Load white-label branding if workspace ID is provided
  useEffect(() => {
    async function loadBranding() {
      if (!workspaceId) {
        setLoadingBranding(false);
        return;
      }

      try {
        const { data: workspace, error } = await supabase
          .from("workspaces")
          .select(`
            id,
            name,
            logo_url,
            brand_color,
            font_family,
            login_background_url,
            login_welcome_message,
            powered_by_hidden,
            workspace_branding:workspace_branding(
              logo_dark_url,
              primary_color,
              font_heading,
              font_body,
              login_title,
              login_subtitle,
              login_background_url,
              login_background_overlay,
              login_logo_size,
              show_powered_by
            )
          `)
          .eq("id", workspaceId)
          .single();

        if (error || !workspace) {
          setLoadingBranding(false);
          return;
        }

        const brandingData = workspace.workspace_branding?.[0];

        setBranding({
          logoUrl: brandingData?.logo_dark_url || workspace.logo_url,
          primaryColor: brandingData?.primary_color || workspace.brand_color || DEFAULT_BRANDING.primaryColor,
          fontHeading: brandingData?.font_heading || workspace.font_family || DEFAULT_BRANDING.fontHeading,
          fontBody: brandingData?.font_body || workspace.font_family || DEFAULT_BRANDING.fontBody,
          loginTitle: brandingData?.login_title,
          loginSubtitle: brandingData?.login_subtitle,
          loginBackgroundUrl: brandingData?.login_background_url || workspace.login_background_url,
          loginBackgroundOverlay: brandingData?.login_background_overlay ?? 0.7,
          loginLogoSize: brandingData?.login_logo_size || "medium",
          showPoweredBy: brandingData?.show_powered_by ?? !workspace.powered_by_hidden,
          workspaceName: workspace.name,
        });
      } catch (err) {
        console.error("Failed to load branding:", err);
      } finally {
        setLoadingBranding(false);
      }
    }

    loadBranding();
  }, [workspaceId, supabase]);

  // Apply custom font
  useEffect(() => {
    if (branding?.fontHeading || branding?.fontBody) {
      const fonts = [branding.fontHeading, branding.fontBody].filter(Boolean);
      const fontParams = fonts
        .map((font) => `family=${encodeURIComponent(font)}:wght@400;500;600;700`)
        .join("&");

      if (fontParams) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = `https://fonts.googleapis.com/css2?${fontParams}&display=swap`;
        document.head.appendChild(link);
      }
    }
  }, [branding?.fontHeading, branding?.fontBody]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else if (data.user) {
      // Check if user has 2FA enabled
      const { data: twoFaSettings } = await supabase
        .from("user_2fa")
        .select("totp_enabled, sms_enabled")
        .eq("user_id", data.user.id)
        .single();

      if (twoFaSettings?.totp_enabled || twoFaSettings?.sms_enabled) {
        // Redirect to 2FA verification
        router.push(`/verify-2fa?redirect=${encodeURIComponent(redirectTo)}`);
      } else {
        router.push(redirectTo);
      }
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(redirectTo)}`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    }
  };

  const handleMicrosoftLogin = async () => {
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "azure",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(redirectTo)}`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    }
  };

  const handleMagicLink = async () => {
    if (!email) {
      setError("Entre ton email pour recevoir le magic link");
      return;
    }
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(redirectTo)}`,
      },
    });

    if (error) {
      setError(error.message);
    } else {
      setMagicLinkSent(true);
    }
    setLoading(false);
  };

  // Get styling based on branding
  const primaryColor = branding?.primaryColor || "#ff6600";
  const buttonTextColor = getContrastColor(primaryColor);
  const fontHeading = branding?.fontHeading || "Inter";
  const fontBody = branding?.fontBody || "Inter";

  const logoSizeClasses = {
    small: "h-10",
    medium: "h-14",
    large: "h-20",
  };

  if (loadingBranding) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg">
        <div
          className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
          style={{ borderColor: primaryColor }}
        />
      </div>
    );
  }

  if (magicLinkSent) {
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-bg px-6"
        style={{ fontFamily: `"${fontBody}", system-ui, sans-serif` }}
      >
        <div className="w-full max-w-md text-center">
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-8"
            style={{
              backgroundColor: `${primaryColor}20`,
              boxShadow: `0 8px 30px ${primaryColor}30`,
            }}
          >
            <span className="text-4xl">@</span>
          </div>
          <h1
            className="text-headline mb-4"
            style={{ fontFamily: `"${fontHeading}", system-ui, sans-serif` }}
          >
            Check tes emails
          </h1>
          <p className="text-text-secondary mb-8">
            On t&apos;a envoye un lien magique a{" "}
            <span className="font-medium" style={{ color: primaryColor }}>
              {email}
            </span>
          </p>
          <button
            onClick={() => setMagicLinkSent(false)}
            className="hover:underline text-sm"
            style={{ color: primaryColor }}
          >
            Utiliser un autre email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-bg px-6 relative overflow-hidden"
      style={{
        fontFamily: `"${fontBody}", system-ui, sans-serif`,
        backgroundImage: branding?.loginBackgroundUrl
          ? `url(${branding.loginBackgroundUrl})`
          : "none",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Background overlay for custom background */}
      {branding?.loginBackgroundUrl && (
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: `rgba(10, 10, 10, ${branding.loginBackgroundOverlay})`,
          }}
        />
      )}

      {/* Background glow */}
      {!branding?.loginBackgroundUrl && (
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full blur-[120px] pointer-events-none"
          style={{ backgroundColor: `${primaryColor}08` }}
        />
      )}

      <div className="relative w-full max-w-md z-10">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-12">
          {branding?.logoUrl ? (
            <img
              src={branding.logoUrl}
              alt={branding.workspaceName || "Logo"}
              className={`${logoSizeClasses[branding.loginLogoSize || "medium"]} object-contain`}
            />
          ) : (
            <Link href="/" className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center"
                style={{
                  backgroundColor: primaryColor,
                  boxShadow: `0 4px 20px ${primaryColor}50`,
                }}
              >
                <span
                  className="font-bold text-xl font-display"
                  style={{ color: buttonTextColor }}
                >
                  {branding?.workspaceName?.charAt(0).toUpperCase() || "M"}
                </span>
              </div>
              <span
                className="font-semibold text-2xl font-display tracking-tight"
                style={{ fontFamily: `"${fontHeading}", system-ui, sans-serif` }}
              >
                {branding?.workspaceName || "moqup"}
              </span>
            </Link>
          )}
        </div>

        {/* Card */}
        <div className="card p-10">
          <div className="text-center mb-10">
            <h1
              className="text-headline mb-3"
              style={{ fontFamily: `"${fontHeading}", system-ui, sans-serif` }}
            >
              {branding?.loginTitle || "Bon retour"}
            </h1>
            <p className="text-body text-text-secondary">
              {branding?.loginSubtitle || "Connecte-toi pour acceder a tes projets"}
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder="ton@email.com"
                required
              />
            </div>

            <div>
              <label className="label">Mot de passe</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder="--------"
                required
              />
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-error/10 border border-error/20">
                <p className="text-error text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-xl font-medium transition-all disabled:opacity-50"
              style={{
                backgroundColor: primaryColor,
                color: buttonTextColor,
                boxShadow: `0 4px 20px ${primaryColor}40`,
              }}
            >
              {loading ? "Connexion..." : "Se connecter"}
            </button>
          </form>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-bg-card text-text-muted">ou</span>
            </div>
          </div>

          <button
            onClick={handleMagicLink}
            disabled={loading}
            className="btn btn-secondary w-full py-4"
            style={{
              borderColor: `${primaryColor}30`,
              color: primaryColor,
            }}
          >
            Recevoir un magic link
          </button>

          {/* SSO Buttons */}
          <div className="space-y-3 mt-4">
            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="btn btn-secondary w-full py-3 flex items-center justify-center gap-3"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path
                  d="M18.171 8.368h-.838V8.333H10v3.333h4.71A5 5 0 1 1 10 5c1.26 0 2.41.47 3.29 1.24l2.357-2.357A8.32 8.32 0 0 0 10 1.667a8.333 8.333 0 1 0 8.171 6.701z"
                  fill="#FFC107"
                />
                <path
                  d="M2.628 6.121l2.736 2.006A5 5 0 0 1 10 5c1.26 0 2.41.47 3.29 1.24l2.357-2.357A8.32 8.32 0 0 0 10 1.667 8.329 8.329 0 0 0 2.628 6.12z"
                  fill="#FF3D00"
                />
                <path
                  d="M10 18.333a8.32 8.32 0 0 0 5.587-2.151l-2.58-2.182A4.967 4.967 0 0 1 10 15a5 5 0 0 1-4.701-3.318L2.571 13.82A8.329 8.329 0 0 0 10 18.333z"
                  fill="#4CAF50"
                />
                <path
                  d="M18.171 8.368h-.838V8.333H10v3.333h4.71a5.017 5.017 0 0 1-1.703 2.318l2.58 2.182c-.182.166 2.746-2 2.746-6.167 0-.558-.057-1.104-.163-1.631z"
                  fill="#1976D2"
                />
              </svg>
              Continuer avec Google
            </button>

            <button
              onClick={handleMicrosoftLogin}
              disabled={loading}
              className="btn btn-secondary w-full py-3 flex items-center justify-center gap-3"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <rect x="1" y="1" width="8.5" height="8.5" fill="#F25022" />
                <rect x="10.5" y="1" width="8.5" height="8.5" fill="#7FBA00" />
                <rect x="1" y="10.5" width="8.5" height="8.5" fill="#00A4EF" />
                <rect x="10.5" y="10.5" width="8.5" height="8.5" fill="#FFB900" />
              </svg>
              Continuer avec Microsoft
            </button>
          </div>

          {!branding && (
            <p className="text-center text-text-secondary text-sm mt-10">
              Pas encore de compte ?{" "}
              <Link
                href="/signup"
                className="hover:underline font-medium"
                style={{ color: primaryColor }}
              >
                Creer un compte
              </Link>
            </p>
          )}
        </div>

        {/* Powered by */}
        {branding?.showPoweredBy !== false && (
          <div className="text-center mt-8">
            <a
              href="https://moqup.io"
              target="_blank"
              rel="noopener noreferrer"
              className="text-text-muted hover:text-text text-sm transition-colors"
            >
              Propulse par{" "}
              <span className="font-semibold text-[#ff6600]">Moqup</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg">
      <div className="animate-pulse">
        <div className="w-11 h-11 rounded-xl bg-orange/20" />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <LoginContent />
    </Suspense>
  );
}
