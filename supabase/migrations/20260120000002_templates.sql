-- Templates System for Moqup
-- This migration creates tables for project templates, annotation templates, and checklists

-- Template categories enum
CREATE TYPE template_category AS ENUM ('web', 'mobile', 'print', 'video', 'branding', 'social');

-- Template visibility enum
CREATE TYPE template_visibility AS ENUM ('private', 'team', 'public');

-- ====================================
-- PROJECT TEMPLATES
-- ====================================

CREATE TABLE public.project_templates (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,

  -- Basic info
  name text NOT NULL,
  description text,
  category template_category NOT NULL DEFAULT 'web',
  visibility template_visibility NOT NULL DEFAULT 'private',
  is_official boolean DEFAULT false,

  -- Template content
  folder_structure jsonb DEFAULT '[]'::jsonb, -- Array of {name, type: 'folder'|'file', children?}
  workflow_steps jsonb DEFAULT '[]'::jsonb, -- Array of {name, description, order}
  default_description text, -- Description template with variables
  checklist_items jsonb DEFAULT '[]'::jsonb, -- Array of {text, required}

  -- Metadata
  preview_url text,
  icon text, -- Icon identifier or emoji
  color text DEFAULT '#ff6600',
  tags text[] DEFAULT '{}',

  -- Stats
  use_count integer DEFAULT 0,

  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ====================================
-- ANNOTATION TEMPLATES (Quick Replies)
-- ====================================

CREATE TABLE public.annotation_templates (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,

  -- Basic info
  name text NOT NULL,
  content text NOT NULL, -- The template text with variables like {client_name}
  category text, -- Optional grouping

  -- Variables available in this template
  variables jsonb DEFAULT '[]'::jsonb, -- Array of variable names used

  -- Stats & ordering
  use_count integer DEFAULT 0,
  sort_order integer DEFAULT 0,

  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ====================================
-- CHECKLISTS
-- ====================================

CREATE TABLE public.checklists (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,

  -- Can be attached to file or project
  file_id uuid REFERENCES public.files(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,

  -- Or be a template
  is_template boolean DEFAULT false,
  template_name text,
  template_description text,

  name text NOT NULL,
  description text,

  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,

  -- Either attached to something or is a template
  CONSTRAINT checklist_attachment CHECK (
    (file_id IS NOT NULL AND project_id IS NULL AND is_template = false) OR
    (file_id IS NULL AND project_id IS NOT NULL AND is_template = false) OR
    (file_id IS NULL AND project_id IS NULL AND is_template = true)
  )
);

CREATE TABLE public.checklist_items (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  checklist_id uuid REFERENCES public.checklists(id) ON DELETE CASCADE NOT NULL,

  text text NOT NULL,
  completed boolean DEFAULT false,
  completed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  completed_at timestamp with time zone,

  required boolean DEFAULT false,
  sort_order integer DEFAULT 0,

  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ====================================
-- ROW LEVEL SECURITY
-- ====================================

ALTER TABLE public.project_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.annotation_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checklist_items ENABLE ROW LEVEL SECURITY;

-- Project Templates Policies
CREATE POLICY "Users can view their own templates"
  ON public.project_templates FOR SELECT
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
    OR visibility = 'public'
    OR is_official = true
  );

CREATE POLICY "Team members can view team templates"
  ON public.project_templates FOR SELECT
  USING (
    visibility = 'team' AND workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid() AND status = 'active'
    )
  );

CREATE POLICY "Users can create templates in their workspace"
  ON public.project_templates FOR INSERT
  WITH CHECK (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own templates"
  ON public.project_templates FOR UPDATE
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their own templates"
  ON public.project_templates FOR DELETE
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
  );

-- Annotation Templates Policies
CREATE POLICY "Users can view their annotation templates"
  ON public.annotation_templates FOR SELECT
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can view team annotation templates"
  ON public.annotation_templates FOR SELECT
  USING (
    workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid() AND status = 'active'
    )
  );

CREATE POLICY "Users can create annotation templates"
  ON public.annotation_templates FOR INSERT
  WITH CHECK (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their annotation templates"
  ON public.annotation_templates FOR UPDATE
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their annotation templates"
  ON public.annotation_templates FOR DELETE
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
  );

-- Checklists Policies
CREATE POLICY "Users can view checklists in their workspace"
  ON public.checklists FOR SELECT
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can view checklists"
  ON public.checklists FOR SELECT
  USING (
    workspace_id IN (
      SELECT workspace_id FROM public.team_members
      WHERE user_id = auth.uid() AND status = 'active'
    )
  );

CREATE POLICY "Users can create checklists"
  ON public.checklists FOR INSERT
  WITH CHECK (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update checklists"
  ON public.checklists FOR UPDATE
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete checklists"
  ON public.checklists FOR DELETE
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE user_id = auth.uid()
    )
  );

-- Checklist Items Policies
CREATE POLICY "Users can view checklist items"
  ON public.checklist_items FOR SELECT
  USING (
    checklist_id IN (
      SELECT id FROM public.checklists WHERE workspace_id IN (
        SELECT id FROM public.workspaces WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can manage checklist items"
  ON public.checklist_items FOR ALL
  USING (
    checklist_id IN (
      SELECT id FROM public.checklists WHERE workspace_id IN (
        SELECT id FROM public.workspaces WHERE user_id = auth.uid()
      )
    )
  );

-- ====================================
-- INDEXES
-- ====================================

CREATE INDEX idx_project_templates_workspace ON public.project_templates(workspace_id);
CREATE INDEX idx_project_templates_category ON public.project_templates(category);
CREATE INDEX idx_project_templates_visibility ON public.project_templates(visibility);
CREATE INDEX idx_project_templates_official ON public.project_templates(is_official) WHERE is_official = true;

CREATE INDEX idx_annotation_templates_workspace ON public.annotation_templates(workspace_id);
CREATE INDEX idx_annotation_templates_category ON public.annotation_templates(category);

CREATE INDEX idx_checklists_workspace ON public.checklists(workspace_id);
CREATE INDEX idx_checklists_file ON public.checklists(file_id) WHERE file_id IS NOT NULL;
CREATE INDEX idx_checklists_project ON public.checklists(project_id) WHERE project_id IS NOT NULL;
CREATE INDEX idx_checklists_template ON public.checklists(is_template) WHERE is_template = true;

CREATE INDEX idx_checklist_items_checklist ON public.checklist_items(checklist_id);

-- ====================================
-- UPDATED_AT TRIGGER
-- ====================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_project_templates_updated_at
  BEFORE UPDATE ON public.project_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_annotation_templates_updated_at
  BEFORE UPDATE ON public.annotation_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_checklists_updated_at
  BEFORE UPDATE ON public.checklists
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ====================================
-- SEED OFFICIAL TEMPLATES
-- ====================================

-- Note: These will be inserted with workspace_id = NULL since they're global
-- In a real scenario, you'd create a system workspace for official templates
-- For now, we'll mark them as official and they can be copied by users

-- Insert will be done via API or separate seed script
