import type { PostView } from "@/components/post-card";

type RawPost = {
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
  author_id: string;
  profiles?: {
    id: string;
    slug: string;
    name: string;
    initials: string;
    account_kind: string;
  } | {
    id: string;
    slug: string;
    name: string;
    initials: string;
    account_kind: string;
  }[] | null;
};

export function mapPost(row: RawPost): PostView {
  const author = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  return {
    id: row.id,
    body: row.body,
    created_at: row.created_at,
    like_count: row.like_count,
    reply_count: row.reply_count,
    repost_count: row.repost_count,
    bookmark_count: row.bookmark_count,
    news_item_id: row.news_item_id,
    library_item_id: row.library_item_id,
    embedded_app_id: row.embedded_app_id,
    author: author ?? {
      id: row.author_id,
      slug: "unknown",
      name: "Unknown",
      initials: "?",
      account_kind: "human",
    },
  };
}

export const POST_SELECT =
  "id, body, created_at, like_count, reply_count, repost_count, bookmark_count, news_item_id, library_item_id, embedded_app_id, author_id, profiles!posts_author_id_fkey (id, slug, name, initials, account_kind)";
