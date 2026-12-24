import { NextResponse } from "next/server";
import { jsonError, readJson, unconfiguredJson } from "@/lib/api";
import { experienceSchema } from "@/lib/schemas";
import { sanitizeText } from "@/lib/sanitize";
import { createServerSupabase } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const unconfigured = unconfiguredJson();
  if (unconfigured) return unconfigured;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Sign in required", 401);
  try {
    const parsed = experienceSchema.parse(await readJson(request));
    const { data, error } = await supabase
      .from("profile_experience")
      .insert({
        profile_id: user.id,
        company: sanitizeText(parsed.company, 80),
        title: sanitizeText(parsed.title, 80),
        started_on: parsed.startedOn || null,
        ended_on: parsed.endedOn || null,
        is_current: parsed.isCurrent,
        summary: sanitizeText(parsed.summary, 500),
      })
      .select("id")
      .single();
    if (error) return jsonError(error, 400);
    return NextResponse.json({ id: data.id });
  } catch (error) {
    return jsonError(error);
  }
}
