-- User Onboarding Table
-- Tracks onboarding progress for new users

-- Create the user_onboarding table
CREATE TABLE IF NOT EXISTS user_onboarding (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  steps_completed TEXT[] DEFAULT '{}',
  tour_completed BOOLEAN DEFAULT FALSE,
  welcome_modal_seen BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Each user can only have one onboarding record
  CONSTRAINT unique_user_onboarding UNIQUE(user_id)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_onboarding_user_id ON user_onboarding(user_id);

-- Enable RLS
ALTER TABLE user_onboarding ENABLE ROW LEVEL SECURITY;

-- Policy: Users can read their own onboarding progress
CREATE POLICY "Users can read own onboarding" ON user_onboarding
  FOR SELECT USING (auth.uid() = user_id);

-- Policy: Users can insert their own onboarding record
CREATE POLICY "Users can insert own onboarding" ON user_onboarding
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own onboarding progress
CREATE POLICY "Users can update own onboarding" ON user_onboarding
  FOR UPDATE USING (auth.uid() = user_id);

-- Function to auto-create onboarding record on user signup
CREATE OR REPLACE FUNCTION handle_new_user_onboarding()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_onboarding (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create onboarding record when user signs up
DROP TRIGGER IF EXISTS on_auth_user_created_onboarding ON auth.users;
CREATE TRIGGER on_auth_user_created_onboarding
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user_onboarding();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_onboarding_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at
DROP TRIGGER IF EXISTS set_onboarding_updated_at ON user_onboarding;
CREATE TRIGGER set_onboarding_updated_at
  BEFORE UPDATE ON user_onboarding
  FOR EACH ROW
  EXECUTE FUNCTION update_onboarding_updated_at();

-- Function to track onboarding step completion via activities
-- This can be used to automatically mark steps as complete
CREATE OR REPLACE FUNCTION track_onboarding_step()
RETURNS TRIGGER AS $$
DECLARE
  step_name TEXT;
  current_steps TEXT[];
BEGIN
  -- Determine the step based on the activity type
  CASE NEW.type
    WHEN 'project_created' THEN step_name := 'create_project';
    WHEN 'file_uploaded' THEN step_name := 'upload_file';
    WHEN 'annotation_added' THEN step_name := 'create_annotation';
    ELSE step_name := NULL;
  END CASE;

  -- If we identified a step, update the onboarding
  IF step_name IS NOT NULL THEN
    -- Get user_id from workspace
    WITH workspace_owner AS (
      SELECT user_id FROM workspaces WHERE id = NEW.workspace_id
    )
    UPDATE user_onboarding
    SET steps_completed = CASE
      WHEN NOT (step_name = ANY(steps_completed))
      THEN array_append(steps_completed, step_name)
      ELSE steps_completed
    END
    FROM workspace_owner
    WHERE user_onboarding.user_id = workspace_owner.user_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-track steps from activities
DROP TRIGGER IF EXISTS track_onboarding_from_activity ON activities;
CREATE TRIGGER track_onboarding_from_activity
  AFTER INSERT ON activities
  FOR EACH ROW
  EXECUTE FUNCTION track_onboarding_step();

-- Function to track client addition
CREATE OR REPLACE FUNCTION track_client_onboarding()
RETURNS TRIGGER AS $$
BEGIN
  -- Get workspace owner and update their onboarding
  WITH workspace_owner AS (
    SELECT user_id FROM workspaces WHERE id = NEW.workspace_id
  )
  UPDATE user_onboarding
  SET steps_completed = CASE
    WHEN NOT ('add_client' = ANY(steps_completed))
    THEN array_append(steps_completed, 'add_client')
    ELSE steps_completed
  END
  FROM workspace_owner
  WHERE user_onboarding.user_id = workspace_owner.user_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to track client creation
DROP TRIGGER IF EXISTS track_client_onboarding ON clients;
CREATE TRIGGER track_client_onboarding
  AFTER INSERT ON clients
  FOR EACH ROW
  EXECUTE FUNCTION track_client_onboarding();

-- Function to track team member invitation
CREATE OR REPLACE FUNCTION track_invite_onboarding()
RETURNS TRIGGER AS $$
BEGIN
  -- Get workspace owner and update their onboarding
  WITH workspace_owner AS (
    SELECT user_id FROM workspaces WHERE id = NEW.workspace_id
  )
  UPDATE user_onboarding
  SET steps_completed = CASE
    WHEN NOT ('invite_collaborator' = ANY(steps_completed))
    THEN array_append(steps_completed, 'invite_collaborator')
    ELSE steps_completed
  END
  FROM workspace_owner
  WHERE user_onboarding.user_id = workspace_owner.user_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to track team invitations
DROP TRIGGER IF EXISTS track_invite_onboarding ON team_invitations;
CREATE TRIGGER track_invite_onboarding
  AFTER INSERT ON team_invitations
  FOR EACH ROW
  EXECUTE FUNCTION track_invite_onboarding();

-- Create initial onboarding records for existing users
INSERT INTO user_onboarding (user_id)
SELECT id FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- Comment on table
COMMENT ON TABLE user_onboarding IS 'Tracks onboarding progress for new users including completed steps and tour status';
COMMENT ON COLUMN user_onboarding.steps_completed IS 'Array of completed onboarding steps: create_project, add_client, upload_file, create_annotation, invite_collaborator';
COMMENT ON COLUMN user_onboarding.tour_completed IS 'Whether the user has completed or skipped the guided tour';
COMMENT ON COLUMN user_onboarding.welcome_modal_seen IS 'Whether the user has seen/dismissed the welcome modal';
