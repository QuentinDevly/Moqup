-- Migration: Add full-text search indexes for global search
-- Run this in Supabase SQL Editor

-- Enable pg_trgm extension for fuzzy search if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================
-- PROJECTS TABLE
-- ============================================

-- Add GIN index for full-text search on project name
CREATE INDEX IF NOT EXISTS idx_projects_name_gin
ON public.projects USING gin (name gin_trgm_ops);

-- Add GIN index for full-text search on client_name
CREATE INDEX IF NOT EXISTS idx_projects_client_name_gin
ON public.projects USING gin (client_name gin_trgm_ops);

-- Add index for status filtering
CREATE INDEX IF NOT EXISTS idx_projects_status
ON public.projects (status);

-- Add index for created_at for date range filtering
CREATE INDEX IF NOT EXISTS idx_projects_created_at
ON public.projects (created_at DESC);

-- Add combined index for workspace + status
CREATE INDEX IF NOT EXISTS idx_projects_workspace_status
ON public.projects (workspace_id, status);

-- ============================================
-- CLIENTS TABLE
-- ============================================

-- Add GIN index for full-text search on client name
CREATE INDEX IF NOT EXISTS idx_clients_name_gin
ON public.clients USING gin (name gin_trgm_ops);

-- Add GIN index for full-text search on client email
CREATE INDEX IF NOT EXISTS idx_clients_email_gin
ON public.clients USING gin (email gin_trgm_ops);

-- Add index for created_at for date range filtering
CREATE INDEX IF NOT EXISTS idx_clients_created_at
ON public.clients (created_at DESC);

-- Add combined index for workspace + created_at
CREATE INDEX IF NOT EXISTS idx_clients_workspace_created
ON public.clients (workspace_id, created_at DESC);

-- ============================================
-- FILES TABLE
-- ============================================

-- Add GIN index for full-text search on file title
CREATE INDEX IF NOT EXISTS idx_files_title_gin
ON public.files USING gin (title gin_trgm_ops);

-- Add index for file type filtering
CREATE INDEX IF NOT EXISTS idx_files_type
ON public.files (type);

-- Add index for file status
CREATE INDEX IF NOT EXISTS idx_files_status
ON public.files (status);

-- Add index for created_at for date range filtering
CREATE INDEX IF NOT EXISTS idx_files_created_at
ON public.files (created_at DESC);

-- Add combined index for project + status
CREATE INDEX IF NOT EXISTS idx_files_project_status
ON public.files (project_id, status);

-- ============================================
-- ANNOTATIONS TABLE
-- ============================================

-- Add GIN index for full-text search on annotation comment
CREATE INDEX IF NOT EXISTS idx_annotations_comment_gin
ON public.annotations USING gin (comment gin_trgm_ops);

-- Add GIN index for author name search
CREATE INDEX IF NOT EXISTS idx_annotations_author_gin
ON public.annotations USING gin (author_name gin_trgm_ops);

-- Add index for resolved status
CREATE INDEX IF NOT EXISTS idx_annotations_resolved
ON public.annotations (resolved);

-- Add index for created_at for date range filtering
CREATE INDEX IF NOT EXISTS idx_annotations_created_at
ON public.annotations (created_at DESC);

-- Add index for parent_id to quickly find top-level annotations
CREATE INDEX IF NOT EXISTS idx_annotations_parent
ON public.annotations (parent_id) WHERE parent_id IS NULL;

-- Add combined index for file + resolved
CREATE INDEX IF NOT EXISTS idx_annotations_file_resolved
ON public.annotations (file_id, resolved);

-- ============================================
-- TEAM_MEMBERS TABLE
-- ============================================

-- Add GIN index for full-text search on member email
CREATE INDEX IF NOT EXISTS idx_team_members_email_gin
ON public.team_members USING gin (email gin_trgm_ops);

-- Add index for member status
CREATE INDEX IF NOT EXISTS idx_team_members_status
ON public.team_members (status);

-- Add index for role
CREATE INDEX IF NOT EXISTS idx_team_members_role
ON public.team_members (role);

-- Add combined index for workspace + status
CREATE INDEX IF NOT EXISTS idx_team_members_workspace_status
ON public.team_members (workspace_id, status);

-- ============================================
-- WORKSPACES TABLE (for quick user lookup)
-- ============================================

-- Ensure user_id index exists (should already exist)
CREATE INDEX IF NOT EXISTS idx_workspaces_user
ON public.workspaces (user_id);

-- ============================================
-- FULL-TEXT SEARCH VECTORS (optional, for weighted search)
-- ============================================

-- Add tsvector column to projects for weighted full-text search
ALTER TABLE public.projects
ADD COLUMN IF NOT EXISTS search_vector tsvector;

-- Create function to update search vector
CREATE OR REPLACE FUNCTION projects_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('french', COALESCE(NEW.name, '')), 'A') ||
    setweight(to_tsvector('french', COALESCE(NEW.client_name, '')), 'B');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update search vector
DROP TRIGGER IF EXISTS projects_search_vector_trigger ON public.projects;
CREATE TRIGGER projects_search_vector_trigger
  BEFORE INSERT OR UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION projects_search_vector_update();

-- Update existing projects
UPDATE public.projects SET search_vector =
  setweight(to_tsvector('french', COALESCE(name, '')), 'A') ||
  setweight(to_tsvector('french', COALESCE(client_name, '')), 'B');

-- Create GIN index on search vector
CREATE INDEX IF NOT EXISTS idx_projects_search_vector
ON public.projects USING gin (search_vector);

-- ============================================
-- ANNOTATIONS SEARCH VECTOR
-- ============================================

-- Add tsvector column to annotations
ALTER TABLE public.annotations
ADD COLUMN IF NOT EXISTS search_vector tsvector;

-- Create function to update annotation search vector
CREATE OR REPLACE FUNCTION annotations_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('french', COALESCE(NEW.comment, '')), 'A') ||
    setweight(to_tsvector('french', COALESCE(NEW.author_name, '')), 'B');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update search vector
DROP TRIGGER IF EXISTS annotations_search_vector_trigger ON public.annotations;
CREATE TRIGGER annotations_search_vector_trigger
  BEFORE INSERT OR UPDATE ON public.annotations
  FOR EACH ROW EXECUTE FUNCTION annotations_search_vector_update();

-- Update existing annotations
UPDATE public.annotations SET search_vector =
  setweight(to_tsvector('french', COALESCE(comment, '')), 'A') ||
  setweight(to_tsvector('french', COALESCE(author_name, '')), 'B');

-- Create GIN index on annotation search vector
CREATE INDEX IF NOT EXISTS idx_annotations_search_vector
ON public.annotations USING gin (search_vector);

-- ============================================
-- SEARCH HISTORY TABLE (optional)
-- ============================================

-- Create table to store search history per user
CREATE TABLE IF NOT EXISTS public.search_history (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  query text NOT NULL,
  filters jsonb DEFAULT '{}',
  result_count integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Add indexes for search history
CREATE INDEX IF NOT EXISTS idx_search_history_user
ON public.search_history (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_search_history_workspace
ON public.search_history (workspace_id, created_at DESC);

-- Enable RLS on search history
ALTER TABLE public.search_history ENABLE ROW LEVEL SECURITY;

-- Create RLS policy for search history
CREATE POLICY "Users can view their own search history"
  ON public.search_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own search history"
  ON public.search_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own search history"
  ON public.search_history FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- SAVED SEARCHES TABLE (optional)
-- ============================================

-- Create table to store saved searches per user
CREATE TABLE IF NOT EXISTS public.saved_searches (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  query text NOT NULL,
  filters jsonb DEFAULT '{}',
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Add indexes for saved searches
CREATE INDEX IF NOT EXISTS idx_saved_searches_user
ON public.saved_searches (user_id);

CREATE INDEX IF NOT EXISTS idx_saved_searches_workspace
ON public.saved_searches (workspace_id);

-- Enable RLS on saved searches
ALTER TABLE public.saved_searches ENABLE ROW LEVEL SECURITY;

-- Create RLS policy for saved searches
CREATE POLICY "Users can view their own saved searches"
  ON public.saved_searches FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own saved searches"
  ON public.saved_searches FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own saved searches"
  ON public.saved_searches FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own saved searches"
  ON public.saved_searches FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- HELPER FUNCTION FOR SEARCH
-- ============================================

-- Create a function to perform full-text search across multiple tables
-- This is optional but can be useful for complex search scenarios
CREATE OR REPLACE FUNCTION search_workspace(
  p_workspace_id uuid,
  p_query text,
  p_limit integer DEFAULT 10
)
RETURNS TABLE (
  result_type text,
  result_id uuid,
  title text,
  subtitle text,
  rank real
) AS $$
BEGIN
  RETURN QUERY
  WITH search_term AS (
    SELECT plainto_tsquery('french', p_query) AS tsq,
           '%' || lower(p_query) || '%' AS pattern
  )
  -- Search projects
  SELECT
    'project'::text AS result_type,
    p.id AS result_id,
    p.name AS title,
    p.client_name AS subtitle,
    ts_rank(p.search_vector, s.tsq) AS rank
  FROM public.projects p, search_term s
  WHERE p.workspace_id = p_workspace_id
    AND (p.search_vector @@ s.tsq OR p.name ILIKE s.pattern OR p.client_name ILIKE s.pattern)

  UNION ALL

  -- Search clients
  SELECT
    'client'::text AS result_type,
    c.id AS result_id,
    c.name AS title,
    c.email AS subtitle,
    1.0::real AS rank
  FROM public.clients c, search_term s
  WHERE c.workspace_id = p_workspace_id
    AND (c.name ILIKE s.pattern OR c.email ILIKE s.pattern)

  UNION ALL

  -- Search files
  SELECT
    'file'::text AS result_type,
    f.id AS result_id,
    f.title AS title,
    proj.name AS subtitle,
    1.0::real AS rank
  FROM public.files f
  JOIN public.projects proj ON f.project_id = proj.id
  CROSS JOIN search_term s
  WHERE proj.workspace_id = p_workspace_id
    AND f.title ILIKE s.pattern

  UNION ALL

  -- Search annotations
  SELECT
    'annotation'::text AS result_type,
    a.id AS result_id,
    a.author_name AS title,
    left(a.comment, 100) AS subtitle,
    ts_rank(a.search_vector, s.tsq) AS rank
  FROM public.annotations a
  JOIN public.files f ON a.file_id = f.id
  JOIN public.projects proj ON f.project_id = proj.id
  CROSS JOIN search_term s
  WHERE proj.workspace_id = p_workspace_id
    AND a.parent_id IS NULL
    AND (a.search_vector @@ s.tsq OR a.comment ILIKE s.pattern)

  ORDER BY rank DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql STABLE;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION search_workspace(uuid, text, integer) TO authenticated;

-- ============================================
-- COMMENTS
-- ============================================

COMMENT ON INDEX idx_projects_name_gin IS 'GIN index for trigram search on project names';
COMMENT ON INDEX idx_annotations_comment_gin IS 'GIN index for trigram search on annotation comments';
COMMENT ON FUNCTION search_workspace IS 'Full-text search function across workspace content';
