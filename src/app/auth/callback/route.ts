import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  // Support both 'next' and 'redirect' parameters
  const next = searchParams.get("next") ?? searchParams.get("redirect") ?? "/dashboard";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      // Ensure redirect is safe (starts with /)
      const safeRedirect = next.startsWith("/") ? next : "/dashboard";
      return NextResponse.redirect(`${origin}${safeRedirect}`);
    }
  }

  // Auth error, redirect to login
  return NextResponse.redirect(`${origin}/login?error=auth`);
}
