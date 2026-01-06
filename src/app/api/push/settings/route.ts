import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Non autorise' },
        { status: 401 }
      );
    }

    // Get settings data
    const settings = await request.json();

    // Update user notification settings
    const { error: updateError } = await supabase
      .from('user_settings')
      .upsert({
        user_id: user.id,
        notification_enabled: settings.enabled,
        notification_annotations: settings.newAnnotations,
        notification_replies: settings.replies,
        notification_file_uploads: settings.fileUploads,
        notification_project_updates: settings.projectUpdates,
        notification_mentions: settings.mentions,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id',
      });

    if (updateError) {
      console.error('[Push] Error updating settings:', updateError);
      return NextResponse.json(
        { error: 'Erreur lors de la mise a jour' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Push] Settings error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const supabase = await createClient();

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Non autorise' },
        { status: 401 }
      );
    }

    // Get user notification settings
    const { data: settings, error: fetchError } = await supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') {
      console.error('[Push] Error fetching settings:', fetchError);
      return NextResponse.json(
        { error: 'Erreur lors de la recuperation' },
        { status: 500 }
      );
    }

    // Return default settings if none found
    if (!settings) {
      return NextResponse.json({
        enabled: false,
        newAnnotations: true,
        replies: true,
        fileUploads: true,
        projectUpdates: true,
        mentions: true,
      });
    }

    return NextResponse.json({
      enabled: settings.notification_enabled,
      newAnnotations: settings.notification_annotations,
      replies: settings.notification_replies,
      fileUploads: settings.notification_file_uploads,
      projectUpdates: settings.notification_project_updates,
      mentions: settings.notification_mentions,
    });
  } catch (error) {
    console.error('[Push] Get settings error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
