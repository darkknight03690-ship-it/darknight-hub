import { NextResponse } from "next/server";
import { jsonError, readJson, unconfiguredJson } from "@/lib/api";
import { messageCreateSchema, messageEditSchema } from "@/lib/schemas";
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
    const parsed = messageCreateSchema.parse(await readJson(request));
    const { data, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: parsed.conversationId,
        sender_id: user.id,
        body: sanitizeText(parsed.body, 8000),
        reply_to_id: parsed.replyToId ?? null,
        attachments: parsed.attachments,
      })
      .select("id, created_at")
      .single();
    if (error) return jsonError(error, 400);
    return NextResponse.json({ id: data.id, createdAt: data.created_at });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  const unconfigured = unconfiguredJson();
  if (unconfigured) return unconfigured;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Sign in required", 401);
  try {
    const body = (await readJson(request)) as { id?: string; body?: string; deleted?: boolean };
    if (!body.id) return jsonError("Message id required");
    if (body.deleted) {
      const { error } = await supabase
        .from("messages")
        .update({ deleted_at: new Date().toISOString(), body: "", attachments: [] })
        .eq("id", body.id)
        .eq("sender_id", user.id);
      if (error) return jsonError(error, 400);
      return NextResponse.json({ ok: true });
    }
    const parsed = messageEditSchema.parse({ body: body.body });
    const { error } = await supabase
      .from("messages")
      .update({ body: sanitizeText(parsed.body, 8000), edited_at: new Date().toISOString() })
      .eq("id", body.id)
      .eq("sender_id", user.id);
    if (error) return jsonError(error, 400);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
