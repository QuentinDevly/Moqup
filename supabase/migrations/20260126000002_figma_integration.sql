-- Figma Integration Tables
-- This migration adds tables for Figma OAuth integration and import tracking

-- Create figma_integrations table for OAuth tokens
CREATE TABLE IF NOT EXISTS figma_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  figma_user_id TEXT NOT NULL,
  figma_email TEXT,
  figma_handle TEXT,
  figma_avatar_url TEXT,
  access_token_encrypted TEXT,
  refresh_token_encrypted TEXT,
  token_expires_at TIMESTAMPTZ,
  connected BOOLEAN DEFAULT true,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- One Figma integration per workspace
  UNIQUE(workspace_id)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_figma_integrations_workspace ON figma_integrations(workspace_id);

-- Create figma_imports table for tracking imported files
CREATE TABLE IF NOT EXISTS figma_imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id UUID NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  figma_file_key TEXT NOT NULL,
  figma_file_name TEXT NOT NULL,
  figma_node_id TEXT NOT NULL,
  figma_node_name TEXT NOT NULL,
  figma_url TEXT NOT NULL,
  import_scale INTEGER DEFAULT 2,
  import_format TEXT DEFAULT 'png',
  last_synced_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- One import record per file
  UNIQUE(file_id)
);

-- Create indexes for figma_imports
CREATE INDEX IF NOT EXISTS idx_figma_imports_file ON figma_imports(file_id);
CREATE INDEX IF NOT EXISTS idx_figma_imports_figma_file ON figma_imports(figma_file_key);

-- Enable RLS
ALTER TABLE figma_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE figma_imports ENABLE ROW LEVEL SECURITY;

-- RLS Policies for figma_integrations
-- Users can view their own workspace's Figma integration
CREATE POLICY "Users can view own workspace figma integration"
  ON figma_integrations FOR SELECT
  USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE user_id = auth.uid()
    )
    OR
    workspace_id IN (
      SELECT workspace_id FROM team_members WHERE user_id = auth.uid() AND status = 'active'
    )
  );

-- Only workspace owners can insert/update/delete
CREATE POLICY "Workspace owners can manage figma integration"
  ON figma_integrations FOR ALL
  USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE user_id = auth.uid()
    )
  );

-- RLS Policies for figma_imports
-- Users can view imports for files in their projects
CREATE POLICY "Users can view figma imports for their files"
  ON figma_imports FOR SELECT
  USING (
    file_id IN (
      SELECT f.id FROM files f
      JOIN projects p ON f.project_id = p.id
      JOIN workspaces w ON p.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
    OR
    file_id IN (
      SELECT f.id FROM files f
      JOIN projects p ON f.project_id = p.id
      JOIN team_members tm ON p.workspace_id = tm.workspace_id
      WHERE tm.user_id = auth.uid() AND tm.status = 'active'
    )
  );

-- Users can insert imports for files they can access
CREATE POLICY "Users can create figma imports"
  ON figma_imports FOR INSERT
  WITH CHECK (
    file_id IN (
      SELECT f.id FROM files f
      JOIN projects p ON f.project_id = p.id
      JOIN workspaces w ON p.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
    OR
    file_id IN (
      SELECT f.id FROM files f
      JOIN projects p ON f.project_id = p.id
      JOIN team_members tm ON p.workspace_id = tm.workspace_id
      WHERE tm.user_id = auth.uid() AND tm.status = 'active' AND tm.role IN ('owner', 'admin', 'editor')
    )
  );

-- Users can update imports for files they can access
CREATE POLICY "Users can update figma imports"
  ON figma_imports FOR UPDATE
  USING (
    file_id IN (
      SELECT f.id FROM files f
      JOIN projects p ON f.project_id = p.id
      JOIN workspaces w ON p.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
    OR
    file_id IN (
      SELECT f.id FROM files f
      JOIN projects p ON f.project_id = p.id
      JOIN team_members tm ON p.workspace_id = tm.workspace_id
      WHERE tm.user_id = auth.uid() AND tm.status = 'active' AND tm.role IN ('owner', 'admin', 'editor')
    )
  );

-- Function to update updated_at on figma_integrations
CREATE OR REPLACE FUNCTION update_figma_integration_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for updated_at
DROP TRIGGER IF EXISTS figma_integrations_updated_at ON figma_integrations;
CREATE TRIGGER figma_integrations_updated_at
  BEFORE UPDATE ON figma_integrations
  FOR EACH ROW
  EXECUTE FUNCTION update_figma_integration_updated_at();

-- Add comment to tables
COMMENT ON TABLE figma_integrations IS 'Stores Figma OAuth integration data per workspace';
COMMENT ON TABLE figma_imports IS 'Tracks files imported from Figma for sync purposes';
