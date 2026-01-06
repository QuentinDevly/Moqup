import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get user's workspace
  let workspaceId: string | null = null;

  // Check if user owns a workspace
  const { data: ownWorkspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (ownWorkspace) {
    workspaceId = ownWorkspace.id;
  } else {
    // Check if user is a team member
    const { data: membership } = await supabase
      .from("team_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (membership) {
      workspaceId = membership.workspace_id;
    }
  }

  if (!workspaceId) {
    return NextResponse.json({ items: [] });
  }

  const searchParams = request.nextUrl.searchParams;
  const type = searchParams.get("type");
  const query = searchParams.get("q") || "";

  try {
    switch (type) {
      case "projects": {
        let projectsQuery = supabase
          .from("projects")
          .select("id, name, client_name, status")
          .eq("workspace_id", workspaceId)
          .order("updated_at", { ascending: false })
          .limit(20);

        if (query) {
          projectsQuery = projectsQuery.ilike("name", `%${query}%`);
        }

        const { data: projects, error } = await projectsQuery;

        if (error) throw error;

        return NextResponse.json({
          items: projects || [],
        });
      }

      case "clients": {
        let clientsQuery = supabase
          .from("clients")
          .select("id, name, email, company")
          .eq("workspace_id", workspaceId)
          .order("updated_at", { ascending: false })
          .limit(20);

        if (query) {
          clientsQuery = clientsQuery.or(`name.ilike.%${query}%,company.ilike.%${query}%`);
        }

        const { data: clients, error } = await clientsQuery;

        if (error) throw error;

        return NextResponse.json({
          items: clients || [],
        });
      }

      case "files": {
        // First get all project IDs for this workspace
        const { data: projectIds } = await supabase
          .from("projects")
          .select("id")
          .eq("workspace_id", workspaceId);

        if (!projectIds || projectIds.length === 0) {
          return NextResponse.json({ items: [] });
        }

        const ids = projectIds.map((p) => p.id);

        let filesQuery = supabase
          .from("files")
          .select(`
            id,
            name,
            type,
            project_id,
            project:projects(name)
          `)
          .in("project_id", ids)
          .order("updated_at", { ascending: false })
          .limit(20);

        if (query) {
          filesQuery = filesQuery.ilike("name", `%${query}%`);
        }

        const { data: files, error } = await filesQuery;

        if (error) throw error;

        // Transform to include project name
        const transformedFiles = (files || []).map((f) => {
          const project = f.project as { name: string }[] | { name: string } | null;
          let projectName = "";
          if (project) {
            if (Array.isArray(project)) {
              projectName = project[0]?.name || "";
            } else {
              projectName = project.name || "";
            }
          }
          return {
            id: f.id,
            name: f.name,
            type: f.type,
            project_id: f.project_id,
            project_name: projectName,
          };
        });

        return NextResponse.json({
          items: transformedFiles,
        });
      }

      default:
        return NextResponse.json(
          { error: "Invalid type. Use: projects, clients, or files" },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json(
      { error: "Failed to search" },
      { status: 500 }
    );
  }
}
