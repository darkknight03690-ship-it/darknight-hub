import { notFound, redirect } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";
import { toolByKind } from "@/lib/tools/catalog";
import { ToolWorkspace } from "@/components/tool-workspace";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function ToolProjectPage({ params }: PageProps<"/tools/[kind]/[id]">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const { kind, id } = await params;
  const def = toolByKind(kind);
  if (!def) notFound();
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  const supabase = await createServerSupabase();
  const { data: project } = await supabase.from("tool_projects").select("*").eq("id", id).maybeSingle();
  if (!project) notFound();

  return (
    <DeskShell me={me}>
      <ToolWorkspace def={def} project={project} />
    </DeskShell>
  );
}
