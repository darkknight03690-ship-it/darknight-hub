import { NextResponse } from "next/server";
import { sanitizeUrl } from "@/lib/sanitize";

export async function GET(request: Request) {
  const url = sanitizeUrl(new URL(request.url).searchParams.get("url"));
  if (!url) return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
  try {
    const res = await fetch(url, {
      headers: { "user-agent": "NightDesk/1.0 (+https://darknight.online)" },
      redirect: "follow",
    });
    const html = (await res.text()).slice(0, 80_000);
    const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g, " ").trim() ?? url;
    const og = html.match(/property=["']og:description["'] content=["']([^"']+)/i)?.[1] ?? "";
    return NextResponse.json({ url, title: title.slice(0, 200), description: og.slice(0, 400) });
  } catch {
    return NextResponse.json({ url, title: url, description: "" });
  }
}
