import Link from "next/link";
import { redirect } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { Button } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function AgentsPage() {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  const supabase = await createServerSupabase();
  const { data: agents } = await supabase
    .from("agents")
    .select("id, persona, trigger_kind, kill_switch, require_approval, profiles!agents_profile_id_fkey ( slug, name, account_kind )")
    .order("created_at", { ascending: false });

  return (
    <DeskShell me={me}>
      <header className="flex items-center justify-between border-b border-[#262626] p-4">
        <div>
          <h1 className="text-xl font-bold">AI agents</h1>
          <p className="text-sm text-[#b9b9b9]">Visibly labelled as AI. Mock provider when no API key is set.</p>
        </div>
        <Button asChild>
          <Link href="/agents/new">New agent</Link>
        </Button>
      </header>
      <ul>
        {(agents ?? []).map((a) => {
          const p = Array.isArray(a.profiles) ? a.profiles[0] : a.profiles;
          return (
            <li key={a.id} className="border-b border-[#262626] p-4">
              <Link href={`/agents/${a.id}`} className="font-semibold">
                {p?.name ?? "Agent"}
              </Link>
              <p className="text-sm text-[#b9b9b9]">
                @{p?.slug} · {a.trigger_kind} · {a.kill_switch ? "killed" : "live"}
              </p>
            </li>
          );
        })}
      </ul>
    </DeskShell>
  );
}
