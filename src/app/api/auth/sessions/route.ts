import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getUserSessions, revokeSession, revokeAllSessions } from '@/lib/sso';

/**
 * GET /api/auth/sessions
 * Get all active sessions for the authenticated user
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

    // Get all sessions
    const { sessions } = await getUserSessions(user.id);

    return NextResponse.json({
      sessions,
      count: sessions.length,
    });
  } catch (error) {
    console.error('Get sessions error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/auth/sessions
 * Revoke a specific session or all sessions
 */
export async function DELETE(request: NextRequest) {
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
    const { sessionId, revokeAll = false, keepCurrent = true } = body;

    if (revokeAll) {
      // Revoke all sessions
      const currentSessionId = keepCurrent ? request.headers.get('x-session-id') || undefined : undefined;
      const result = await revokeAllSessions(user.id, currentSessionId);

      if (!result.success) {
        return NextResponse.json(
          { error: result.error || 'Erreur lors de la déconnexion' },
          { status: 400 }
        );
      }

      // Also sign out from Supabase if not keeping current
      if (!keepCurrent) {
        await supabase.auth.signOut({ scope: 'global' });
      }

      return NextResponse.json({
        success: true,
        message: keepCurrent ? 'Autres sessions déconnectées' : 'Toutes les sessions déconnectées',
      });
    } else if (sessionId) {
      // Revoke specific session
      const result = await revokeSession(user.id, sessionId);

      if (!result.success) {
        return NextResponse.json(
          { error: result.error || 'Erreur lors de la déconnexion' },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        message: 'Session déconnectée',
      });
    } else {
      return NextResponse.json(
        { error: 'sessionId ou revokeAll requis' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('Revoke session error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
