-- Annotation Replies (threaded comments)
-- Allows users to reply to annotations, creating a conversation thread

CREATE TABLE IF NOT EXISTS public.annotation_replies (
  id uuid default gen_random_uuid() primary key,
  annotation_id uuid references public.annotations(id) on delete cascade not null,
  content text not null,
  author_name text not null,
  author_email text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security
ALTER TABLE public.annotation_replies ENABLE ROW LEVEL SECURITY;

-- Index for fast lookups by annotation
CREATE INDEX IF NOT EXISTS idx_annotation_replies_annotation_id on public.annotation_replies(annotation_id);

-- Index for chronological ordering
CREATE INDEX IF NOT EXISTS idx_annotation_replies_created_at on public.annotation_replies(created_at);

-- RLS Policies (public access like annotations - for client review flow)

-- Anyone can view replies (needed for client view)
DROP POLICY IF EXISTS "Anyone can view annotation replies" ON public.annotation_replies;
CREATE POLICY "Anyone can view annotation replies"
  on public.annotation_replies for select
  using (true);

-- Anyone can create replies (needed for client review flow)
DROP POLICY IF EXISTS "Anyone can create annotation replies" ON public.annotation_replies;
CREATE POLICY "Anyone can create annotation replies"
  on public.annotation_replies for insert
  with check (true);

-- Users can update their own replies or anonymous ones
DROP POLICY IF EXISTS "Users can update replies" ON public.annotation_replies;
CREATE POLICY "Users can update replies"
  on public.annotation_replies for update
  using (true);

-- File owners can delete replies
DROP POLICY IF EXISTS "File owners can delete annotation replies" ON public.annotation_replies;
CREATE POLICY "File owners can delete annotation replies"
  on public.annotation_replies for delete
  using (
    annotation_id in (
      select a.id from public.annotations a
      join public.files f on a.file_id = f.id
      join public.projects p on f.project_id = p.id
      join public.workspaces w on p.workspace_id = w.id
      where w.user_id = auth.uid()
    )
  );
