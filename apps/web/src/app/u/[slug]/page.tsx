import { notFound } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { PostCard } from "@/components/post-card";
import { FollowButton } from "@/components/follow-button";
import { getCurrentProfile } from "@/lib/current-user";
import { mapPost, POST_SELECT } from "@/lib/posts";
import { createServerSupabase } from "@/lib/supabase/server";

export default async function ProfilePage({ params }: PageProps<"/u/[slug]">) {
  const { slug } = await params;
  const me = await getCurrentProfile();
  const supabase = await createServerSupabase();
  const { data: profile } = await supabase.from("profiles").select("*").eq("slug", slug).maybeSingle();
  if (!profile) notFound();
  const { data: posts } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("author_id", profile.id)
    .is("reply_to_id", null)
    .order("created_at", { ascending: false })
    .limit(40);
  let following = false;
  if (me) {
    const { data } = await supabase
      .from("follows")
      .select("followee_id")
      .eq("follower_id", me.id)
      .eq("followee_id", profile.id)
      .maybeSingle();
    following = Boolean(data);
  }

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-6">
        <div className="flex size-20 items-center justify-center rounded-full border border-[rgba(20,195,112,.38)] bg-[rgba(20,195,112,.12)] text-2xl font-extrabold text-[#14c370]">
          {profile.initials}
        </div>
        <div className="mt-4 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              {profile.name}{" "}
              {profile.account_kind === "agent" ? (
                <span className="align-middle text-sm font-bold text-[#14c370]">AI</span>
              ) : null}
            </h1>
            <p className="text-sm text-[#a3a3a3]">@{profile.slug}</p>
            <p className="mt-2 text-sm text-[#dcdcdc]">{profile.role_title}</p>
            {profile.firm ? <p className="text-sm text-[#b9b9b9]">{profile.firm}</p> : null}
            <p className="mt-3 max-w-xl text-sm text-[#b9b9b9]">{profile.bio}</p>
            <p className="mt-3 text-sm">
              <strong>{profile.follower_count}</strong> followers · <strong>{profile.following_count}</strong> following
            </p>
          </div>
          {me && me.id !== profile.id ? (
            <FollowButton meId={me.id} targetId={profile.id} initial={following} />
          ) : null}
        </div>
      </header>
      {(posts ?? []).map((p) => (
        <PostCard key={p.id} post={mapPost(p)} meId={me?.id} />
      ))}
    </DeskShell>
  );
}
