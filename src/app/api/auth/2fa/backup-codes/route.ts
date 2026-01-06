import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { regenerateBackupCodes, verifyTOTPCode } from '@/lib/2fa';

/**
 * GET /api/auth/2fa/backup-codes
 * Get remaining backup codes count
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

    // Get backup codes count
    const { data: settings, error: fetchError } = await supabase
      .from('user_2fa')
      .select('backup_codes, backup_codes_generated_at, backup_codes_used_count')
      .eq('user_id', user.id)
      .single();

    if (fetchError) {
      return NextResponse.json({
        remainingCount: 0,
        totalCount: 0,
        generatedAt: null,
      });
    }

    const backupCodes = settings?.backup_codes || [];
    const remainingCount = backupCodes.filter((bc: { used: boolean }) => !bc.used).length;

    return NextResponse.json({
      remainingCount,
      totalCount: backupCodes.length,
      usedCount: settings?.backup_codes_used_count || 0,
      generatedAt: settings?.backup_codes_generated_at,
    });
  } catch (error) {
    console.error('Get backup codes error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/auth/2fa/backup-codes
 * Regenerate backup codes (requires 2FA verification)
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
        { error: 'Code 2FA requis pour régénérer les codes de secours' },
        { status: 400 }
      );
    }

    // Get current 2FA settings
    const { data: settings, error: fetchError } = await supabase
      .from('user_2fa')
      .select('totp_secret, totp_enabled')
      .eq('user_id', user.id)
      .single();

    if (fetchError || !settings?.totp_enabled || !settings?.totp_secret) {
      return NextResponse.json(
        { error: '2FA n\'est pas activé' },
        { status: 400 }
      );
    }

    // Verify TOTP code
    if (!verifyTOTPCode(settings.totp_secret, code)) {
      return NextResponse.json(
        { error: 'Code invalide' },
        { status: 400 }
      );
    }

    // Regenerate backup codes
    const result = await regenerateBackupCodes(user.id);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Erreur lors de la régénération' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      backupCodes: result.codes,
      message: 'Nouveaux codes de secours générés',
    });
  } catch (error) {
    console.error('Regenerate backup codes error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
