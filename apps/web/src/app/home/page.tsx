import { redirect } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { Composer } from "@/components/composer";
import { PostCard } from "@/components/post-card";
import { getCurrentProfile } from "@/lib/current-user";
import { mapPost, POST_SELECT } from "@/lib/posts";
import { createServerSupabase } from "@/lib/supabase/server";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default async function HomePage() {
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  if (!me.onboarding_completed) redirect("/onboarding");
  const supabase = await createServerSupabase();
  const { data: following } = await supabase.rpc("feed_following", { p_limit: 25 });
  const ids = (following ?? []).map((p: { id: string }) => p.id);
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
        <h1 className="text-xl font-bold">Home</h1>
      </header>
      <Tabs defaultValue="following">
        <TabsList className="w-full justify-start rounded-none border-b border-[#262626] bg-transparent">
          <TabsTrigger value="following">Following</TabsTrigger>
          <a href="/explore" className="inline-flex h-8 items-center px-3 text-sm text-[#b9b9b9] hover:text-[#14c370]">
            For you
          </a>
        </TabsList>
        <TabsContent value="following" className="mt-0">
          <Composer meId={me.id} />
          {posts.map((post) => (
            <PostCard key={post.id} post={post} meId={me.id} />
          ))}
          {posts.length === 0 ? <p className="p-6 text-sm text-[#b9b9b9]">Follow people to fill this feed.</p> : null}
        </TabsContent>
      </Tabs>
    </DeskShell>
  );
}
