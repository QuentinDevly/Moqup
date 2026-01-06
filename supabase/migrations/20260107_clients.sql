-- Migration: Add clients table
-- This migration creates a clients table to manage client information separately
-- and adds a client_id foreign key to projects for better data organization.

-- =============================================================================
-- CLIENTS TABLE
-- =============================================================================

-- Create clients table
create table public.clients (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null,
  name text not null,
  email text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on clients table
alter table public.clients enable row level security;

-- =============================================================================
-- RLS POLICIES FOR CLIENTS
-- =============================================================================

-- Users can only view clients in their own workspaces
create policy "Users can view clients in their workspaces"
  on public.clients for select
  using (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

-- Users can create clients in their own workspaces
create policy "Users can create clients in their workspaces"
  on public.clients for insert
  with check (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

-- Users can update clients in their own workspaces
create policy "Users can update clients in their workspaces"
  on public.clients for update
  using (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

-- Users can delete clients in their own workspaces
create policy "Users can delete clients in their workspaces"
  on public.clients for delete
  using (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

-- =============================================================================
-- UPDATE PROJECTS TABLE
-- =============================================================================

-- Add client_id column to projects table (nullable for now to allow data migration later)
alter table public.projects
  add column client_id uuid references public.clients(id) on delete set null;

-- Note: client_name and client_email columns are kept for backward compatibility
-- and to facilitate data migration. They can be removed in a future migration
-- after data has been migrated to the clients table.

-- =============================================================================
-- INDEXES FOR PERFORMANCE
-- =============================================================================

-- Index on workspace_id for fast client lookups per workspace
create index idx_clients_workspace_id on public.clients(workspace_id);

-- Index on client_id in projects for fast project lookups per client
create index idx_projects_client_id on public.projects(client_id);

-- Index on email for potential client lookup by email within workspace
create index idx_clients_email on public.clients(email) where email is not null;
