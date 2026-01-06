-- ==============================================================================
-- MOQUP - PENDING MIGRATIONS
-- Execute this in Supabase SQL Editor
-- ==============================================================================

-- ==============================================================================
-- 1. NOTIFICATION PREFERENCES EXTENDED
-- ==============================================================================

ALTER TABLE public.notification_preferences
ADD COLUMN IF NOT EXISTS email_on_team_invite boolean DEFAULT true;

ALTER TABLE public.notification_preferences
ADD COLUMN IF NOT EXISTS email_on_mention boolean DEFAULT true;

ALTER TABLE public.notification_preferences
ADD COLUMN IF NOT EXISTS weekly_digest_day integer DEFAULT 1 CHECK (weekly_digest_day >= 0 AND weekly_digest_day <= 6);

CREATE TABLE IF NOT EXISTS public.email_queue (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  recipient_email text NOT NULL,
  email_type text NOT NULL,
  email_data jsonb NOT NULL DEFAULT '{}',
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'sent', 'failed')),
  attempts integer DEFAULT 0,
  max_attempts integer DEFAULT 3,
  last_error text,
  scheduled_for timestamp with time zone DEFAULT timezone('utc'::text, now()),
  sent_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.digest_logs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  digest_type text NOT NULL CHECK (digest_type IN ('daily', 'weekly')),
  period_start timestamp with time zone NOT NULL,
  period_end timestamp with time zone NOT NULL,
  stats jsonb DEFAULT '{}',
  sent_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_email_queue_status ON public.email_queue(status);
CREATE INDEX IF NOT EXISTS idx_email_queue_scheduled_for ON public.email_queue(scheduled_for);
CREATE INDEX IF NOT EXISTS idx_digest_logs_user_id ON public.digest_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_digest_logs_workspace_id ON public.digest_logs(workspace_id);

ALTER TABLE public.email_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.digest_logs ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 2. CLIENT PORTAL FEATURES
-- ==============================================================================

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS share_password TEXT DEFAULT NULL;

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS client_email TEXT DEFAULT NULL;

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS notify_client_on_upload BOOLEAN DEFAULT true;

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS reminder_sent_at TIMESTAMPTZ DEFAULT NULL;

CREATE TABLE IF NOT EXISTS client_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    session_token TEXT NOT NULL UNIQUE,
    client_name TEXT,
    client_ip_hash TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_sessions_token ON client_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_client_sessions_project ON client_sessions(project_id);
ALTER TABLE client_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can manage sessions" ON client_sessions;
CREATE POLICY "Anyone can manage sessions" ON client_sessions FOR ALL USING (true);

CREATE TABLE IF NOT EXISTS file_approvals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_id UUID NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN ('approved', 'rejected', 'pending')),
    client_name TEXT NOT NULL,
    feedback TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_file_approvals_file ON file_approvals(file_id);
CREATE INDEX IF NOT EXISTS idx_file_approvals_project ON file_approvals(project_id);
ALTER TABLE file_approvals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can insert approvals" ON file_approvals;
CREATE POLICY "Anyone can insert approvals" ON file_approvals FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can view approvals" ON file_approvals;
CREATE POLICY "Anyone can view approvals" ON file_approvals FOR SELECT USING (true);

-- ==============================================================================
-- 3. USER ONBOARDING
-- ==============================================================================

CREATE TABLE IF NOT EXISTS user_onboarding (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  steps_completed TEXT[] DEFAULT '{}',
  tour_completed BOOLEAN DEFAULT FALSE,
  welcome_modal_seen BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_user_onboarding UNIQUE(user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_onboarding_user_id ON user_onboarding(user_id);
ALTER TABLE user_onboarding ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own onboarding" ON user_onboarding;
CREATE POLICY "Users can read own onboarding" ON user_onboarding FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own onboarding" ON user_onboarding;
CREATE POLICY "Users can insert own onboarding" ON user_onboarding FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own onboarding" ON user_onboarding;
CREATE POLICY "Users can update own onboarding" ON user_onboarding FOR UPDATE USING (auth.uid() = user_id);

-- ==============================================================================
-- 4. MENTIONS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS mentions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  annotation_id UUID REFERENCES annotations(id) ON DELETE CASCADE,
  reply_id UUID REFERENCES annotation_replies(id) ON DELETE CASCADE,
  mentioned_user_id UUID NOT NULL,
  mentioned_by_user_id UUID,
  mentioned_by_name TEXT NOT NULL,
  context_type TEXT NOT NULL CHECK (context_type IN ('annotation', 'reply')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mentions_workspace ON mentions(workspace_id);
CREATE INDEX IF NOT EXISTS idx_mentions_user ON mentions(mentioned_user_id);
ALTER TABLE mentions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view mentions" ON mentions;
CREATE POLICY "Anyone can view mentions" ON mentions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can insert mentions" ON mentions;
CREATE POLICY "Anyone can insert mentions" ON mentions FOR INSERT WITH CHECK (true);

CREATE TABLE IF NOT EXISTS recent_mentions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  mentioned_user_id UUID NOT NULL,
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  last_mentioned_at TIMESTAMPTZ DEFAULT NOW(),
  mention_count INTEGER DEFAULT 1,
  UNIQUE(user_id, mentioned_user_id, workspace_id)
);

ALTER TABLE recent_mentions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can manage recent_mentions" ON recent_mentions;
CREATE POLICY "Anyone can manage recent_mentions" ON recent_mentions FOR ALL USING (true);

-- ==============================================================================
-- 5. ANNOTATION REACTIONS & PINS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.annotation_reactions (
  id uuid default gen_random_uuid() primary key,
  annotation_id uuid references public.annotations(id) on delete cascade,
  reply_id uuid references public.annotation_replies(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  user_name text not null,
  user_email text,
  emoji text not null check (emoji in ('thumbs_up', 'heart', 'party', 'eyes', 'thinking', 'x')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

CREATE TABLE IF NOT EXISTS public.annotation_pins (
  id uuid default gen_random_uuid() primary key,
  annotation_id uuid references public.annotations(id) on delete cascade not null unique,
  pinned_by uuid references auth.users(id) on delete set null,
  pinned_at timestamp with time zone default timezone('utc'::text, now()) not null
);

ALTER TABLE public.annotation_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.annotation_pins ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view reactions" ON public.annotation_reactions;
CREATE POLICY "Anyone can view reactions" ON public.annotation_reactions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can manage reactions" ON public.annotation_reactions;
CREATE POLICY "Anyone can manage reactions" ON public.annotation_reactions FOR ALL USING (true);

DROP POLICY IF EXISTS "Anyone can view pins" ON public.annotation_pins;
CREATE POLICY "Anyone can view pins" ON public.annotation_pins FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can manage pins" ON public.annotation_pins;
CREATE POLICY "Anyone can manage pins" ON public.annotation_pins FOR ALL USING (true);

-- Add columns to annotations
ALTER TABLE public.annotations
ADD COLUMN IF NOT EXISTS accepted_reply_id uuid;

ALTER TABLE public.annotations
ADD COLUMN IF NOT EXISTS edited_at timestamp with time zone;

ALTER TABLE public.annotations
ADD COLUMN IF NOT EXISTS edit_count integer default 0;

-- Add columns to replies
ALTER TABLE public.annotation_replies
ADD COLUMN IF NOT EXISTS user_id uuid;

ALTER TABLE public.annotation_replies
ADD COLUMN IF NOT EXISTS edited_at timestamp with time zone;

ALTER TABLE public.annotation_replies
ADD COLUMN IF NOT EXISTS edit_count integer default 0;

ALTER TABLE public.annotation_replies
ADD COLUMN IF NOT EXISTS parent_reply_id uuid;

ALTER TABLE public.annotation_replies
ADD COLUMN IF NOT EXISTS quoted_reply_id uuid;

ALTER TABLE public.annotation_replies
ADD COLUMN IF NOT EXISTS quoted_text text;

-- ==============================================================================
-- 6. API KEYS & WEBHOOKS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.api_keys (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  key_hash text NOT NULL UNIQUE,
  key_prefix text NOT NULL,
  permissions text[] DEFAULT ARRAY['read'],
  rate_limit integer DEFAULT 1000,
  last_used_at timestamp with time zone,
  expires_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.webhooks (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  url text NOT NULL,
  secret text NOT NULL,
  events text[] NOT NULL,
  is_active boolean DEFAULT true,
  last_triggered_at timestamp with time zone,
  failure_count integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhooks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own api_keys" ON public.api_keys;
CREATE POLICY "Users can manage own api_keys" ON public.api_keys FOR ALL USING (
  workspace_id IN (SELECT id FROM workspaces WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Users can manage own webhooks" ON public.webhooks;
CREATE POLICY "Users can manage own webhooks" ON public.webhooks FOR ALL USING (
  workspace_id IN (SELECT id FROM workspaces WHERE user_id = auth.uid())
);

-- ==============================================================================
-- 7. PROJECT TEMPLATES
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.project_templates (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text,
  category text DEFAULT 'web',
  visibility text DEFAULT 'private',
  folder_structure jsonb DEFAULT '[]',
  workflow_steps jsonb DEFAULT '[]',
  checklist_items jsonb DEFAULT '[]',
  icon text DEFAULT 'folder',
  color text DEFAULT '#ff6600',
  tags text[] DEFAULT '{}',
  use_count integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.project_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own templates" ON public.project_templates;
CREATE POLICY "Users can manage own templates" ON public.project_templates FOR ALL USING (
  workspace_id IN (SELECT id FROM workspaces WHERE user_id = auth.uid())
);

-- ==============================================================================
-- 8. WORKFLOWS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.workflows (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text,
  is_default boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.workflow_steps (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workflow_id uuid REFERENCES public.workflows(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text,
  color text DEFAULT '#6366f1',
  "order" integer NOT NULL,
  is_final boolean DEFAULT false,
  auto_advance_conditions jsonb DEFAULT '[]',
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.files ADD COLUMN IF NOT EXISTS workflow_step_id uuid;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS workflow_started_at timestamp with time zone;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS workflow_completed_at timestamp with time zone;

ALTER TABLE public.workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_steps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own workflows" ON public.workflows;
CREATE POLICY "Users can manage own workflows" ON public.workflows FOR ALL USING (
  workspace_id IN (SELECT id FROM workspaces WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Users can manage workflow_steps" ON public.workflow_steps;
CREATE POLICY "Users can manage workflow_steps" ON public.workflow_steps FOR ALL USING (
  workflow_id IN (SELECT id FROM workflows WHERE workspace_id IN (SELECT id FROM workspaces WHERE user_id = auth.uid()))
);

-- ==============================================================================
-- 9. WORKSPACE BRANDING
-- ==============================================================================

ALTER TABLE public.workspaces
ADD COLUMN IF NOT EXISTS custom_domain text;

ALTER TABLE public.workspaces
ADD COLUMN IF NOT EXISTS domain_verified boolean DEFAULT false;

ALTER TABLE public.workspaces
ADD COLUMN IF NOT EXISTS domain_verification_token text;

ALTER TABLE public.workspaces
ADD COLUMN IF NOT EXISTS branding jsonb DEFAULT '{}';

ALTER TABLE public.workspaces
ADD COLUMN IF NOT EXISTS white_label_enabled boolean DEFAULT false;

CREATE TABLE IF NOT EXISTS public.domain_verifications (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  domain text NOT NULL UNIQUE,
  verification_token text NOT NULL,
  verification_method text DEFAULT 'dns_txt',
  verified boolean DEFAULT false,
  verified_at timestamp with time zone,
  expires_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.domain_verifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own domains" ON public.domain_verifications;
CREATE POLICY "Users can manage own domains" ON public.domain_verifications FOR ALL USING (
  workspace_id IN (SELECT id FROM workspaces WHERE user_id = auth.uid())
);

-- ==============================================================================
-- 10. SECURITY - 2FA & SSO
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.two_factor_auth (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  secret_encrypted text NOT NULL,
  backup_codes_encrypted text[] DEFAULT '{}',
  is_enabled boolean DEFAULT false,
  last_used_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.user_sessions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  session_token text NOT NULL UNIQUE,
  device_info jsonb DEFAULT '{}',
  ip_address text,
  last_active_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  expires_at timestamp with time zone NOT NULL,
  is_current boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.sso_connections (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  provider text NOT NULL,
  name text NOT NULL,
  config_encrypted text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.two_factor_auth ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sso_connections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own 2fa" ON public.two_factor_auth;
CREATE POLICY "Users can manage own 2fa" ON public.two_factor_auth FOR ALL USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can manage own sessions" ON public.user_sessions;
CREATE POLICY "Users can manage own sessions" ON public.user_sessions FOR ALL USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can manage own sso" ON public.sso_connections;
CREATE POLICY "Users can manage own sso" ON public.sso_connections FOR ALL USING (
  workspace_id IN (SELECT id FROM workspaces WHERE user_id = auth.uid())
);

-- ==============================================================================
-- DONE!
-- ==============================================================================
