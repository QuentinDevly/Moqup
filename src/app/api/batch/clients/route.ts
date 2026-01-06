import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/workspace";

export type ClientsBatchAction =
  | "merge"
  | "delete"
  | "export_contacts";

interface BatchRequest {
  action: ClientsBatchAction;
  clientIds: string[];
  options?: {
    targetClientId?: string; // For merge: the client to merge into
    revertData?: Record<string, unknown>;
  };
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const workspaceContext = await getWorkspaceContext();

    if (!workspaceContext) {
      return NextResponse.json(
        { error: "Non authentifie" },
        { status: 401 }
      );
    }

    // Check permissions - only owner and admin can manage clients
    if (!["owner", "admin"].includes(workspaceContext.role)) {
      return NextResponse.json(
        { error: "Permissions insuffisantes" },
        { status: 403 }
      );
    }

    const body: BatchRequest = await request.json();
    const { action, clientIds, options } = body;

    if (!clientIds || clientIds.length === 0) {
      return NextResponse.json(
        { error: "Aucun client selectionne" },
        { status: 400 }
      );
    }

    // Verify all clients belong to the workspace
    const { data: clients, error: clientsError } = await supabase
      .from("clients")
      .select("id, name, email")
      .in("id", clientIds)
      .eq("workspace_id", workspaceContext.workspace.id);

    if (clientsError) {
      return NextResponse.json(
        { error: "Erreur lors de la verification des clients" },
        { status: 500 }
      );
    }

    if (!clients || clients.length !== clientIds.length) {
      return NextResponse.json(
        { error: "Certains clients n'appartiennent pas a votre workspace" },
        { status: 403 }
      );
    }

    let affectedCount = 0;

    switch (action) {
      case "merge":
        if (!options?.targetClientId) {
          return NextResponse.json(
            { error: "Client cible non specifie" },
            { status: 400 }
          );
        }

        // Verify target client exists and belongs to workspace
        const { data: targetClient, error: targetError } = await supabase
          .from("clients")
          .select("id, name, email")
          .eq("id", options.targetClientId)
          .eq("workspace_id", workspaceContext.workspace.id)
          .single();

        if (targetError || !targetClient) {
          return NextResponse.json(
            { error: "Client cible introuvable" },
            { status: 404 }
          );
        }

        // Get all clients to merge (excluding target)
        const clientsToMerge = clientIds.filter(id => id !== options.targetClientId);

        if (clientsToMerge.length === 0) {
          return NextResponse.json(
            { error: "Aucun client a fusionner" },
            { status: 400 }
          );
        }

        // Update all projects to use the target client
        const { error: projectsUpdateError } = await supabase
          .from("projects")
          .update({ client_id: options.targetClientId })
          .in("client_id", clientsToMerge);

        if (projectsUpdateError) throw projectsUpdateError;

        // Delete the merged clients
        const { error: deleteError } = await supabase
          .from("clients")
          .delete()
          .in("id", clientsToMerge);

        if (deleteError) throw deleteError;

        affectedCount = clientsToMerge.length;
        break;

      case "delete":
        // First, unlink projects from these clients
        const { error: unlinkError } = await supabase
          .from("projects")
          .update({ client_id: null })
          .in("client_id", clientIds);

        if (unlinkError) throw unlinkError;

        // Delete clients
        const { error: clientDeleteError } = await supabase
          .from("clients")
          .delete()
          .in("id", clientIds);

        if (clientDeleteError) throw clientDeleteError;
        affectedCount = clientIds.length;
        break;

      case "export_contacts":
        // Return client data for export
        const { data: exportClients, error: exportError } = await supabase
          .from("clients")
          .select(`
            id,
            name,
            email,
            created_at,
            projects(
              id,
              name,
              status,
              created_at
            )
          `)
          .in("id", clientIds)
          .order("name", { ascending: true });

        if (exportError) throw exportError;

        // Format for CSV export
        const csvData = exportClients?.map(client => ({
          name: client.name,
          email: client.email || "",
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          projectCount: (client.projects as any[])?.length || 0,
          createdAt: client.created_at,
        }));

        return NextResponse.json({
          success: true,
          affectedCount: exportClients?.length || 0,
          data: {
            clients: exportClients,
            csv: csvData,
          },
        });

      default:
        return NextResponse.json(
          { error: "Action non supportee" },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      affectedCount,
    });
  } catch (error) {
    console.error("Batch clients error:", error);
    return NextResponse.json(
      { error: "Une erreur est survenue" },
      { status: 500 }
    );
  }
}
