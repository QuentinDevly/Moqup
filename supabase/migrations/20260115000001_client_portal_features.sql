-- Migration: Client Portal Features
-- Add share_password to projects table for password protection
-- Add client notification preferences

-- ============================================================================
-- Add share_password column to projects
-- ============================================================================

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS share_password TEXT DEFAULT NULL;

-- Add comment for documentation
COMMENT ON COLUMN projects.share_password IS 'Optional password to protect client share link';

-- ============================================================================
-- Add client_notifications_enabled to projects
-- ============================================================================

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS client_email TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS notify_client_on_upload BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS reminder_sent_at TIMESTAMPTZ DEFAULT NULL;

COMMENT ON COLUMN projects.client_email IS 'Client email for notifications';
COMMENT ON COLUMN projects.notify_client_on_upload IS 'Send email to client when new file is uploaded';
COMMENT ON COLUMN projects.reminder_sent_at IS 'Last reminder sent timestamp';

-- ============================================================================
-- Create client_sessions table for tracking authenticated sessions
-- ============================================================================

CREATE TABLE IF NOT EXISTS client_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    session_token TEXT NOT NULL UNIQUE,
    client_name TEXT,
    client_ip_hash TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_client_sessions_token ON client_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_client_sessions_project ON client_sessions(project_id);
CREATE INDEX IF NOT EXISTS idx_client_sessions_expires ON client_sessions(expires_at);

-- Enable RLS
ALTER TABLE client_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Anyone can read/create sessions (needed for password auth)
CREATE POLICY "Anyone can manage sessions" ON client_sessions
    FOR ALL USING (true);

-- ============================================================================
-- Create file_approvals table for tracking approval history
-- ============================================================================

CREATE TABLE IF NOT EXISTS file_approvals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_id UUID NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN ('approved', 'rejected', 'pending')),
    client_name TEXT NOT NULL,
    feedback TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_file_approvals_file ON file_approvals(file_id);
CREATE INDEX IF NOT EXISTS idx_file_approvals_project ON file_approvals(project_id);
CREATE INDEX IF NOT EXISTS idx_file_approvals_created ON file_approvals(created_at DESC);

-- Enable RLS
ALTER TABLE file_approvals ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can read approvals for their workspaces
CREATE POLICY "Users can read approvals for their projects" ON file_approvals
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM projects p
            JOIN workspaces w ON p.workspace_id = w.id
            WHERE p.id = file_approvals.project_id
            AND w.user_id = auth.uid()
        )
    );

-- RLS Policy: Anyone can insert approvals (clients don't have accounts)
CREATE POLICY "Anyone can insert approvals" ON file_approvals
    FOR INSERT WITH CHECK (true);

-- ============================================================================
-- Add client notification types to enum (if using enum)
-- ============================================================================

-- Update notification_type if it exists as enum
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'notification_type') THEN
        ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'client_reminder';
        ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'client_file_uploaded';
        ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'client_approved';
        ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'client_rejected';
    END IF;
END $$;

-- ============================================================================
-- Function to clean up expired client sessions
-- ============================================================================

CREATE OR REPLACE FUNCTION cleanup_expired_client_sessions()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    DELETE FROM client_sessions
    WHERE expires_at < NOW();
END;
$$;

-- ============================================================================
-- Trigger to auto-log approval activities
-- ============================================================================

CREATE OR REPLACE FUNCTION log_file_approval()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO activities (
        workspace_id,
        project_id,
        file_id,
        type,
        actor_name,
        metadata
    )
    SELECT
        p.workspace_id,
        NEW.project_id,
        NEW.file_id,
        CASE NEW.action
            WHEN 'approved' THEN 'annotation_status_changed'::activity_type
            WHEN 'rejected' THEN 'annotation_status_changed'::activity_type
            ELSE 'annotation_status_changed'::activity_type
        END,
        NEW.client_name,
        jsonb_build_object(
            'action', NEW.action,
            'feedback', NEW.feedback,
            'fileId', NEW.file_id
        )
    FROM projects p
    WHERE p.id = NEW.project_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger (drop first if exists)
DROP TRIGGER IF EXISTS trigger_log_file_approval ON file_approvals;
CREATE TRIGGER trigger_log_file_approval
    AFTER INSERT ON file_approvals
    FOR EACH ROW
    EXECUTE FUNCTION log_file_approval();

-- ============================================================================
-- Grant permissions
-- ============================================================================

GRANT ALL ON client_sessions TO authenticated;
GRANT ALL ON file_approvals TO authenticated;
GRANT SELECT, INSERT ON client_sessions TO anon;
GRANT SELECT, INSERT ON file_approvals TO anon;
