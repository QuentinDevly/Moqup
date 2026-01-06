-- Fix RLS recursion between workspaces and team_members
-- This migration fixes infinite recursion by using SECURITY DEFINER functions

-- Create a SECURITY DEFINER function to check workspace ownership
-- This bypasses RLS to avoid circular dependency
CREATE OR REPLACE FUNCTION is_workspace_owner(workspace_uuid UUID, user_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.workspaces
    WHERE id = workspace_uuid AND user_id = user_uuid
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to check team membership without triggering workspace RLS
CREATE OR REPLACE FUNCTION is_team_member(workspace_uuid UUID, user_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.team_members
    WHERE workspace_id = workspace_uuid
    AND user_id = user_uuid
    AND status = 'active'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Combined function to check if user has access to a workspace (owner OR active team member)
CREATE OR REPLACE FUNCTION has_workspace_access(workspace_uuid UUID, user_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN is_workspace_owner(workspace_uuid, user_uuid) OR is_team_member(workspace_uuid, user_uuid);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user can edit in a workspace (owner, admin, or editor)
CREATE OR REPLACE FUNCTION can_edit_in_workspace(workspace_uuid UUID, user_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
  member_role text;
BEGIN
  -- Owners can always edit
  IF is_workspace_owner(workspace_uuid, user_uuid) THEN
    RETURN TRUE;
  END IF;

  -- Check team member role
  SELECT role::text INTO member_role
  FROM public.team_members
  WHERE workspace_id = workspace_uuid
    AND user_id = user_uuid
    AND status = 'active';

  RETURN member_role IN ('admin', 'editor');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- WORKSPACES POLICIES
-- ============================================

-- Fix workspaces SELECT policy - use function instead of subquery
DROP POLICY IF EXISTS "Users can view accessible workspaces" ON public.workspaces;
CREATE POLICY "Users can view accessible workspaces"
  ON public.workspaces FOR SELECT
  USING (
    user_id = auth.uid()
    OR
    is_team_member(id, auth.uid())
  );

-- Fix workspaces INSERT policy - users can create their own workspaces
DROP POLICY IF EXISTS "Users can insert their own workspaces" ON public.workspaces;
DROP POLICY IF EXISTS "Users can create their own workspaces" ON public.workspaces;
CREATE POLICY "Users can create their own workspaces"
  ON public.workspaces FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- Fix workspaces UPDATE policy
DROP POLICY IF EXISTS "Users can update their own workspaces" ON public.workspaces;
CREATE POLICY "Users can update their own workspaces"
  ON public.workspaces FOR UPDATE
  USING (user_id = auth.uid());

-- ============================================
-- TEAM MEMBERS POLICIES
-- ============================================

-- Fix team_members SELECT policy - use function instead of subquery
DROP POLICY IF EXISTS "Team members can view workspace members" ON public.team_members;
CREATE POLICY "Team members can view workspace members"
  ON public.team_members FOR SELECT
  USING (
    user_id = auth.uid()
    OR
    is_workspace_owner(workspace_id, auth.uid())
    OR
    is_team_member(workspace_id, auth.uid())
  );

-- ============================================
-- PROJECTS POLICIES (fix to use SECURITY DEFINER functions)
-- ============================================

DROP POLICY IF EXISTS "Users can view accessible projects" ON public.projects;
CREATE POLICY "Users can view accessible projects"
  ON public.projects FOR SELECT
  USING (has_workspace_access(workspace_id, auth.uid()));

DROP POLICY IF EXISTS "Users can create projects in accessible workspaces" ON public.projects;
CREATE POLICY "Users can create projects in accessible workspaces"
  ON public.projects FOR INSERT
  WITH CHECK (can_edit_in_workspace(workspace_id, auth.uid()));

DROP POLICY IF EXISTS "Users can update projects in accessible workspaces" ON public.projects;
CREATE POLICY "Users can update projects in accessible workspaces"
  ON public.projects FOR UPDATE
  USING (can_edit_in_workspace(workspace_id, auth.uid()));

DROP POLICY IF EXISTS "Users can delete projects in accessible workspaces" ON public.projects;
CREATE POLICY "Users can delete projects in accessible workspaces"
  ON public.projects FOR DELETE
  USING (is_workspace_owner(workspace_id, auth.uid()) OR can_manage_team(workspace_id, auth.uid()));

-- ============================================
-- PAGE_VIEWS POLICIES (fix for analytics)
-- ============================================

DROP POLICY IF EXISTS "Users can view page_views in their workspaces" ON public.page_views;
CREATE POLICY "Users can view page_views in their workspaces"
  ON public.page_views FOR SELECT
  USING (has_workspace_access(workspace_id, auth.uid()));

-- ============================================
-- ANALYTICS_DAILY POLICIES
-- ============================================

DROP POLICY IF EXISTS "Users can view analytics_daily in their workspaces" ON public.analytics_daily;
CREATE POLICY "Users can view analytics_daily in their workspaces"
  ON public.analytics_daily FOR SELECT
  USING (has_workspace_access(workspace_id, auth.uid()));

-- ============================================
-- ACTIVITIES POLICIES
-- ============================================

DROP POLICY IF EXISTS "Users can view activities in their workspaces" ON public.activities;
CREATE POLICY "Users can view activities in their workspaces"
  ON public.activities FOR SELECT
  USING (has_workspace_access(workspace_id, auth.uid()));

-- ============================================
-- CLIENTS POLICIES
-- ============================================

DROP POLICY IF EXISTS "Users can view clients in their workspaces" ON public.clients;
CREATE POLICY "Users can view clients in their workspaces"
  ON public.clients FOR SELECT
  USING (has_workspace_access(workspace_id, auth.uid()));

DROP POLICY IF EXISTS "Users can create clients in their workspaces" ON public.clients;
CREATE POLICY "Users can create clients in their workspaces"
  ON public.clients FOR INSERT
  WITH CHECK (can_edit_in_workspace(workspace_id, auth.uid()));

DROP POLICY IF EXISTS "Users can update clients in their workspaces" ON public.clients;
CREATE POLICY "Users can update clients in their workspaces"
  ON public.clients FOR UPDATE
  USING (can_edit_in_workspace(workspace_id, auth.uid()));

DROP POLICY IF EXISTS "Users can delete clients in their workspaces" ON public.clients;
CREATE POLICY "Users can delete clients in their workspaces"
  ON public.clients FOR DELETE
  USING (is_workspace_owner(workspace_id, auth.uid()) OR can_manage_team(workspace_id, auth.uid()));

-- ============================================
-- FILES POLICIES
-- ============================================

-- Function to check file access via project
CREATE OR REPLACE FUNCTION has_file_access(file_uuid UUID, user_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
  proj_workspace_id UUID;
BEGIN
  SELECT p.workspace_id INTO proj_workspace_id
  FROM public.files f
  JOIN public.projects p ON f.project_id = p.id
  WHERE f.id = file_uuid;

  IF proj_workspace_id IS NULL THEN
    RETURN FALSE;
  END IF;

  RETURN has_workspace_access(proj_workspace_id, user_uuid);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION can_edit_file(file_uuid UUID, user_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
  proj_workspace_id UUID;
BEGIN
  SELECT p.workspace_id INTO proj_workspace_id
  FROM public.files f
  JOIN public.projects p ON f.project_id = p.id
  WHERE f.id = file_uuid;

  IF proj_workspace_id IS NULL THEN
    RETURN FALSE;
  END IF;

  RETURN can_edit_in_workspace(proj_workspace_id, user_uuid);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP POLICY IF EXISTS "Users can view files in accessible projects" ON public.files;
CREATE POLICY "Users can view files in accessible projects"
  ON public.files FOR SELECT
  USING (has_file_access(id, auth.uid()));

DROP POLICY IF EXISTS "Users can manage files in accessible projects" ON public.files;
CREATE POLICY "Users can manage files in accessible projects"
  ON public.files FOR ALL
  USING (can_edit_file(id, auth.uid()));

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Update get_user_workspace_role to use SECURITY DEFINER properly
CREATE OR REPLACE FUNCTION get_user_workspace_role(workspace_uuid UUID, user_uuid UUID)
RETURNS team_role AS $$
DECLARE
  member_role team_role;
BEGIN
  -- Check if user is workspace owner
  IF is_workspace_owner(workspace_uuid, user_uuid) THEN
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

-- Update can_manage_team to use the fixed function
CREATE OR REPLACE FUNCTION can_manage_team(workspace_uuid UUID, user_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
  user_role team_role;
BEGIN
  user_role := get_user_workspace_role(workspace_uuid, user_uuid);
  RETURN user_role IN ('owner', 'admin');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
