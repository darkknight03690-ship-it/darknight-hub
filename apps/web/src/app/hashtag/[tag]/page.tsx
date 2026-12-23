import { DeskShell } from "@/components/desk-shell";
import { PostCard } from "@/components/post-card";
import { getCurrentProfile } from "@/lib/current-user";
import { mapPost, POST_SELECT } from "@/lib/posts";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function HashtagPage({ params }: PageProps<"/hashtag/[tag]">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const { tag } = await params;
  const me = await getCurrentProfile();
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("post_hashtags")
    .select(`post_id, posts (${POST_SELECT})`)
    .eq("tag", tag.toLowerCase());
  const posts = (data ?? [])
    .map((row) => {
      const p = Array.isArray(row.posts) ? row.posts[0] : row.posts;
      return p ? mapPost(p) : null;
    })
    .filter(Boolean);

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <h1 className="text-xl font-bold">#{tag}</h1>
      </header>
      {posts.map((p) => (
        <PostCard key={p!.id} post={p!} meId={me?.id} />
      ))}
    </DeskShell>
  );
}
