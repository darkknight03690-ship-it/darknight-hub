import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { Button } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";
import { emptyToolData, toolByKind, type ToolKind } from "@/lib/tools/catalog";
import { CreateToolButton } from "@/components/create-tool-button";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function ToolKindPage({ params }: PageProps<"/tools/[kind]">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const { kind } = await params;
  const def = toolByKind(kind);
  if (!def) notFound();
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  const supabase = await createServerSupabase();
  const { data: projects } = await supabase
    .from("tool_projects")
    .select("id, title, updated_at, is_example")
    .eq("tool_kind", kind)
    .order("updated_at", { ascending: false });

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <p className="text-xs text-[#14c370]">Solution tools</p>
        <h1 className="text-xl font-bold">{def.name}</h1>
        <p className="text-sm text-[#b9b9b9]">{def.blurb}</p>
        <div className="mt-3">
          <CreateToolButton kind={kind as ToolKind} title={def.exampleTitle} seed={emptyToolData(kind as ToolKind)} />
        </div>
      </header>
      <ul>
        {(projects ?? []).map((p) => (
          <li key={p.id} className="flex items-center justify-between border-b border-[#262626] p-4">
            <div>
              <Link href={`/tools/${kind}/${p.id}`} className="font-semibold">
                {p.title}
              </Link>
              {p.is_example ? <p className="text-xs text-[#14c370]">EXAMPLE data</p> : null}
            </div>
            <Button size="sm" variant="outline" asChild>
              <Link href={`/tools/${kind}/${p.id}`}>Open</Link>
            </Button>
          </li>
        ))}
      </ul>
    </DeskShell>
  );
}
