-- Extended Notification Preferences Migration
-- Add new columns for team invites, mentions, and weekly digest day

-- Add email_on_team_invite column
ALTER TABLE public.notification_preferences
ADD COLUMN IF NOT EXISTS email_on_team_invite boolean DEFAULT true;

-- Add email_on_mention column
ALTER TABLE public.notification_preferences
ADD COLUMN IF NOT EXISTS email_on_mention boolean DEFAULT true;

-- Add weekly_digest_day column (0-6, Sunday-Saturday, default 1 = Monday)
ALTER TABLE public.notification_preferences
ADD COLUMN IF NOT EXISTS weekly_digest_day integer DEFAULT 1 CHECK (weekly_digest_day >= 0 AND weekly_digest_day <= 6);

-- Create email_queue table for managing email delivery with retry logic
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

-- Create digest_logs table to track sent digests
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

-- Indexes for email_queue
CREATE INDEX IF NOT EXISTS idx_email_queue_status ON public.email_queue(status);
CREATE INDEX IF NOT EXISTS idx_email_queue_scheduled_for ON public.email_queue(scheduled_for);
CREATE INDEX IF NOT EXISTS idx_email_queue_created_at ON public.email_queue(created_at DESC);

-- Indexes for digest_logs
CREATE INDEX IF NOT EXISTS idx_digest_logs_user_id ON public.digest_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_digest_logs_workspace_id ON public.digest_logs(workspace_id);
CREATE INDEX IF NOT EXISTS idx_digest_logs_sent_at ON public.digest_logs(sent_at DESC);

-- Enable RLS on new tables
ALTER TABLE public.email_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.digest_logs ENABLE ROW LEVEL SECURITY;

-- Email queue policies (admin only through service role)
DROP POLICY IF EXISTS "Service role can manage email queue" ON public.email_queue;
CREATE POLICY "Service role can manage email queue"
  ON public.email_queue FOR ALL
  USING (true)
  WITH CHECK (true);

-- Digest logs policies
DROP POLICY IF EXISTS "Users can view their own digest logs" ON public.digest_logs;
CREATE POLICY "Users can view their own digest logs"
  ON public.digest_logs FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can insert digest logs" ON public.digest_logs;
CREATE POLICY "System can insert digest logs"
  ON public.digest_logs FOR INSERT
  WITH CHECK (true);

-- Function to update email_queue updated_at
CREATE OR REPLACE FUNCTION public.update_email_queue_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for email_queue updated_at
DROP TRIGGER IF EXISTS update_email_queue_updated_at ON public.email_queue;
CREATE TRIGGER update_email_queue_updated_at
  BEFORE UPDATE ON public.email_queue
  FOR EACH ROW EXECUTE FUNCTION public.update_email_queue_updated_at();

-- Function to check if user should receive weekly digest today
CREATE OR REPLACE FUNCTION public.should_send_weekly_digest(p_user_id uuid)
RETURNS boolean AS $$
DECLARE
  v_digest_type text;
  v_digest_day integer;
  v_current_day integer;
  v_last_digest timestamp with time zone;
BEGIN
  -- Get user preferences
  SELECT email_digest::text, weekly_digest_day
  INTO v_digest_type, v_digest_day
  FROM public.notification_preferences
  WHERE user_id = p_user_id;

  -- Check if weekly digest is enabled
  IF v_digest_type != 'weekly' THEN
    RETURN false;
  END IF;

  -- Get current day of week (0 = Sunday)
  v_current_day := EXTRACT(DOW FROM NOW());

  -- Check if today is the configured digest day
  IF v_current_day != v_digest_day THEN
    RETURN false;
  END IF;

  -- Check if digest was already sent this week
  SELECT MAX(sent_at)
  INTO v_last_digest
  FROM public.digest_logs
  WHERE user_id = p_user_id AND digest_type = 'weekly';

  -- If no digest sent or last digest was more than 6 days ago
  IF v_last_digest IS NULL OR v_last_digest < NOW() - INTERVAL '6 days' THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- View to get users who should receive weekly digest today
CREATE OR REPLACE VIEW public.weekly_digest_recipients AS
SELECT
  np.user_id,
  u.email,
  np.weekly_digest_day
FROM public.notification_preferences np
JOIN auth.users u ON u.id = np.user_id
WHERE np.email_digest = 'weekly'
AND EXTRACT(DOW FROM NOW()) = np.weekly_digest_day
AND NOT EXISTS (
  SELECT 1 FROM public.digest_logs dl
  WHERE dl.user_id = np.user_id
  AND dl.digest_type = 'weekly'
  AND dl.sent_at > NOW() - INTERVAL '6 days'
);

-- Comment on new columns
COMMENT ON COLUMN public.notification_preferences.email_on_team_invite IS 'Whether to send email when invited to a team';
COMMENT ON COLUMN public.notification_preferences.email_on_mention IS 'Whether to send email when mentioned in an annotation';
COMMENT ON COLUMN public.notification_preferences.weekly_digest_day IS 'Day of week to send weekly digest (0=Sunday, 1=Monday, etc.)';

COMMENT ON TABLE public.email_queue IS 'Queue for managing email delivery with retry logic';
COMMENT ON TABLE public.digest_logs IS 'Log of sent digest emails to prevent duplicates';
