-- Add domain fields to workspaces
ALTER TABLE public.workspaces
  ADD COLUMN subdomain TEXT UNIQUE,
  ADD COLUMN custom_domain TEXT UNIQUE,
  ADD COLUMN domain_verified BOOLEAN DEFAULT false;

-- Index for fast domain lookups
CREATE INDEX idx_workspaces_subdomain ON public.workspaces(subdomain) WHERE subdomain IS NOT NULL;
CREATE INDEX idx_workspaces_custom_domain ON public.workspaces(custom_domain) WHERE custom_domain IS NOT NULL;

-- Constraint: subdomain must be lowercase alphanumeric with hyphens
ALTER TABLE public.workspaces
  ADD CONSTRAINT subdomain_format CHECK (subdomain ~ '^[a-z0-9][a-z0-9-]*[a-z0-9]$' OR subdomain ~ '^[a-z0-9]$');
