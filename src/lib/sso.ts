/**
 * Single Sign-On (SSO) Library
 * Supports Google, Microsoft, and SAML authentication
 */

import { createClient } from '@/lib/supabase/server';
import { createClient as createBrowserClient } from '@/lib/supabase/client';
import { logSecurityEvent } from './2fa';

// Types
export interface SSOProvider {
  id: string;
  name: string;
  icon: string;
  provider: 'google' | 'microsoft' | 'saml' | 'okta' | 'onelogin' | 'auth0';
}

export interface SAMLConfig {
  entityId: string;
  ssoUrl: string;
  certificate: string;
  signRequest: boolean;
  attributeMapping: {
    email: string;
    firstName: string;
    lastName: string;
  };
}

export interface SSOSession {
  provider: string;
  providerUserId: string;
  email: string;
  name?: string;
  avatarUrl?: string;
}

// Available SSO providers
export const SSO_PROVIDERS: SSOProvider[] = [
  {
    id: 'google',
    name: 'Google',
    icon: '/icons/google.svg',
    provider: 'google',
  },
  {
    id: 'microsoft',
    name: 'Microsoft',
    icon: '/icons/microsoft.svg',
    provider: 'microsoft',
  },
];

// Enterprise SSO providers
export const ENTERPRISE_SSO_PROVIDERS: SSOProvider[] = [
  {
    id: 'saml',
    name: 'SAML 2.0',
    icon: '/icons/saml.svg',
    provider: 'saml',
  },
  {
    id: 'okta',
    name: 'Okta',
    icon: '/icons/okta.svg',
    provider: 'okta',
  },
  {
    id: 'onelogin',
    name: 'OneLogin',
    icon: '/icons/onelogin.svg',
    provider: 'onelogin',
  },
  {
    id: 'auth0',
    name: 'Auth0',
    icon: '/icons/auth0.svg',
    provider: 'auth0',
  },
];

/**
 * Initiate Google OAuth login
 */
export async function signInWithGoogle(redirectTo?: string): Promise<{ url: string | null; error?: string }> {
  const supabase = createBrowserClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback${redirectTo ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`,
      scopes: 'email profile',
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });

  if (error) {
    console.error('Google SSO error:', error);
    return { url: null, error: 'Erreur lors de la connexion Google' };
  }

  return { url: data.url };
}

/**
 * Initiate Microsoft OAuth login
 */
export async function signInWithMicrosoft(redirectTo?: string): Promise<{ url: string | null; error?: string }> {
  const supabase = createBrowserClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'azure',
    options: {
      redirectTo: `${window.location.origin}/auth/callback${redirectTo ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`,
      scopes: 'email profile openid',
    },
  });

  if (error) {
    console.error('Microsoft SSO error:', error);
    return { url: null, error: 'Erreur lors de la connexion Microsoft' };
  }

  return { url: data.url };
}

/**
 * Link a social provider to an existing account
 */
export async function linkSocialProvider(
  provider: 'google' | 'microsoft'
): Promise<{ success: boolean; error?: string }> {
  const supabase = createBrowserClient();

  const { error } = await supabase.auth.linkIdentity({
    provider: provider === 'microsoft' ? 'azure' : provider,
    options: {
      redirectTo: `${window.location.origin}/auth/callback?action=link`,
    },
  });

  if (error) {
    console.error(`Link ${provider} error:`, error);
    return { success: false, error: `Erreur lors de la liaison du compte ${provider}` };
  }

  return { success: true };
}

/**
 * Unlink a social provider from an account
 */
export async function unlinkSocialProvider(
  userId: string,
  provider: 'google' | 'microsoft' | 'saml'
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  // Remove from our SSO providers table
  const { error } = await supabase
    .from('user_sso_providers')
    .delete()
    .eq('user_id', userId)
    .eq('provider', provider);

  if (error) {
    console.error(`Unlink ${provider} error:`, error);
    return { success: false, error: `Erreur lors de la suppression du compte ${provider}` };
  }

  // Log the event
  await logSecurityEvent(userId, 'sso_unlink', 'success', { provider });

  return { success: true };
}

/**
 * Get linked SSO providers for a user
 */
export async function getLinkedProviders(userId: string): Promise<{
  providers: Array<{
    provider: string;
    email: string;
    linkedAt: string;
    lastUsedAt: string | null;
  }>;
}> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('user_sso_providers')
    .select('provider, provider_email, linked_at, last_used_at')
    .eq('user_id', userId);

  if (error) {
    console.error('Error fetching linked providers:', error);
    return { providers: [] };
  }

  return {
    providers: (data || []).map((p) => ({
      provider: p.provider,
      email: p.provider_email,
      linkedAt: p.linked_at,
      lastUsedAt: p.last_used_at,
    })),
  };
}

/**
 * Save SSO provider link after successful OAuth
 */
export async function saveProviderLink(
  userId: string,
  provider: 'google' | 'microsoft',
  providerUserId: string,
  providerEmail: string,
  providerData: Record<string, unknown> = {}
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { error } = await supabase
    .from('user_sso_providers')
    .upsert({
      user_id: userId,
      provider,
      provider_user_id: providerUserId,
      provider_email: providerEmail,
      provider_data: providerData,
      linked_at: new Date().toISOString(),
    }, {
      onConflict: 'user_id,provider',
    });

  if (error) {
    console.error('Error saving provider link:', error);
    return { success: false, error: 'Erreur lors de la sauvegarde' };
  }

  // Log the event
  await logSecurityEvent(userId, 'sso_link', 'success', { provider, providerEmail });

  return { success: true };
}

/**
 * Update last used timestamp for SSO provider
 */
export async function updateProviderLastUsed(
  userId: string,
  provider: string
): Promise<void> {
  const supabase = await createClient();

  await supabase
    .from('user_sso_providers')
    .update({ last_used_at: new Date().toISOString() })
    .eq('user_id', userId)
    .eq('provider', provider);
}

// ==============================================
// SAML CONFIGURATION (Enterprise)
// ==============================================

/**
 * Save SAML configuration for a workspace
 */
export async function saveSAMLConfig(
  workspaceId: string,
  config: SAMLConfig
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { error } = await supabase
    .from('workspace_sso_config')
    .upsert({
      workspace_id: workspaceId,
      saml_enabled: true,
      saml_entity_id: config.entityId,
      saml_sso_url: config.ssoUrl,
      saml_certificate: config.certificate,
      saml_sign_request: config.signRequest,
      saml_attribute_mapping: config.attributeMapping,
    }, {
      onConflict: 'workspace_id',
    });

  if (error) {
    console.error('Error saving SAML config:', error);
    return { success: false, error: 'Erreur lors de la sauvegarde de la configuration SAML' };
  }

  return { success: true };
}

/**
 * Get SAML configuration for a workspace
 */
export async function getSAMLConfig(workspaceId: string): Promise<SAMLConfig | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('workspace_sso_config')
    .select('*')
    .eq('workspace_id', workspaceId)
    .single();

  if (error || !data || !data.saml_enabled) {
    return null;
  }

  return {
    entityId: data.saml_entity_id,
    ssoUrl: data.saml_sso_url,
    certificate: data.saml_certificate,
    signRequest: data.saml_sign_request,
    attributeMapping: data.saml_attribute_mapping,
  };
}

/**
 * Disable SAML for a workspace
 */
export async function disableSAML(workspaceId: string): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { error } = await supabase
    .from('workspace_sso_config')
    .update({
      saml_enabled: false,
      saml_entity_id: null,
      saml_sso_url: null,
      saml_certificate: null,
    })
    .eq('workspace_id', workspaceId);

  if (error) {
    console.error('Error disabling SAML:', error);
    return { success: false, error: 'Erreur lors de la désactivation SAML' };
  }

  return { success: true };
}

// ==============================================
// SSO ENFORCEMENT (Enterprise)
// ==============================================

/**
 * Configure SSO enforcement for a workspace
 */
export async function configureSSOEnforcement(
  workspaceId: string,
  options: {
    ssoRequired: boolean;
    allowedDomains?: string[];
    autoCreateUsers?: boolean;
    defaultRole?: string;
  }
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { error } = await supabase
    .from('workspace_sso_config')
    .upsert({
      workspace_id: workspaceId,
      sso_required: options.ssoRequired,
      allowed_domains: options.allowedDomains || [],
      auto_create_users: options.autoCreateUsers ?? false,
      default_role: options.defaultRole || 'member',
    }, {
      onConflict: 'workspace_id',
    });

  if (error) {
    console.error('Error configuring SSO enforcement:', error);
    return { success: false, error: 'Erreur lors de la configuration SSO' };
  }

  return { success: true };
}

/**
 * Check if a user's email domain is allowed for a workspace
 */
export async function isEmailDomainAllowed(
  workspaceId: string,
  email: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data } = await supabase
    .from('workspace_sso_config')
    .select('allowed_domains')
    .eq('workspace_id', workspaceId)
    .single();

  if (!data?.allowed_domains || data.allowed_domains.length === 0) {
    return true; // No restrictions
  }

  const emailDomain = email.split('@')[1]?.toLowerCase();
  return data.allowed_domains.some(
    (domain: string) => domain.toLowerCase() === emailDomain
  );
}

/**
 * Check if SSO is required for a workspace
 */
export async function isSSORequired(workspaceId: string): Promise<boolean> {
  const supabase = await createClient();

  const { data } = await supabase
    .from('workspace_sso_config')
    .select('sso_required')
    .eq('workspace_id', workspaceId)
    .single();

  return data?.sso_required ?? false;
}

// ==============================================
// MAGIC LINK
// ==============================================

/**
 * Send a magic link for passwordless login
 */
export async function sendMagicLink(
  email: string,
  redirectTo?: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = createBrowserClient();

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback${redirectTo ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`,
    },
  });

  if (error) {
    console.error('Magic link error:', error);
    return { success: false, error: 'Erreur lors de l\'envoi du lien' };
  }

  return { success: true };
}

/**
 * Verify a magic link token
 */
export async function verifyMagicLinkToken(token: string): Promise<{
  success: boolean;
  email?: string;
  error?: string;
}> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('magic_link_tokens')
    .select('*')
    .eq('token', token)
    .eq('used', false)
    .gt('expires_at', new Date().toISOString())
    .single();

  if (error || !data) {
    return { success: false, error: 'Lien invalide ou expiré' };
  }

  // Mark token as used
  await supabase
    .from('magic_link_tokens')
    .update({ used: true })
    .eq('id', data.id);

  return { success: true, email: data.email };
}

// ==============================================
// SESSION MANAGEMENT
// ==============================================

/**
 * Create a new session record
 */
export async function createSessionRecord(
  userId: string,
  sessionToken: string,
  deviceInfo: {
    deviceName?: string;
    deviceType?: 'desktop' | 'mobile' | 'tablet' | 'unknown';
    browser?: string;
    browserVersion?: string;
    os?: string;
    osVersion?: string;
    ipAddress?: string;
    city?: string;
    country?: string;
    countryCode?: string;
  },
  expiresAt: Date
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { error } = await supabase.from('user_sessions').insert({
    user_id: userId,
    session_token: sessionToken,
    device_name: deviceInfo.deviceName,
    device_type: deviceInfo.deviceType || 'unknown',
    browser: deviceInfo.browser,
    browser_version: deviceInfo.browserVersion,
    os: deviceInfo.os,
    os_version: deviceInfo.osVersion,
    ip_address: deviceInfo.ipAddress,
    city: deviceInfo.city,
    country: deviceInfo.country,
    country_code: deviceInfo.countryCode,
    is_current: true,
    expires_at: expiresAt.toISOString(),
  });

  if (error) {
    console.error('Error creating session record:', error);
    return { success: false, error: 'Erreur lors de la création de session' };
  }

  // Log the event
  await logSecurityEvent(userId, 'session_created', 'success', {
    deviceName: deviceInfo.deviceName,
    browser: deviceInfo.browser,
    os: deviceInfo.os,
  }, {
    ip: deviceInfo.ipAddress,
    city: deviceInfo.city,
    country: deviceInfo.country,
  });

  return { success: true };
}

/**
 * Get all active sessions for a user
 */
export async function getUserSessions(userId: string): Promise<{
  sessions: Array<{
    id: string;
    deviceName: string | null;
    deviceType: string;
    browser: string | null;
    os: string | null;
    city: string | null;
    country: string | null;
    isCurrent: boolean;
    isTrusted: boolean;
    lastActiveAt: string;
    createdAt: string;
  }>;
}> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('user_sessions')
    .select('*')
    .eq('user_id', userId)
    .gt('expires_at', new Date().toISOString())
    .order('last_active_at', { ascending: false });

  if (error) {
    console.error('Error fetching sessions:', error);
    return { sessions: [] };
  }

  return {
    sessions: (data || []).map((s) => ({
      id: s.id,
      deviceName: s.device_name,
      deviceType: s.device_type,
      browser: s.browser,
      os: s.os,
      city: s.city,
      country: s.country,
      isCurrent: s.is_current,
      isTrusted: s.is_trusted,
      lastActiveAt: s.last_active_at,
      createdAt: s.created_at,
    })),
  };
}

/**
 * Revoke a specific session
 */
export async function revokeSession(
  userId: string,
  sessionId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { error } = await supabase
    .from('user_sessions')
    .delete()
    .eq('user_id', userId)
    .eq('id', sessionId);

  if (error) {
    console.error('Error revoking session:', error);
    return { success: false, error: 'Erreur lors de la révocation de session' };
  }

  await logSecurityEvent(userId, 'session_revoked', 'success', { sessionId });

  return { success: true };
}

/**
 * Revoke all sessions except current
 */
export async function revokeAllSessions(
  userId: string,
  exceptSessionId?: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  let query = supabase
    .from('user_sessions')
    .delete()
    .eq('user_id', userId);

  if (exceptSessionId) {
    query = query.neq('id', exceptSessionId);
  }

  const { error } = await query;

  if (error) {
    console.error('Error revoking all sessions:', error);
    return { success: false, error: 'Erreur lors de la déconnexion' };
  }

  await logSecurityEvent(userId, 'all_sessions_revoked', 'success');

  return { success: true };
}

/**
 * Update session last active timestamp
 */
export async function updateSessionActivity(sessionToken: string): Promise<void> {
  const supabase = await createClient();

  await supabase
    .from('user_sessions')
    .update({ last_active_at: new Date().toISOString() })
    .eq('session_token', sessionToken);
}

// ==============================================
// HELPER FUNCTIONS
// ==============================================

/**
 * Parse user agent to extract device info
 */
export function parseUserAgent(userAgent: string): {
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
  deviceType: 'desktop' | 'mobile' | 'tablet' | 'unknown';
} {
  // Basic UA parsing - in production, use a proper library like ua-parser-js
  let browser = 'Unknown';
  let browserVersion = '';
  let os = 'Unknown';
  let osVersion = '';
  let deviceType: 'desktop' | 'mobile' | 'tablet' | 'unknown' = 'unknown';

  // Browser detection
  if (userAgent.includes('Firefox/')) {
    browser = 'Firefox';
    browserVersion = userAgent.match(/Firefox\/(\d+)/)?.[1] || '';
  } else if (userAgent.includes('Chrome/')) {
    browser = 'Chrome';
    browserVersion = userAgent.match(/Chrome\/(\d+)/)?.[1] || '';
  } else if (userAgent.includes('Safari/') && !userAgent.includes('Chrome')) {
    browser = 'Safari';
    browserVersion = userAgent.match(/Version\/(\d+)/)?.[1] || '';
  } else if (userAgent.includes('Edge/')) {
    browser = 'Edge';
    browserVersion = userAgent.match(/Edge\/(\d+)/)?.[1] || '';
  }

  // OS detection
  if (userAgent.includes('Windows')) {
    os = 'Windows';
    osVersion = userAgent.match(/Windows NT (\d+\.\d+)/)?.[1] || '';
    deviceType = 'desktop';
  } else if (userAgent.includes('Mac OS X')) {
    os = 'macOS';
    osVersion = userAgent.match(/Mac OS X (\d+[._]\d+)/)?.[1]?.replace('_', '.') || '';
    deviceType = 'desktop';
  } else if (userAgent.includes('iPhone')) {
    os = 'iOS';
    osVersion = userAgent.match(/iPhone OS (\d+_\d+)/)?.[1]?.replace('_', '.') || '';
    deviceType = 'mobile';
  } else if (userAgent.includes('iPad')) {
    os = 'iPadOS';
    osVersion = userAgent.match(/CPU OS (\d+_\d+)/)?.[1]?.replace('_', '.') || '';
    deviceType = 'tablet';
  } else if (userAgent.includes('Android')) {
    os = 'Android';
    osVersion = userAgent.match(/Android (\d+\.\d+)/)?.[1] || '';
    deviceType = userAgent.includes('Mobile') ? 'mobile' : 'tablet';
  } else if (userAgent.includes('Linux')) {
    os = 'Linux';
    deviceType = 'desktop';
  }

  return { browser, browserVersion, os, osVersion, deviceType };
}

/**
 * Generate a device name from parsed user agent
 */
export function generateDeviceName(
  browser: string,
  os: string
): string {
  return `${browser} on ${os}`;
}
