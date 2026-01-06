-- Migration: Complete workflow features
-- 1. Space visibility control
-- 2. Default workspace files (CGV, onboarding, etc.)
-- 3. Download tracking
-- 4. Project chat

-- =====================================================
-- 1. SPACE VISIBILITY CONTROL
-- =====================================================

-- Add visibility control to project_spaces
ALTER TABLE public.project_spaces
ADD COLUMN IF NOT EXISTS client_visible BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS requires_validation BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS validation_status TEXT DEFAULT 'pending' CHECK (validation_status IN ('pending', 'validated', 'rejected')),
ADD COLUMN IF NOT EXISTS validated_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS validated_by TEXT;

COMMENT ON COLUMN public.project_spaces.client_visible IS 'Whether this space is visible to clients';
COMMENT ON COLUMN public.project_spaces.requires_validation IS 'Whether previous space must be validated before this one is visible';
COMMENT ON COLUMN public.project_spaces.validation_status IS 'Validation status: pending, validated, rejected';

-- =====================================================
-- 2. DEFAULT WORKSPACE FILES
-- =====================================================

-- Table for default workspace files (CGV, onboarding documents, etc.)
CREATE TABLE IF NOT EXISTS public.workspace_default_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  file_url TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'image', 'document')),
  category TEXT NOT NULL CHECK (category IN ('legal', 'onboarding', 'administrative', 'other')),
  auto_include BOOLEAN DEFAULT false,
  position INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.workspace_default_files ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "workspace_default_files_select" ON public.workspace_default_files
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = workspace_id AND w.user_id = auth.uid()
    )
  );

CREATE POLICY "workspace_default_files_insert" ON public.workspace_default_files
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = workspace_id AND w.user_id = auth.uid()
    )
  );

CREATE POLICY "workspace_default_files_update" ON public.workspace_default_files
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = workspace_id AND w.user_id = auth.uid()
    )
  );

CREATE POLICY "workspace_default_files_delete" ON public.workspace_default_files
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = workspace_id AND w.user_id = auth.uid()
    )
  );

-- Index
CREATE INDEX IF NOT EXISTS idx_workspace_default_files_workspace ON public.workspace_default_files(workspace_id);

-- =====================================================
-- 3. PROJECT ADMINISTRATIVE SECTION
-- =====================================================

-- Administrative files linked to projects (devis, factures, etc.)
CREATE TABLE IF NOT EXISTS public.project_admin_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_default_file_id UUID REFERENCES public.workspace_default_files(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  file_url TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'image', 'document')),
  category TEXT NOT NULL CHECK (category IN ('quote', 'invoice', 'contract', 'legal', 'onboarding', 'other')),
  client_visible BOOLEAN DEFAULT false,
  signed_at TIMESTAMPTZ,
  signed_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.project_admin_files ENABLE ROW LEVEL SECURITY;

-- RLS Policies for owners
CREATE POLICY "project_admin_files_owner_all" ON public.project_admin_files
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      JOIN public.workspaces w ON p.workspace_id = w.id
      WHERE p.id = project_id AND w.user_id = auth.uid()
    )
  );

-- Index
CREATE INDEX IF NOT EXISTS idx_project_admin_files_project ON public.project_admin_files(project_id);

-- =====================================================
-- 4. DOWNLOAD TRACKING
-- =====================================================

-- Track file downloads
CREATE TABLE IF NOT EXISTS public.file_downloads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id UUID NOT NULL REFERENCES public.files(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  downloader_name TEXT,
  downloader_email TEXT,
  downloader_ip_hash TEXT,
  user_agent TEXT,
  downloaded_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.file_downloads ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "file_downloads_owner_select" ON public.file_downloads
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      JOIN public.workspaces w ON p.workspace_id = w.id
      WHERE p.id = project_id AND w.user_id = auth.uid()
    )
  );

CREATE POLICY "file_downloads_insert" ON public.file_downloads
  FOR INSERT WITH CHECK (true);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_file_downloads_file ON public.file_downloads(file_id);
CREATE INDEX IF NOT EXISTS idx_file_downloads_project ON public.file_downloads(project_id);

-- =====================================================
-- 5. PROJECT CHAT
-- =====================================================

-- Chat messages per project
CREATE TABLE IF NOT EXISTS public.project_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  author_email TEXT,
  author_avatar_url TEXT,
  is_client BOOLEAN DEFAULT false,
  content TEXT NOT NULL,
  attachments JSONB DEFAULT '[]',
  reply_to_id UUID REFERENCES public.project_messages(id) ON DELETE SET NULL,
  edited_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.project_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies - owners can see all messages
CREATE POLICY "project_messages_owner_all" ON public.project_messages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      JOIN public.workspaces w ON p.workspace_id = w.id
      WHERE p.id = project_id AND w.user_id = auth.uid()
    )
  );

-- Anyone can insert messages (for client access)
CREATE POLICY "project_messages_insert" ON public.project_messages
  FOR INSERT WITH CHECK (true);

-- Anyone can select messages (for client access via share token)
CREATE POLICY "project_messages_select" ON public.project_messages
  FOR SELECT USING (true);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_project_messages_project ON public.project_messages(project_id);
CREATE INDEX IF NOT EXISTS idx_project_messages_created ON public.project_messages(created_at DESC);

-- Message read status
CREATE TABLE IF NOT EXISTS public.message_read_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES public.project_messages(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  reader_name TEXT,
  read_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(message_id, user_id),
  UNIQUE(message_id, reader_name)
);

-- Enable RLS
ALTER TABLE public.message_read_status ENABLE ROW LEVEL SECURITY;

CREATE POLICY "message_read_status_all" ON public.message_read_status
  FOR ALL USING (true);

-- =====================================================
-- 6. REALTIME SUBSCRIPTIONS
-- =====================================================

-- Enable realtime for chat
ALTER PUBLICATION supabase_realtime ADD TABLE public.project_messages;

-- =====================================================
-- 7. ADD DATE FIELD TO PROJECTS
-- =====================================================

ALTER TABLE public.projects
ADD COLUMN IF NOT EXISTS deadline_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ DEFAULT now();

-- =====================================================
-- 8. UPDATE TRIGGERS
-- =====================================================

-- Update timestamp trigger for new tables
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_workspace_default_files_updated_at
  BEFORE UPDATE ON public.workspace_default_files
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_project_admin_files_updated_at
  BEFORE UPDATE ON public.project_admin_files
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
