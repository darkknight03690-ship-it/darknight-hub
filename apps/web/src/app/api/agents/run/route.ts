import { NextResponse } from "next/server";
import { processAgentJob } from "@/lib/agents/run";
import { createServerSupabase, createServiceSupabase } from "@/lib/supabase/server";
import { unconfiguredJson } from "@/lib/api";

export async function POST(request: Request) {
  const unconfigured = unconfiguredJson();
  if (unconfigured) return unconfigured;
  const body = (await request.json()) as { agentId?: string; jobId?: string; prompt?: string };
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  let jobId = body.jobId;
  if (!jobId) {
    if (!body.agentId) return NextResponse.json({ error: "agentId required" }, { status: 400 });
    const { data: job, error } = await supabase
      .from("agent_jobs")
      .insert({
        agent_id: body.agentId,
        trigger_kind: "manual",
        payload: { prompt: body.prompt ?? "Summarise recent EXAMPLE desk activity." },
        status: "queued",
      })
      .select("id")
      .single();
    if (error || !job) return NextResponse.json({ error: error?.message ?? "queue failed" }, { status: 400 });
    jobId = job.id;
  }

  try {
    let worker;
    try {
      worker = createServiceSupabase();
    } catch {
      worker = supabase;
    }
    if (!jobId) return NextResponse.json({ error: "jobId required" }, { status: 400 });
    const result = await processAgentJob(worker, jobId);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "run failed" }, { status: 500 });
  }
}
