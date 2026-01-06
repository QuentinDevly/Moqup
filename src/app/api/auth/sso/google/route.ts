import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { unlinkSocialProvider } from '@/lib/sso';

/**
 * DELETE /api/auth/sso/google
 * Unlink Google account from user
 */
export async function DELETE() {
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

    // Check if user has a password set (to ensure they can still login)
    const { data: identities } = await supabase.auth.getUserIdentities();
    const hasPasswordAuth = identities?.identities?.some(i => i.provider === 'email');
    const otherProviders = identities?.identities?.filter(i => i.provider !== 'google' && i.provider !== 'email');

    if (!hasPasswordAuth && (!otherProviders || otherProviders.length === 0)) {
      return NextResponse.json(
        { error: 'Impossible de délier Google. Vous devez avoir au moins une méthode de connexion.' },
        { status: 400 }
      );
    }

    // Unlink from our database
    const result = await unlinkSocialProvider(user.id, 'google');

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Erreur lors de la déconnexion' },
        { status: 400 }
      );
    }

    // Note: Supabase doesn't support unlinking identities via API
    // The unlinkIdentity method was introduced in later versions

    return NextResponse.json({
      success: true,
      message: 'Compte Google délié',
    });
  } catch (error) {
    console.error('Unlink Google error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/auth/sso/google
 * Initiate Google OAuth link (handled client-side via Supabase SDK)
 * This endpoint is for server-side operations if needed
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

    // Parse request body for redirect URL
    const body = await request.json().catch(() => ({}));
    const redirectTo = body.redirectTo || '/settings/security';

    // Return the OAuth URL configuration
    // The actual OAuth flow is handled by Supabase client SDK
    return NextResponse.json({
      provider: 'google',
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?redirect=${encodeURIComponent(redirectTo)}&action=link`,
    });
  } catch (error) {
    console.error('Google SSO init error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
