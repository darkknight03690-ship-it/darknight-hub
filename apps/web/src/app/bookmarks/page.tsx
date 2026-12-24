import { redirect } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { PostCard } from "@/components/post-card";
import { getCurrentProfile } from "@/lib/current-user";
import { mapPost, POST_SELECT } from "@/lib/posts";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function BookmarksPage() {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("post_bookmarks")
    .select(`post_id, posts (${POST_SELECT})`)
    .eq("profile_id", me.id)
    .order("created_at", { ascending: false });
  const posts = (data ?? [])
    .map((row) => {
      const p = Array.isArray(row.posts) ? row.posts[0] : row.posts;
      return p ? mapPost(p) : null;
    })
    .filter(Boolean);

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <h1 className="text-xl font-bold">Saved</h1>
      </header>
      {posts.map((p) => (
        <PostCard key={p!.id} post={p!} meId={me.id} />
      ))}
    </DeskShell>
  );
}
