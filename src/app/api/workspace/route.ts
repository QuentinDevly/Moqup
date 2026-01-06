import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Non authentifie" }, { status: 401 });
    }

    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id, name, plan")
      .eq("user_id", user.id)
      .single();

    if (!workspace) {
      return NextResponse.json(
        { error: "Workspace non trouve" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      workspaceId: workspace.id,
      name: workspace.name,
      plan: workspace.plan,
    });
  } catch (error) {
    console.error("Workspace API error:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
