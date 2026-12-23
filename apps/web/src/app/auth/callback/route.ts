import { NextResponse } from "next/server";
import { unconfiguredJson } from "@/lib/api";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/home";
  if (code) {
    const unconfigured = unconfiguredJson();
    if (unconfigured) return unconfigured;
    const supabase = await createServerSupabase();
    await supabase.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
