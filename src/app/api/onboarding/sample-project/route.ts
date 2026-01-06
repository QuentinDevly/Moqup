import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

// POST - Create a sample project with demo data
export async function POST() {
  try {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    // Get user's workspace
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (!workspace) {
      return NextResponse.json({ error: "Workspace non trouve" }, { status: 404 });
    }

    // Check if sample project already exists
    const { data: existingProject } = await supabase
      .from("projects")
      .select("id")
      .eq("workspace_id", workspace.id)
      .eq("name", "Projet Demo")
      .single();

    if (existingProject) {
      return NextResponse.json({ projectId: existingProject.id });
    }

    // Create sample client
    const { data: client } = await supabase
      .from("clients")
      .insert({
        workspace_id: workspace.id,
        name: "Client Demo",
        email: "client.demo@example.com",
      })
      .select()
      .single();

    // Create sample project
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .insert({
        workspace_id: workspace.id,
        name: "Projet Demo",
        client_id: client?.id || null,
        client_name: "Client Demo",
        client_email: "client.demo@example.com",
        status: "active",
      })
      .select()
      .single();

    if (projectError || !project) {
      throw projectError || new Error("Failed to create project");
    }

    // Create sample files with placeholder URLs
    // In a real app, these would be actual uploaded files
    const sampleFiles = [
      {
        project_id: project.id,
        title: "Homepage - Design v1",
        type: "image" as const,
        url: "https://placehold.co/1920x1080/1a1a2e/ff6600?text=Homepage+Design",
        thumbnail_url: "https://placehold.co/400x300/1a1a2e/ff6600?text=Homepage",
        status: "review" as const,
      },
      {
        project_id: project.id,
        title: "Logo variations",
        type: "image" as const,
        url: "https://placehold.co/800x600/1a1a2e/ff6600?text=Logo+Variations",
        thumbnail_url: "https://placehold.co/400x300/1a1a2e/ff6600?text=Logo",
        status: "draft" as const,
      },
    ];

    const { data: files } = await supabase
      .from("files")
      .insert(sampleFiles)
      .select();

    // Create sample annotations on the first file
    if (files && files.length > 0) {
      const sampleAnnotations = [
        {
          file_id: files[0].id,
          user_id: user.id,
          author_name: "Client Demo",
          x_percent: 25,
          y_percent: 30,
          comment: "J'adore cette partie! Peut-on garder ce style pour le reste?",
          resolved: false,
        },
        {
          file_id: files[0].id,
          user_id: user.id,
          author_name: "Client Demo",
          x_percent: 70,
          y_percent: 55,
          comment: "Le bouton ici devrait etre plus visible, peut-etre en orange?",
          resolved: true,
        },
      ];

      await supabase.from("annotations").insert(sampleAnnotations);
    }

    // Mark onboarding steps as partially complete
    await supabase
      .from("user_onboarding")
      .update({
        steps_completed: ["create_project", "add_client"],
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    // Create activity entries
    const activities = [
      {
        workspace_id: workspace.id,
        project_id: project.id,
        type: "project_created" as const,
        actor_name: user.user_metadata?.full_name || user.email || "Vous",
        actor_email: user.email,
        metadata: { projectName: project.name },
      },
      {
        workspace_id: workspace.id,
        project_id: project.id,
        type: "file_uploaded" as const,
        actor_name: user.user_metadata?.full_name || user.email || "Vous",
        actor_email: user.email,
        metadata: { fileName: "Homepage - Design v1" },
      },
    ];

    await supabase.from("activities").insert(activities);

    return NextResponse.json({ projectId: project.id });
  } catch (error: any) {
    console.error("Sample project creation error:", error);
    return NextResponse.json(
      { error: error.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}
