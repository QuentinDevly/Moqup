-- Migration: Add spaces configuration to project templates
-- This allows templates to include predefined project spaces

-- Add spaces column to project_templates
ALTER TABLE public.project_templates
ADD COLUMN IF NOT EXISTS spaces JSONB DEFAULT '[]';

-- Add comment
COMMENT ON COLUMN public.project_templates.spaces IS 'Array of predefined spaces for the template: [{name, icon, color, description}]';

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_project_templates_spaces ON public.project_templates USING GIN (spaces);
