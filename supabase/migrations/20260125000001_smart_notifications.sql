-- Smart Notifications Migration
-- Add notification batching, snoozing, DND, and granular preferences

-- =============================================================================
-- NOTIFICATION PREFERENCES V2 - Enhanced columns
-- =============================================================================

-- Add hourly digest option
ALTER TABLE public.notification_preferences
DROP CONSTRAINT IF EXISTS notification_preferences_email_digest_check;

ALTER TABLE public.notification_preferences
ADD CONSTRAINT notification_preferences_email_digest_check
CHECK (email_digest IN ('realtime', 'hourly', 'daily', 'weekly', 'none'));

-- Add digest hours configuration (when to receive notifications)
ALTER TABLE public.notification_preferences
ADD COLUMN IF NOT EXISTS digest_start_hour integer DEFAULT 9 CHECK (digest_start_hour >= 0 AND digest_start_hour <= 23);

ALTER TABLE public.notification_preferences
ADD COLUMN IF NOT EXISTS digest_end_hour integer DEFAULT 18 CHECK (digest_end_hour >= 0 AND digest_end_hour <= 23);

-- Add push notification preferences
ALTER TABLE public.notification_preferences
ADD COLUMN IF NOT EXISTS push_enabled boolean DEFAULT true;

ALTER TABLE public.notification_preferences
ADD COLUMN IF NOT EXISTS push_on_high_priority boolean DEFAULT true;

ALTER TABLE public.notification_preferences
ADD COLUMN IF NOT EXISTS push_on_mention boolean DEFAULT true;

-- =============================================================================
-- DO NOT DISTURB SETTINGS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.dnd_settings (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  is_enabled boolean DEFAULT false,
  manual_enabled boolean DEFAULT false,
  manual_until timestamp with time zone,
  auto_enabled boolean DEFAULT false,
  auto_start_hour integer DEFAULT 22 CHECK (auto_start_hour >= 0 AND auto_start_hour <= 23),
  auto_end_hour integer DEFAULT 8 CHECK (auto_end_hour >= 0 AND auto_end_hour <= 23),
  auto_weekends boolean DEFAULT true,
  allow_urgents boolean DEFAULT true,
  show_status_to_team boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index for DND settings
CREATE INDEX IF NOT EXISTS idx_dnd_settings_user_id ON public.dnd_settings(user_id);

-- Enable RLS
ALTER TABLE public.dnd_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for DND settings
DROP POLICY IF EXISTS "Users can view own DND settings" ON public.dnd_settings;
CREATE POLICY "Users can view own DND settings"
  ON public.dnd_settings FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own DND settings" ON public.dnd_settings;
CREATE POLICY "Users can insert own DND settings"
  ON public.dnd_settings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own DND settings" ON public.dnd_settings;
CREATE POLICY "Users can update own DND settings"
  ON public.dnd_settings FOR UPDATE
  USING (auth.uid() = user_id);

-- =============================================================================
-- NOTIFICATION SNOOZE TABLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.notification_snooze (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  notification_id uuid REFERENCES public.notifications(id) ON DELETE CASCADE,
  thread_id text,
  project_id uuid,
  snooze_until timestamp with time zone NOT NULL,
  snooze_type text NOT NULL CHECK (snooze_type IN ('notification', 'thread', 'project')),
  reminder_sent boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexes for snooze
CREATE INDEX IF NOT EXISTS idx_notification_snooze_user_id ON public.notification_snooze(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_snooze_until ON public.notification_snooze(snooze_until);
CREATE INDEX IF NOT EXISTS idx_notification_snooze_type ON public.notification_snooze(snooze_type);

-- Enable RLS
ALTER TABLE public.notification_snooze ENABLE ROW LEVEL SECURITY;

-- RLS Policies for snooze
DROP POLICY IF EXISTS "Users can view own snoozes" ON public.notification_snooze;
CREATE POLICY "Users can view own snoozes"
  ON public.notification_snooze FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own snoozes" ON public.notification_snooze;
CREATE POLICY "Users can insert own snoozes"
  ON public.notification_snooze FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own snoozes" ON public.notification_snooze;
CREATE POLICY "Users can update own snoozes"
  ON public.notification_snooze FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own snoozes" ON public.notification_snooze;
CREATE POLICY "Users can delete own snoozes"
  ON public.notification_snooze FOR DELETE
  USING (auth.uid() = user_id);

-- =============================================================================
-- NOTIFICATION BATCH TABLE (for grouping similar notifications)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.notification_batch (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  batch_key text NOT NULL,
  notification_type text NOT NULL,
  project_id uuid,
  file_id uuid,
  notification_ids uuid[] DEFAULT '{}',
  count integer DEFAULT 1,
  first_notification_at timestamp with time zone NOT NULL,
  last_notification_at timestamp with time zone NOT NULL,
  processed boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, batch_key)
);

-- Indexes for batch
CREATE INDEX IF NOT EXISTS idx_notification_batch_user_id ON public.notification_batch(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_batch_key ON public.notification_batch(batch_key);
CREATE INDEX IF NOT EXISTS idx_notification_batch_processed ON public.notification_batch(processed);
CREATE INDEX IF NOT EXISTS idx_notification_batch_last_at ON public.notification_batch(last_notification_at);

-- Enable RLS
ALTER TABLE public.notification_batch ENABLE ROW LEVEL SECURITY;

-- RLS Policies for batch
DROP POLICY IF EXISTS "Users can view own batches" ON public.notification_batch;
CREATE POLICY "Users can view own batches"
  ON public.notification_batch FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can manage batches" ON public.notification_batch;
CREATE POLICY "System can manage batches"
  ON public.notification_batch FOR ALL
  USING (true)
  WITH CHECK (true);

-- =============================================================================
-- PROJECT-SPECIFIC NOTIFICATION PREFERENCES
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.project_notification_preferences (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  project_id uuid NOT NULL,
  muted boolean DEFAULT false,
  muted_until timestamp with time zone,
  digest_override text CHECK (digest_override IN ('realtime', 'hourly', 'daily', 'weekly', 'none', NULL)),
  email_override boolean,
  push_override boolean,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, project_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_project_notif_prefs_user ON public.project_notification_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_project_notif_prefs_project ON public.project_notification_preferences(project_id);

-- Enable RLS
ALTER TABLE public.project_notification_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view own project notif prefs" ON public.project_notification_preferences;
CREATE POLICY "Users can view own project notif prefs"
  ON public.project_notification_preferences FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own project notif prefs" ON public.project_notification_preferences;
CREATE POLICY "Users can manage own project notif prefs"
  ON public.project_notification_preferences FOR ALL
  USING (auth.uid() = user_id);

-- =============================================================================
-- SMART SUGGESTIONS TABLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.notification_suggestions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  suggestion_type text NOT NULL CHECK (suggestion_type IN ('unanswered_annotations', 'inactive_project', 'upcoming_deadline', 'pending_approvals', 'unread_mentions')),
  title text NOT NULL,
  message text NOT NULL,
  data jsonb DEFAULT '{}',
  priority text DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  dismissed boolean DEFAULT false,
  action_taken boolean DEFAULT false,
  expires_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_suggestions_user ON public.notification_suggestions(user_id);
CREATE INDEX IF NOT EXISTS idx_suggestions_type ON public.notification_suggestions(suggestion_type);
CREATE INDEX IF NOT EXISTS idx_suggestions_dismissed ON public.notification_suggestions(dismissed);
CREATE INDEX IF NOT EXISTS idx_suggestions_expires ON public.notification_suggestions(expires_at);

-- Enable RLS
ALTER TABLE public.notification_suggestions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view own suggestions" ON public.notification_suggestions;
CREATE POLICY "Users can view own suggestions"
  ON public.notification_suggestions FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own suggestions" ON public.notification_suggestions;
CREATE POLICY "Users can update own suggestions"
  ON public.notification_suggestions FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can manage suggestions" ON public.notification_suggestions;
CREATE POLICY "System can manage suggestions"
  ON public.notification_suggestions FOR ALL
  USING (true)
  WITH CHECK (true);

-- =============================================================================
-- ENHANCE NOTIFICATIONS TABLE
-- =============================================================================

-- Add priority column to notifications
ALTER TABLE public.notifications
ADD COLUMN IF NOT EXISTS priority text DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low'));

-- Add grouping columns
ALTER TABLE public.notifications
ADD COLUMN IF NOT EXISTS group_key text;

ALTER TABLE public.notifications
ADD COLUMN IF NOT EXISTS batch_id uuid REFERENCES public.notification_batch(id) ON DELETE SET NULL;

-- Add thread tracking for quick actions
ALTER TABLE public.notifications
ADD COLUMN IF NOT EXISTS thread_id text;

ALTER TABLE public.notifications
ADD COLUMN IF NOT EXISTS action_taken boolean DEFAULT false;

ALTER TABLE public.notifications
ADD COLUMN IF NOT EXISTS action_type text;

-- Index for grouping
CREATE INDEX IF NOT EXISTS idx_notifications_group_key ON public.notifications(group_key);
CREATE INDEX IF NOT EXISTS idx_notifications_thread_id ON public.notifications(thread_id);
CREATE INDEX IF NOT EXISTS idx_notifications_priority ON public.notifications(priority);

-- =============================================================================
-- FUNCTIONS
-- =============================================================================

-- Function to check if user is in DND mode
CREATE OR REPLACE FUNCTION public.is_user_in_dnd(p_user_id uuid)
RETURNS boolean AS $$
DECLARE
  v_settings record;
  v_current_hour integer;
  v_current_dow integer;
BEGIN
  SELECT * INTO v_settings
  FROM public.dnd_settings
  WHERE user_id = p_user_id;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- Check manual DND
  IF v_settings.manual_enabled AND (v_settings.manual_until IS NULL OR v_settings.manual_until > NOW()) THEN
    RETURN true;
  END IF;

  -- Check auto DND
  IF v_settings.auto_enabled THEN
    v_current_hour := EXTRACT(HOUR FROM NOW() AT TIME ZONE 'UTC');
    v_current_dow := EXTRACT(DOW FROM NOW() AT TIME ZONE 'UTC');

    -- Check weekend DND
    IF v_settings.auto_weekends AND v_current_dow IN (0, 6) THEN
      RETURN true;
    END IF;

    -- Check hours (handle overnight range)
    IF v_settings.auto_start_hour > v_settings.auto_end_hour THEN
      -- Overnight (e.g., 22-8)
      IF v_current_hour >= v_settings.auto_start_hour OR v_current_hour < v_settings.auto_end_hour THEN
        RETURN true;
      END IF;
    ELSE
      -- Same day (e.g., 12-14)
      IF v_current_hour >= v_settings.auto_start_hour AND v_current_hour < v_settings.auto_end_hour THEN
        RETURN true;
      END IF;
    END IF;
  END IF;

  RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get notification priority based on type
CREATE OR REPLACE FUNCTION public.get_notification_priority(p_type text)
RETURNS text AS $$
BEGIN
  CASE p_type
    WHEN 'mention' THEN RETURN 'high';
    WHEN 'file_rejected' THEN RETURN 'high';
    WHEN 'deadline' THEN RETURN 'high';
    WHEN 'new_annotation' THEN RETURN 'medium';
    WHEN 'annotation_reply' THEN RETURN 'medium';
    WHEN 'file_approved' THEN RETURN 'medium';
    WHEN 'file_upload' THEN RETURN 'low';
    WHEN 'project_viewed' THEN RETURN 'low';
    ELSE RETURN 'medium';
  END CASE;
END;
$$ LANGUAGE plpgsql;

-- Function to generate batch key for grouping notifications
CREATE OR REPLACE FUNCTION public.generate_notification_batch_key(
  p_type text,
  p_project_id uuid DEFAULT NULL,
  p_file_id uuid DEFAULT NULL
)
RETURNS text AS $$
BEGIN
  RETURN CONCAT(
    p_type, ':',
    COALESCE(p_project_id::text, 'null'), ':',
    COALESCE(p_file_id::text, 'null')
  );
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-set notification priority
CREATE OR REPLACE FUNCTION public.set_notification_priority()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.priority IS NULL THEN
    NEW.priority := public.get_notification_priority(NEW.type);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_notification_priority_trigger ON public.notifications;
CREATE TRIGGER set_notification_priority_trigger
  BEFORE INSERT ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.set_notification_priority();

-- Update DND settings timestamp trigger
CREATE OR REPLACE FUNCTION public.update_dnd_settings_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_dnd_settings_timestamp ON public.dnd_settings;
CREATE TRIGGER update_dnd_settings_timestamp
  BEFORE UPDATE ON public.dnd_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_dnd_settings_timestamp();

-- =============================================================================
-- VIEWS
-- =============================================================================

-- View for grouped notifications
CREATE OR REPLACE VIEW public.grouped_notifications AS
SELECT
  user_id,
  COALESCE(group_key, id::text) as group_key,
  type,
  priority,
  COUNT(*) as count,
  MAX(created_at) as latest_at,
  MIN(created_at) as earliest_at,
  array_agg(id ORDER BY created_at DESC) as notification_ids,
  bool_or(NOT read) as has_unread,
  (MAX(data::text)::jsonb) as sample_data
FROM public.notifications
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY user_id, COALESCE(group_key, id::text), type, priority
ORDER BY latest_at DESC;

-- View for pending reminders (snoozed notifications due)
CREATE OR REPLACE VIEW public.pending_snooze_reminders AS
SELECT
  ns.*,
  n.title,
  n.message,
  n.type as notification_type,
  n.data as notification_data
FROM public.notification_snooze ns
LEFT JOIN public.notifications n ON n.id = ns.notification_id
WHERE ns.snooze_until <= NOW()
AND ns.reminder_sent = false;

-- =============================================================================
-- COMMENTS
-- =============================================================================

COMMENT ON TABLE public.dnd_settings IS 'Do Not Disturb settings per user';
COMMENT ON TABLE public.notification_snooze IS 'Snoozed notifications with reminder times';
COMMENT ON TABLE public.notification_batch IS 'Batched notifications for grouping similar items';
COMMENT ON TABLE public.project_notification_preferences IS 'Per-project notification preference overrides';
COMMENT ON TABLE public.notification_suggestions IS 'Smart suggestions for user actions';

COMMENT ON COLUMN public.notifications.priority IS 'Notification priority: high, medium, low';
COMMENT ON COLUMN public.notifications.group_key IS 'Key for grouping similar notifications';
COMMENT ON COLUMN public.notifications.batch_id IS 'Reference to batch if part of batched notifications';
COMMENT ON COLUMN public.notifications.thread_id IS 'Thread identifier for conversation tracking';
COMMENT ON COLUMN public.notifications.action_taken IS 'Whether user took action on this notification';
