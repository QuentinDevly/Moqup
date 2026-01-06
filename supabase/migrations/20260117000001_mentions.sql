-- Migration: Add mentions support for annotations and replies
-- This creates a table to track mentions for analytics and quick lookup

-- Create mentions table
CREATE TABLE IF NOT EXISTS mentions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  annotation_id UUID REFERENCES annotations(id) ON DELETE CASCADE,
  reply_id UUID REFERENCES annotation_replies(id) ON DELETE CASCADE,
  mentioned_user_id UUID NOT NULL,
  mentioned_by_user_id UUID,
  mentioned_by_name TEXT NOT NULL,
  context_type TEXT NOT NULL CHECK (context_type IN ('annotation', 'reply')),
  created_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT mention_context_check CHECK (
    (annotation_id IS NOT NULL AND reply_id IS NULL) OR
    (annotation_id IS NULL AND reply_id IS NOT NULL)
  )
);

-- Create indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_mentions_workspace ON mentions(workspace_id);
CREATE INDEX IF NOT EXISTS idx_mentions_user ON mentions(mentioned_user_id);
CREATE INDEX IF NOT EXISTS idx_mentions_annotation ON mentions(annotation_id) WHERE annotation_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_mentions_reply ON mentions(reply_id) WHERE reply_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_mentions_created_at ON mentions(created_at DESC);

-- Add recent mentions tracking for smart autocomplete
CREATE TABLE IF NOT EXISTS recent_mentions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  mentioned_user_id UUID NOT NULL,
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  last_mentioned_at TIMESTAMPTZ DEFAULT NOW(),
  mention_count INTEGER DEFAULT 1,

  UNIQUE(user_id, mentioned_user_id, workspace_id)
);

CREATE INDEX IF NOT EXISTS idx_recent_mentions_user ON recent_mentions(user_id, workspace_id);

-- Enable RLS
ALTER TABLE mentions ENABLE ROW LEVEL SECURITY;
ALTER TABLE recent_mentions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for mentions
CREATE POLICY "Users can view mentions in their workspace" ON mentions
  FOR SELECT
  USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE user_id = auth.uid()
      UNION
      SELECT workspace_id FROM team_members WHERE user_id = auth.uid() AND status = 'active'
    )
  );

CREATE POLICY "Users can insert mentions in their workspace" ON mentions
  FOR INSERT
  WITH CHECK (
    workspace_id IN (
      SELECT id FROM workspaces WHERE user_id = auth.uid()
      UNION
      SELECT workspace_id FROM team_members WHERE user_id = auth.uid() AND status = 'active'
    )
  );

-- RLS Policies for recent_mentions
CREATE POLICY "Users can view their own recent mentions" ON recent_mentions
  FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage their own recent mentions" ON recent_mentions
  FOR ALL
  USING (user_id = auth.uid());

-- Function to update recent mentions
CREATE OR REPLACE FUNCTION update_recent_mentions()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO recent_mentions (user_id, mentioned_user_id, workspace_id, last_mentioned_at, mention_count)
  VALUES (
    COALESCE(NEW.mentioned_by_user_id, '00000000-0000-0000-0000-000000000000'),
    NEW.mentioned_user_id,
    NEW.workspace_id,
    NOW(),
    1
  )
  ON CONFLICT (user_id, mentioned_user_id, workspace_id)
  DO UPDATE SET
    last_mentioned_at = NOW(),
    mention_count = recent_mentions.mention_count + 1;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-update recent mentions
CREATE TRIGGER trigger_update_recent_mentions
  AFTER INSERT ON mentions
  FOR EACH ROW
  EXECUTE FUNCTION update_recent_mentions();

-- Function to get workspace members for mention autocomplete
CREATE OR REPLACE FUNCTION get_workspace_members_for_mentions(p_workspace_id UUID, p_current_user_id UUID DEFAULT NULL)
RETURNS TABLE (
  user_id UUID,
  email TEXT,
  display_name TEXT,
  role TEXT,
  is_owner BOOLEAN,
  recently_mentioned BOOLEAN,
  mention_count INTEGER
) AS $$
BEGIN
  RETURN QUERY
  -- Get workspace owner
  SELECT
    w.user_id,
    COALESCE(au.email, 'owner@workspace.com')::TEXT as email,
    COALESCE(au.raw_user_meta_data->>'full_name', w.name)::TEXT as display_name,
    'owner'::TEXT as role,
    TRUE as is_owner,
    EXISTS(
      SELECT 1 FROM recent_mentions rm
      WHERE rm.user_id = p_current_user_id
      AND rm.mentioned_user_id = w.user_id
      AND rm.workspace_id = p_workspace_id
    ) as recently_mentioned,
    COALESCE(
      (SELECT rm.mention_count FROM recent_mentions rm
       WHERE rm.user_id = p_current_user_id
       AND rm.mentioned_user_id = w.user_id
       AND rm.workspace_id = p_workspace_id),
      0
    )::INTEGER as mention_count
  FROM workspaces w
  LEFT JOIN auth.users au ON w.user_id = au.id
  WHERE w.id = p_workspace_id
  AND (p_current_user_id IS NULL OR w.user_id != p_current_user_id)

  UNION ALL

  -- Get team members
  SELECT
    tm.user_id,
    tm.email::TEXT,
    INITCAP(SPLIT_PART(tm.email, '@', 1))::TEXT as display_name,
    tm.role::TEXT,
    FALSE as is_owner,
    EXISTS(
      SELECT 1 FROM recent_mentions rm
      WHERE rm.user_id = p_current_user_id
      AND rm.mentioned_user_id = tm.user_id
      AND rm.workspace_id = p_workspace_id
    ) as recently_mentioned,
    COALESCE(
      (SELECT rm.mention_count FROM recent_mentions rm
       WHERE rm.user_id = p_current_user_id
       AND rm.mentioned_user_id = tm.user_id
       AND rm.workspace_id = p_workspace_id),
      0
    )::INTEGER as mention_count
  FROM team_members tm
  WHERE tm.workspace_id = p_workspace_id
  AND tm.status = 'active'
  AND tm.user_id IS NOT NULL
  AND (p_current_user_id IS NULL OR tm.user_id != p_current_user_id)

  ORDER BY recently_mentioned DESC, mention_count DESC, display_name ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_workspace_members_for_mentions(UUID, UUID) TO authenticated;

COMMENT ON TABLE mentions IS 'Tracks all mentions in annotations and replies';
COMMENT ON TABLE recent_mentions IS 'Tracks recently mentioned users for smart autocomplete';
COMMENT ON FUNCTION get_workspace_members_for_mentions IS 'Returns workspace members formatted for mention autocomplete';
