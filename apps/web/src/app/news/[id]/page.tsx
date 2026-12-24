import { notFound } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { Composer } from "@/components/composer";
import { PostCard } from "@/components/post-card";
import { getCurrentProfile } from "@/lib/current-user";
import { mapPost, POST_SELECT } from "@/lib/posts";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function NewsItemPage({ params }: PageProps<"/news/[id]">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const { id } = await params;
  const me = await getCurrentProfile();
  const supabase = await createServerSupabase();
  const { data: item } = await supabase
    .from("news_items")
    .select("*, news_sources ( name, homepage_url )")
    .eq("id", id)
    .maybeSingle();
  if (!item) notFound();
  const source = Array.isArray(item.news_sources) ? item.news_sources[0] : item.news_sources;
  const { data: comments } = await supabase.from("posts").select(POST_SELECT).eq("news_item_id", id).order("created_at");

  return (
    <DeskShell me={me}>
      <article className="border-b border-[#262626] p-6">
        <p className="text-xs font-semibold tracking-wide text-[#14c370] uppercase">{source?.name}</p>
        <h1 className="mt-2 text-2xl font-bold">{item.title}</h1>
        <p className="mt-2 text-sm text-[#a3a3a3]">
          {item.published_at ? new Date(item.published_at).toUTCString() : "Published time not supplied by the feed"}
        </p>
        <p className="mt-4 text-sm text-[#dcdcdc]">{String(item.summary ?? "").replace(/<[^>]+>/g, "")}</p>
        <a className="mt-4 inline-block text-[#14c370]" href={item.url} rel="noopener noreferrer" target="_blank">
          Read on the original site →
        </a>
      </article>
      <h2 className="px-4 pt-4 text-sm font-bold tracking-wide uppercase">Share or comment</h2>
      {me ? (
        <Composer
          meId={me.id}
          newsItemId={id}
          placeholder={`Share this ${source?.name ?? "story"} into the feed`}
        />
      ) : (
        <p className="p-4 text-sm text-[#b9b9b9]">Sign in to share or comment.</p>
      )}
      {(comments ?? []).map((c) => (
        <PostCard key={c.id} post={mapPost(c)} meId={me?.id} />
      ))}
    </DeskShell>
  );
}
