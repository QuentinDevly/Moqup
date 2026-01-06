import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { get2FAStatus } from '@/lib/2fa';

/**
 * GET /api/auth/2fa/status
 * Get 2FA status for the authenticated user
 */
export async function GET() {
  try {
    const supabase = await createClient();

    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 401 }
      );
    }

    // Get 2FA status
    const status = await get2FAStatus(user.id);

    return NextResponse.json({
      enabled: status?.totpEnabled || status?.smsEnabled || false,
      totp: {
        enabled: status?.totpEnabled || false,
      },
      sms: {
        enabled: status?.smsEnabled || false,
        phoneNumber: status?.phoneNumber,
      },
      backupCodes: {
        count: status?.backupCodesCount || 0,
      },
      trustedDevices: {
        count: status?.trustedDevicesCount || 0,
      },
      lastVerified: status?.lastVerified,
    });
  } catch (error) {
    console.error('Get 2FA status error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
