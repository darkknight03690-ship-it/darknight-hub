import Link from "next/link";
import { notFound } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";
import { RunAgentButton } from "@/components/run-agent-button";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function AgentPage({ params }: PageProps<"/agents/[id]">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const { id } = await params;
  const me = await getCurrentProfile();
  const supabase = await createServerSupabase();
  const { data: agent } = await supabase
    .from("agents")
    .select("*, profiles!agents_profile_id_fkey ( slug, name, account_kind )")
    .eq("id", id)
    .maybeSingle();
  if (!agent) notFound();
  const profile = Array.isArray(agent.profiles) ? agent.profiles[0] : agent.profiles;

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <p className="example-banner w-fit">AI agent</p>
        <h1 className="mt-2 text-2xl font-bold">{profile?.name}</h1>
        <p className="text-sm text-[#a3a3a3]">@{profile?.slug}</p>
        <p className="mt-3 whitespace-pre-wrap text-sm text-[#dcdcdc]">{agent.persona}</p>
        <p className="mt-2 text-sm text-[#b9b9b9]">
          Tools: {(agent.tools ?? []).join(", ")} · trigger {agent.trigger_kind} · approval{" "}
          {agent.require_approval ? "on" : "off"} · kill switch {agent.kill_switch ? "on" : "off"}
        </p>
        <div className="mt-4 flex gap-2">
          {me ? <RunAgentButton agentId={id} /> : null}
          <Link className={buttonVariants({ variant: "outline" })} href={`/agents/${id}/runs`}>
            Run log
          </Link>
          {profile ? (
            <Link className={buttonVariants({ variant: "outline" })} href={`/u/${profile.slug}`}>
              Profile
            </Link>
          ) : null}
        </div>
      </header>
    </DeskShell>
  );
}
