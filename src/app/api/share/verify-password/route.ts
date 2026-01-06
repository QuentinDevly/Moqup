import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";

export async function POST(request: NextRequest) {
  try {
    const { token, password } = await request.json();

    if (!token || !password) {
      return NextResponse.json(
        { success: false, error: "Token et mot de passe requis" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Get project by share token
    const { data: project, error } = await supabase
      .from("projects")
      .select("id, share_password")
      .eq("share_token", token)
      .single();

    if (error || !project) {
      return NextResponse.json(
        { success: false, error: "Projet non trouve" },
        { status: 404 }
      );
    }

    // Check password
    if (project.share_password !== password) {
      return NextResponse.json(
        { success: false, error: "Mot de passe incorrect" },
        { status: 401 }
      );
    }

    // Set authentication cookie
    const cookieStore = await cookies();
    cookieStore.set(`share_auth_${token}`, password, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Password verification error:", error);
    return NextResponse.json(
      { success: false, error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
