import Link from "next/link";
import { notFound } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { Composer } from "@/components/composer";
import { PostCard } from "@/components/post-card";
import { Button } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/current-user";
import { mapPost, POST_SELECT } from "@/lib/posts";
import { createServerSupabase } from "@/lib/supabase/server";
import { toolByKind } from "@/lib/tools/catalog";
import { SaveLibraryButton } from "@/components/save-library-button";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

type BodyBlock = { kind: "cited" | "placeholder"; text: string; source_name: string; source_url: string };

export default async function LibraryItemPage({ params }: PageProps<"/library/[slug]">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const { slug } = await params;
  const me = await getCurrentProfile();
  const supabase = await createServerSupabase();
  const { data: item } = await supabase.from("library_items").select("*").eq("slug", slug).maybeSingle();
  if (!item) notFound();
  const body = (item.body ?? []) as BodyBlock[];
  const { data: comments } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("library_item_id", item.id)
    .order("created_at");
  const { data: savedRow } = me
    ? await supabase.from("library_saves").select("item_id").eq("item_id", item.id).eq("profile_id", me.id).maybeSingle()
    : { data: null };

  return (
    <DeskShell me={me}>
      <article className="border-b border-[#262626] p-6">
        <p className="text-xs font-semibold tracking-wide text-[#14c370] uppercase">
          {(item.regions ?? []).join(" · ")} · {(item.industries ?? []).join(" · ")}
        </p>
        <h1 className="mt-2 text-2xl font-bold">{item.title}</h1>
        <p className="mt-2 text-sm text-[#b9b9b9]">{item.summary}</p>
        {me ? <div className="mt-4"><SaveLibraryButton itemId={item.id} saved={Boolean(savedRow)} /></div> : null}
        <div className="mt-6 space-y-4">
          {body.map((block, i) => (
            <section key={i} className="rounded-[18px] border border-[#262626] bg-[#161616] p-4">
              {block.kind === "placeholder" ? (
                <p className="example-banner mb-2 w-fit">Placeholder — not sourced</p>
              ) : (
                <p className="mb-2 text-xs font-bold tracking-wide text-[#14c370] uppercase">Cited</p>
              )}
              <p className="text-sm text-[#dcdcdc]">{block.text}</p>
              <a className="mt-2 inline-block text-sm text-[#14c370]" href={block.source_url} rel="noopener noreferrer" target="_blank">
                {block.source_name} →
              </a>
            </section>
          ))}
        </div>
        <div className="mt-6">
          <p className="text-xs font-bold tracking-wide uppercase">Related tools</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(item.related_tools ?? []).map((kind: string) => (
              <Button key={kind} size="sm" variant="outline" asChild>
                <Link href={`/tools/${kind}`}>{toolByKind(kind)?.name ?? kind}</Link>
              </Button>
            ))}
          </div>
        </div>
      </article>
      {me ? <Composer meId={me.id} libraryItemId={item.id} placeholder="Share this into the feed" /> : null}
      {(comments ?? []).map((c) => (
        <PostCard key={c.id} post={mapPost(c)} meId={me?.id} />
      ))}
    </DeskShell>
  );
}
