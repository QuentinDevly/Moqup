-- Video Sessions table for live review rooms
CREATE TABLE IF NOT EXISTS video_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  room_name TEXT NOT NULL UNIQUE,
  room_url TEXT NOT NULL,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  file_id UUID REFERENCES files(id) ON DELETE SET NULL,
  host_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended', 'expired')),
  settings JSONB DEFAULT '{}',
  recording_url TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Video Session Participants
CREATE TABLE IF NOT EXISTS video_session_participants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES video_sessions(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  user_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('host', 'participant', 'guest')),
  joined_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  left_at TIMESTAMPTZ,

  UNIQUE(session_id, user_id)
);

-- Video Session Messages (chat history)
CREATE TABLE IF NOT EXISTS video_session_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES video_sessions(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  user_name TEXT NOT NULL,
  content TEXT NOT NULL,
  is_system BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Video Session Annotations (annotations created during live review)
CREATE TABLE IF NOT EXISTS video_session_annotations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES video_sessions(id) ON DELETE CASCADE,
  annotation_id UUID REFERENCES annotations(id) ON DELETE SET NULL,
  file_id UUID NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  user_name TEXT NOT NULL,
  discussed_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  timestamp_seconds INTEGER, -- For video files, when in the video this was discussed
  notes TEXT
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_video_sessions_project_id ON video_sessions(project_id);
CREATE INDEX IF NOT EXISTS idx_video_sessions_host_id ON video_sessions(host_id);
CREATE INDEX IF NOT EXISTS idx_video_sessions_status ON video_sessions(status);
CREATE INDEX IF NOT EXISTS idx_video_sessions_room_name ON video_sessions(room_name);
CREATE INDEX IF NOT EXISTS idx_video_session_participants_session_id ON video_session_participants(session_id);
CREATE INDEX IF NOT EXISTS idx_video_session_messages_session_id ON video_session_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_video_session_annotations_session_id ON video_session_annotations(session_id);

-- RLS Policies
ALTER TABLE video_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_session_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_session_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_session_annotations ENABLE ROW LEVEL SECURITY;

-- Video Sessions policies
CREATE POLICY "Users can view sessions they are participating in" ON video_sessions
  FOR SELECT USING (
    host_id = auth.uid() OR
    id IN (SELECT session_id FROM video_session_participants WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can create sessions for their projects" ON video_sessions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects p
      JOIN workspaces w ON p.workspace_id = w.id
      WHERE p.id = project_id AND w.user_id = auth.uid()
    )
  );

CREATE POLICY "Hosts can update their sessions" ON video_sessions
  FOR UPDATE USING (host_id = auth.uid());

CREATE POLICY "Hosts can delete their sessions" ON video_sessions
  FOR DELETE USING (host_id = auth.uid());

-- Participants policies
CREATE POLICY "Users can view participants in their sessions" ON video_session_participants
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM video_sessions s
      WHERE s.id = session_id AND (s.host_id = auth.uid() OR user_id = auth.uid())
    )
  );

CREATE POLICY "Users can join sessions" ON video_session_participants
  FOR INSERT WITH CHECK (
    user_id = auth.uid() OR user_id IS NULL
  );

CREATE POLICY "Users can update their own participation" ON video_session_participants
  FOR UPDATE USING (user_id = auth.uid());

-- Messages policies
CREATE POLICY "Users can view messages in their sessions" ON video_session_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM video_sessions s
      WHERE s.id = session_id AND (s.host_id = auth.uid() OR
        EXISTS (SELECT 1 FROM video_session_participants p WHERE p.session_id = s.id AND p.user_id = auth.uid()))
    )
  );

CREATE POLICY "Users can send messages in sessions they participate in" ON video_session_messages
  FOR INSERT WITH CHECK (
    user_id = auth.uid() OR user_id IS NULL
  );

-- Annotations policies
CREATE POLICY "Users can view session annotations" ON video_session_annotations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM video_sessions s
      WHERE s.id = session_id AND (s.host_id = auth.uid() OR
        EXISTS (SELECT 1 FROM video_session_participants p WHERE p.session_id = s.id AND p.user_id = auth.uid()))
    )
  );

CREATE POLICY "Users can create session annotations" ON video_session_annotations
  FOR INSERT WITH CHECK (
    user_id = auth.uid() OR user_id IS NULL
  );

-- Updated at trigger
CREATE OR REPLACE FUNCTION update_video_session_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER video_sessions_updated_at
  BEFORE UPDATE ON video_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_video_session_updated_at();
