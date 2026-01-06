-- Migration: Video support with temporal annotations
-- Date: 2026-01-09

-- Add timestamp column to annotations for video annotations (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'annotations'
        AND column_name = 'timestamp'
    ) THEN
        ALTER TABLE public.annotations ADD COLUMN timestamp real;
        COMMENT ON COLUMN public.annotations.timestamp IS 'Timestamp in seconds for video annotations';
    END IF;
END $$;

-- Add duration column to files for video duration (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'files'
        AND column_name = 'duration'
    ) THEN
        ALTER TABLE public.files ADD COLUMN duration real;
        COMMENT ON COLUMN public.files.duration IS 'Duration in seconds for video files';
    END IF;
END $$;

-- Create index on annotations.timestamp for efficient video annotation queries
CREATE INDEX IF NOT EXISTS idx_annotations_timestamp
ON public.annotations(timestamp)
WHERE timestamp IS NOT NULL;

-- Create index on files.duration for video files
CREATE INDEX IF NOT EXISTS idx_files_duration
ON public.files(duration)
WHERE duration IS NOT NULL;

-- Create composite index for efficient video annotation lookup
CREATE INDEX IF NOT EXISTS idx_annotations_file_timestamp
ON public.annotations(file_id, timestamp);
