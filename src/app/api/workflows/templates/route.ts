import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/workflows/templates - Get all public workflow templates
 */
export async function GET() {
  try {
    const supabase = await createClient();

    const { data: templates, error } = await supabase
      .from("workflow_templates")
      .select("*")
      .eq("is_public", true)
      .order("category", { ascending: true });

    if (error) {
      console.error("Error fetching templates:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(templates);
  } catch (error) {
    console.error("Error in GET /api/workflows/templates:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
