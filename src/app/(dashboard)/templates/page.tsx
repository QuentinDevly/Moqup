import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import TemplatesPageClient from "./TemplatesPageClient";

export const metadata = {
  title: "Templates | Moqup",
  description: "Galerie de templates de projets",
};

export default async function TemplatesPage() {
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

  // Get user templates
  const { data: templates } = await supabase
    .from("project_templates")
    .select("*")
    .or(`workspace_id.eq.${workspace.id},is_official.eq.true`)
    .order("use_count", { ascending: false });

  return (
    <TemplatesPageClient
      workspace={workspace}
      initialTemplates={templates || []}
    />
  );
}
