import Link from "next/link";
import { DeskShell } from "@/components/desk-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";
import { route } from "@/lib/route";

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const me = await getCurrentProfile();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const supabase = await createServerSupabase();
  const { data } = q ? await supabase.rpc("search_desk", { p_q: q, p_limit: 30 }) : { data: [] };

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <h1 className="text-xl font-bold">Search</h1>
        <form className="mt-3 flex gap-2">
          <Input name="q" defaultValue={q} placeholder="People, posts, topics, news, library" />
          <Button type="submit">Search</Button>
        </form>
      </header>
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
            <li key={`${row.kind}-${row.id}`} className="border-b border-[#262626] p-4">
              <p className="text-xs uppercase text-[#14c370]">{row.kind}</p>
              <Link href={route(href)} className="font-semibold">
                {row.title}
              </Link>
              <p className="text-sm text-[#b9b9b9]">{row.subtitle}</p>
            </li>
          );
        })}
      </ul>
    </DeskShell>
  );
}
