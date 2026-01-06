import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getLinkedProviders } from '@/lib/sso';

/**
 * GET /api/auth/sso/providers
 * Get linked SSO providers for the authenticated user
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

    // Get linked providers
    const { providers } = await getLinkedProviders(user.id);

    // Also check Supabase auth identities
    const { data: identities } = await supabase.auth.getUserIdentities();

    // Merge both sources
    const allProviders = [...providers];

    // Add providers from Supabase identities that aren't in our table
    if (identities?.identities) {
      for (const identity of identities.identities) {
        const providerName = identity.provider === 'azure' ? 'microsoft' : identity.provider;
        if (providerName !== 'email' && !allProviders.find(p => p.provider === providerName)) {
          allProviders.push({
            provider: providerName,
            email: identity.identity_data?.email || '',
            linkedAt: identity.created_at || new Date().toISOString(),
            lastUsedAt: identity.last_sign_in_at || null,
          });
        }
      }
    }

    return NextResponse.json({
      providers: allProviders,
      available: [
        { id: 'google', name: 'Google', linked: allProviders.some(p => p.provider === 'google') },
        { id: 'microsoft', name: 'Microsoft', linked: allProviders.some(p => p.provider === 'microsoft' || p.provider === 'azure') },
      ],
    });
  } catch (error) {
    console.error('Get SSO providers error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
