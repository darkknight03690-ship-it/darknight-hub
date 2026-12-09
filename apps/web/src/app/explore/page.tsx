import { DeskShell } from "@/components/desk-shell";
import { PostCard } from "@/components/post-card";
import { getCurrentProfile } from "@/lib/current-user";
import { mapPost, POST_SELECT } from "@/lib/posts";
import { createServerSupabase } from "@/lib/supabase/server";

export default async function ExplorePage() {
  const me = await getCurrentProfile();
  const supabase = await createServerSupabase();
  const { data: ranked } = await supabase.rpc("feed_for_you", { p_limit: 25 });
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
        <p className="text-sm text-[#b9b9b9]">Ranked by recency and engagement.</p>
      </header>
      {posts.map((post) => (
        <PostCard key={post.id} post={post} meId={me?.id} />
      ))}
    </DeskShell>
  );
}
