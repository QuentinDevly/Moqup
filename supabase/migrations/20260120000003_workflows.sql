-- Workflows Migration
-- Implements customizable approval workflows for Moqup

-- Workflow templates table
create table public.workflows (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null,
  name text not null,
  description text,
  is_default boolean default false,
  is_template boolean default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Workflow steps table
create table public.workflow_steps (
  id uuid default gen_random_uuid() primary key,
  workflow_id uuid references public.workflows(id) on delete cascade not null,
  name text not null,
  description text,
  color text default '#6366f1',
  icon text default 'circle',
  position integer not null,
  -- Transition rules
  transition_rule text default 'all_approve' check (transition_rule in ('all_approve', 'one_approve', 'auto')),
  -- Deadline settings
  deadline_hours integer,
  -- Actions on entry
  notify_assignees boolean default true,
  send_email boolean default false,
  -- Is this a terminal step?
  is_final boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Step assignees (who can approve at each step)
create table public.workflow_step_assignees (
  id uuid default gen_random_uuid() primary key,
  step_id uuid references public.workflow_steps(id) on delete cascade not null,
  -- Can be a user_id, team role, or 'client'
  assignee_type text not null check (assignee_type in ('user', 'role', 'client')),
  assignee_value text not null, -- user_id, role name, or 'client'
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- File workflow status tracking
create table public.file_workflow_status (
  id uuid default gen_random_uuid() primary key,
  file_id uuid references public.files(id) on delete cascade not null,
  workflow_id uuid references public.workflows(id) on delete set null,
  current_step_id uuid references public.workflow_steps(id) on delete set null,
  started_at timestamp with time zone default timezone('utc'::text, now()) not null,
  completed_at timestamp with time zone,
  deadline_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  -- Only one active workflow per file
  constraint unique_file_workflow unique (file_id)
);

-- Workflow approvals (who approved what and when)
create table public.workflow_approvals (
  id uuid default gen_random_uuid() primary key,
  file_workflow_id uuid references public.file_workflow_status(id) on delete cascade not null,
  step_id uuid references public.workflow_steps(id) on delete cascade not null,
  approved_by uuid references auth.users(id) on delete set null,
  approved_by_name text not null,
  approved_by_email text,
  action text not null check (action in ('approve', 'reject', 'request_changes')),
  comment text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Workflow transition history
create table public.workflow_history (
  id uuid default gen_random_uuid() primary key,
  file_workflow_id uuid references public.file_workflow_status(id) on delete cascade not null,
  from_step_id uuid references public.workflow_steps(id) on delete set null,
  to_step_id uuid references public.workflow_steps(id) on delete set null,
  triggered_by uuid references auth.users(id) on delete set null,
  triggered_by_name text,
  action text not null check (action in ('advance', 'reject', 'reset', 'complete')),
  comment text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Predefined workflow templates (global, not workspace-specific)
create table public.workflow_templates (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  category text default 'general',
  steps_config jsonb not null, -- Stores the full workflow configuration
  is_public boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.workflows enable row level security;
alter table public.workflow_steps enable row level security;
alter table public.workflow_step_assignees enable row level security;
alter table public.file_workflow_status enable row level security;
alter table public.workflow_approvals enable row level security;
alter table public.workflow_history enable row level security;
alter table public.workflow_templates enable row level security;

-- Helper function to check workspace membership
create or replace function is_workspace_member(workspace_uuid uuid)
returns boolean as $$
begin
  return exists (
    select 1 from public.workspaces w
    where w.id = workspace_uuid and w.user_id = auth.uid()
  ) or exists (
    select 1 from public.team_members tm
    where tm.workspace_id = workspace_uuid
    and tm.user_id = auth.uid()
    and tm.status = 'active'
  );
end;
$$ language plpgsql security definer;

-- Workflows policies
create policy "Users can view workflows in their workspaces"
  on public.workflows for select
  using (is_workspace_member(workspace_id));

create policy "Users can create workflows in their workspaces"
  on public.workflows for insert
  with check (is_workspace_member(workspace_id));

create policy "Users can update workflows in their workspaces"
  on public.workflows for update
  using (is_workspace_member(workspace_id));

create policy "Users can delete workflows in their workspaces"
  on public.workflows for delete
  using (is_workspace_member(workspace_id));

-- Workflow steps policies
create policy "Users can view workflow steps"
  on public.workflow_steps for select
  using (
    workflow_id in (
      select id from public.workflows w
      where is_workspace_member(w.workspace_id)
    )
  );

create policy "Users can create workflow steps"
  on public.workflow_steps for insert
  with check (
    workflow_id in (
      select id from public.workflows w
      where is_workspace_member(w.workspace_id)
    )
  );

create policy "Users can update workflow steps"
  on public.workflow_steps for update
  using (
    workflow_id in (
      select id from public.workflows w
      where is_workspace_member(w.workspace_id)
    )
  );

create policy "Users can delete workflow steps"
  on public.workflow_steps for delete
  using (
    workflow_id in (
      select id from public.workflows w
      where is_workspace_member(w.workspace_id)
    )
  );

-- Step assignees policies
create policy "Users can view step assignees"
  on public.workflow_step_assignees for select
  using (
    step_id in (
      select ws.id from public.workflow_steps ws
      join public.workflows w on ws.workflow_id = w.id
      where is_workspace_member(w.workspace_id)
    )
  );

create policy "Users can manage step assignees"
  on public.workflow_step_assignees for all
  using (
    step_id in (
      select ws.id from public.workflow_steps ws
      join public.workflows w on ws.workflow_id = w.id
      where is_workspace_member(w.workspace_id)
    )
  );

-- File workflow status policies
create policy "Users can view file workflow status"
  on public.file_workflow_status for select
  using (
    file_id in (
      select f.id from public.files f
      join public.projects p on f.project_id = p.id
      where is_workspace_member(p.workspace_id)
    )
  );

create policy "Users can manage file workflow status"
  on public.file_workflow_status for all
  using (
    file_id in (
      select f.id from public.files f
      join public.projects p on f.project_id = p.id
      where is_workspace_member(p.workspace_id)
    )
  );

-- Workflow approvals policies (public read for clients)
create policy "Anyone can view workflow approvals"
  on public.workflow_approvals for select
  using (true);

create policy "Users can create workflow approvals"
  on public.workflow_approvals for insert
  with check (true);

-- Workflow history policies
create policy "Users can view workflow history"
  on public.workflow_history for select
  using (
    file_workflow_id in (
      select fws.id from public.file_workflow_status fws
      join public.files f on fws.file_id = f.id
      join public.projects p on f.project_id = p.id
      where is_workspace_member(p.workspace_id)
    )
  );

create policy "Users can create workflow history entries"
  on public.workflow_history for insert
  with check (true);

-- Workflow templates policies (public read)
create policy "Anyone can view public workflow templates"
  on public.workflow_templates for select
  using (is_public = true);

-- Indexes for performance
create index idx_workflows_workspace_id on public.workflows(workspace_id);
create index idx_workflow_steps_workflow_id on public.workflow_steps(workflow_id);
create index idx_workflow_steps_position on public.workflow_steps(workflow_id, position);
create index idx_workflow_step_assignees_step_id on public.workflow_step_assignees(step_id);
create index idx_file_workflow_status_file_id on public.file_workflow_status(file_id);
create index idx_file_workflow_status_current_step on public.file_workflow_status(current_step_id);
create index idx_workflow_approvals_file_workflow on public.workflow_approvals(file_workflow_id);
create index idx_workflow_approvals_step on public.workflow_approvals(step_id);
create index idx_workflow_history_file_workflow on public.workflow_history(file_workflow_id);

-- Insert predefined workflow templates
insert into public.workflow_templates (name, description, category, steps_config) values
(
  'Simple',
  'Workflow simple avec validation directe',
  'basic',
  '[
    {"name": "Brouillon", "color": "#6b7280", "icon": "file", "position": 0, "transition_rule": "one_approve", "notify_assignees": false},
    {"name": "En revision", "color": "#f59e0b", "icon": "eye", "position": 1, "transition_rule": "one_approve", "notify_assignees": true},
    {"name": "Approuve", "color": "#10b981", "icon": "check", "position": 2, "is_final": true}
  ]'::jsonb
),
(
  'Agence',
  'Workflow agence avec revision interne et client',
  'agency',
  '[
    {"name": "Brouillon", "color": "#6b7280", "icon": "file", "position": 0, "transition_rule": "one_approve", "notify_assignees": false},
    {"name": "Revision interne", "color": "#8b5cf6", "icon": "users", "position": 1, "transition_rule": "all_approve", "notify_assignees": true, "assignee_type": "role", "assignee_value": "editor"},
    {"name": "Revision client", "color": "#f59e0b", "icon": "user", "position": 2, "transition_rule": "one_approve", "notify_assignees": true, "send_email": true, "assignee_type": "client"},
    {"name": "Approuve", "color": "#10b981", "icon": "check", "position": 3, "is_final": true}
  ]'::jsonb
),
(
  'Entreprise',
  'Workflow complet avec design, legal et approbation finale',
  'enterprise',
  '[
    {"name": "Brouillon", "color": "#6b7280", "icon": "file", "position": 0, "transition_rule": "one_approve", "notify_assignees": false},
    {"name": "Revision design", "color": "#ec4899", "icon": "palette", "position": 1, "transition_rule": "all_approve", "notify_assignees": true, "deadline_hours": 48},
    {"name": "Revision legal", "color": "#8b5cf6", "icon": "shield", "position": 2, "transition_rule": "all_approve", "notify_assignees": true, "deadline_hours": 72},
    {"name": "Approbation finale", "color": "#f59e0b", "icon": "stamp", "position": 3, "transition_rule": "one_approve", "notify_assignees": true, "send_email": true},
    {"name": "Approuve", "color": "#10b981", "icon": "check", "position": 4, "is_final": true}
  ]'::jsonb
);

-- Function to advance workflow
create or replace function advance_workflow(
  p_file_workflow_id uuid,
  p_action text,
  p_comment text default null,
  p_user_id uuid default null,
  p_user_name text default null,
  p_user_email text default null
) returns jsonb as $$
declare
  v_current_step record;
  v_next_step record;
  v_workflow record;
  v_file_workflow record;
  v_approval_count integer;
  v_required_count integer;
  v_result jsonb;
begin
  -- Get current file workflow status
  select * into v_file_workflow
  from public.file_workflow_status
  where id = p_file_workflow_id;

  if v_file_workflow is null then
    return jsonb_build_object('success', false, 'error', 'File workflow not found');
  end if;

  -- Get current step
  select * into v_current_step
  from public.workflow_steps
  where id = v_file_workflow.current_step_id;

  -- Record the approval
  insert into public.workflow_approvals (
    file_workflow_id, step_id, approved_by, approved_by_name, approved_by_email, action, comment
  ) values (
    p_file_workflow_id, v_current_step.id, p_user_id, coalesce(p_user_name, 'Anonymous'), p_user_email, p_action, p_comment
  );

  -- Handle rejection
  if p_action = 'reject' then
    -- Get first step (draft)
    select * into v_next_step
    from public.workflow_steps
    where workflow_id = v_current_step.workflow_id
    order by position asc
    limit 1;

    -- Record history
    insert into public.workflow_history (
      file_workflow_id, from_step_id, to_step_id, triggered_by, triggered_by_name, action, comment
    ) values (
      p_file_workflow_id, v_current_step.id, v_next_step.id, p_user_id, p_user_name, 'reject', p_comment
    );

    -- Update file workflow status
    update public.file_workflow_status
    set current_step_id = v_next_step.id,
        deadline_at = case
          when v_next_step.deadline_hours is not null
          then now() + (v_next_step.deadline_hours || ' hours')::interval
          else null
        end
    where id = p_file_workflow_id;

    -- Update file status
    update public.files
    set status = 'rejected'
    where id = v_file_workflow.file_id;

    return jsonb_build_object(
      'success', true,
      'action', 'rejected',
      'new_step_id', v_next_step.id,
      'new_step_name', v_next_step.name
    );
  end if;

  -- Check if we can advance (based on transition rule)
  if v_current_step.transition_rule = 'all_approve' then
    -- Count required approvals
    select count(*) into v_required_count
    from public.workflow_step_assignees
    where step_id = v_current_step.id;

    -- Count actual approvals for this step
    select count(distinct approved_by) into v_approval_count
    from public.workflow_approvals
    where file_workflow_id = p_file_workflow_id
    and step_id = v_current_step.id
    and action = 'approve';

    if v_approval_count < v_required_count and v_required_count > 0 then
      return jsonb_build_object(
        'success', true,
        'action', 'approved_waiting',
        'approvals', v_approval_count,
        'required', v_required_count
      );
    end if;
  end if;

  -- Get next step
  select * into v_next_step
  from public.workflow_steps
  where workflow_id = v_current_step.workflow_id
  and position > v_current_step.position
  order by position asc
  limit 1;

  if v_next_step is null then
    -- This was the last step, complete the workflow
    update public.file_workflow_status
    set completed_at = now()
    where id = p_file_workflow_id;

    -- Update file status
    update public.files
    set status = 'approved'
    where id = v_file_workflow.file_id;

    -- Record history
    insert into public.workflow_history (
      file_workflow_id, from_step_id, to_step_id, triggered_by, triggered_by_name, action, comment
    ) values (
      p_file_workflow_id, v_current_step.id, null, p_user_id, p_user_name, 'complete', p_comment
    );

    return jsonb_build_object(
      'success', true,
      'action', 'completed'
    );
  end if;

  -- Advance to next step
  update public.file_workflow_status
  set current_step_id = v_next_step.id,
      deadline_at = case
        when v_next_step.deadline_hours is not null
        then now() + (v_next_step.deadline_hours || ' hours')::interval
        else null
      end
  where id = p_file_workflow_id;

  -- Update file status based on step
  if v_next_step.is_final then
    update public.files
    set status = 'approved'
    where id = v_file_workflow.file_id;
  else
    update public.files
    set status = 'review'
    where id = v_file_workflow.file_id;
  end if;

  -- Record history
  insert into public.workflow_history (
    file_workflow_id, from_step_id, to_step_id, triggered_by, triggered_by_name, action, comment
  ) values (
    p_file_workflow_id, v_current_step.id, v_next_step.id, p_user_id, p_user_name, 'advance', p_comment
  );

  return jsonb_build_object(
    'success', true,
    'action', 'advanced',
    'new_step_id', v_next_step.id,
    'new_step_name', v_next_step.name,
    'is_final', v_next_step.is_final
  );
end;
$$ language plpgsql security definer;
