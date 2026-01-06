-- Migration: Add PDF support
-- Add page_number to annotations for PDF page-specific annotations
-- Add page_count to files for PDF documents

-- Add page_number column to annotations table
ALTER TABLE annotations ADD COLUMN IF NOT EXISTS page_number integer;

-- Add page_count column to files table for PDF documents
ALTER TABLE files ADD COLUMN IF NOT EXISTS page_count integer;

-- Update files type to include 'pdf'
ALTER TABLE files DROP CONSTRAINT IF EXISTS files_type_check;
ALTER TABLE files ADD CONSTRAINT files_type_check CHECK (type IN ('image', 'video', 'pdf'));

-- Create index on page_number for faster filtering
CREATE INDEX IF NOT EXISTS idx_annotations_page_number ON annotations(page_number);

-- Create index on file_id and page_number for combined queries
CREATE INDEX IF NOT EXISTS idx_annotations_file_page ON annotations(file_id, page_number);

-- Comment for documentation
COMMENT ON COLUMN annotations.page_number IS 'Page number for PDF annotations (1-indexed), null for image/video';
COMMENT ON COLUMN files.page_count IS 'Total number of pages for PDF files, null for image/video';
