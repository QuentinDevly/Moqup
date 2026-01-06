-- Security: 2FA, SSO, Sessions, Audit Log Migration

-- ==============================================
-- USER 2FA SETTINGS
-- ==============================================
create table public.user_2fa (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null unique,
  -- TOTP Settings
  totp_enabled boolean default false,
  totp_secret text, -- encrypted TOTP secret
  totp_verified_at timestamp with time zone,
  -- SMS Settings
  sms_enabled boolean default false,
  phone_number text,
  phone_verified boolean default false,
  phone_verified_at timestamp with time zone,
  -- Backup codes (JSON array of hashed codes)
  backup_codes jsonb default '[]'::jsonb,
  backup_codes_generated_at timestamp with time zone,
  backup_codes_used_count integer default 0,
  -- Trusted devices
  trusted_devices jsonb default '[]'::jsonb,
  -- Timestamps
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ==============================================
-- USER SESSIONS
-- ==============================================
create table public.user_sessions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  session_token text unique not null,
  -- Device info
  device_name text,
  device_type text check (device_type in ('desktop', 'mobile', 'tablet', 'unknown')),
  browser text,
  browser_version text,
  os text,
  os_version text,
  -- Location
  ip_address text,
  city text,
  country text,
  country_code text,
  -- Session details
  is_current boolean default false,
  is_trusted boolean default false,
  trusted_until timestamp with time zone,
  last_active_at timestamp with time zone default timezone('utc'::text, now()) not null,
  -- Timestamps
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  expires_at timestamp with time zone not null
);

-- ==============================================
-- SECURITY AUDIT LOG
-- ==============================================
create table public.security_audit_log (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete set null,
  workspace_id uuid references public.workspaces(id) on delete set null,
  -- Event details
  event_type text not null check (event_type in (
    'login_success',
    'login_failed',
    'logout',
    'password_change',
    'password_reset_request',
    'password_reset_complete',
    'email_change',
    '2fa_enabled',
    '2fa_disabled',
    '2fa_verified',
    '2fa_failed',
    '2fa_backup_used',
    'sso_login',
    'sso_link',
    'sso_unlink',
    'session_created',
    'session_revoked',
    'all_sessions_revoked',
    'device_trusted',
    'device_untrusted',
    'api_key_created',
    'api_key_revoked',
    'account_locked',
    'account_unlocked',
    'suspicious_activity'
  )),
  event_status text default 'success' check (event_status in ('success', 'failed', 'blocked')),
  -- Additional context
  description text,
  metadata jsonb default '{}'::jsonb,
  -- Device info
  ip_address text,
  user_agent text,
  city text,
  country text,
  -- Timestamps
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ==============================================
-- SSO PROVIDERS
-- ==============================================
create table public.user_sso_providers (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  provider text not null check (provider in ('google', 'microsoft', 'saml', 'okta', 'onelogin', 'auth0')),
  provider_user_id text not null,
  provider_email text,
  provider_data jsonb default '{}'::jsonb,
  linked_at timestamp with time zone default timezone('utc'::text, now()) not null,
  last_used_at timestamp with time zone,
  -- Unique constraint per user and provider
  unique(user_id, provider)
);

-- ==============================================
-- WORKSPACE SSO CONFIGURATION (Enterprise)
-- ==============================================
create table public.workspace_sso_config (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null unique,
  -- SAML Configuration
  saml_enabled boolean default false,
  saml_entity_id text,
  saml_sso_url text,
  saml_certificate text,
  saml_sign_request boolean default false,
  saml_attribute_mapping jsonb default '{
    "email": "email",
    "firstName": "firstName",
    "lastName": "lastName"
  }'::jsonb,
  -- SSO enforcement
  sso_required boolean default false, -- Force SSO for all users
  allowed_domains text[], -- Only allow emails from these domains
  -- Auto-provisioning
  auto_create_users boolean default false,
  default_role text default 'member',
  -- Timestamps
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ==============================================
-- PASSWORD POLICIES (Workspace Admin)
-- ==============================================
create table public.workspace_password_policy (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null unique,
  -- Password requirements
  min_length integer default 8,
  require_uppercase boolean default false,
  require_lowercase boolean default false,
  require_numbers boolean default false,
  require_special_chars boolean default false,
  -- Password expiration
  password_expires boolean default false,
  password_expires_days integer default 90,
  -- Password history
  prevent_reuse boolean default false,
  prevent_reuse_count integer default 5,
  -- Failed attempts
  max_failed_attempts integer default 5,
  lockout_duration_minutes integer default 30,
  -- Timestamps
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ==============================================
-- PASSWORD HISTORY (for reuse prevention)
-- ==============================================
create table public.user_password_history (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  password_hash text not null, -- hashed password
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ==============================================
-- MAGIC LINK TOKENS
-- ==============================================
create table public.magic_link_tokens (
  id uuid default gen_random_uuid() primary key,
  email text not null,
  token text unique not null,
  used boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  expires_at timestamp with time zone not null
);

-- ==============================================
-- Row Level Security (RLS)
-- ==============================================
alter table public.user_2fa enable row level security;
alter table public.user_sessions enable row level security;
alter table public.security_audit_log enable row level security;
alter table public.user_sso_providers enable row level security;
alter table public.workspace_sso_config enable row level security;
alter table public.workspace_password_policy enable row level security;
alter table public.user_password_history enable row level security;
alter table public.magic_link_tokens enable row level security;

-- User 2FA policies
create policy "Users can view their own 2FA settings"
  on public.user_2fa for select
  using (auth.uid() = user_id);

create policy "Users can insert their own 2FA settings"
  on public.user_2fa for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own 2FA settings"
  on public.user_2fa for update
  using (auth.uid() = user_id);

create policy "Users can delete their own 2FA settings"
  on public.user_2fa for delete
  using (auth.uid() = user_id);

-- User sessions policies
create policy "Users can view their own sessions"
  on public.user_sessions for select
  using (auth.uid() = user_id);

create policy "Users can insert their own sessions"
  on public.user_sessions for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own sessions"
  on public.user_sessions for update
  using (auth.uid() = user_id);

create policy "Users can delete their own sessions"
  on public.user_sessions for delete
  using (auth.uid() = user_id);

-- Security audit log policies
create policy "Users can view their own audit logs"
  on public.security_audit_log for select
  using (auth.uid() = user_id);

create policy "System can insert audit logs"
  on public.security_audit_log for insert
  with check (true);

-- User SSO providers policies
create policy "Users can view their own SSO providers"
  on public.user_sso_providers for select
  using (auth.uid() = user_id);

create policy "Users can insert their own SSO providers"
  on public.user_sso_providers for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own SSO providers"
  on public.user_sso_providers for update
  using (auth.uid() = user_id);

create policy "Users can delete their own SSO providers"
  on public.user_sso_providers for delete
  using (auth.uid() = user_id);

-- Workspace SSO config policies (workspace owners only)
create policy "Workspace owners can view SSO config"
  on public.workspace_sso_config for select
  using (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

create policy "Workspace owners can insert SSO config"
  on public.workspace_sso_config for insert
  with check (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

create policy "Workspace owners can update SSO config"
  on public.workspace_sso_config for update
  using (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

-- Workspace password policy policies
create policy "Workspace owners can view password policy"
  on public.workspace_password_policy for select
  using (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

create policy "Workspace owners can manage password policy"
  on public.workspace_password_policy for all
  using (
    workspace_id in (
      select id from public.workspaces where user_id = auth.uid()
    )
  );

-- User password history policies
create policy "Users can view their own password history"
  on public.user_password_history for select
  using (auth.uid() = user_id);

create policy "System can insert password history"
  on public.user_password_history for insert
  with check (true);

-- Magic link tokens policies
create policy "Anyone can use magic link tokens"
  on public.magic_link_tokens for select
  using (true);

create policy "System can insert magic link tokens"
  on public.magic_link_tokens for insert
  with check (true);

create policy "System can update magic link tokens"
  on public.magic_link_tokens for update
  using (true);

-- ==============================================
-- INDEXES
-- ==============================================
create index idx_user_2fa_user_id on public.user_2fa(user_id);
create index idx_user_sessions_user_id on public.user_sessions(user_id);
create index idx_user_sessions_session_token on public.user_sessions(session_token);
create index idx_user_sessions_expires_at on public.user_sessions(expires_at);
create index idx_security_audit_log_user_id on public.security_audit_log(user_id);
create index idx_security_audit_log_event_type on public.security_audit_log(event_type);
create index idx_security_audit_log_created_at on public.security_audit_log(created_at);
create index idx_user_sso_providers_user_id on public.user_sso_providers(user_id);
create index idx_user_sso_providers_provider on public.user_sso_providers(provider);
create index idx_magic_link_tokens_email on public.magic_link_tokens(email);
create index idx_magic_link_tokens_token on public.magic_link_tokens(token);
create index idx_magic_link_tokens_expires_at on public.magic_link_tokens(expires_at);

-- ==============================================
-- FUNCTIONS
-- ==============================================

-- Function to clean up expired sessions
create or replace function cleanup_expired_sessions()
returns void as $$
begin
  delete from public.user_sessions where expires_at < now();
  delete from public.magic_link_tokens where expires_at < now();
end;
$$ language plpgsql security definer;

-- Function to update updated_at timestamp
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

-- Triggers for updated_at
create trigger update_user_2fa_updated_at
  before update on public.user_2fa
  for each row execute function update_updated_at_column();

create trigger update_workspace_sso_config_updated_at
  before update on public.workspace_sso_config
  for each row execute function update_updated_at_column();

create trigger update_workspace_password_policy_updated_at
  before update on public.workspace_password_policy
  for each row execute function update_updated_at_column();
