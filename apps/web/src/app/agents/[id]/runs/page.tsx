import { notFound } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function AgentRunsPage({ params }: PageProps<"/agents/[id]/runs">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const { id } = await params;
  const me = await getCurrentProfile();
  const supabase = await createServerSupabase();
  const { data: agent } = await supabase.from("agents").select("id").eq("id", id).maybeSingle();
  if (!agent) notFound();
  const { data: jobs } = await supabase
    .from("agent_jobs")
    .select("*")
    .eq("agent_id", id)
    .order("created_at", { ascending: false });

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <h1 className="text-xl font-bold">Agent run log</h1>
      </header>
      <ul>
        {(jobs ?? []).map((job) => (
          <li key={job.id} className="border-b border-[#262626] p-4 text-sm">
            <p className="font-semibold">
              {job.status} · {job.trigger_kind}
            </p>
            <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-lg bg-[#161616] p-3 text-xs text-[#dcdcdc]">
              {job.run_log || "(no log yet)"}
            </pre>
            {job.output ? (
              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-xs text-[#b9b9b9]">
                {JSON.stringify(job.output, null, 2)}
              </pre>
            ) : null}
          </li>
        ))}
      </ul>
    </DeskShell>
  );
}
