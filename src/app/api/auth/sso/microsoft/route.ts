import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { unlinkSocialProvider } from '@/lib/sso';

/**
 * DELETE /api/auth/sso/microsoft
 * Unlink Microsoft account from user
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
    const otherProviders = identities?.identities?.filter(i => i.provider !== 'azure' && i.provider !== 'email');

    if (!hasPasswordAuth && (!otherProviders || otherProviders.length === 0)) {
      return NextResponse.json(
        { error: 'Impossible de délier Microsoft. Vous devez avoir au moins une méthode de connexion.' },
        { status: 400 }
      );
    }

    // Unlink from our database
    const result = await unlinkSocialProvider(user.id, 'microsoft');

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Erreur lors de la déconnexion' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Compte Microsoft délié',
    });
  } catch (error) {
    console.error('Unlink Microsoft error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/auth/sso/microsoft
 * Initiate Microsoft OAuth link (handled client-side via Supabase SDK)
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
      provider: 'azure',
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?redirect=${encodeURIComponent(redirectTo)}&action=link`,
    });
  } catch (error) {
    console.error('Microsoft SSO init error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
