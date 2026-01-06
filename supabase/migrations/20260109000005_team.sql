-- Team Collaboration Migration
-- Adds team members and invitations functionality

-- Create role enum (idempotent)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'team_role') THEN
        CREATE TYPE team_role AS ENUM ('owner', 'admin', 'editor', 'viewer');
    END IF;
END$$;

-- Create member status enum (idempotent)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'member_status') THEN
        CREATE TYPE member_status AS ENUM ('pending', 'active');
    END IF;
END$$;

-- Team Members table
CREATE TABLE IF NOT EXISTS public.team_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role team_role NOT NULL DEFAULT 'viewer',
  status member_status NOT NULL DEFAULT 'pending',
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  invited_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  joined_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(workspace_id, email)
);

-- Team Invitations table
CREATE TABLE IF NOT EXISTS public.team_invitations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  email TEXT NOT NULL,
  role team_role NOT NULL DEFAULT 'viewer',
  token TEXT UNIQUE NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  message TEXT,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (timezone('utc'::text, now()) + interval '7 days'),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(workspace_id, email)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_team_members_workspace_id ON public.team_members(workspace_id);
CREATE INDEX IF NOT EXISTS idx_team_members_user_id ON public.team_members(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_team_members_email ON public.team_members(email);
CREATE INDEX IF NOT EXISTS idx_team_invitations_workspace_id ON public.team_invitations(workspace_id);
CREATE INDEX IF NOT EXISTS idx_team_invitations_token ON public.team_invitations(token);
CREATE INDEX IF NOT EXISTS idx_team_invitations_email ON public.team_invitations(email);

-- Enable RLS
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_invitations ENABLE ROW LEVEL SECURITY;

-- Helper function to get user's role in a workspace
CREATE OR REPLACE FUNCTION get_user_workspace_role(workspace_uuid UUID, user_uuid UUID)
RETURNS team_role AS $$
DECLARE
  workspace_owner_id UUID;
  member_role team_role;
BEGIN
  -- Check if user is workspace owner
  SELECT user_id INTO workspace_owner_id FROM public.workspaces WHERE id = workspace_uuid;
  IF workspace_owner_id = user_uuid THEN
    RETURN 'owner'::team_role;
  END IF;

  -- Check if user is a team member
  SELECT role INTO member_role
  FROM public.team_members
  WHERE workspace_id = workspace_uuid
    AND user_id = user_uuid
    AND status = 'active';

  RETURN member_role;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check if user can manage team
CREATE OR REPLACE FUNCTION can_manage_team(workspace_uuid UUID, user_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
  user_role team_role;
BEGIN
  user_role := get_user_workspace_role(workspace_uuid, user_uuid);
  RETURN user_role IN ('owner', 'admin');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Team Members Policies

-- Users can view team members if they are part of the workspace
DROP POLICY IF EXISTS "Team members can view workspace members" ON public.team_members;
CREATE POLICY "Team members can view workspace members"
  ON public.team_members FOR SELECT
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    user_id = auth.uid()
    OR
    workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid() AND status = 'active'
    )
  );

-- Only owner/admin can add team members
DROP POLICY IF EXISTS "Owner and admin can add team members" ON public.team_members;
CREATE POLICY "Owner and admin can add team members"
  ON public.team_members FOR INSERT
  WITH CHECK (
    can_manage_team(workspace_id, auth.uid())
  );

-- Only owner/admin can update team members (except can't change owner)
DROP POLICY IF EXISTS "Owner and admin can update team members" ON public.team_members;
CREATE POLICY "Owner and admin can update team members"
  ON public.team_members FOR UPDATE
  USING (
    can_manage_team(workspace_id, auth.uid())
  )
  WITH CHECK (
    can_manage_team(workspace_id, auth.uid())
    AND role != 'owner'
  );

-- Only owner/admin can delete team members (except can't delete owner)
DROP POLICY IF EXISTS "Owner and admin can delete team members" ON public.team_members;
CREATE POLICY "Owner and admin can delete team members"
  ON public.team_members FOR DELETE
  USING (
    can_manage_team(workspace_id, auth.uid())
    AND role != 'owner'
    AND user_id != auth.uid() -- Can't remove yourself
  );

-- Team Invitations Policies

-- Users can view invitations if they are workspace owner/admin or the invitee
DROP POLICY IF EXISTS "Team members can view workspace invitations" ON public.team_invitations;
CREATE POLICY "Team members can view workspace invitations"
  ON public.team_invitations FOR SELECT
  USING (
    can_manage_team(workspace_id, auth.uid())
    OR
    email = (SELECT email FROM auth.users WHERE id = auth.uid())
  );

-- Only owner/admin can create invitations
DROP POLICY IF EXISTS "Owner and admin can create invitations" ON public.team_invitations;
CREATE POLICY "Owner and admin can create invitations"
  ON public.team_invitations FOR INSERT
  WITH CHECK (
    can_manage_team(workspace_id, auth.uid())
  );

-- Only owner/admin can update invitations
DROP POLICY IF EXISTS "Owner and admin can update invitations" ON public.team_invitations;
CREATE POLICY "Owner and admin can update invitations"
  ON public.team_invitations FOR UPDATE
  USING (
    can_manage_team(workspace_id, auth.uid())
  );

-- Only owner/admin can delete invitations
DROP POLICY IF EXISTS "Owner and admin can delete invitations" ON public.team_invitations;
CREATE POLICY "Owner and admin can delete invitations"
  ON public.team_invitations FOR DELETE
  USING (
    can_manage_team(workspace_id, auth.uid())
  );

-- Update workspaces policies to allow team members access
-- First, drop existing policies that are too restrictive
DROP POLICY IF EXISTS "Users can view their own workspaces" ON public.workspaces;
DROP POLICY IF EXISTS "Users can view accessible workspaces" ON public.workspaces;

-- Recreate workspace view policy to include team members
CREATE POLICY "Users can view accessible workspaces"
  ON public.workspaces FOR SELECT
  USING (
    user_id = auth.uid()
    OR
    id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid() AND status = 'active'
    )
  );

-- Update projects policies to allow team members access
DROP POLICY IF EXISTS "Users can view projects in their workspaces" ON public.projects;
DROP POLICY IF EXISTS "Users can view accessible projects" ON public.projects;

CREATE POLICY "Users can view accessible projects"
  ON public.projects FOR SELECT
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid() AND status = 'active'
    )
  );

-- Allow team editors to create/update projects
DROP POLICY IF EXISTS "Users can create projects in their workspaces" ON public.projects;
DROP POLICY IF EXISTS "Users can create projects in accessible workspaces" ON public.projects;

CREATE POLICY "Users can create projects in accessible workspaces"
  ON public.projects FOR INSERT
  WITH CHECK (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    (
      workspace_id IN (
        SELECT workspace_id FROM public.team_members
        WHERE user_id = auth.uid()
          AND status = 'active'
          AND role IN ('admin', 'editor')
      )
    )
  );

DROP POLICY IF EXISTS "Users can update projects in their workspaces" ON public.projects;
DROP POLICY IF EXISTS "Users can update projects in accessible workspaces" ON public.projects;

CREATE POLICY "Users can update projects in accessible workspaces"
  ON public.projects FOR UPDATE
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid()
        AND status = 'active'
        AND role IN ('admin', 'editor')
    )
  );

DROP POLICY IF EXISTS "Users can delete projects in their workspaces" ON public.projects;
DROP POLICY IF EXISTS "Users can delete projects in accessible workspaces" ON public.projects;

CREATE POLICY "Users can delete projects in accessible workspaces"
  ON public.projects FOR DELETE
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR
    workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid()
        AND status = 'active'
        AND role IN ('admin')
    )
  );

-- Update files policies for team access
DROP POLICY IF EXISTS "Users can view files in their projects" ON public.files;
DROP POLICY IF EXISTS "Users can view files in accessible projects" ON public.files;

CREATE POLICY "Users can view files in accessible projects"
  ON public.files FOR SELECT
  USING (
    project_id IN (
      SELECT p.id FROM public.projects p
      JOIN public.workspaces w ON p.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
    OR
    project_id IN (
      SELECT p.id FROM public.projects p
      WHERE p.workspace_id IN (
        SELECT workspace_id FROM public.team_members
        WHERE user_id = auth.uid() AND status = 'active'
      )
    )
  );

DROP POLICY IF EXISTS "Users can manage files in their projects" ON public.files;
DROP POLICY IF EXISTS "Users can manage files in accessible projects" ON public.files;

CREATE POLICY "Users can manage files in accessible projects"
  ON public.files FOR ALL
  USING (
    project_id IN (
      SELECT p.id FROM public.projects p
      JOIN public.workspaces w ON p.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
    OR
    project_id IN (
      SELECT p.id FROM public.projects p
      WHERE p.workspace_id IN (
        SELECT workspace_id FROM public.team_members
        WHERE user_id = auth.uid()
          AND status = 'active'
          AND role IN ('admin', 'editor')
      )
    )
  );

-- Function to automatically create owner team member when workspace is created
CREATE OR REPLACE FUNCTION handle_new_workspace()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.team_members (workspace_id, user_id, email, role, status, joined_at)
  SELECT
    NEW.id,
    NEW.user_id,
    (SELECT email FROM auth.users WHERE id = NEW.user_id),
    'owner',
    'active',
    NEW.created_at;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new workspaces
DROP TRIGGER IF EXISTS on_workspace_created ON public.workspaces;
CREATE TRIGGER on_workspace_created
  AFTER INSERT ON public.workspaces
  FOR EACH ROW EXECUTE FUNCTION handle_new_workspace();

-- Backfill existing workspaces with owner team members
INSERT INTO public.team_members (workspace_id, user_id, email, role, status, joined_at)
SELECT
  w.id,
  w.user_id,
  u.email,
  'owner',
  'active',
  w.created_at
FROM public.workspaces w
JOIN auth.users u ON w.user_id = u.id
ON CONFLICT (workspace_id, email) DO NOTHING;
