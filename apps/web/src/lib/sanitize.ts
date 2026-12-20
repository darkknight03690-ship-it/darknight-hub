import DOMPurify from "isomorphic-dompurify";

const URL_RE = /^(https?:)\/\/[^\s]+$/i;

export function sanitizeText(input: string, max = 4000): string {
  const trimmed = input.replace(/\u0000/g, "").trim();
  const withoutTags = DOMPurify.sanitize(trimmed, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
  return withoutTags.slice(0, max);
}

export function sanitizeUrl(input: string | null | undefined): string | null {
  if (!input) return null;
  const value = input.trim();
  if (!URL_RE.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function extractHashtags(body: string): string[] {
  return Array.from(
    new Set(
      [...body.matchAll(/#([A-Za-z][A-Za-z0-9_]{1,48})/g)].map((m) => m[1].toLowerCase()),
    ),
  );
}

export function extractMentions(body: string): string[] {
  return Array.from(
    new Set([...body.matchAll(/@([A-Za-z0-9-]{2,72})/g)].map((m) => m[1].toLowerCase())),
  );
}
