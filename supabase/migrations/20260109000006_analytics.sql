-- Analytics Tables for Moqup

-- Page views - tracks individual page views
CREATE TABLE IF NOT EXISTS public.page_views (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null,
  project_id uuid references public.projects(id) on delete cascade not null,
  file_id uuid references public.files(id) on delete set null,
  viewer_ip_hash text not null,
  user_agent text,
  country text,
  referrer text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Analytics daily - aggregated daily stats
CREATE TABLE IF NOT EXISTS public.analytics_daily (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null,
  project_id uuid references public.projects(id) on delete cascade,
  date date not null,
  views integer default 0,
  unique_visitors integer default 0,
  annotations integer default 0,
  files_uploaded integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(workspace_id, project_id, date)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_page_views_workspace_id on public.page_views(workspace_id);
CREATE INDEX IF NOT EXISTS idx_page_views_project_id on public.page_views(project_id);
CREATE INDEX IF NOT EXISTS idx_page_views_created_at on public.page_views(created_at);
CREATE INDEX IF NOT EXISTS idx_page_views_workspace_created on public.page_views(workspace_id, created_at);

CREATE INDEX IF NOT EXISTS idx_analytics_daily_workspace_id on public.analytics_daily(workspace_id);
CREATE INDEX IF NOT EXISTS idx_analytics_daily_date on public.analytics_daily(date);
CREATE INDEX IF NOT EXISTS idx_analytics_daily_workspace_date on public.analytics_daily(workspace_id, date);
CREATE INDEX IF NOT EXISTS idx_analytics_daily_project_date on public.analytics_daily(project_id, date);

-- Row Level Security
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_daily ENABLE ROW LEVEL SECURITY;

-- page_views policies - only workspace owners can view
DROP POLICY IF EXISTS "Users can view page_views in their workspaces" ON public.page_views;
CREATE POLICY "Users can view page_views in their workspaces"
  on public.page_views for select
  using (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

-- Allow inserting page views via service role (from API routes)
DROP POLICY IF EXISTS "Service can insert page_views" ON public.page_views;
CREATE POLICY "Service can insert page_views"
  on public.page_views for insert
  with check (true);

-- analytics_daily policies
DROP POLICY IF EXISTS "Users can view analytics_daily in their workspaces" ON public.analytics_daily;
CREATE POLICY "Users can view analytics_daily in their workspaces"
  on public.analytics_daily for select
  using (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Service can insert analytics_daily" ON public.analytics_daily;
CREATE POLICY "Service can insert analytics_daily"
  on public.analytics_daily for insert
  with check (true);

DROP POLICY IF EXISTS "Service can update analytics_daily" ON public.analytics_daily;
CREATE POLICY "Service can update analytics_daily"
  on public.analytics_daily for update
  using (true);

-- Function to aggregate daily analytics
CREATE OR REPLACE FUNCTION aggregate_daily_analytics()
RETURNS void AS $$
DECLARE
  target_date date := current_date - interval '1 day';
BEGIN
  -- Aggregate page views into analytics_daily
  INSERT INTO public.analytics_daily (workspace_id, project_id, date, views, unique_visitors)
  SELECT
    workspace_id,
    project_id,
    target_date,
    count(*) as views,
    count(distinct viewer_ip_hash) as unique_visitors
  FROM public.page_views
  WHERE created_at >= target_date and created_at < target_date + interval '1 day'
  GROUP BY workspace_id, project_id
  ON CONFLICT (workspace_id, project_id, date)
  DO UPDATE SET
    views = excluded.views,
    unique_visitors = excluded.unique_visitors;

  -- Update annotations count for each workspace/project
  UPDATE public.analytics_daily ad
  SET annotations = (
    SELECT count(*)
    FROM public.annotations a
    JOIN public.files f on a.file_id = f.id
    JOIN public.projects p on f.project_id = p.id
    WHERE p.workspace_id = ad.workspace_id
    AND (ad.project_id is null or p.id = ad.project_id)
    AND a.created_at >= target_date
    AND a.created_at < target_date + interval '1 day'
  )
  WHERE ad.date = target_date;

  -- Update files_uploaded count
  UPDATE public.analytics_daily ad
  SET files_uploaded = (
    SELECT count(*)
    FROM public.files f
    JOIN public.projects p on f.project_id = p.id
    WHERE p.workspace_id = ad.workspace_id
    AND (ad.project_id is null or p.id = ad.project_id)
    AND f.created_at >= target_date
    AND f.created_at < target_date + interval '1 day'
  )
  WHERE ad.date = target_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get analytics overview for a workspace
CREATE OR REPLACE FUNCTION get_workspace_analytics(
  p_workspace_id uuid,
  p_start_date date,
  p_end_date date
)
RETURNS TABLE (
  total_views bigint,
  unique_visitors bigint,
  total_annotations bigint,
  total_files_uploaded bigint
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    coalesce(sum(ad.views), 0)::bigint as total_views,
    coalesce(sum(ad.unique_visitors), 0)::bigint as unique_visitors,
    coalesce(sum(ad.annotations), 0)::bigint as total_annotations,
    coalesce(sum(ad.files_uploaded), 0)::bigint as total_files_uploaded
  FROM public.analytics_daily ad
  WHERE ad.workspace_id = p_workspace_id
  AND ad.date >= p_start_date
  AND ad.date <= p_end_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get daily stats
CREATE OR REPLACE FUNCTION get_daily_stats(
  p_workspace_id uuid,
  p_start_date date,
  p_end_date date
)
RETURNS TABLE (
  stat_date date,
  views bigint,
  unique_visitors bigint,
  annotations bigint
) AS $$
BEGIN
  RETURN QUERY
  WITH date_series AS (
    SELECT generate_series(p_start_date, p_end_date, '1 day'::interval)::date as d
  )
  SELECT
    ds.d as stat_date,
    coalesce(sum(ad.views), 0)::bigint as views,
    coalesce(sum(ad.unique_visitors), 0)::bigint as unique_visitors,
    coalesce(sum(ad.annotations), 0)::bigint as annotations
  FROM date_series ds
  LEFT JOIN public.analytics_daily ad on ad.date = ds.d and ad.workspace_id = p_workspace_id
  GROUP BY ds.d
  ORDER BY ds.d;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get top projects by views
CREATE OR REPLACE FUNCTION get_top_projects(
  p_workspace_id uuid,
  p_start_date date,
  p_end_date date,
  p_limit integer default 5
)
RETURNS TABLE (
  project_id uuid,
  project_name text,
  total_views bigint,
  unique_visitors bigint
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id as project_id,
    p.name as project_name,
    coalesce(sum(ad.views), 0)::bigint as total_views,
    coalesce(sum(ad.unique_visitors), 0)::bigint as unique_visitors
  FROM public.projects p
  LEFT JOIN public.analytics_daily ad on ad.project_id = p.id
    AND ad.date >= p_start_date
    AND ad.date <= p_end_date
  WHERE p.workspace_id = p_workspace_id
  GROUP BY p.id, p.name
  ORDER BY total_views desc
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
