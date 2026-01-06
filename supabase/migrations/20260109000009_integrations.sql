-- Integrations Migration for Slack and Discord webhooks
-- Adds integrations table for workspace notification settings

-- Create integration type enum (idempotent)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'integration_type') THEN
        CREATE TYPE integration_type AS ENUM ('slack', 'discord');
    END IF;
END$$;

-- Create integrations table
CREATE TABLE IF NOT EXISTS public.integrations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  type integration_type NOT NULL,
  -- Webhook URL stored with pgcrypto encryption
  webhook_url TEXT NOT NULL,
  channel_name TEXT,
  enabled BOOLEAN DEFAULT true NOT NULL,
  -- Events to notify - stored as JSONB array
  events JSONB DEFAULT '["new_annotation", "annotation_reply", "file_uploaded", "status_changed"]'::JSONB NOT NULL,
  -- Metadata for last notification status
  last_notification_at TIMESTAMP WITH TIME ZONE,
  last_error TEXT,
  error_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  -- One integration per type per workspace
  UNIQUE(workspace_id, type)
);

-- Webhook logs table for tracking notification history
CREATE TABLE IF NOT EXISTS public.webhook_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  integration_id UUID REFERENCES public.integrations(id) ON DELETE CASCADE NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB,
  status TEXT NOT NULL CHECK (status IN ('success', 'failed', 'pending')),
  response_code INTEGER,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_integrations_workspace_id ON public.integrations(workspace_id);
CREATE INDEX IF NOT EXISTS idx_integrations_type ON public.integrations(type);
CREATE INDEX IF NOT EXISTS idx_integrations_enabled ON public.integrations(enabled) WHERE enabled = true;
CREATE INDEX IF NOT EXISTS idx_webhook_logs_integration_id ON public.webhook_logs(integration_id);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_created_at ON public.webhook_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_status ON public.webhook_logs(status);

-- Enable RLS
ALTER TABLE public.integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_logs ENABLE ROW LEVEL SECURITY;

-- Integrations Policies - Only workspace owner and admin can manage integrations

-- Select: Owner and admin can view integrations
DROP POLICY IF EXISTS "Owner and admin can view integrations" ON public.integrations;
CREATE POLICY "Owner and admin can view integrations"
  ON public.integrations FOR SELECT
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    can_manage_team(workspace_id, auth.uid())
  );

-- Insert: Owner and admin can create integrations
DROP POLICY IF EXISTS "Owner and admin can create integrations" ON public.integrations;
CREATE POLICY "Owner and admin can create integrations"
  ON public.integrations FOR INSERT
  WITH CHECK (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    can_manage_team(workspace_id, auth.uid())
  );

-- Update: Owner and admin can update integrations
DROP POLICY IF EXISTS "Owner and admin can update integrations" ON public.integrations;
CREATE POLICY "Owner and admin can update integrations"
  ON public.integrations FOR UPDATE
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    can_manage_team(workspace_id, auth.uid())
  );

-- Delete: Owner and admin can delete integrations
DROP POLICY IF EXISTS "Owner and admin can delete integrations" ON public.integrations;
CREATE POLICY "Owner and admin can delete integrations"
  ON public.integrations FOR DELETE
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    can_manage_team(workspace_id, auth.uid())
  );

-- Webhook Logs Policies

-- Select: Owner and admin can view logs
DROP POLICY IF EXISTS "Owner and admin can view webhook logs" ON public.webhook_logs;
CREATE POLICY "Owner and admin can view webhook logs"
  ON public.webhook_logs FOR SELECT
  USING (
    integration_id IN (
      SELECT i.id FROM public.integrations i
      WHERE i.workspace_id IN (
        SELECT id FROM public.workspaces WHERE user_id = auth.uid()
      )
      OR can_manage_team(i.workspace_id, auth.uid())
    )
  );

-- Insert: System can insert logs (via service role or trigger)
DROP POLICY IF EXISTS "System can insert webhook logs" ON public.webhook_logs;
CREATE POLICY "System can insert webhook logs"
  ON public.webhook_logs FOR INSERT
  WITH CHECK (true);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_integrations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for updated_at
DROP TRIGGER IF EXISTS set_integrations_updated_at ON public.integrations;
CREATE TRIGGER set_integrations_updated_at
  BEFORE UPDATE ON public.integrations
  FOR EACH ROW
  EXECUTE FUNCTION update_integrations_updated_at();

-- Function to clean up old webhook logs (keep last 30 days)
CREATE OR REPLACE FUNCTION cleanup_old_webhook_logs()
RETURNS void AS $$
BEGIN
  DELETE FROM public.webhook_logs
  WHERE created_at < NOW() - INTERVAL '30 days';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
