-- =====================================================
-- WORKSPACE BRANDING MIGRATION
-- Complete white-label support for agencies
-- =====================================================

-- Add extended branding columns to workspaces
ALTER TABLE public.workspaces
  ADD COLUMN IF NOT EXISTS secondary_color TEXT DEFAULT '#1a1a1a',
  ADD COLUMN IF NOT EXISTS font_family TEXT DEFAULT 'Inter',
  ADD COLUMN IF NOT EXISTS favicon_url TEXT,
  ADD COLUMN IF NOT EXISTS custom_css TEXT,
  ADD COLUMN IF NOT EXISTS login_background_url TEXT,
  ADD COLUMN IF NOT EXISTS login_welcome_message TEXT,
  ADD COLUMN IF NOT EXISTS powered_by_hidden BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS email_from_name TEXT,
  ADD COLUMN IF NOT EXISTS email_reply_to TEXT,
  ADD COLUMN IF NOT EXISTS report_footer TEXT,
  ADD COLUMN IF NOT EXISTS is_agency BOOLEAN DEFAULT false;

-- Create workspace_branding table for additional settings
CREATE TABLE IF NOT EXISTS public.workspace_branding (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE UNIQUE,

  -- Logo variants
  logo_dark_url TEXT,
  logo_light_url TEXT,
  logo_icon_url TEXT,

  -- Color palette
  primary_color TEXT DEFAULT '#ff6600',
  secondary_color TEXT DEFAULT '#1a1a1a',
  accent_color TEXT,
  success_color TEXT DEFAULT '#10b981',
  warning_color TEXT DEFAULT '#f59e0b',
  error_color TEXT DEFAULT '#ef4444',

  -- Typography
  font_heading TEXT DEFAULT 'Inter',
  font_body TEXT DEFAULT 'Inter',
  font_mono TEXT DEFAULT 'Fira Code',

  -- Custom domain settings
  subdomain TEXT UNIQUE,
  custom_domain TEXT UNIQUE,
  domain_verified BOOLEAN DEFAULT false,
  domain_ssl_status TEXT DEFAULT 'pending', -- pending, provisioning, active, error
  domain_verification_token TEXT,

  -- Email branding
  email_logo_url TEXT,
  email_from_name TEXT,
  email_from_address TEXT,
  email_reply_to TEXT,
  email_footer_text TEXT,
  email_primary_color TEXT,

  -- Login page customization
  login_title TEXT,
  login_subtitle TEXT,
  login_background_url TEXT,
  login_background_overlay REAL DEFAULT 0.7,
  login_logo_size TEXT DEFAULT 'medium', -- small, medium, large

  -- Client portal customization
  portal_title TEXT,
  portal_welcome_message TEXT,
  portal_footer_text TEXT,
  show_powered_by BOOLEAN DEFAULT true,

  -- Report/PDF customization
  report_logo_url TEXT,
  report_header_text TEXT,
  report_footer_text TEXT,
  report_primary_color TEXT,

  -- Custom CSS (Enterprise only)
  custom_css TEXT,
  custom_head_scripts TEXT,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create agency_workspaces table for multi-workspace agencies
CREATE TABLE IF NOT EXISTS public.agency_workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  client_workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  client_name TEXT,
  notes TEXT,
  billing_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(agency_id, client_workspace_id)
);

-- Domain verification records
CREATE TABLE IF NOT EXISTS public.domain_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  domain TEXT NOT NULL,
  verification_type TEXT NOT NULL DEFAULT 'cname', -- cname, txt, http
  verification_token TEXT NOT NULL DEFAULT encode(gen_random_bytes(16), 'hex'),
  verification_value TEXT NOT NULL DEFAULT 'cname.moqup.io',
  status TEXT NOT NULL DEFAULT 'pending', -- pending, verifying, verified, failed
  last_check_at TIMESTAMPTZ,
  verified_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(workspace_id, domain)
);

-- Email template overrides
CREATE TABLE IF NOT EXISTS public.email_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  template_type TEXT NOT NULL, -- annotation_notification, file_upload, reminder, etc.
  subject TEXT NOT NULL,
  body_html TEXT NOT NULL,
  body_text TEXT,
  variables JSONB DEFAULT '[]',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(workspace_id, template_type)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_workspace_branding_workspace ON public.workspace_branding(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_branding_subdomain ON public.workspace_branding(subdomain) WHERE subdomain IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_workspace_branding_custom_domain ON public.workspace_branding(custom_domain) WHERE custom_domain IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_agency_workspaces_agency ON public.agency_workspaces(agency_id);
CREATE INDEX IF NOT EXISTS idx_agency_workspaces_client ON public.agency_workspaces(client_workspace_id);
CREATE INDEX IF NOT EXISTS idx_domain_verifications_workspace ON public.domain_verifications(workspace_id);
CREATE INDEX IF NOT EXISTS idx_domain_verifications_domain ON public.domain_verifications(domain);
CREATE INDEX IF NOT EXISTS idx_email_templates_workspace ON public.email_templates(workspace_id);

-- RLS Policies

-- workspace_branding
ALTER TABLE public.workspace_branding ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view branding for their workspaces"
ON public.workspace_branding FOR SELECT
USING (
  workspace_id IN (
    SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    UNION
    SELECT workspace_id FROM public.team_members WHERE user_id = auth.uid() AND status = 'active'
  )
);

CREATE POLICY "Workspace owners can manage branding"
ON public.workspace_branding FOR ALL
USING (
  workspace_id IN (
    SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    UNION
    SELECT workspace_id FROM public.team_members
    WHERE user_id = auth.uid() AND status = 'active' AND role IN ('owner', 'admin')
  )
);

-- agency_workspaces
ALTER TABLE public.agency_workspaces ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Agency owners can manage client workspaces"
ON public.agency_workspaces FOR ALL
USING (
  agency_id IN (
    SELECT id FROM public.workspaces WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Agency members can view client workspaces"
ON public.agency_workspaces FOR SELECT
USING (
  agency_id IN (
    SELECT workspace_id FROM public.team_members WHERE user_id = auth.uid() AND status = 'active'
  )
);

-- domain_verifications
ALTER TABLE public.domain_verifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workspace owners can manage domain verifications"
ON public.domain_verifications FOR ALL
USING (
  workspace_id IN (
    SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    UNION
    SELECT workspace_id FROM public.team_members
    WHERE user_id = auth.uid() AND status = 'active' AND role IN ('owner', 'admin')
  )
);

-- email_templates
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workspace owners can manage email templates"
ON public.email_templates FOR ALL
USING (
  workspace_id IN (
    SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    UNION
    SELECT workspace_id FROM public.team_members
    WHERE user_id = auth.uid() AND status = 'active' AND role IN ('owner', 'admin')
  )
);

-- Function to get workspace by domain (for custom domain routing)
CREATE OR REPLACE FUNCTION get_workspace_by_domain(p_domain TEXT)
RETURNS TABLE (
  workspace_id UUID,
  workspace_name TEXT,
  branding JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    w.id,
    w.name,
    jsonb_build_object(
      'logo_url', COALESCE(wb.logo_dark_url, w.logo_url),
      'primary_color', COALESCE(wb.primary_color, w.brand_color, '#ff6600'),
      'secondary_color', COALESCE(wb.secondary_color, '#1a1a1a'),
      'font_heading', COALESCE(wb.font_heading, 'Inter'),
      'font_body', COALESCE(wb.font_body, 'Inter'),
      'favicon_url', w.favicon_url,
      'login_title', wb.login_title,
      'login_subtitle', wb.login_subtitle,
      'login_background_url', COALESCE(wb.login_background_url, w.login_background_url),
      'show_powered_by', COALESCE(wb.show_powered_by, NOT w.powered_by_hidden, true),
      'custom_css', COALESCE(wb.custom_css, w.custom_css),
      'portal_title', wb.portal_title,
      'portal_welcome_message', wb.portal_welcome_message
    )
  FROM public.workspaces w
  LEFT JOIN public.workspace_branding wb ON wb.workspace_id = w.id
  WHERE
    wb.custom_domain = p_domain
    AND wb.domain_verified = true
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get workspace by subdomain
CREATE OR REPLACE FUNCTION get_workspace_by_subdomain(p_subdomain TEXT)
RETURNS TABLE (
  workspace_id UUID,
  workspace_name TEXT,
  branding JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    w.id,
    w.name,
    jsonb_build_object(
      'logo_url', COALESCE(wb.logo_dark_url, w.logo_url),
      'primary_color', COALESCE(wb.primary_color, w.brand_color, '#ff6600'),
      'secondary_color', COALESCE(wb.secondary_color, '#1a1a1a'),
      'font_heading', COALESCE(wb.font_heading, 'Inter'),
      'font_body', COALESCE(wb.font_body, 'Inter'),
      'favicon_url', w.favicon_url,
      'login_title', wb.login_title,
      'login_subtitle', wb.login_subtitle,
      'login_background_url', COALESCE(wb.login_background_url, w.login_background_url),
      'show_powered_by', COALESCE(wb.show_powered_by, NOT w.powered_by_hidden, true),
      'custom_css', COALESCE(wb.custom_css, w.custom_css),
      'portal_title', wb.portal_title,
      'portal_welcome_message', wb.portal_welcome_message
    )
  FROM public.workspaces w
  LEFT JOIN public.workspace_branding wb ON wb.workspace_id = w.id
  WHERE
    COALESCE(wb.subdomain, w.subdomain) = p_subdomain
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if workspace has white-label feature
CREATE OR REPLACE FUNCTION workspace_has_whitelabel(p_workspace_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_plan TEXT;
BEGIN
  SELECT plan INTO v_plan FROM public.workspaces WHERE id = p_workspace_id;
  RETURN v_plan IN ('team', 'enterprise');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if workspace has enterprise features
CREATE OR REPLACE FUNCTION workspace_has_enterprise(p_workspace_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_plan TEXT;
BEGIN
  SELECT plan INTO v_plan FROM public.workspaces WHERE id = p_workspace_id;
  RETURN v_plan = 'enterprise';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update trigger for workspace_branding
CREATE OR REPLACE FUNCTION update_workspace_branding_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_workspace_branding_updated
  BEFORE UPDATE ON public.workspace_branding
  FOR EACH ROW
  EXECUTE FUNCTION update_workspace_branding_timestamp();

-- Comments
COMMENT ON TABLE public.workspace_branding IS 'Extended branding settings for white-label feature';
COMMENT ON TABLE public.agency_workspaces IS 'Links agency workspaces to their client workspaces';
COMMENT ON TABLE public.domain_verifications IS 'Custom domain verification records';
COMMENT ON TABLE public.email_templates IS 'Custom email templates for workspaces';
COMMENT ON COLUMN public.workspace_branding.custom_css IS 'Custom CSS injection (Enterprise only)';
COMMENT ON COLUMN public.workspace_branding.show_powered_by IS 'Show "Powered by Moqup" (Enterprise can hide)';
