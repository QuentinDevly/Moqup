-- File Versions System Migration
-- Permet de gerer plusieurs versions d'un meme fichier avec historique complet

-- Table des versions de fichiers
CREATE TABLE IF NOT EXISTS public.file_versions (
  id uuid default gen_random_uuid() primary key,
  file_id uuid references public.files(id) on delete cascade not null,
  version_number integer not null,
  url text not null,
  size integer,
  uploaded_by text,
  changelog text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,

  -- Contrainte d'unicite: un seul numero de version par fichier
  unique(file_id, version_number)
);

-- Ajouter current_version_id a la table files
ALTER TABLE public.files
ADD COLUMN IF NOT EXISTS current_version_id uuid references public.file_versions(id) on delete set null;

-- Ajouter size a la table files si pas deja present
ALTER TABLE public.files
ADD COLUMN IF NOT EXISTS size integer;

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_file_versions_file_id on public.file_versions(file_id);
CREATE INDEX IF NOT EXISTS idx_file_versions_created_at on public.file_versions(created_at);
CREATE INDEX IF NOT EXISTS idx_files_current_version on public.files(current_version_id);

-- Fonction pour auto-increment du version_number par file_id
CREATE OR REPLACE FUNCTION public.auto_increment_version_number()
RETURNS TRIGGER AS $$
DECLARE
  next_version integer;
BEGIN
  -- Obtenir le prochain numero de version pour ce fichier
  SELECT coalesce(max(version_number), 0) + 1
  INTO next_version
  FROM public.file_versions
  WHERE file_id = NEW.file_id;

  NEW.version_number := next_version;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour auto-increment version_number
DROP TRIGGER IF EXISTS trigger_auto_version_number ON public.file_versions;
CREATE TRIGGER trigger_auto_version_number
  BEFORE INSERT ON public.file_versions
  FOR EACH ROW
  WHEN (NEW.version_number is null)
  EXECUTE FUNCTION public.auto_increment_version_number();

-- Fonction pour mettre a jour current_version_id et version dans files apres insert d'une nouvelle version
CREATE OR REPLACE FUNCTION public.update_file_current_version()
RETURNS TRIGGER AS $$
BEGIN
  -- Mettre a jour le fichier avec la nouvelle version courante
  UPDATE public.files
  SET
    current_version_id = NEW.id,
    version = NEW.version_number,
    url = NEW.url
  WHERE id = NEW.file_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour mettre a jour automatiquement la version courante
DROP TRIGGER IF EXISTS trigger_update_current_version ON public.file_versions;
CREATE TRIGGER trigger_update_current_version
  AFTER INSERT ON public.file_versions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_file_current_version();

-- RLS pour file_versions
ALTER TABLE public.file_versions ENABLE ROW LEVEL SECURITY;

-- Policy: Les utilisateurs peuvent voir les versions de leurs fichiers
DROP POLICY IF EXISTS "Users can view versions of their files" ON public.file_versions;
CREATE POLICY "Users can view versions of their files"
  ON public.file_versions FOR SELECT
  USING (
    file_id in (
      select f.id from public.files f
      join public.projects p on f.project_id = p.id
      join public.workspaces w on p.workspace_id = w.id
      where w.user_id = auth.uid()
    )
  );

-- Policy: Acces public via share_token (pour les clients)
DROP POLICY IF EXISTS "Anyone can view versions via share token" ON public.file_versions;
CREATE POLICY "Anyone can view versions via share token"
  ON public.file_versions FOR SELECT
  USING (
    file_id in (
      select f.id from public.files f
      join public.projects p on f.project_id = p.id
      where p.share_token is not null
    )
  );

-- Policy: Les utilisateurs peuvent inserer des versions pour leurs fichiers
DROP POLICY IF EXISTS "Users can insert versions for their files" ON public.file_versions;
CREATE POLICY "Users can insert versions for their files"
  ON public.file_versions FOR INSERT
  WITH CHECK (
    file_id in (
      select f.id from public.files f
      join public.projects p on f.project_id = p.id
      join public.workspaces w on p.workspace_id = w.id
      where w.user_id = auth.uid()
    )
  );

-- Policy: Les utilisateurs peuvent mettre a jour leurs versions
DROP POLICY IF EXISTS "Users can update their file versions" ON public.file_versions;
CREATE POLICY "Users can update their file versions"
  ON public.file_versions FOR UPDATE
  USING (
    file_id in (
      select f.id from public.files f
      join public.projects p on f.project_id = p.id
      join public.workspaces w on p.workspace_id = w.id
      where w.user_id = auth.uid()
    )
  );

-- Policy: Les utilisateurs peuvent supprimer leurs versions
DROP POLICY IF EXISTS "Users can delete their file versions" ON public.file_versions;
CREATE POLICY "Users can delete their file versions"
  ON public.file_versions FOR DELETE
  USING (
    file_id in (
      select f.id from public.files f
      join public.projects p on f.project_id = p.id
      join public.workspaces w on p.workspace_id = w.id
      where w.user_id = auth.uid()
    )
  );

-- Migration des fichiers existants: creer une version initiale pour chaque fichier
-- Cette partie est executee une seule fois lors de la migration
DO $$
DECLARE
  f record;
BEGIN
  FOR f IN (SELECT id, url, version FROM public.files WHERE current_version_id IS NULL)
  LOOP
    INSERT INTO public.file_versions (file_id, version_number, url, changelog)
    VALUES (f.id, coalesce(f.version, 1), f.url, 'Version initiale');
  END LOOP;
END $$;
