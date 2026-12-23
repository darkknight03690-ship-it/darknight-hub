import { NextResponse } from "next/server";
import { jsonError, readJson, unconfiguredJson } from "@/lib/api";
import { postCreateSchema } from "@/lib/schemas";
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
    const parsed = postCreateSchema.parse(await readJson(request));
    const { data, error } = await supabase
      .from("posts")
      .insert({
        author_id: user.id,
        body: sanitizeText(parsed.body),
        reply_to_id: parsed.replyToId ?? null,
        quote_of_id: parsed.quoteOfId ?? null,
        news_item_id: parsed.newsItemId ?? null,
        library_item_id: parsed.libraryItemId ?? null,
        media: parsed.media,
      })
      .select("id")
      .single();
    if (error) return jsonError(error, 400);
    return NextResponse.json({ id: data.id });
  } catch (error) {
    return jsonError(error);
  }
}
