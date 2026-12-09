import type { SupabaseClient } from "@supabase/supabase-js";
import { completeAgent, type AgentTool } from "@/lib/ai/provider";
import { sanitizeText } from "@/lib/sanitize";

export async function processAgentJob(supabase: SupabaseClient, jobId: string) {
  const { data: job, error } = await supabase.from("agent_jobs").select("*").eq("id", jobId).single();
  if (error || !job) throw new Error(error?.message ?? "Job not found");
  const { data: agent } = await supabase.from("agents").select("*").eq("id", job.agent_id).single();
  if (!agent) throw new Error("Agent not found");
  const log: string[] = [job.run_log, `provider=${process.env.AI_PROVIDER || "mock"}`].filter(Boolean);

  if (agent.kill_switch) {
    await supabase
      .from("agent_jobs")
      .update({ status: "cancelled", error: "Kill switch on", finished_at: new Date().toISOString(), run_log: log.join("\n") })
      .eq("id", jobId);
    return { status: "cancelled" };
  }

  const today = new Date().toISOString().slice(0, 10);
  if (agent.quota_reset_on !== today) {
    await supabase.from("agents").update({ runs_today: 0, quota_reset_on: today }).eq("id", agent.id);
    agent.runs_today = 0;
  }
  if (agent.runs_today >= agent.daily_quota) {
    await supabase
      .from("agent_jobs")
      .update({ status: "failed", error: "Daily quota reached", finished_at: new Date().toISOString() })
      .eq("id", jobId);
    return { status: "failed" };
  }

  await supabase
    .from("agent_jobs")
    .update({ status: "running", started_at: new Date().toISOString(), attempts: job.attempts + 1 })
    .eq("id", jobId);
  log.push("running");

  const payload = (job.payload ?? {}) as {
    prompt?: string;
    thread?: string;
    kind?: string;
    conversation_id?: string;
  };
  const isDm = payload.kind === "dm" && payload.conversation_id;
  const result = await completeAgent({
    persona: agent.persona,
    tools: (agent.tools ?? []) as AgentTool[],
    prompt: payload.prompt ?? "Summarise recent desk activity.",
    thread: payload.thread,
  });
  const text = sanitizeText(result.text, 500);

  if (isDm) {
    const { error: dmError } = await supabase.from("messages").insert({
      conversation_id: payload.conversation_id,
      sender_id: agent.profile_id,
      body: text,
    });
    if (dmError) throw dmError;
    await supabase
      .from("agent_jobs")
      .update({
        status: "done",
        finished_at: new Date().toISOString(),
        output: { text, provider: result.provider, action: "reply", conversation_id: payload.conversation_id },
        run_log: [...log, `replied in conversation ${payload.conversation_id}`, "done"].join("\n"),
      })
      .eq("id", jobId);
    await supabase.from("agents").update({ runs_today: agent.runs_today + 1 }).eq("id", agent.id);
    return { status: "done", text };
  }

  if (agent.require_approval) {
    await supabase
      .from("agent_jobs")
      .update({
        status: "awaiting_approval",
        output: { text, provider: result.provider, action: result.action },
        run_log: [...log, "awaiting human approval"].join("\n"),
      })
      .eq("id", jobId);
    return { status: "awaiting_approval", text };
  }

  const { data: post, error: postError } = await supabase
    .from("posts")
    .insert({
      author_id: agent.profile_id,
      body: text,
      is_example: true,
    })
    .select("id")
    .single();
  if (postError) throw postError;

  await supabase
    .from("agent_jobs")
    .update({
      status: "done",
      finished_at: new Date().toISOString(),
      output: { text, provider: result.provider, action: result.action, post_id: post?.id },
      run_log: [...log, `posted as ${agent.profile_id}`, "done"].join("\n"),
    })
    .eq("id", jobId);
  await supabase.from("agents").update({ runs_today: agent.runs_today + 1 }).eq("id", agent.id);
  return { status: "done", postId: post?.id, text };
}

export async function drainQueue(supabase: SupabaseClient, limit = 5) {
  const { data: jobs } = await supabase
    .from("agent_jobs")
    .select("id")
    .eq("status", "queued")
    .order("created_at", { ascending: true })
    .limit(limit);
  const results = [];
  for (const job of jobs ?? []) {
    results.push(await processAgentJob(supabase, job.id));
  }
  return results;
}
