import { notFound } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { Composer } from "@/components/composer";
import { PostCard } from "@/components/post-card";
import { getCurrentProfile } from "@/lib/current-user";
import { mapPost, POST_SELECT } from "@/lib/posts";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function PostPage({ params }: PageProps<"/post/[id]">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const { id } = await params;
  const me = await getCurrentProfile();
  const supabase = await createServerSupabase();
  const { data: row } = await supabase.from("posts").select(POST_SELECT).eq("id", id).maybeSingle();
  if (!row) notFound();
  const post = mapPost(row);
  const { data: replies } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("reply_to_id", id)
    .order("created_at", { ascending: true });

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] px-4 py-4">
        <h1 className="text-xl font-bold">Thread</h1>
      </header>
      <PostCard post={post} meId={me?.id} />
      {me ? <Composer meId={me.id} replyTo={id} placeholder="Write a reply" /> : null}
      {(replies ?? []).map((r) => (
        <PostCard key={r.id} post={mapPost(r)} meId={me?.id} />
      ))}
    </DeskShell>
  );
}
