import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const { domain } = await request.json();
  const supabase = await createClient();

  // Get current user
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Get workspace
  const { data: workspace } = await supabase
    .from('workspaces')
    .select('id, custom_domain')
    .eq('user_id', user.id)
    .single();

  if (!workspace || workspace.custom_domain !== domain) {
    return NextResponse.json({ error: 'Domain not found' }, { status: 404 });
  }

  // Verify DNS - check if CNAME points to cname.moqup.io
  try {
    const dns = await fetch(`https://dns.google/resolve?name=${domain}&type=CNAME`);
    const dnsData = await dns.json();

    const hasCNAME = dnsData.Answer?.some((record: any) =>
      record.data?.includes('cname.moqup.io') || record.data?.includes('cname.vercel-dns.com')
    );

    if (hasCNAME) {
      // Update workspace as verified
      await supabase
        .from('workspaces')
        .update({ domain_verified: true })
        .eq('id', workspace.id);

      return NextResponse.json({ verified: true });
    }

    return NextResponse.json({
      verified: false,
      message: 'CNAME non trouve. Ajoute un enregistrement CNAME pointant vers cname.moqup.io'
    });
  } catch (error) {
    return NextResponse.json({
      verified: false,
      message: 'Erreur lors de la verification DNS'
    }, { status: 500 });
  }
}
