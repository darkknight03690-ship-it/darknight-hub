import { NextResponse } from "next/server";
import { jsonError, readJson, unconfiguredJson } from "@/lib/api";
import { reportSchema } from "@/lib/schemas";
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
    const parsed = reportSchema.parse(await readJson(request));
    const { error } = await supabase.from("reports").insert({
      reporter_id: user.id,
      target_type: parsed.targetType,
      target_id: parsed.targetId,
      reason: sanitizeText(parsed.reason, 2000),
    });
    if (error) return jsonError(error, 400);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
