import { NextResponse } from "next/server";
import { ingestFeeds } from "@/lib/news/ingest";
import { createServerSupabase, createServiceSupabase } from "@/lib/supabase/server";
import { unconfiguredJson } from "@/lib/api";

export async function POST() {
  const unconfigured = unconfiguredJson();
  if (unconfigured) return unconfigured;
  try {
    let client;
    try {
      client = createServiceSupabase();
    } catch {
      client = await createServerSupabase();
    }
    const result = await ingestFeeds(client);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "refresh failed" }, { status: 500 });
  }
}
