import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { verify2FA, logSecurityEvent } from '@/lib/2fa';
import { parseUserAgent, generateDeviceName } from '@/lib/sso';

/**
 * POST /api/auth/2fa/verify
 * Verify 2FA code during login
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
    const { code, trustDevice = false } = body;

    if (!code || typeof code !== 'string') {
      return NextResponse.json(
        { error: 'Code de vérification requis' },
        { status: 400 }
      );
    }

    // Get device info from headers
    const userAgent = request.headers.get('user-agent') || '';
    const parsed = parseUserAgent(userAgent);
    const deviceInfo = {
      name: generateDeviceName(parsed.browser, parsed.os),
      browser: parsed.browser,
      os: parsed.os,
    };

    // Get request info for logging
    const forwarded = request.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0].trim() : '127.0.0.1';

    // Verify 2FA code
    const result = await verify2FA(user.id, code, deviceInfo, trustDevice);

    if (!result.success) {
      // Log failed attempt
      await logSecurityEvent(
        user.id,
        '2fa_failed',
        'failed',
        { attemptedCode: code.substring(0, 2) + '****' },
        { ip, userAgent }
      );

      return NextResponse.json(
        { error: result.error || 'Code invalide' },
        { status: 400 }
      );
    }

    // Log successful verification
    await logSecurityEvent(
      user.id,
      '2fa_verified',
      'success',
      { method: code.includes('-') ? 'backup_code' : 'totp', trusted: trustDevice },
      { ip, userAgent }
    );

    return NextResponse.json({
      success: true,
      message: 'Vérification réussie',
    });
  } catch (error) {
    console.error('2FA verify error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
