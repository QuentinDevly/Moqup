/**
 * Two-Factor Authentication Library
 * Supports TOTP (Time-based One-Time Password) and SMS verification
 */

import { createClient } from '@/lib/supabase/server';
import * as OTPAuth from 'otpauth';
import crypto from 'crypto';

// Constants
const TOTP_ISSUER = 'Moqup';
const TOTP_ALGORITHM = 'SHA1';
const TOTP_DIGITS = 6;
const TOTP_PERIOD = 30;
const BACKUP_CODE_COUNT = 10;
const BACKUP_CODE_LENGTH = 8;
const TRUSTED_DEVICE_DURATION_DAYS = 30;

// Types
export interface TwoFactorSetupData {
  secret: string;
  qrCodeUrl: string;
  manualEntryKey: string;
}

export interface TwoFactorStatus {
  totpEnabled: boolean;
  smsEnabled: boolean;
  phoneNumber: string | null;
  backupCodesCount: number;
  trustedDevicesCount: number;
  lastVerified: string | null;
}

export interface BackupCode {
  code: string;
  used: boolean;
  usedAt?: string;
}

export interface TrustedDevice {
  id: string;
  name: string;
  browser: string;
  os: string;
  trustedAt: string;
  expiresAt: string;
}

export interface VerificationResult {
  success: boolean;
  error?: string;
  requiresTrustedDevice?: boolean;
}

/**
 * Generate a new TOTP secret for 2FA setup
 */
export function generateTOTPSecret(email: string): TwoFactorSetupData {
  // Generate a random secret
  const secret = new OTPAuth.Secret({ size: 20 });

  // Create TOTP instance
  const totp = new OTPAuth.TOTP({
    issuer: TOTP_ISSUER,
    label: email,
    algorithm: TOTP_ALGORITHM,
    digits: TOTP_DIGITS,
    period: TOTP_PERIOD,
    secret: secret,
  });

  // Generate QR code URL (otpauth:// URI)
  const qrCodeUrl = totp.toString();

  // Format secret for manual entry (base32, grouped)
  const manualEntryKey = secret.base32.match(/.{1,4}/g)?.join(' ') || secret.base32;

  return {
    secret: secret.base32,
    qrCodeUrl,
    manualEntryKey,
  };
}

/**
 * Verify a TOTP code
 */
export function verifyTOTPCode(secret: string, code: string): boolean {
  try {
    const totp = new OTPAuth.TOTP({
      algorithm: TOTP_ALGORITHM,
      digits: TOTP_DIGITS,
      period: TOTP_PERIOD,
      secret: OTPAuth.Secret.fromBase32(secret),
    });

    // Allow 1 period of drift in either direction
    const delta = totp.validate({ token: code, window: 1 });

    return delta !== null;
  } catch {
    return false;
  }
}

/**
 * Generate backup codes for 2FA recovery
 */
export function generateBackupCodes(): { codes: string[]; hashedCodes: BackupCode[] } {
  const codes: string[] = [];
  const hashedCodes: BackupCode[] = [];

  for (let i = 0; i < BACKUP_CODE_COUNT; i++) {
    // Generate a random code
    const code = crypto.randomBytes(BACKUP_CODE_LENGTH / 2).toString('hex').toUpperCase();
    // Format with dash for readability
    const formattedCode = `${code.slice(0, 4)}-${code.slice(4)}`;
    codes.push(formattedCode);

    // Hash the code for storage
    const hash = crypto.createHash('sha256').update(formattedCode).digest('hex');
    hashedCodes.push({
      code: hash,
      used: false,
    });
  }

  return { codes, hashedCodes };
}

/**
 * Verify a backup code
 */
export function verifyBackupCode(code: string, hashedCodes: BackupCode[]): { valid: boolean; updatedCodes: BackupCode[] } {
  const normalizedCode = code.toUpperCase().replace(/\s/g, '');
  const hash = crypto.createHash('sha256').update(normalizedCode).digest('hex');

  let found = false;
  const updatedCodes = hashedCodes.map((bc) => {
    if (bc.code === hash && !bc.used) {
      found = true;
      return {
        ...bc,
        used: true,
        usedAt: new Date().toISOString(),
      };
    }
    return bc;
  });

  return { valid: found, updatedCodes };
}

/**
 * Count remaining backup codes
 */
export function countRemainingBackupCodes(hashedCodes: BackupCode[]): number {
  return hashedCodes.filter((bc) => !bc.used).length;
}

/**
 * Generate a trusted device ID
 */
export function generateTrustedDeviceId(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Create a trusted device entry
 */
export function createTrustedDevice(
  deviceInfo: { name: string; browser: string; os: string }
): TrustedDevice {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + TRUSTED_DEVICE_DURATION_DAYS * 24 * 60 * 60 * 1000);

  return {
    id: generateTrustedDeviceId(),
    name: deviceInfo.name,
    browser: deviceInfo.browser,
    os: deviceInfo.os,
    trustedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };
}

/**
 * Check if a device is trusted
 */
export function isDeviceTrusted(deviceId: string, trustedDevices: TrustedDevice[]): boolean {
  const device = trustedDevices.find((d) => d.id === deviceId);
  if (!device) return false;

  const now = new Date();
  const expiresAt = new Date(device.expiresAt);

  return now < expiresAt;
}

/**
 * Remove expired trusted devices
 */
export function cleanExpiredTrustedDevices(trustedDevices: TrustedDevice[]): TrustedDevice[] {
  const now = new Date();
  return trustedDevices.filter((d) => new Date(d.expiresAt) > now);
}

/**
 * Enable 2FA for a user
 */
export async function enable2FA(
  userId: string,
  secret: string,
  verificationCode: string
): Promise<{ success: boolean; error?: string; backupCodes?: string[] }> {
  // Verify the code first
  if (!verifyTOTPCode(secret, verificationCode)) {
    return { success: false, error: 'Code de vérification invalide' };
  }

  const supabase = await createClient();

  // Generate backup codes
  const { codes, hashedCodes } = generateBackupCodes();

  // Update or insert 2FA settings
  const { error } = await supabase
    .from('user_2fa')
    .upsert({
      user_id: userId,
      totp_enabled: true,
      totp_secret: secret, // TODO: Encrypt this in production
      totp_verified_at: new Date().toISOString(),
      backup_codes: hashedCodes,
      backup_codes_generated_at: new Date().toISOString(),
    }, {
      onConflict: 'user_id',
    });

  if (error) {
    console.error('Error enabling 2FA:', error);
    return { success: false, error: 'Erreur lors de l\'activation de la 2FA' };
  }

  // Log the event
  await logSecurityEvent(userId, '2fa_enabled', 'success', {
    method: 'totp',
  });

  return { success: true, backupCodes: codes };
}

/**
 * Disable 2FA for a user
 */
export async function disable2FA(userId: string): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { error } = await supabase
    .from('user_2fa')
    .update({
      totp_enabled: false,
      totp_secret: null,
      totp_verified_at: null,
      sms_enabled: false,
      phone_number: null,
      phone_verified: false,
      backup_codes: [],
      trusted_devices: [],
    })
    .eq('user_id', userId);

  if (error) {
    console.error('Error disabling 2FA:', error);
    return { success: false, error: 'Erreur lors de la désactivation de la 2FA' };
  }

  // Log the event
  await logSecurityEvent(userId, '2fa_disabled', 'success');

  return { success: true };
}

/**
 * Verify 2FA code (TOTP or backup code)
 */
export async function verify2FA(
  userId: string,
  code: string,
  deviceInfo?: { name: string; browser: string; os: string },
  trustDevice: boolean = false
): Promise<VerificationResult> {
  const supabase = await createClient();

  // Get user's 2FA settings
  const { data: settings, error } = await supabase
    .from('user_2fa')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error || !settings) {
    return { success: false, error: '2FA non configuré' };
  }

  // Try TOTP verification first
  if (settings.totp_enabled && settings.totp_secret) {
    if (verifyTOTPCode(settings.totp_secret, code)) {
      // Log successful verification
      await logSecurityEvent(userId, '2fa_verified', 'success', { method: 'totp' });

      // Handle trusted device
      if (trustDevice && deviceInfo) {
        const newDevice = createTrustedDevice(deviceInfo);
        const trustedDevices = cleanExpiredTrustedDevices(settings.trusted_devices || []);
        trustedDevices.push(newDevice);

        await supabase
          .from('user_2fa')
          .update({ trusted_devices: trustedDevices })
          .eq('user_id', userId);

        await logSecurityEvent(userId, 'device_trusted', 'success', {
          deviceId: newDevice.id,
          deviceName: newDevice.name,
        });
      }

      return { success: true };
    }
  }

  // Try backup code verification
  if (settings.backup_codes && settings.backup_codes.length > 0) {
    const { valid, updatedCodes } = verifyBackupCode(code, settings.backup_codes);

    if (valid) {
      // Update backup codes
      await supabase
        .from('user_2fa')
        .update({
          backup_codes: updatedCodes,
          backup_codes_used_count: (settings.backup_codes_used_count || 0) + 1,
        })
        .eq('user_id', userId);

      // Log backup code usage
      await logSecurityEvent(userId, '2fa_backup_used', 'success', {
        remainingCodes: countRemainingBackupCodes(updatedCodes),
      });

      return { success: true };
    }
  }

  // Verification failed
  await logSecurityEvent(userId, '2fa_failed', 'failed', { attemptedCode: code.substring(0, 2) + '****' });

  return { success: false, error: 'Code invalide' };
}

/**
 * Get 2FA status for a user
 */
export async function get2FAStatus(userId: string): Promise<TwoFactorStatus | null> {
  const supabase = await createClient();

  const { data: settings, error } = await supabase
    .from('user_2fa')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error || !settings) {
    return {
      totpEnabled: false,
      smsEnabled: false,
      phoneNumber: null,
      backupCodesCount: 0,
      trustedDevicesCount: 0,
      lastVerified: null,
    };
  }

  const trustedDevices = cleanExpiredTrustedDevices(settings.trusted_devices || []);

  return {
    totpEnabled: settings.totp_enabled,
    smsEnabled: settings.sms_enabled,
    phoneNumber: settings.phone_number ? maskPhoneNumber(settings.phone_number) : null,
    backupCodesCount: countRemainingBackupCodes(settings.backup_codes || []),
    trustedDevicesCount: trustedDevices.length,
    lastVerified: settings.totp_verified_at,
  };
}

/**
 * Regenerate backup codes
 */
export async function regenerateBackupCodes(userId: string): Promise<{ success: boolean; codes?: string[]; error?: string }> {
  const supabase = await createClient();

  const { codes, hashedCodes } = generateBackupCodes();

  const { error } = await supabase
    .from('user_2fa')
    .update({
      backup_codes: hashedCodes,
      backup_codes_generated_at: new Date().toISOString(),
      backup_codes_used_count: 0,
    })
    .eq('user_id', userId);

  if (error) {
    console.error('Error regenerating backup codes:', error);
    return { success: false, error: 'Erreur lors de la régénération des codes' };
  }

  await logSecurityEvent(userId, '2fa_enabled', 'success', { action: 'backup_codes_regenerated' });

  return { success: true, codes };
}

/**
 * Check if user has 2FA enabled
 */
export async function has2FAEnabled(userId: string): Promise<boolean> {
  const supabase = await createClient();

  const { data: settings } = await supabase
    .from('user_2fa')
    .select('totp_enabled, sms_enabled')
    .eq('user_id', userId)
    .single();

  return settings?.totp_enabled || settings?.sms_enabled || false;
}

/**
 * SMS verification (using Twilio)
 */
export async function sendSMSVerificationCode(
  userId: string,
  phoneNumber: string
): Promise<{ success: boolean; error?: string }> {
  // Generate a 6-digit code
  const code = Math.floor(100000 + Math.random() * 900000).toString();

  // Store the code temporarily (expires in 10 minutes)
  const supabase = await createClient();

  // In production, you would send this via Twilio
  // For now, we'll just store it
  const { error } = await supabase
    .from('user_2fa')
    .upsert({
      user_id: userId,
      phone_number: phoneNumber,
      phone_verified: false,
    }, {
      onConflict: 'user_id',
    });

  if (error) {
    return { success: false, error: 'Erreur lors de l\'envoi du SMS' };
  }

  // TODO: Implement Twilio SMS sending
  // await sendTwilioSMS(phoneNumber, `Votre code de verification Moqup: ${code}`);

  console.log(`SMS code for ${phoneNumber}: ${code}`); // For development only

  return { success: true };
}

/**
 * Mask phone number for display
 */
function maskPhoneNumber(phone: string): string {
  if (phone.length < 4) return '****';
  return '*'.repeat(phone.length - 4) + phone.slice(-4);
}

/**
 * Log security events
 */
export async function logSecurityEvent(
  userId: string | null,
  eventType: string,
  status: 'success' | 'failed' | 'blocked',
  metadata: Record<string, unknown> = {},
  requestInfo?: { ip?: string; userAgent?: string; city?: string; country?: string }
): Promise<void> {
  const supabase = await createClient();

  await supabase.from('security_audit_log').insert({
    user_id: userId,
    event_type: eventType,
    event_status: status,
    metadata,
    ip_address: requestInfo?.ip,
    user_agent: requestInfo?.userAgent,
    city: requestInfo?.city,
    country: requestInfo?.country,
  });
}

/**
 * Get security audit log for a user
 */
export async function getSecurityAuditLog(
  userId: string,
  limit: number = 50,
  offset: number = 0
): Promise<{ events: unknown[]; total: number }> {
  const supabase = await createClient();

  const { data: events, error, count } = await supabase
    .from('security_audit_log')
    .select('*', { count: 'exact' })
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    console.error('Error fetching audit log:', error);
    return { events: [], total: 0 };
  }

  return { events: events || [], total: count || 0 };
}

/**
 * Export audit log to CSV
 */
export async function exportAuditLogCSV(userId: string): Promise<string> {
  const supabase = await createClient();

  const { data: events } = await supabase
    .from('security_audit_log')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (!events || events.length === 0) {
    return 'Date,Event,Status,IP Address,Location\n';
  }

  const headers = ['Date', 'Event', 'Status', 'IP Address', 'Location'];
  const rows = events.map((event) => [
    new Date(event.created_at).toISOString(),
    event.event_type,
    event.event_status,
    event.ip_address || '',
    [event.city, event.country].filter(Boolean).join(', '),
  ]);

  const csv = [
    headers.join(','),
    ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
  ].join('\n');

  return csv;
}
