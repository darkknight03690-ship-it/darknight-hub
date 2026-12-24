import Link from "next/link";
import { redirect } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { Composer } from "@/components/composer";
import { EmptyState } from "@/components/empty-state";
import { PostCard } from "@/components/post-card";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/current-user";
import { pageMeta } from "@/lib/meta";
import { mapPost, POST_SELECT } from "@/lib/posts";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export const metadata = pageMeta("Home", "Reuse a pack. Ask a peer. Keep the handover on the desk.");

export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  if (!me.onboarding_completed) redirect("/onboarding");
  const sp = await searchParams;
  const quoteId = typeof sp.quote === "string" ? sp.quote : null;
  const before = typeof sp.before === "string" ? sp.before : null;
  const supabase = await createServerSupabase();
  const { data: following } = await supabase.rpc("feed_following", { p_limit: 25, p_before: before });
  const ids = (following ?? []).map((p: { id: string }) => p.id);
  const { data: hydrated } = ids.length
    ? await supabase.from("posts").select(POST_SELECT).in("id", ids)
    : { data: [] };
  const order = new Map(ids.map((id: string, i: number) => [id, i]));
  const posts = (hydrated ?? [])
    .sort((a, b) => Number(order.get(a.id) ?? 0) - Number(order.get(b.id) ?? 0))
    .map(mapPost);
  const quote = quoteId ? posts.find((p) => p.id === quoteId) : null;
  let quoteMeta = quote ? { id: quote.id, body: quote.body, name: quote.author.name } : null;
  if (quoteId && !quoteMeta) {
    const { data: row } = await supabase.from("posts").select(POST_SELECT).eq("id", quoteId).maybeSingle();
    if (row) {
      const mapped = mapPost(row);
      quoteMeta = { id: mapped.id, body: mapped.body, name: mapped.author.name };
    }
  }

  return (
    <DeskShell me={me}>
      <header className="sticky top-0 z-10 border-b border-[#262626] bg-[#0e0e0e]/90 px-4 py-4 backdrop-blur">
        <h1 className="text-xl font-bold">Home</h1>
        <p className="mt-1 text-sm text-[#c8c8c8]">Reuse a pack. Ask a peer. Keep the handover on the desk.</p>
      </header>
      <nav aria-label="Feed" className="flex border-b border-[#262626]">
        <Link href="/home" className="inline-flex min-h-11 items-center border-b-2 border-[#14c370] px-4 text-sm font-semibold">
          Following
        </Link>
        <Link href="/explore" className="inline-flex min-h-11 items-center px-4 text-sm text-[#c8c8c8] hover:text-[#3dda8a]">
          For you
        </Link>
      </nav>
      <Composer meId={me.id} quoteOf={quoteMeta ?? undefined} />
      {posts.map((post) => (
        <PostCard key={post.id} post={post} meId={me.id} />
      ))}
      {posts.length === 0 ? (
        <EmptyState
          title="Your night feed is empty"
          body="Follow a peer so their pack notes land here instead of dying in a private thread."
          actionHref="/search"
          actionLabel="Find a peer"
        />
      ) : null}
      {posts.length === 25 ? (
        <div className="p-4">
          <Link href={`/home?before=${encodeURIComponent(posts.at(-1)!.created_at)}`} className={buttonVariants({ variant: "outline" })}>
            Older posts
          </Link>
        </div>
      ) : null}
    </DeskShell>
  );
}
