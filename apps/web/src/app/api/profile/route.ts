import { NextResponse } from "next/server";
import { jsonError, readJson, unconfiguredJson } from "@/lib/api";
import { profileUpdateSchema } from "@/lib/schemas";
import { sanitizeText, sanitizeUrl } from "@/lib/sanitize";
import { createServerSupabase } from "@/lib/supabase/server";

export async function PATCH(request: Request) {
  const unconfigured = unconfiguredJson();
  if (unconfigured) return unconfigured;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Sign in required", 401);
  try {
    const parsed = profileUpdateSchema.parse(await readJson(request));
    const initials = parsed.name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");
    const { error } = await supabase
      .from("profiles")
      .update({
        name: sanitizeText(parsed.name, 80),
        headline: sanitizeText(parsed.headline, 160),
        role_title: sanitizeText(parsed.roleTitle, 80),
        firm: sanitizeText(parsed.firm, 80),
        location: sanitizeText(parsed.location, 80),
        bio: sanitizeText(parsed.bio, 1000),
        website_url: sanitizeUrl(parsed.websiteUrl) ?? "",
        linkedin_url: sanitizeUrl(parsed.linkedinUrl) ?? "",
        skills: parsed.skills.map((item) => sanitizeText(item, 40)),
        practices: parsed.practices.map((item) => sanitizeText(item, 40)),
        industries: parsed.industries.map((item) => sanitizeText(item, 40)),
        languages: parsed.languages.map((item) => sanitizeText(item, 40)),
        avatar_path: parsed.avatarPath ?? undefined,
        cover_path: parsed.coverPath ?? undefined,
        initials: initials || "M",
      })
      .eq("id", user.id);
    if (error) return jsonError(error, 400);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
