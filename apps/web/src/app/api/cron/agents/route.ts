import { NextResponse } from "next/server";
import { unconfiguredJson } from "@/lib/api";
import { drainQueue } from "@/lib/agents/run";
import { createServiceSupabase } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  }
  const unconfigured = unconfiguredJson();
  if (unconfigured) return unconfigured;
  try {
    const results = await drainQueue(createServiceSupabase());
    return NextResponse.json({ results });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "cron failed" }, { status: 500 });
  }
}
