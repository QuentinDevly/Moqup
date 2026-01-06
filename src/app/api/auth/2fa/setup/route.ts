import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { generateTOTPSecret } from '@/lib/2fa';

/**
 * POST /api/auth/2fa/setup
 * Generate TOTP setup data (secret, QR code URL)
 */
export async function POST(request: NextRequest) {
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

    // Generate TOTP setup data
    const setupData = generateTOTPSecret(user.email || user.id);

    // Store the pending secret temporarily (not verified yet)
    const { error: upsertError } = await supabase
      .from('user_2fa')
      .upsert({
        user_id: user.id,
        totp_secret: setupData.secret,
        totp_enabled: false, // Not enabled until verified
      }, {
        onConflict: 'user_id',
      });

    if (upsertError) {
      console.error('Error storing TOTP secret:', upsertError);
      return NextResponse.json(
        { error: 'Erreur lors de la configuration' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      qrCodeUrl: setupData.qrCodeUrl,
      manualEntryKey: setupData.manualEntryKey,
    });
  } catch (error) {
    console.error('2FA setup error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
