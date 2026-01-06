-- Enable Supabase Realtime on key tables for live collaboration
-- This migration enables real-time subscriptions for collaborative features

-- Enable Realtime for annotations table (idempotent)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND tablename = 'annotations'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.annotations;
    END IF;
END$$;

-- Enable Realtime for annotation_replies table (idempotent)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND tablename = 'annotation_replies'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.annotation_replies;
    END IF;
END$$;

-- Enable Realtime for files table (for status changes) (idempotent)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND tablename = 'files'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.files;
    END IF;
END$$;

-- Enable Realtime for activities table (for dashboard live updates) (idempotent)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND tablename = 'activities'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.activities;
    END IF;
END$$;

-- Enable Realtime for notifications table (idempotent)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND tablename = 'notifications'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    END IF;
END$$;

-- Add a column to track which user last modified an annotation (for conflict resolution)
ALTER TABLE public.annotations ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone default timezone('utc'::text, now());
ALTER TABLE public.annotations ADD COLUMN IF NOT EXISTS updated_by text;

-- Create trigger to update updated_at on annotations
CREATE OR REPLACE FUNCTION update_annotation_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_annotation_updated_at ON public.annotations;
CREATE TRIGGER trigger_annotation_updated_at
  BEFORE UPDATE ON public.annotations
  FOR EACH ROW
  EXECUTE FUNCTION update_annotation_updated_at();

-- Add updated_at to annotation_replies as well
ALTER TABLE public.annotation_replies ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone default timezone('utc'::text, now());

-- Create trigger for annotation_replies
DROP TRIGGER IF EXISTS trigger_annotation_reply_updated_at ON public.annotation_replies;
CREATE TRIGGER trigger_annotation_reply_updated_at
  BEFORE UPDATE ON public.annotation_replies
  FOR EACH ROW
  EXECUTE FUNCTION update_annotation_updated_at();

-- Index for efficient realtime queries on file_id
CREATE INDEX IF NOT EXISTS idx_annotations_file_id_created_at ON public.annotations(file_id, created_at);

-- Index for efficient realtime queries on annotation_id
CREATE INDEX IF NOT EXISTS idx_annotation_replies_annotation_id_created_at ON public.annotation_replies(annotation_id, created_at);

-- Comment to document realtime tables
COMMENT ON TABLE public.annotations IS 'Annotations on files - Realtime enabled for live collaboration';
COMMENT ON TABLE public.annotation_replies IS 'Replies to annotations - Realtime enabled for live collaboration';
COMMENT ON TABLE public.files IS 'Project files - Realtime enabled for status changes';
COMMENT ON TABLE public.activities IS 'Activity feed - Realtime enabled for dashboard updates';
