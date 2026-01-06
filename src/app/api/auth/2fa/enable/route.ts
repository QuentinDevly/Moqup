import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { enable2FA, verifyTOTPCode } from '@/lib/2fa';

/**
 * POST /api/auth/2fa/enable
 * Verify TOTP code and enable 2FA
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

    // Parse request body
    const body = await request.json();
    const { code } = body;

    if (!code || typeof code !== 'string') {
      return NextResponse.json(
        { error: 'Code de vérification requis' },
        { status: 400 }
      );
    }

    // Get pending TOTP secret
    const { data: settings, error: fetchError } = await supabase
      .from('user_2fa')
      .select('totp_secret, totp_enabled')
      .eq('user_id', user.id)
      .single();

    if (fetchError || !settings?.totp_secret) {
      return NextResponse.json(
        { error: 'Configuration 2FA non trouvée. Veuillez recommencer.' },
        { status: 400 }
      );
    }

    // Check if already enabled
    if (settings.totp_enabled) {
      return NextResponse.json(
        { error: '2FA est déjà activé' },
        { status: 400 }
      );
    }

    // Verify the code
    if (!verifyTOTPCode(settings.totp_secret, code)) {
      return NextResponse.json(
        { error: 'Code invalide. Veuillez réessayer.' },
        { status: 400 }
      );
    }

    // Enable 2FA
    const result = await enable2FA(user.id, settings.totp_secret, code);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Erreur lors de l\'activation' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      backupCodes: result.backupCodes,
      message: '2FA activé avec succès',
    });
  } catch (error) {
    console.error('2FA enable error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
