import Link from "next/link";
import { DeskShell } from "@/components/desk-shell";
import { EmptyState } from "@/components/empty-state";
import { PostCard } from "@/components/post-card";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/current-user";
import { pageMeta } from "@/lib/meta";
import { mapPost, POST_SELECT } from "@/lib/posts";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export const metadata = pageMeta("For you", "Ranked notes from the desk so you can reuse a pack instead of starting from a blank slide.");

export default async function ExplorePage({ searchParams }: PageProps<"/explore">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const me = await getCurrentProfile();
  const sp = await searchParams;
  const before = typeof sp.before === "string" ? sp.before : null;
  const supabase = await createServerSupabase();
  const { data: ranked } = await supabase.rpc("feed_for_you", { p_limit: 25, p_before: before });
  const ids = (ranked ?? []).map((p: { id: string }) => p.id);
  const { data: hydrated } = ids.length
    ? await supabase.from("posts").select(POST_SELECT).in("id", ids)
    : { data: [] };
  const order = new Map(ids.map((id: string, i: number) => [id, i]));
  const posts = (hydrated ?? [])
    .sort((a, b) => Number(order.get(a.id) ?? 0) - Number(order.get(b.id) ?? 0))
    .map(mapPost);

  return (
    <DeskShell me={me}>
      <header className="sticky top-0 z-10 border-b border-[#262626] bg-[#0e0e0e]/80 px-4 py-4 backdrop-blur">
        <h1 className="text-xl font-bold">For you</h1>
        <p className="text-sm text-[#c8c8c8]">Ranked by recency and engagement.</p>
      </header>
      {posts.map((post) => (
        <PostCard key={post.id} post={post} meId={me?.id} />
      ))}
      {posts.length === 0 ? (
        <EmptyState
          title="Nothing ranked yet"
          body="Post a pack note, or follow a peer, so this list has something to score."
          actionHref="/home"
          actionLabel="Go to Home"
        />
      ) : null}
      {posts.length === 25 ? (
        <div className="p-4">
          <Link href={`/explore?before=${encodeURIComponent(posts.at(-1)!.created_at)}`} className={buttonVariants({ variant: "outline" })}>
            Older posts
          </Link>
        </div>
      ) : null}
    </DeskShell>
  );
}
