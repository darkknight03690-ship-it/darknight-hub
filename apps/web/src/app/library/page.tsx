import Link from "next/link";
import { DeskShell } from "@/components/desk-shell";
import { Button } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function LibraryPage({ searchParams }: PageProps<"/library">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const me = await getCurrentProfile();
  const sp = await searchParams;
  const region = typeof sp.region === "string" ? sp.region : "KSA";
  const industry = typeof sp.industry === "string" ? sp.industry : "";
  const q = typeof sp.q === "string" ? sp.q : "";
  const supabase = await createServerSupabase();
  let query = supabase.from("library_items").select("*").eq("status", "published").order("title");
  if (region && region !== "All") query = query.contains("regions", [region]);
  if (industry) query = query.contains("industries", [industry]);
  if (q) query = query.or(`title.ilike.%${q}%,summary.ilike.%${q}%`);
  const { data: items } = await query;

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <h1 className="text-xl font-bold">Knowledge library</h1>
        <p className="text-sm text-[#b9b9b9]">
          Every factual statement cites a public source. Placeholders are labelled. GCC-centric, especially KSA.
        </p>
        <form className="mt-3 flex flex-wrap gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search library"
            className="h-8 rounded-lg border border-[#333] bg-[#0e0e0e] px-3 text-sm"
          />
          <input type="hidden" name="region" value={region} />
          <Button size="sm" type="submit">
            Search
          </Button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {["KSA", "GCC", "Global", "All"].map((r) => (
            <Button key={r} size="sm" variant={region === r ? "default" : "outline"} asChild>
              <Link href={`/library?region=${encodeURIComponent(r)}${industry ? `&industry=${encodeURIComponent(industry)}` : ""}`}>
                {r}
              </Link>
            </Button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {[
            "Energy and utilities",
            "Financial services",
            "Healthcare",
            "Government",
            "Real estate",
            "Manufacturing",
            "Telecoms",
            "Technology",
          ].map((ind) => (
            <Button key={ind} size="sm" variant={industry === ind ? "default" : "outline"} asChild>
              <Link href={`/library?region=${encodeURIComponent(region)}&industry=${encodeURIComponent(ind)}`}>
                {ind}
              </Link>
            </Button>
          ))}
        </div>
      </header>
      <ul>
        {(items ?? []).map((item) => (
          <li key={item.id} className="border-b border-[#262626] p-4">
            <p className="text-xs text-[#14c370]">{(item.regions ?? []).join(" · ")}</p>
            <Link href={`/library/${item.slug}`} className="text-lg font-semibold">
              {item.title}
            </Link>
            <p className="mt-1 text-sm text-[#b9b9b9]">{item.summary}</p>
            <p className="mt-2 text-xs text-[#a3a3a3]">{(item.practices ?? []).join(" · ")}</p>
          </li>
        ))}
      </ul>
    </DeskShell>
  );
}
