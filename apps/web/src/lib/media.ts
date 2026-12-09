export function publicObjectUrl(bucket: string, path: string | null | undefined) {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${path}`;
}

export type ChatAttachment = {
  path: string;
  name: string;
  mime: string;
  size: number;
};

export type PostMedia = {
  bucket?: string;
  path: string;
  name?: string;
  mime?: string;
};
