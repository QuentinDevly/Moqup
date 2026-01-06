-- API Keys and Webhooks for Public REST API
-- Migration: 20260120000001_api_and_webhooks.sql

-- API Permission type
CREATE TYPE api_permission AS ENUM ('read', 'write', 'admin');

-- API Keys table
CREATE TABLE public.api_keys (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text,
  key_hash text NOT NULL UNIQUE,
  key_prefix text NOT NULL, -- First 8 chars for identification (e.g., "mq_abc123")
  permissions api_permission[] NOT NULL DEFAULT ARRAY['read']::api_permission[],
  last_used_at timestamp with time zone,
  expires_at timestamp with time zone,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  revoked_at timestamp with time zone
);

-- Webhook Endpoints table (for outgoing webhooks)
CREATE TABLE public.webhook_endpoints (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  url text NOT NULL,
  secret text NOT NULL, -- For signing payloads
  events text[] NOT NULL DEFAULT ARRAY[]::text[], -- Events to subscribe to
  enabled boolean DEFAULT true,
  last_triggered_at timestamp with time zone,
  last_response_code integer,
  last_error text,
  failure_count integer DEFAULT 0,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Webhook Delivery Logs table
CREATE TABLE public.api_webhook_logs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  webhook_endpoint_id uuid REFERENCES public.webhook_endpoints(id) ON DELETE CASCADE NOT NULL,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  status text NOT NULL CHECK (status IN ('pending', 'success', 'failed')),
  response_code integer,
  response_body text,
  error_message text,
  retry_count integer DEFAULT 0,
  next_retry_at timestamp with time zone,
  delivered_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- API Request Logs (for analytics and rate limiting)
CREATE TABLE public.api_request_logs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  api_key_id uuid REFERENCES public.api_keys(id) ON DELETE SET NULL,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  method text NOT NULL,
  path text NOT NULL,
  status_code integer,
  response_time_ms integer,
  ip_address text,
  user_agent text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Rate Limit Tracking table
CREATE TABLE public.api_rate_limits (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  api_key_id uuid REFERENCES public.api_keys(id) ON DELETE CASCADE NOT NULL,
  window_start timestamp with time zone NOT NULL,
  request_count integer DEFAULT 0,
  UNIQUE(api_key_id, window_start)
);

-- Enable RLS
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_endpoints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_webhook_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_request_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;

-- API Keys policies
CREATE POLICY "Users can view API keys in their workspaces"
  ON public.api_keys FOR SELECT
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid() AND status = 'active' AND role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Users can create API keys in their workspaces"
  ON public.api_keys FOR INSERT
  WITH CHECK (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid() AND status = 'active' AND role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Users can update API keys in their workspaces"
  ON public.api_keys FOR UPDATE
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid() AND status = 'active' AND role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Users can delete API keys in their workspaces"
  ON public.api_keys FOR DELETE
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid() AND status = 'active' AND role IN ('owner', 'admin')
    )
  );

-- Webhook Endpoints policies
CREATE POLICY "Users can view webhook endpoints in their workspaces"
  ON public.webhook_endpoints FOR SELECT
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid() AND status = 'active' AND role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Users can create webhook endpoints in their workspaces"
  ON public.webhook_endpoints FOR INSERT
  WITH CHECK (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid() AND status = 'active' AND role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Users can update webhook endpoints in their workspaces"
  ON public.webhook_endpoints FOR UPDATE
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid() AND status = 'active' AND role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Users can delete webhook endpoints in their workspaces"
  ON public.webhook_endpoints FOR DELETE
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid() AND status = 'active' AND role IN ('owner', 'admin')
    )
  );

-- Webhook Logs policies
CREATE POLICY "Users can view webhook logs in their workspaces"
  ON public.api_webhook_logs FOR SELECT
  USING (
    webhook_endpoint_id IN (
      SELECT we.id FROM public.webhook_endpoints we
      WHERE we.workspace_id IN (
        SELECT id FROM public.workspaces WHERE user_id = auth.uid()
      )
      OR we.workspace_id IN (
        SELECT workspace_id FROM public.team_members
        WHERE user_id = auth.uid() AND status = 'active' AND role IN ('owner', 'admin')
      )
    )
  );

-- API Request Logs policies
CREATE POLICY "Users can view API logs in their workspaces"
  ON public.api_request_logs FOR SELECT
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid() AND status = 'active' AND role IN ('owner', 'admin')
    )
  );

-- Rate Limits policies (service role only for insert/update)
CREATE POLICY "Users can view rate limits for their API keys"
  ON public.api_rate_limits FOR SELECT
  USING (
    api_key_id IN (
      SELECT ak.id FROM public.api_keys ak
      WHERE ak.workspace_id IN (
        SELECT id FROM public.workspaces WHERE user_id = auth.uid()
      )
    )
  );

-- Indexes for performance
CREATE INDEX idx_api_keys_workspace_id ON public.api_keys(workspace_id);
CREATE INDEX idx_api_keys_key_prefix ON public.api_keys(key_prefix);
CREATE INDEX idx_api_keys_key_hash ON public.api_keys(key_hash);
CREATE INDEX idx_api_keys_revoked_at ON public.api_keys(revoked_at) WHERE revoked_at IS NULL;

CREATE INDEX idx_webhook_endpoints_workspace_id ON public.webhook_endpoints(workspace_id);
CREATE INDEX idx_webhook_endpoints_enabled ON public.webhook_endpoints(enabled) WHERE enabled = true;

CREATE INDEX idx_api_webhook_logs_endpoint_id ON public.api_webhook_logs(webhook_endpoint_id);
CREATE INDEX idx_api_webhook_logs_status ON public.api_webhook_logs(status);
CREATE INDEX idx_api_webhook_logs_created_at ON public.api_webhook_logs(created_at);
CREATE INDEX idx_api_webhook_logs_next_retry ON public.api_webhook_logs(next_retry_at) WHERE status = 'failed' AND next_retry_at IS NOT NULL;

CREATE INDEX idx_api_request_logs_api_key_id ON public.api_request_logs(api_key_id);
CREATE INDEX idx_api_request_logs_created_at ON public.api_request_logs(created_at);

CREATE INDEX idx_api_rate_limits_key_window ON public.api_rate_limits(api_key_id, window_start);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_webhook_endpoint_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER webhook_endpoints_updated_at
  BEFORE UPDATE ON public.webhook_endpoints
  FOR EACH ROW
  EXECUTE FUNCTION update_webhook_endpoint_timestamp();

-- Function to clean up old logs (can be called via cron)
CREATE OR REPLACE FUNCTION cleanup_old_api_logs()
RETURNS void AS $$
BEGIN
  -- Delete API request logs older than 30 days
  DELETE FROM public.api_request_logs
  WHERE created_at < NOW() - INTERVAL '30 days';

  -- Delete webhook logs older than 90 days
  DELETE FROM public.api_webhook_logs
  WHERE created_at < NOW() - INTERVAL '90 days';

  -- Delete old rate limit windows
  DELETE FROM public.api_rate_limits
  WHERE window_start < NOW() - INTERVAL '1 day';
END;
$$ LANGUAGE plpgsql;
