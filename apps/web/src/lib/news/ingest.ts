import { XMLParser } from "fast-xml-parser";
import { classifyNews, contentHash } from "@/lib/news/classify";
import { sanitizeText, sanitizeUrl } from "@/lib/sanitize";
import type { SupabaseClient } from "@supabase/supabase-js";

type FeedItem = {
  guid: string;
  url: string;
  title: string;
  summary: string;
  publishedAt: string | null;
};

function asArray<T>(value: T | T[] | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "#text" in value) {
    return String((value as { "#text": string })["#text"]);
  }
  return "";
}

export function parseRss(xml: string): FeedItem[] {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
  const doc = parser.parse(xml) as Record<string, unknown>;
  const rss = doc.rss as { channel?: { item?: unknown } } | undefined;
  const feed = doc.feed as { entry?: unknown } | undefined;
  const items = asArray(rss?.channel?.item ?? feed?.entry);
  return items
    .map((raw) => {
      const item = raw as Record<string, unknown>;
      const link = textOf(item.link) || textOf((item.link as { "@_href"?: string } | undefined)?.["@_href"]);
      const guid = textOf(item.guid) || textOf(item.id) || link;
      const title = sanitizeText(textOf(item.title), 500);
      const summary = sanitizeText(textOf(item.description) || textOf(item.summary), 2000);
      const url = sanitizeUrl(link) ?? sanitizeUrl(guid);
      const published = textOf(item.pubDate) || textOf(item.published) || textOf(item.updated);
      if (!title || !url) return null;
      return {
        guid: guid.slice(0, 500),
        url,
        title,
        summary,
        publishedAt: published ? new Date(published).toISOString() : null,
      } satisfies FeedItem;
    })
    .filter((row): row is FeedItem => Boolean(row));
}

export async function ingestFeeds(supabase: SupabaseClient): Promise<{ inserted: number; sources: number; errors: string[] }> {
  const { data: sources, error } = await supabase
    .from("news_sources")
    .select("*")
    .eq("is_active", true);
  if (error) throw error;
  let inserted = 0;
  const errors: string[] = [];
  for (const source of sources ?? []) {
    try {
      const res = await fetch(source.feed_url as string, {
        headers: { "user-agent": "NightDesk/1.0 (+https://darknight.online; news cache)" },
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`${source.slug} HTTP ${res.status}`);
      }
      const xml = await res.text();
      const items = parseRss(xml);
      for (const item of items) {
        const tags = classifyNews(item.title, item.summary, source.region as string);
        const hash = contentHash(item.url, item.title);
        const { data: byUrl } = await supabase.from("news_items").select("id").eq("url", item.url).limit(1);
        if (byUrl && byUrl.length > 0) continue;
        const { data: byHash } = await supabase.from("news_items").select("id").eq("content_hash", hash).limit(1);
        if (byHash && byHash.length > 0) continue;
        const { error: upsertError } = await supabase.from("news_items").upsert(
          {
            source_id: source.id,
            guid: item.guid,
            url: item.url,
            title: item.title,
            summary: item.summary,
            published_at: item.publishedAt,
            topics: tags.topics,
            industries: tags.industries,
            regions: tags.regions,
            is_ksa: tags.isKsa,
            is_gcc: tags.isGcc,
            is_consulting: tags.isConsulting,
            content_hash: hash,
          },
          { onConflict: "url" },
        );
        if (!upsertError) inserted += 1;
      }
      await supabase
        .from("news_sources")
        .update({ last_fetched_at: new Date().toISOString(), last_error: null })
        .eq("id", source.id);
    } catch (err) {
      const message = err instanceof Error ? err.message : "unknown error";
      errors.push(`${source.slug}: ${message}`);
      await supabase.from("news_sources").update({ last_error: message }).eq("id", source.id);
    }
  }
  return { inserted, sources: sources?.length ?? 0, errors };
}
