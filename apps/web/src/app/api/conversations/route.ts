import { NextResponse } from "next/server";
import { jsonError, readJson, unconfiguredJson } from "@/lib/api";
import { groupCreateSchema } from "@/lib/schemas";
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
    const parsed = groupCreateSchema.parse(await readJson(request));
    const { data, error } = await supabase.rpc("create_group_chat", {
      p_title: sanitizeText(parsed.title, 80),
      p_member_ids: parsed.memberIds,
    });
    if (error) return jsonError(error, 400);
    return NextResponse.json({ id: data });
  } catch (error) {
    return jsonError(error);
  }
}
