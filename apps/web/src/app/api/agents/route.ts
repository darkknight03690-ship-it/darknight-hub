import { NextResponse } from "next/server";
import { createServerSupabase, createServiceSupabase } from "@/lib/supabase/server";
import { sanitizeText } from "@/lib/sanitize";
import { unconfiguredJson } from "@/lib/api";

export async function POST(request: Request) {
  const unconfigured = unconfiguredJson();
  if (unconfigured) return unconfigured;
  const body = (await request.json()) as {
    name?: string;
    persona?: string;
    tools?: string[];
    trigger_kind?: string;
    require_approval?: boolean;
  };
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const name = sanitizeText(body.name ?? "Desk agent", 80);
  try {
    const admin = createServiceSupabase();
    const email = `agent-${crypto.randomUUID()}@agents.invalid`;
    const { data: created, error } = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { name },
    });
    if (error || !created.user) {
      return NextResponse.json({ error: error?.message ?? "Could not create agent user" }, { status: 400 });
    }
    await admin
      .from("profiles")
      .update({
        name,
        account_kind: "agent",
        role_title: "AI desk agent",
        onboarding_completed: true,
      })
      .eq("id", created.user.id);
    const { data: agent, error: agentError } = await admin
      .from("agents")
      .insert({
        owner_id: user.id,
        profile_id: created.user.id,
        persona: sanitizeText(body.persona ?? "", 4000),
        tools: body.tools ?? ["post", "reply", "summarise_thread", "search"],
        trigger_kind: body.trigger_kind ?? "manual",
        require_approval: body.require_approval ?? true,
      })
      .select("id")
      .single();
    if (agentError || !agent) {
      return NextResponse.json({ error: agentError?.message ?? "Could not save agent" }, { status: 400 });
    }
    return NextResponse.json({ id: agent.id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Service role required to create agent profiles" },
      { status: 500 },
    );
  }
}
