import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSecurityAuditLog, exportAuditLogCSV } from '@/lib/2fa';

/**
 * GET /api/auth/audit-log
 * Get security audit log for the authenticated user
 */
export async function GET(request: NextRequest) {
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

    // Parse query params
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);
    const exportFormat = searchParams.get('export');

    // Export to CSV
    if (exportFormat === 'csv') {
      const csv = await exportAuditLogCSV(user.id);

      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="security-audit-log-${new Date().toISOString().split('T')[0]}.csv"`,
        },
      });
    }

    // Get audit log
    const { events, total } = await getSecurityAuditLog(user.id, limit, offset);

    // Format events for frontend
    const formattedEvents = (events as Record<string, unknown>[]).map((event) => ({
      id: event.id,
      type: event.event_type,
      status: event.event_status,
      description: getEventDescription(event.event_type as string, event.event_status as string),
      metadata: event.metadata,
      ipAddress: event.ip_address,
      location: [event.city, event.country].filter(Boolean).join(', ') || null,
      userAgent: event.user_agent,
      createdAt: event.created_at,
    }));

    return NextResponse.json({
      events: formattedEvents,
      total,
      limit,
      offset,
      hasMore: offset + limit < total,
    });
  } catch (error) {
    console.error('Get audit log error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

/**
 * Get human-readable description for audit event
 */
function getEventDescription(eventType: string, status: string): string {
  const descriptions: Record<string, string> = {
    login_success: 'Connexion réussie',
    login_failed: 'Tentative de connexion échouée',
    logout: 'Déconnexion',
    password_change: 'Mot de passe modifié',
    password_reset_request: 'Demande de réinitialisation du mot de passe',
    password_reset_complete: 'Mot de passe réinitialisé',
    email_change: 'Adresse email modifiée',
    '2fa_enabled': 'Authentification à deux facteurs activée',
    '2fa_disabled': 'Authentification à deux facteurs désactivée',
    '2fa_verified': 'Vérification 2FA réussie',
    '2fa_failed': 'Vérification 2FA échouée',
    '2fa_backup_used': 'Code de secours utilisé',
    sso_login: 'Connexion via SSO',
    sso_link: 'Compte SSO lié',
    sso_unlink: 'Compte SSO délié',
    session_created: 'Nouvelle session créée',
    session_revoked: 'Session révoquée',
    all_sessions_revoked: 'Toutes les sessions révoquées',
    device_trusted: 'Appareil marqué comme fiable',
    device_untrusted: 'Appareil retiré des appareils fiables',
    api_key_created: 'Clé API créée',
    api_key_revoked: 'Clé API révoquée',
    account_locked: 'Compte verrouillé',
    account_unlocked: 'Compte déverrouillé',
    suspicious_activity: 'Activité suspecte détectée',
  };

  let description = descriptions[eventType] || eventType;

  if (status === 'failed') {
    description += ' (échoué)';
  } else if (status === 'blocked') {
    description += ' (bloqué)';
  }

  return description;
}
