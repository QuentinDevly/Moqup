import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// Types for search results
interface ProjectResult {
  id: string;
  type: "project";
  title: string;
  subtitle?: string;
  url: string;
  createdAt: string;
  status: string;
  clientName?: string;
}

interface ClientResult {
  id: string;
  type: "client";
  title: string;
  subtitle?: string;
  url: string;
  createdAt: string;
  email?: string;
}

interface FileResult {
  id: string;
  type: "file";
  title: string;
  subtitle?: string;
  url: string;
  createdAt: string;
  status: string;
  projectId: string;
  projectName: string;
  fileType: "image" | "video" | "pdf";
}

interface AnnotationResult {
  id: string;
  type: "annotation";
  title: string;
  subtitle?: string;
  url: string;
  createdAt: string;
  projectId: string;
  projectName: string;
  fileId: string;
  fileName: string;
  comment: string;
  resolved: boolean;
}

interface MemberResult {
  id: string;
  type: "member";
  title: string;
  subtitle?: string;
  url: string;
  createdAt: string;
  email: string;
  role: string;
}

// Parse search query for advanced operators
function parseSearchQuery(query: string): {
  terms: string[];
  exactPhrases: string[];
  exclusions: string[];
} {
  const exactPhrases: string[] = [];
  const exclusions: string[] = [];

  // Extract exact phrases (quoted strings)
  let processedQuery = query.replace(/"([^"]+)"/g, (_, phrase) => {
    exactPhrases.push(phrase.trim());
    return "";
  });

  // Extract exclusions (-word)
  processedQuery = processedQuery.replace(/-(\S+)/g, (_, word) => {
    exclusions.push(word.trim().toLowerCase());
    return "";
  });

  // Remaining terms
  const terms = processedQuery
    .split(/\s+/)
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length > 0);

  return { terms, exactPhrases, exclusions };
}

// Check if text matches exclusions
function matchesExclusions(text: string, exclusions: string[]): boolean {
  const lowerText = text.toLowerCase();
  return exclusions.some((exclusion) => lowerText.includes(exclusion));
}

// Build PostgreSQL full-text search query
function buildSearchPattern(query: string): string {
  const { terms, exactPhrases } = parseSearchQuery(query);

  // Combine terms and exact phrases for ilike pattern
  const allTerms = [...terms, ...exactPhrases];
  return allTerms.length > 0 ? allTerms[0] : query;
}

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
    return NextResponse.json({
      projects: [],
      clients: [],
      files: [],
      annotations: [],
      members: [],
      totalCount: 0,
    });
  }

  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get("q") || "";
  const limit = parseInt(searchParams.get("limit") || "5", 10);
  const typesParam = searchParams.get("types");
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");
  const status = searchParams.get("status");

  const types = typesParam ? typesParam.split(",") : ["project", "client", "file", "annotation", "member"];

  if (!query.trim()) {
    return NextResponse.json({
      projects: [],
      clients: [],
      files: [],
      annotations: [],
      members: [],
      totalCount: 0,
    });
  }

  const { terms, exactPhrases, exclusions } = parseSearchQuery(query);
  const searchPattern = `%${buildSearchPattern(query)}%`;

  try {
    const results: {
      projects: ProjectResult[];
      clients: ClientResult[];
      files: FileResult[];
      annotations: AnnotationResult[];
      members: MemberResult[];
    } = {
      projects: [],
      clients: [],
      files: [],
      annotations: [],
      members: [],
    };

    // Parallel search across all types
    const searchPromises: Promise<void>[] = [];

    // Search projects
    if (types.includes("project")) {
      searchPromises.push(
        (async () => {
          let projectsQuery = supabase
            .from("projects")
            .select("id, name, client_name, status, created_at")
            .eq("workspace_id", workspaceId)
            .or(`name.ilike.${searchPattern},client_name.ilike.${searchPattern}`)
            .order("created_at", { ascending: false })
            .limit(limit);

          if (dateFrom) {
            projectsQuery = projectsQuery.gte("created_at", dateFrom);
          }
          if (dateTo) {
            projectsQuery = projectsQuery.lte("created_at", dateTo);
          }
          if (status) {
            projectsQuery = projectsQuery.eq("status", status);
          }

          const { data: projects, error } = await projectsQuery;

          if (error) throw error;

          results.projects = (projects || [])
            .filter((p) => !matchesExclusions(`${p.name} ${p.client_name || ""}`, exclusions))
            .map((p) => ({
              id: p.id,
              type: "project" as const,
              title: p.name,
              subtitle: p.client_name || undefined,
              url: `/projects/${p.id}`,
              createdAt: p.created_at,
              status: p.status,
              clientName: p.client_name || undefined,
            }));
        })()
      );
    }

    // Search clients
    if (types.includes("client")) {
      searchPromises.push(
        (async () => {
          let clientsQuery = supabase
            .from("clients")
            .select("id, name, email, created_at")
            .eq("workspace_id", workspaceId)
            .or(`name.ilike.${searchPattern},email.ilike.${searchPattern}`)
            .order("created_at", { ascending: false })
            .limit(limit);

          if (dateFrom) {
            clientsQuery = clientsQuery.gte("created_at", dateFrom);
          }
          if (dateTo) {
            clientsQuery = clientsQuery.lte("created_at", dateTo);
          }

          const { data: clients, error } = await clientsQuery;

          if (error) throw error;

          results.clients = (clients || [])
            .filter((c) => !matchesExclusions(`${c.name} ${c.email || ""}`, exclusions))
            .map((c) => ({
              id: c.id,
              type: "client" as const,
              title: c.name,
              subtitle: c.email || undefined,
              url: `/clients?selected=${c.id}`,
              createdAt: c.created_at,
              email: c.email || undefined,
            }));
        })()
      );
    }

    // Search files
    if (types.includes("file")) {
      searchPromises.push(
        (async () => {
          // First get all project IDs for this workspace
          const { data: projectIds } = await supabase
            .from("projects")
            .select("id")
            .eq("workspace_id", workspaceId);

          if (!projectIds || projectIds.length === 0) {
            return;
          }

          const ids = projectIds.map((p) => p.id);

          let filesQuery = supabase
            .from("files")
            .select(`
              id,
              title,
              type,
              status,
              project_id,
              created_at,
              projects(id, name)
            `)
            .in("project_id", ids)
            .ilike("title", searchPattern)
            .order("created_at", { ascending: false })
            .limit(limit);

          if (dateFrom) {
            filesQuery = filesQuery.gte("created_at", dateFrom);
          }
          if (dateTo) {
            filesQuery = filesQuery.lte("created_at", dateTo);
          }
          if (status) {
            filesQuery = filesQuery.eq("status", status);
          }

          const { data: files, error } = await filesQuery;

          if (error) throw error;

          results.files = (files || [])
            .filter((f) => !matchesExclusions(f.title, exclusions))
            .map((f) => {
              const project = (Array.isArray(f.projects) ? f.projects[0] : f.projects) as { id: string; name: string } | null;
              return {
                id: f.id,
                type: "file" as const,
                title: f.title,
                subtitle: project?.name || undefined,
                url: `/projects/${f.project_id}?file=${f.id}`,
                createdAt: f.created_at,
                status: f.status,
                projectId: f.project_id,
                projectName: project?.name || "",
                fileType: f.type as "image" | "video" | "pdf",
              };
            });
        })()
      );
    }

    // Search annotations
    if (types.includes("annotation")) {
      searchPromises.push(
        (async () => {
          // Get all project IDs for this workspace
          const { data: projectIds } = await supabase
            .from("projects")
            .select("id")
            .eq("workspace_id", workspaceId);

          if (!projectIds || projectIds.length === 0) {
            return;
          }

          const ids = projectIds.map((p) => p.id);

          // Get file IDs for these projects
          const { data: fileData } = await supabase
            .from("files")
            .select("id, title, project_id")
            .in("project_id", ids);

          if (!fileData || fileData.length === 0) {
            return;
          }

          const fileIds = fileData.map((f) => f.id);
          const fileMap = new Map(fileData.map((f) => [f.id, f]));

          // Get project names
          const { data: projectData } = await supabase
            .from("projects")
            .select("id, name")
            .in("id", ids);

          const projectMap = new Map(projectData?.map((p) => [p.id, p.name]) || []);

          let annotationsQuery = supabase
            .from("annotations")
            .select("id, file_id, comment, author_name, resolved, created_at")
            .in("file_id", fileIds)
            .is("parent_id", null) // Only top-level annotations
            .ilike("comment", searchPattern)
            .order("created_at", { ascending: false })
            .limit(limit);

          if (dateFrom) {
            annotationsQuery = annotationsQuery.gte("created_at", dateFrom);
          }
          if (dateTo) {
            annotationsQuery = annotationsQuery.lte("created_at", dateTo);
          }

          const { data: annotations, error } = await annotationsQuery;

          if (error) throw error;

          results.annotations = (annotations || [])
            .filter((a) => !matchesExclusions(a.comment, exclusions))
            .map((a) => {
              const file = fileMap.get(a.file_id);
              const projectName = file ? projectMap.get(file.project_id) || "" : "";
              return {
                id: a.id,
                type: "annotation" as const,
                title: a.author_name,
                subtitle: a.comment.substring(0, 100) + (a.comment.length > 100 ? "..." : ""),
                url: `/projects/${file?.project_id}?file=${a.file_id}&annotation=${a.id}`,
                createdAt: a.created_at,
                projectId: file?.project_id || "",
                projectName,
                fileId: a.file_id,
                fileName: file?.title || "",
                comment: a.comment,
                resolved: a.resolved,
              };
            });
        })()
      );
    }

    // Search team members
    if (types.includes("member")) {
      searchPromises.push(
        (async () => {
          let membersQuery = supabase
            .from("team_members")
            .select("id, email, role, status, invited_at")
            .eq("workspace_id", workspaceId)
            .eq("status", "active")
            .ilike("email", searchPattern)
            .order("invited_at", { ascending: false })
            .limit(limit);

          const { data: members, error } = await membersQuery;

          if (error) throw error;

          results.members = (members || [])
            .filter((m) => !matchesExclusions(m.email, exclusions))
            .map((m) => ({
              id: m.id,
              type: "member" as const,
              title: m.email.split("@")[0], // Use email prefix as name
              subtitle: m.email,
              url: `/team?member=${m.id}`,
              createdAt: m.invited_at,
              email: m.email,
              role: m.role,
            }));
        })()
      );
    }

    // Wait for all searches to complete
    await Promise.all(searchPromises);

    // Calculate total count
    const totalCount =
      results.projects.length +
      results.clients.length +
      results.files.length +
      results.annotations.length +
      results.members.length;

    return NextResponse.json({
      ...results,
      totalCount,
    });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json(
      { error: "Failed to search" },
      { status: 500 }
    );
  }
}

// POST endpoint for saving search to history (optional)
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { query, name } = await request.json();

    // This could be used to save searches to the database
    // For now, we'll just return success since we're using localStorage

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Save search error:", error);
    return NextResponse.json(
      { error: "Failed to save search" },
      { status: 500 }
    );
  }
}
