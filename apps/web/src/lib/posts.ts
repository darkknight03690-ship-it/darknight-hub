import type { PostView } from "@/components/post-card";
import type { PostMedia } from "@/lib/media";

type Author = {
  id: string;
  slug: string;
  name: string;
  initials: string;
  account_kind: string;
  avatar_path?: string | null;
};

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
  quote_of_id: string | null;
  media: PostMedia[] | null;
  author_id: string;
  profiles?: Author | Author[] | null;
  quote_of?: {
    id: string;
    body: string;
    author_id: string;
    profiles?: Author | Author[] | null;
  } | {
    id: string;
    body: string;
    author_id: string;
    profiles?: Author | Author[] | null;
  }[] | null;
};

function one<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

export function mapPost(row: RawPost): PostView {
  const author = one(row.profiles);
  const quote = one(row.quote_of);
  const quoteAuthor = quote ? one(quote.profiles) : null;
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
    quote_of_id: row.quote_of_id,
    media: row.media ?? [],
    author: author ?? {
      id: row.author_id,
      slug: "unknown",
      name: "Unknown",
      initials: "?",
      account_kind: "human",
      avatar_path: null,
    },
    quote: quote
      ? {
          id: quote.id,
          body: quote.body,
          author: quoteAuthor ?? {
            id: quote.author_id,
            slug: "unknown",
            name: "Unknown",
            initials: "?",
            account_kind: "human",
          },
        }
      : null,
  };
}

export const POST_SELECT =
  "id, body, created_at, like_count, reply_count, repost_count, bookmark_count, news_item_id, library_item_id, embedded_app_id, quote_of_id, media, author_id, profiles!author_id (id, slug, name, initials, account_kind, avatar_path), quote_of:posts!quote_of_id (id, body, author_id, profiles!author_id (id, slug, name, initials, account_kind))";
