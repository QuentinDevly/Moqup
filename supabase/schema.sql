-- Moqup Database Schema
-- Run this in Supabase SQL Editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Workspaces (espace freelance)
create table public.workspaces (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  logo_url text,
  brand_color text default '#ff6b00',
  plan text default 'free' check (plan in ('free', 'solo', 'team')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Projects (par client)
create table public.projects (
  id uuid default uuid_generate_v4() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null,
  name text not null,
  client_name text,
  client_email text,
  share_token text default encode(gen_random_bytes(16), 'hex') unique not null,
  status text default 'active' check (status in ('active', 'archived')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Files (images/videos)
create table public.files (
  id uuid default uuid_generate_v4() primary key,
  project_id uuid references public.projects(id) on delete cascade not null,
  title text not null,
  type text not null check (type in ('image', 'video')),
  url text not null,
  thumbnail_url text,
  version integer default 1,
  parent_file_id uuid references public.files(id) on delete set null,
  status text default 'draft' check (status in ('draft', 'review', 'approved', 'rejected')),
  duration integer, -- for videos, in seconds
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Annotations
create table public.annotations (
  id uuid default uuid_generate_v4() primary key,
  file_id uuid references public.files(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete set null,
  author_name text not null,
  x_percent real not null,
  y_percent real not null,
  timestamp real, -- for videos, in seconds
  comment text not null,
  resolved boolean default false,
  parent_id uuid references public.annotations(id) on delete cascade,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Row Level Security (RLS)

-- Enable RLS on all tables
alter table public.workspaces enable row level security;
alter table public.projects enable row level security;
alter table public.files enable row level security;
alter table public.annotations enable row level security;

-- Workspaces policies
create policy "Users can view their own workspaces"
  on public.workspaces for select
  using (auth.uid() = user_id);

create policy "Users can create their own workspaces"
  on public.workspaces for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own workspaces"
  on public.workspaces for update
  using (auth.uid() = user_id);

create policy "Users can delete their own workspaces"
  on public.workspaces for delete
  using (auth.uid() = user_id);

-- Projects policies
create policy "Users can view projects in their workspaces"
  on public.projects for select
  using (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

create policy "Anyone can view projects via share token"
  on public.projects for select
  using (true); -- Will be filtered by share_token in queries

create policy "Users can create projects in their workspaces"
  on public.projects for insert
  with check (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

create policy "Users can update projects in their workspaces"
  on public.projects for update
  using (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

create policy "Users can delete projects in their workspaces"
  on public.projects for delete
  using (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

-- Files policies
create policy "Users can view files in their projects"
  on public.files for select
  using (
    project_id in (
      select p.id from public.projects p
      join public.workspaces w on p.workspace_id = w.id
      where w.user_id = auth.uid()
    )
  );

create policy "Anyone can view files via project share"
  on public.files for select
  using (true); -- Controlled at app level via share_token

create policy "Users can manage files in their projects"
  on public.files for all
  using (
    project_id in (
      select p.id from public.projects p
      join public.workspaces w on p.workspace_id = w.id
      where w.user_id = auth.uid()
    )
  );

-- Annotations policies
create policy "Anyone can view annotations"
  on public.annotations for select
  using (true);

create policy "Anyone can create annotations"
  on public.annotations for insert
  with check (true); -- Clients can annotate without account

create policy "Users can update their own annotations"
  on public.annotations for update
  using (user_id = auth.uid() or user_id is null);

create policy "Users can delete annotations in their files"
  on public.annotations for delete
  using (
    file_id in (
      select f.id from public.files f
      join public.projects p on f.project_id = p.id
      join public.workspaces w on p.workspace_id = w.id
      where w.user_id = auth.uid()
    )
  );

-- Storage bucket for uploads
-- Run this in Supabase Dashboard > Storage

-- Create bucket 'files' with public access
-- insert into storage.buckets (id, name, public) values ('files', 'files', true);

-- Storage policies (run in SQL editor)
-- create policy "Anyone can view files" on storage.objects for select using (bucket_id = 'files');
-- create policy "Authenticated users can upload files" on storage.objects for insert with check (bucket_id = 'files' and auth.role() = 'authenticated');
-- create policy "Users can update their files" on storage.objects for update using (bucket_id = 'files' and auth.uid()::text = (storage.foldername(name))[1]);
-- create policy "Users can delete their files" on storage.objects for delete using (bucket_id = 'files' and auth.uid()::text = (storage.foldername(name))[1]);

-- Indexes for performance
create index idx_workspaces_user_id on public.workspaces(user_id);
create index idx_projects_workspace_id on public.projects(workspace_id);
create index idx_projects_share_token on public.projects(share_token);
create index idx_files_project_id on public.files(project_id);
create index idx_annotations_file_id on public.annotations(file_id);
