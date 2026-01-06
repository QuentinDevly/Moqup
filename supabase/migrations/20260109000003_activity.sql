-- Activity Tracking for Moqup
-- Migration: 20260109000003_activity.sql

-- Create activity type enum (idempotent)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'activity_type') THEN
        CREATE TYPE activity_type AS ENUM (
            'project_created',
            'file_uploaded',
            'file_deleted',
            'annotation_added',
            'annotation_replied',
            'annotation_status_changed',
            'project_shared',
            'client_viewed'
        );
    END IF;
END$$;

-- Activities table
CREATE TABLE IF NOT EXISTS public.activities (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null,
  project_id uuid references public.projects(id) on delete cascade not null,
  file_id uuid references public.files(id) on delete set null,
  type activity_type not null,
  actor_name text not null,
  actor_email text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_activities_project_id on public.activities(project_id);
CREATE INDEX IF NOT EXISTS idx_activities_workspace_id on public.activities(workspace_id);
CREATE INDEX IF NOT EXISTS idx_activities_created_at on public.activities(created_at desc);
CREATE INDEX IF NOT EXISTS idx_activities_project_created_at on public.activities(project_id, created_at desc);
CREATE INDEX IF NOT EXISTS idx_activities_workspace_created_at on public.activities(workspace_id, created_at desc);
CREATE INDEX IF NOT EXISTS idx_activities_type on public.activities(type);

-- RLS Policies

-- Users can view activities in their workspaces
DROP POLICY IF EXISTS "Users can view activities in their workspaces" ON public.activities;
CREATE POLICY "Users can view activities in their workspaces"
  on public.activities for select
  using (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

-- Users can create activities in their workspaces
DROP POLICY IF EXISTS "Users can create activities in their workspaces" ON public.activities;
CREATE POLICY "Users can create activities in their workspaces"
  on public.activities for insert
  with check (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

-- Allow anonymous activity creation for client views (using service role or specific token validation)
DROP POLICY IF EXISTS "Anyone can create client view activities" ON public.activities;
CREATE POLICY "Anyone can create client view activities"
  on public.activities for insert
  with check (
    type = 'client_viewed'
  );

-- Users can delete activities in their workspaces
DROP POLICY IF EXISTS "Users can delete activities in their workspaces" ON public.activities;
CREATE POLICY "Users can delete activities in their workspaces"
  on public.activities for delete
  using (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );
