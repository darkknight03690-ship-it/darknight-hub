import Link from "next/link";
import { DeskShell } from "@/components/desk-shell";
import { EmptyState } from "@/components/empty-state";
import { MessageButton } from "@/components/profile-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";
import { pageMeta } from "@/lib/meta";
import { route } from "@/lib/route";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export const metadata = pageMeta("Find a peer", "Search people, packs, news and the library before you rebuild a slide.");

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const me = await getCurrentProfile();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const supabase = await createServerSupabase();
  const { data } = q ? await supabase.rpc("search_desk", { p_q: q, p_limit: 30 }) : { data: [] };

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <h1 className="text-xl font-bold">Find a peer</h1>
        <p className="mt-1 text-sm text-[#c8c8c8]">Search people, packs, news and the library before you rebuild a slide.</p>
        <form className="mt-3 flex gap-2">
          <Input name="q" defaultValue={q} placeholder="Name, practice, KSA, AML…" aria-label="Search" />
          <Button type="submit">Search</Button>
        </form>
      </header>
      {!q ? (
        <EmptyState title="Start with a name or a practice" body="Find the person who already closed this pack, then message them from here." />
      ) : (data ?? []).length === 0 ? (
        <EmptyState title="Nothing matched" body="Try a practice area, a city, or a tool name." />
      ) : (
        <ul>
          {(data ?? []).map((row: { kind: string; id: string; title: string; subtitle: string; slug: string }) => {
            const href =
              row.kind === "person"
                ? `/u/${row.slug}`
                : row.kind === "post"
                  ? `/post/${row.id}`
                  : row.kind === "news"
                    ? `/news/${row.id}`
                    : row.kind === "library"
                      ? `/library/${row.slug}`
                      : row.kind === "hashtag"
                        ? `/hashtag/${row.slug}`
                        : `/search?q=${encodeURIComponent(row.title)}`;
            return (
              <li key={`${row.kind}-${row.id}`} className="flex items-center justify-between gap-3 border-b border-[#262626] p-4">
                <div className="min-w-0">
                  <p className="text-xs tracking-wide text-[#3dda8a] uppercase">{row.kind}</p>
                  <Link href={route(href)} className="font-semibold">
                    {row.title}
                  </Link>
                  <p className="text-sm text-[#c8c8c8]">{row.subtitle}</p>
                </div>
                {me && row.kind === "person" && row.id !== me.id ? <MessageButton targetId={row.id} /> : null}
              </li>
            );
          })}
        </ul>
      )}
    </DeskShell>
  );
}
