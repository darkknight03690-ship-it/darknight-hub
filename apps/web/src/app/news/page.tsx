import Link from "next/link";
import { DeskShell } from "@/components/desk-shell";
import { Button } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";
import { RefreshNewsButton } from "@/components/refresh-news-button";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function NewsPage({ searchParams }: PageProps<"/news">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const me = await getCurrentProfile();
  const sp = await searchParams;
  const region = typeof sp.region === "string" ? sp.region : "ksa";
  const supabase = await createServerSupabase();
  let query = supabase
    .from("news_items")
    .select("*, news_sources ( name, homepage_url, weight )")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(50);
  if (region === "ksa") query = query.eq("is_ksa", true);
  if (region === "gcc") query = query.eq("is_gcc", true);
  if (region === "consulting") query = query.eq("is_consulting", true);
  const { data: items } = await query;

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">News hub</h1>
            <p className="text-sm text-[#b9b9b9]">
              Cached from public RSS. Source name, original link and published time are stored. Night Desk does not write articles.
            </p>
          </div>
          <RefreshNewsButton />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            ["ksa", "KSA"],
            ["gcc", "GCC"],
            ["consulting", "Consulting"],
            ["all", "All"],
          ].map(([id, label]) => (
            <Button key={id} size="sm" variant={region === id ? "default" : "outline"} asChild>
              <Link href={`/news?region=${id}`}>{label}</Link>
            </Button>
          ))}
        </div>
      </header>
      <ul>
        {(items ?? []).map((item) => {
          const source = Array.isArray(item.news_sources) ? item.news_sources[0] : item.news_sources;
          return (
            <li key={item.id} className="border-b border-[#262626] p-4">
              <p className="text-xs font-semibold tracking-wide text-[#14c370] uppercase">
                {source?.name ?? "Source"}
                {item.published_at ? ` · ${new Date(item.published_at).toUTCString()}` : ""}
              </p>
              <Link href={`/news/${item.id}`} className="mt-1 block text-lg font-semibold text-white">
                {item.title}
              </Link>
              {item.summary ? (
                <p className="mt-1 line-clamp-3 text-sm text-[#b9b9b9]">{item.summary.replace(/<[^>]+>/g, "")}</p>
              ) : null}
              <p className="mt-2 flex flex-wrap gap-2 text-xs text-[#a3a3a3]">
                {(item.topics ?? []).map((t: string) => (
                  <span key={t} className="rounded-full border border-[#333] px-2 py-0.5">
                    {t}
                  </span>
                ))}
                {(item.industries ?? []).map((t: string) => (
                  <span key={t} className="rounded-full border border-[#333] px-2 py-0.5">
                    {t}
                  </span>
                ))}
              </p>
              <a href={item.url} className="mt-2 inline-block text-sm text-[#14c370]" rel="noopener noreferrer" target="_blank">
                Original article →
              </a>
            </li>
          );
        })}
      </ul>
      {(items ?? []).length === 0 ? (
        <p className="p-6 text-sm text-[#b9b9b9]">No cached items yet. Refresh the feeds to pull public RSS.</p>
      ) : null}
    </DeskShell>
  );
}
