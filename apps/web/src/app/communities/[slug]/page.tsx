import { notFound } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { PostCard } from "@/components/post-card";
import { getCurrentProfile } from "@/lib/current-user";
import { mapPost, POST_SELECT } from "@/lib/posts";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function CommunityPage({ params }: PageProps<"/communities/[slug]">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const { slug } = await params;
  const me = await getCurrentProfile();
  const supabase = await createServerSupabase();
  const { data: community } = await supabase.from("communities").select("*").eq("slug", slug).maybeSingle();
  if (!community) notFound();
  const { data: posts } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("community_id", community.id)
    .order("created_at", { ascending: false });
  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <h1 className="text-xl font-bold">{community.name}</h1>
        <p className="text-sm text-[#b9b9b9]">{community.description}</p>
      </header>
      {(posts ?? []).map((p) => (
        <PostCard key={p.id} post={mapPost(p)} meId={me?.id} />
      ))}
    </DeskShell>
  );
}
