-- Create project_spaces table for organizing files within projects
CREATE TABLE IF NOT EXISTS project_spaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT DEFAULT 'folder',
  color TEXT DEFAULT '#FF6B35',
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add space_id to files table if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'files' AND column_name = 'space_id'
  ) THEN
    ALTER TABLE files ADD COLUMN space_id UUID REFERENCES project_spaces(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Create indexes if not exist
CREATE INDEX IF NOT EXISTS idx_project_spaces_project_id ON project_spaces(project_id);
CREATE INDEX IF NOT EXISTS idx_files_space_id ON files(space_id);

-- Enable RLS
ALTER TABLE project_spaces ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Users can view spaces of their projects" ON project_spaces;
DROP POLICY IF EXISTS "Users can create spaces in their projects" ON project_spaces;
DROP POLICY IF EXISTS "Users can update spaces in their projects" ON project_spaces;
DROP POLICY IF EXISTS "Users can delete spaces in their projects" ON project_spaces;

-- RLS Policies for project_spaces
CREATE POLICY "Users can view spaces of their projects" ON project_spaces
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM projects p
      JOIN workspaces w ON p.workspace_id = w.id
      LEFT JOIN team_members tm ON tm.workspace_id = w.id
      WHERE p.id = project_spaces.project_id
      AND (w.user_id = auth.uid() OR tm.user_id = auth.uid())
    )
  );

CREATE POLICY "Users can create spaces in their projects" ON project_spaces
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects p
      JOIN workspaces w ON p.workspace_id = w.id
      LEFT JOIN team_members tm ON tm.workspace_id = w.id AND tm.role IN ('owner', 'admin', 'editor')
      WHERE p.id = project_spaces.project_id
      AND (w.user_id = auth.uid() OR tm.user_id = auth.uid())
    )
  );

CREATE POLICY "Users can update spaces in their projects" ON project_spaces
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM projects p
      JOIN workspaces w ON p.workspace_id = w.id
      LEFT JOIN team_members tm ON tm.workspace_id = w.id AND tm.role IN ('owner', 'admin', 'editor')
      WHERE p.id = project_spaces.project_id
      AND (w.user_id = auth.uid() OR tm.user_id = auth.uid())
    )
  );

CREATE POLICY "Users can delete spaces in their projects" ON project_spaces
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM projects p
      JOIN workspaces w ON p.workspace_id = w.id
      LEFT JOIN team_members tm ON tm.workspace_id = w.id AND tm.role IN ('owner', 'admin', 'editor')
      WHERE p.id = project_spaces.project_id
      AND (w.user_id = auth.uid() OR tm.user_id = auth.uid())
    )
  );

-- Drop and recreate trigger to avoid conflicts
DROP TRIGGER IF EXISTS trigger_update_project_spaces_updated_at ON project_spaces;
DROP FUNCTION IF EXISTS update_project_spaces_updated_at();

CREATE FUNCTION update_project_spaces_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_project_spaces_updated_at
  BEFORE UPDATE ON project_spaces
  FOR EACH ROW
  EXECUTE FUNCTION update_project_spaces_updated_at();
