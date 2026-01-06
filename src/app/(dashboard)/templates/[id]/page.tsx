import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import TemplateDetailClient from "./TemplateDetailClient";

export default async function TemplateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Get workspace
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (!workspace) redirect("/dashboard");

  // Get template
  const { data: template } = await supabase
    .from("project_templates")
    .select("*")
    .eq("id", id)
    .single();

  if (!template) {
    notFound();
  }

  // Check access
  if (template.workspace_id !== workspace.id && !template.is_official) {
    notFound();
  }

  return (
    <TemplateDetailClient
      template={template}
      workspace={workspace}
      isOwner={template.workspace_id === workspace.id}
    />
  );
}
