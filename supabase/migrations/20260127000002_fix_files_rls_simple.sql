-- Fix RLS policy for files table INSERT
-- The previous policy used can_edit_file(id) which doesn't work for INSERT
-- because the file doesn't exist yet

-- Drop ALL existing file policies to start fresh
DROP POLICY IF EXISTS "Users can manage files in accessible projects" ON public.files;
DROP POLICY IF EXISTS "Users can view files in accessible projects" ON public.files;
DROP POLICY IF EXISTS "Users can insert files in accessible projects" ON public.files;
DROP POLICY IF EXISTS "Users can update files in accessible projects" ON public.files;
DROP POLICY IF EXISTS "Users can delete files in accessible projects" ON public.files;
DROP POLICY IF EXISTS "Users can view files in their projects" ON public.files;
DROP POLICY IF EXISTS "Users can insert files in their projects" ON public.files;
DROP POLICY IF EXISTS "Users can update files in their projects" ON public.files;
DROP POLICY IF EXISTS "Users can delete files in their projects" ON public.files;

-- Simple direct policy for SELECT
CREATE POLICY "files_select_policy" ON public.files
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      JOIN public.workspaces w ON p.workspace_id = w.id
      WHERE p.id = files.project_id
      AND w.user_id = auth.uid()
    )
  );

-- Simple direct policy for INSERT - check project ownership
CREATE POLICY "files_insert_policy" ON public.files
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      JOIN public.workspaces w ON p.workspace_id = w.id
      WHERE p.id = project_id
      AND w.user_id = auth.uid()
    )
  );

-- Simple direct policy for UPDATE
CREATE POLICY "files_update_policy" ON public.files
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      JOIN public.workspaces w ON p.workspace_id = w.id
      WHERE p.id = files.project_id
      AND w.user_id = auth.uid()
    )
  );

-- Simple direct policy for DELETE
CREATE POLICY "files_delete_policy" ON public.files
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      JOIN public.workspaces w ON p.workspace_id = w.id
      WHERE p.id = files.project_id
      AND w.user_id = auth.uid()
    )
  );
