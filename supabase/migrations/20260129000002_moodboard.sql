-- Migration: Moodboard feature
-- Canvas with draggable elements (images, videos, text, shapes)

-- =====================================================
-- MOODBOARD TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.moodboards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id UUID NOT NULL REFERENCES public.project_spaces(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Moodboard',
  description TEXT,
  background_color TEXT DEFAULT '#1a1a1a',
  canvas_width INTEGER DEFAULT 4000,
  canvas_height INTEGER DEFAULT 3000,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.moodboards ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "moodboards_owner_all" ON public.moodboards
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      JOIN public.workspaces w ON p.workspace_id = w.id
      WHERE p.id = project_id AND w.user_id = auth.uid()
    )
  );

CREATE POLICY "moodboards_select_public" ON public.moodboards
  FOR SELECT USING (true);

-- Index
CREATE INDEX IF NOT EXISTS idx_moodboards_space ON public.moodboards(space_id);
CREATE INDEX IF NOT EXISTS idx_moodboards_project ON public.moodboards(project_id);

-- =====================================================
-- MOODBOARD ELEMENTS
-- =====================================================

CREATE TABLE IF NOT EXISTS public.moodboard_elements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  moodboard_id UUID NOT NULL REFERENCES public.moodboards(id) ON DELETE CASCADE,

  -- Element type
  type TEXT NOT NULL CHECK (type IN ('image', 'video', 'text', 'shape', 'note', 'link')),

  -- Position and size
  x DOUBLE PRECISION NOT NULL DEFAULT 0,
  y DOUBLE PRECISION NOT NULL DEFAULT 0,
  width DOUBLE PRECISION NOT NULL DEFAULT 200,
  height DOUBLE PRECISION NOT NULL DEFAULT 200,
  rotation DOUBLE PRECISION DEFAULT 0,
  z_index INTEGER DEFAULT 0,

  -- Content based on type
  content JSONB NOT NULL DEFAULT '{}',
  -- For image/video: { url, thumbnail_url, original_filename, file_size }
  -- For text: { text, font_size, font_family, font_weight, color, align }
  -- For shape: { shape_type, fill, stroke, stroke_width }
  -- For note: { text, background_color }
  -- For link: { url, title, thumbnail_url }

  -- Styling
  style JSONB DEFAULT '{}',
  -- { opacity, border_radius, shadow, border }

  -- Metadata
  locked BOOLEAN DEFAULT false,
  visible BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.moodboard_elements ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "moodboard_elements_owner_all" ON public.moodboard_elements
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.moodboards m
      JOIN public.projects p ON m.project_id = p.id
      JOIN public.workspaces w ON p.workspace_id = w.id
      WHERE m.id = moodboard_id AND w.user_id = auth.uid()
    )
  );

CREATE POLICY "moodboard_elements_select_public" ON public.moodboard_elements
  FOR SELECT USING (true);

CREATE POLICY "moodboard_elements_insert_public" ON public.moodboard_elements
  FOR INSERT WITH CHECK (true);

-- Index
CREATE INDEX IF NOT EXISTS idx_moodboard_elements_moodboard ON public.moodboard_elements(moodboard_id);
CREATE INDEX IF NOT EXISTS idx_moodboard_elements_type ON public.moodboard_elements(type);

-- =====================================================
-- MOODBOARD COMMENTS (annotations on the board)
-- =====================================================

CREATE TABLE IF NOT EXISTS public.moodboard_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  moodboard_id UUID NOT NULL REFERENCES public.moodboards(id) ON DELETE CASCADE,
  element_id UUID REFERENCES public.moodboard_elements(id) ON DELETE CASCADE,

  -- Position (if not attached to element)
  x DOUBLE PRECISION,
  y DOUBLE PRECISION,

  -- Comment content
  author_name TEXT NOT NULL,
  author_email TEXT,
  content TEXT NOT NULL,
  resolved BOOLEAN DEFAULT false,

  -- Thread support
  parent_id UUID REFERENCES public.moodboard_comments(id) ON DELETE CASCADE,

  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.moodboard_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "moodboard_comments_all" ON public.moodboard_comments
  FOR ALL USING (true);

-- Index
CREATE INDEX IF NOT EXISTS idx_moodboard_comments_moodboard ON public.moodboard_comments(moodboard_id);
CREATE INDEX IF NOT EXISTS idx_moodboard_comments_element ON public.moodboard_comments(element_id);

-- =====================================================
-- REALTIME
-- =====================================================

ALTER PUBLICATION supabase_realtime ADD TABLE public.moodboard_elements;
ALTER PUBLICATION supabase_realtime ADD TABLE public.moodboard_comments;

-- =====================================================
-- TRIGGERS
-- =====================================================

CREATE TRIGGER update_moodboards_updated_at
  BEFORE UPDATE ON public.moodboards
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_moodboard_elements_updated_at
  BEFORE UPDATE ON public.moodboard_elements
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
