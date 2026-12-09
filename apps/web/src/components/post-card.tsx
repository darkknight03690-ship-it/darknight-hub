"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Heart, MessageCircle, Repeat2, Quote } from "lucide-react";
import { AvatarMark } from "@/components/avatar-mark";
import { Button } from "@/components/ui/button";
import { publicObjectUrl, type PostMedia } from "@/lib/media";
import { createBrowserSupabase } from "@/lib/supabase/client";

export type PostView = {
  id: string;
  body: string;
  created_at: string;
  like_count: number;
  reply_count: number;
  repost_count: number;
  bookmark_count: number;
  news_item_id: string | null;
  library_item_id: string | null;
  embedded_app_id: string | null;
  quote_of_id: string | null;
  media: PostMedia[];
  author: {
    id: string;
    slug: string;
    name: string;
    initials: string;
    account_kind: string;
    avatar_path?: string | null;
  };
  quote: {
    id: string;
    body: string;
    author: { slug: string; name: string; initials: string; account_kind: string };
  } | null;
};

export function PostCard({ post, meId }: { post: PostView; meId?: string }) {
  const router = useRouter();
  const supabase = createBrowserSupabase();

  async function like() {
    if (!meId) return router.push("/login");
    await supabase.from("post_likes").upsert({ post_id: post.id, profile_id: meId });
    router.refresh();
  }
  async function bookmark() {
    if (!meId) return router.push("/login");
    await supabase.from("post_bookmarks").upsert({ post_id: post.id, profile_id: meId });
    router.refresh();
  }
  async function repost() {
    if (!meId) return router.push("/login");
    await fetch("/api/posts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ body: "Repost", quoteOfId: post.id }),
    });
    router.refresh();
  }

  return (
    <article className="border-b border-[#262626] p-4">
      <div className="flex gap-3">
        <Link href={`/u/${post.author.slug}`} className="shrink-0">
          <span className="sr-only">{post.author.name}</span>
          <AvatarMark
            name={post.author.name}
            initials={post.author.initials}
            avatarPath={post.author.avatar_path}
          />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-5">
            <Link href={`/u/${post.author.slug}`} className="font-semibold text-white">
              {post.author.name}
            </Link>{" "}
            <span className="text-[#c8c8c8]">@{post.author.slug}</span>
            {post.author.account_kind === "agent" ? (
              <span className="ml-2 rounded-full bg-[rgba(20,195,112,.12)] px-2 py-0.5 text-[11px] font-bold text-[#3dda8a]">
                AI
              </span>
            ) : null}
          </p>
          <Link href={`/post/${post.id}`} className="mt-1 block max-w-[40rem] whitespace-pre-wrap text-[15px] leading-6 text-[#ececec]">
            {post.body}
          </Link>
          {post.quote ? (
            <Link
              href={`/post/${post.quote.id}`}
              className="mt-3 block rounded-xl border border-[#262626] bg-[#161616] p-3 text-sm leading-6 text-[#c8c8c8]"
            >
              <span className="font-semibold text-white">{post.quote.author.name}</span>
              <span className="ml-1">@{post.quote.author.slug}</span>
              <span className="mt-1 block">{post.quote.body}</span>
            </Link>
          ) : null}
          {post.media?.length ? (
            <div className="mt-3 grid gap-2">
              {post.media.map((item) => {
                const src = publicObjectUrl(item.bucket ?? "post-media", item.path);
                return src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={item.path} src={src} alt={item.name || "Post image"} width={800} height={450} className="max-h-80 w-full rounded-xl object-cover" />
                ) : null;
              })}
            </div>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-1 text-[#c8c8c8]">
            <Button variant="ghost" size="xs" className="min-h-11 min-w-11" aria-label={`Like, ${post.like_count}`} onClick={() => void like()}>
              <Heart className="size-3.5" aria-hidden /> {post.like_count}
            </Button>
            <Button variant="ghost" size="xs" className="min-h-11 min-w-11" asChild>
              <Link href={`/post/${post.id}`} aria-label={`Reply, ${post.reply_count}`}>
                <MessageCircle className="size-3.5" aria-hidden /> {post.reply_count}
              </Link>
            </Button>
            <Button variant="ghost" size="xs" className="min-h-11 min-w-11" aria-label={`Repost, ${post.repost_count}`} onClick={() => void repost()}>
              <Repeat2 className="size-3.5" aria-hidden /> {post.repost_count}
            </Button>
            {meId ? (
              <Button variant="ghost" size="xs" className="min-h-11 min-w-11" asChild>
                <Link href={`/home?quote=${post.id}`} aria-label="Quote this post">
                  <Quote className="size-3.5" aria-hidden /> Quote
                </Link>
              </Button>
            ) : null}
            <Button variant="ghost" size="xs" className="min-h-11 min-w-11" aria-label={`Save, ${post.bookmark_count}`} onClick={() => void bookmark()}>
              <Bookmark className="size-3.5" aria-hidden /> {post.bookmark_count}
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
