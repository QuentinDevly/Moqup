-- Advanced Comments System Migration
-- Adds reactions, pins, accepted answers, and edit history

-- ============================================
-- ANNOTATION REACTIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.annotation_reactions (
  id uuid default gen_random_uuid() primary key,
  annotation_id uuid references public.annotations(id) on delete cascade,
  reply_id uuid references public.annotation_replies(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  user_name text not null,
  user_email text,
  emoji text not null check (emoji in ('thumbs_up', 'heart', 'party', 'eyes', 'thinking', 'x')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  -- Either annotation_id or reply_id must be set, but not both
  constraint reaction_target_check check (
    (annotation_id is not null and reply_id is null) or
    (annotation_id is null and reply_id is not null)
  ),
  -- One reaction per emoji per user per target
  constraint unique_user_reaction_annotation unique (annotation_id, user_id, emoji),
  constraint unique_user_reaction_reply unique (reply_id, user_id, emoji)
);

-- ============================================
-- ANNOTATION PINS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.annotation_pins (
  id uuid default gen_random_uuid() primary key,
  annotation_id uuid references public.annotations(id) on delete cascade not null unique,
  pinned_by uuid references auth.users(id) on delete set null,
  pinned_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ============================================
-- ADD COLUMNS TO EXISTING TABLES
-- ============================================

-- Add accepted_reply_id to annotations
ALTER TABLE public.annotations
ADD COLUMN IF NOT EXISTS accepted_reply_id uuid references public.annotation_replies(id) on delete set null;

-- Add edit history columns to annotations
ALTER TABLE public.annotations
ADD COLUMN IF NOT EXISTS edited_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS edit_count integer default 0;

-- Add edit history columns to annotation_replies
ALTER TABLE public.annotation_replies
ADD COLUMN IF NOT EXISTS user_id uuid references auth.users(id) on delete set null,
ADD COLUMN IF NOT EXISTS edited_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS edit_count integer default 0,
ADD COLUMN IF NOT EXISTS parent_reply_id uuid references public.annotation_replies(id) on delete cascade,
ADD COLUMN IF NOT EXISTS quoted_reply_id uuid references public.annotation_replies(id) on delete set null,
ADD COLUMN IF NOT EXISTS quoted_text text;

-- ============================================
-- EDIT HISTORY TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.comment_edit_history (
  id uuid default gen_random_uuid() primary key,
  annotation_id uuid references public.annotations(id) on delete cascade,
  reply_id uuid references public.annotation_replies(id) on delete cascade,
  previous_content text not null,
  edited_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint edit_target_check check (
    (annotation_id is not null and reply_id is null) or
    (annotation_id is null and reply_id is not null)
  )
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_annotation_reactions_annotation_id ON public.annotation_reactions(annotation_id);
CREATE INDEX IF NOT EXISTS idx_annotation_reactions_reply_id ON public.annotation_reactions(reply_id);
CREATE INDEX IF NOT EXISTS idx_annotation_reactions_user_id ON public.annotation_reactions(user_id);
CREATE INDEX IF NOT EXISTS idx_annotation_pins_annotation_id ON public.annotation_pins(annotation_id);
CREATE INDEX IF NOT EXISTS idx_annotation_replies_parent_reply_id ON public.annotation_replies(parent_reply_id);
CREATE INDEX IF NOT EXISTS idx_comment_edit_history_annotation_id ON public.comment_edit_history(annotation_id);
CREATE INDEX IF NOT EXISTS idx_comment_edit_history_reply_id ON public.comment_edit_history(reply_id);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

-- Enable RLS
ALTER TABLE public.annotation_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.annotation_pins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comment_edit_history ENABLE ROW LEVEL SECURITY;

-- Reactions policies
DROP POLICY IF EXISTS "Anyone can view reactions" ON public.annotation_reactions;
CREATE POLICY "Anyone can view reactions"
  ON public.annotation_reactions FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Anyone can create reactions" ON public.annotation_reactions;
CREATE POLICY "Anyone can create reactions"
  ON public.annotation_reactions FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Users can delete their own reactions" ON public.annotation_reactions;
CREATE POLICY "Users can delete their own reactions"
  ON public.annotation_reactions FOR DELETE
  USING (user_id = auth.uid() OR user_id IS NULL);

-- Pins policies
DROP POLICY IF EXISTS "Anyone can view pins" ON public.annotation_pins;
CREATE POLICY "Anyone can view pins"
  ON public.annotation_pins FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Workspace owners and admins can manage pins" ON public.annotation_pins;
CREATE POLICY "Workspace owners and admins can manage pins"
  ON public.annotation_pins FOR ALL
  USING (
    annotation_id IN (
      SELECT a.id FROM public.annotations a
      JOIN public.files f ON a.file_id = f.id
      JOIN public.projects p ON f.project_id = p.id
      JOIN public.workspaces w ON p.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
    OR
    annotation_id IN (
      SELECT a.id FROM public.annotations a
      JOIN public.files f ON a.file_id = f.id
      JOIN public.projects p ON f.project_id = p.id
      JOIN public.team_members tm ON p.workspace_id = tm.workspace_id
      WHERE tm.user_id = auth.uid() AND tm.role IN ('admin', 'owner')
    )
  );

-- Edit history policies
DROP POLICY IF EXISTS "Anyone can view edit history" ON public.comment_edit_history;
CREATE POLICY "Anyone can view edit history"
  ON public.comment_edit_history FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "System can insert edit history" ON public.comment_edit_history;
CREATE POLICY "System can insert edit history"
  ON public.comment_edit_history FOR INSERT
  WITH CHECK (true);

-- ============================================
-- FUNCTIONS
-- ============================================

-- Function to check if edit is allowed (within 5 minutes)
CREATE OR REPLACE FUNCTION public.can_edit_comment(created_time timestamp with time zone)
RETURNS boolean AS $$
BEGIN
  RETURN (timezone('utc'::text, now()) - created_time) <= interval '5 minutes';
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to get reaction counts for an annotation
CREATE OR REPLACE FUNCTION public.get_annotation_reaction_counts(p_annotation_id uuid)
RETURNS jsonb AS $$
DECLARE
  result jsonb;
BEGIN
  SELECT jsonb_object_agg(emoji, cnt)
  INTO result
  FROM (
    SELECT emoji, COUNT(*) as cnt
    FROM public.annotation_reactions
    WHERE annotation_id = p_annotation_id
    GROUP BY emoji
  ) sub;

  RETURN COALESCE(result, '{}'::jsonb);
END;
$$ LANGUAGE plpgsql STABLE;

-- Function to get reaction counts for a reply
CREATE OR REPLACE FUNCTION public.get_reply_reaction_counts(p_reply_id uuid)
RETURNS jsonb AS $$
DECLARE
  result jsonb;
BEGIN
  SELECT jsonb_object_agg(emoji, cnt)
  INTO result
  FROM (
    SELECT emoji, COUNT(*) as cnt
    FROM public.annotation_reactions
    WHERE reply_id = p_reply_id
    GROUP BY emoji
  ) sub;

  RETURN COALESCE(result, '{}'::jsonb);
END;
$$ LANGUAGE plpgsql STABLE;

-- Function to get users who reacted with specific emoji
CREATE OR REPLACE FUNCTION public.get_reaction_users(p_annotation_id uuid, p_emoji text)
RETURNS TABLE(user_name text, user_email text) AS $$
BEGIN
  RETURN QUERY
  SELECT ar.user_name, ar.user_email
  FROM public.annotation_reactions ar
  WHERE ar.annotation_id = p_annotation_id AND ar.emoji = p_emoji
  ORDER BY ar.created_at;
END;
$$ LANGUAGE plpgsql STABLE;

-- Trigger to save edit history on annotation update
CREATE OR REPLACE FUNCTION public.save_annotation_edit_history()
RETURNS trigger AS $$
BEGIN
  IF OLD.comment IS DISTINCT FROM NEW.comment THEN
    INSERT INTO public.comment_edit_history (annotation_id, previous_content)
    VALUES (OLD.id, OLD.comment);

    NEW.edited_at := timezone('utc'::text, now());
    NEW.edit_count := COALESCE(OLD.edit_count, 0) + 1;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS annotation_edit_history_trigger ON public.annotations;
CREATE TRIGGER annotation_edit_history_trigger
  BEFORE UPDATE ON public.annotations
  FOR EACH ROW
  EXECUTE FUNCTION public.save_annotation_edit_history();

-- Trigger to save edit history on reply update
CREATE OR REPLACE FUNCTION public.save_reply_edit_history()
RETURNS trigger AS $$
BEGIN
  IF OLD.content IS DISTINCT FROM NEW.content THEN
    INSERT INTO public.comment_edit_history (reply_id, previous_content)
    VALUES (OLD.id, OLD.content);

    NEW.edited_at := timezone('utc'::text, now());
    NEW.edit_count := COALESCE(OLD.edit_count, 0) + 1;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS reply_edit_history_trigger ON public.annotation_replies;
CREATE TRIGGER reply_edit_history_trigger
  BEFORE UPDATE ON public.annotation_replies
  FOR EACH ROW
  EXECUTE FUNCTION public.save_reply_edit_history();
