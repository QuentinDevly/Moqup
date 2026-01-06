import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { disable2FA, verifyTOTPCode } from '@/lib/2fa';

/**
 * POST /api/auth/2fa/disable
 * Disable 2FA for the authenticated user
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
    const { code, password } = body;

    // Require either a valid 2FA code or password
    if (!code && !password) {
      return NextResponse.json(
        { error: 'Code 2FA ou mot de passe requis' },
        { status: 400 }
      );
    }

    // Get current 2FA settings
    const { data: settings, error: fetchError } = await supabase
      .from('user_2fa')
      .select('totp_secret, totp_enabled')
      .eq('user_id', user.id)
      .single();

    if (fetchError || !settings?.totp_enabled) {
      return NextResponse.json(
        { error: '2FA n\'est pas activé' },
        { status: 400 }
      );
    }

    // Verify using TOTP code
    if (code) {
      if (!verifyTOTPCode(settings.totp_secret, code)) {
        return NextResponse.json(
          { error: 'Code invalide' },
          { status: 400 }
        );
      }
    }
    // Or verify using password
    else if (password) {
      // Re-authenticate with password
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email!,
        password,
      });

      if (signInError) {
        return NextResponse.json(
          { error: 'Mot de passe incorrect' },
          { status: 400 }
        );
      }
    }

    // Disable 2FA
    const result = await disable2FA(user.id);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Erreur lors de la désactivation' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: '2FA désactivé avec succès',
    });
  } catch (error) {
    console.error('2FA disable error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
