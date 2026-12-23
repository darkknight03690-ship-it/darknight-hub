import { NextResponse } from "next/server";
import { jsonError, readJson, unconfiguredJson } from "@/lib/api";
import { processAgentJob } from "@/lib/agents/run";
import { createServerSupabase, createServiceSupabase } from "@/lib/supabase/server";
import { z } from "zod";

const schema = z.object({
  conversationId: z.string().uuid(),
  prompt: z.string().trim().min(1).max(8000),
});

export async function POST(request: Request) {
  const unconfigured = unconfiguredJson();
  if (unconfigured) return unconfigured;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Sign in required", 401);

  try {
    const parsed = schema.parse(await readJson(request));
    const { data: members } = await supabase
      .from("conversation_members")
      .select("profile_id")
      .eq("conversation_id", parsed.conversationId);
    const otherIds = (members ?? []).map((row) => row.profile_id).filter((id) => id !== user.id);
    if (!otherIds.length) return NextResponse.json({ skipped: true });
    const { data: profiles } = await supabase.from("profiles").select("id, account_kind").in("id", otherIds);
    const agentProfile = (profiles ?? []).find((profile) => profile.account_kind === "agent");
    if (!agentProfile) return NextResponse.json({ skipped: true });

    const { data: agent } = await supabase.from("agents").select("id").eq("profile_id", agentProfile.id).maybeSingle();
    if (!agent) return NextResponse.json({ skipped: true });

    const { data: job, error } = await supabase
      .from("agent_jobs")
      .insert({
        agent_id: agent.id,
        trigger_kind: "mention",
        payload: {
          kind: "dm",
          conversation_id: parsed.conversationId,
          prompt: parsed.prompt,
        },
        status: "queued",
      })
      .select("id")
      .single();
    if (error || !job) return jsonError(error ?? "Could not queue the agent.");

    let worker;
    try {
      worker = createServiceSupabase();
    } catch {
      worker = supabase;
    }
    const result = await processAgentJob(worker, job.id);
    return NextResponse.json(result);
  } catch (error) {
    return jsonError(error);
  }
}
