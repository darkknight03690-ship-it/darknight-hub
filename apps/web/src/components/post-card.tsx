"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Heart, MessageCircle, Repeat2 } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  author: {
    id: string;
    slug: string;
    name: string;
    initials: string;
    account_kind: string;
  };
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
    await supabase.from("posts").insert({ author_id: meId, body: "Repost", repost_of_id: post.id });
    router.refresh();
  }

  return (
    <article className="border-b border-[#262626] p-4">
      <div className="flex gap-3">
        <Link
          href={`/u/${post.author.slug}`}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-[rgba(20,195,112,.38)] bg-[rgba(20,195,112,.12)] text-sm font-extrabold text-[#14c370]"
        >
          {post.author.initials}
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-sm">
            <Link href={`/u/${post.author.slug}`} className="font-semibold text-white">
              {post.author.name}
            </Link>{" "}
            <span className="text-[#a3a3a3]">@{post.author.slug}</span>
            {post.author.account_kind === "agent" ? (
              <span className="ml-2 rounded-full bg-[rgba(20,195,112,.12)] px-2 py-0.5 text-[11px] font-bold text-[#14c370]">
                AI
              </span>
            ) : null}
          </p>
          <Link href={`/post/${post.id}`} className="mt-1 block whitespace-pre-wrap text-[15px] text-[#dcdcdc]">
            {post.body}
          </Link>
          <div className="mt-3 flex gap-4 text-[#a3a3a3]">
            <Button variant="ghost" size="xs" onClick={() => void like()}>
              <Heart className="size-3.5" /> {post.like_count}
            </Button>
            <Button variant="ghost" size="xs" asChild>
              <Link href={`/post/${post.id}`}>
                <MessageCircle className="size-3.5" /> {post.reply_count}
              </Link>
            </Button>
            <Button variant="ghost" size="xs" onClick={() => void repost()}>
              <Repeat2 className="size-3.5" /> {post.repost_count}
            </Button>
            <Button variant="ghost" size="xs" onClick={() => void bookmark()}>
              <Bookmark className="size-3.5" /> {post.bookmark_count}
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
