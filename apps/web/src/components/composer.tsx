"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { postCreateSchema } from "@/lib/schemas";
import type { PostMedia } from "@/lib/media";

export function Composer({
  meId,
  replyTo,
  quoteOf,
  newsItemId,
  libraryItemId,
  placeholder = "What is blocking the pack tonight?",
}: {
  meId: string;
  replyTo?: string;
  quoteOf?: { id: string; body: string; name: string };
  newsItemId?: string;
  libraryItemId?: string;
  placeholder?: string;
}) {
  const [body, setBody] = useState("");
  const [media, setMedia] = useState<PostMedia[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const supabase = createBrowserSupabase();
    const next: PostMedia[] = [];
    for (const file of Array.from(files).slice(0, 4)) {
      if (!file.type.startsWith("image/")) {
        setError("Images only in the composer. Use chat for files.");
        continue;
      }
      const path = `${meId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]+/g, "-")}`;
      const { error: upErr } = await supabase.storage.from("post-media").upload(path, file, { upsert: false });
      if (upErr) {
        setError(upErr.message);
        return;
      }
      next.push({ bucket: "post-media", path, name: file.name, mime: file.type });
    }
    setMedia((current) => [...current, ...next].slice(0, 4));
  }

  async function submit() {
    setBusy(true);
    setError(null);
    const parsed = postCreateSchema.safeParse({
      body,
      replyToId: replyTo,
      quoteOfId: quoteOf?.id,
      newsItemId,
      libraryItemId,
      media,
    });
    if (!parsed.success) {
      setBusy(false);
      setError(parsed.error.issues[0]?.message ?? "Check the note.");
      return;
    }
    const response = await fetch("/api/posts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    const json = (await response.json()) as { error?: string };
    setBusy(false);
    if (!response.ok) {
      setError(json.error ?? "Could not post.");
      return;
    }
    setBody("");
    setMedia([]);
    router.refresh();
  }

  return (
    <form
      className="border-b border-[#262626] p-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      {quoteOf ? (
        <p className="mb-3 rounded-xl border border-[#262626] bg-[#161616] p-3 text-sm text-[#c8c8c8]">
          Quoting {quoteOf.name}: {quoteOf.body.slice(0, 160)}
        </p>
      ) : null}
      <label className="sr-only" htmlFor={`composer-${meId}`}>
        Write a post
      </label>
      <Textarea
        id={`composer-${meId}`}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder}
        maxLength={4000}
        className="min-h-24 bg-[#0e0e0e] text-base leading-6"
      />
      {media.length ? (
        <ul className="mt-2 flex flex-wrap gap-2 text-xs text-[#c8c8c8]">
          {media.map((item) => (
            <li key={item.path} className="rounded-full border border-[#333] px-2 py-1">
              {item.name}
            </li>
          ))}
        </ul>
      ) : null}
      {error ? <p className="mt-2 text-sm text-red-400">{error}</p> : null}
      <div className="mt-3 flex items-center justify-between gap-2">
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm text-[#c8c8c8]">
          <ImagePlus className="size-4" aria-hidden />
          Image
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            multiple
            className="sr-only"
            onChange={(e) => void onFiles(e.target.files)}
          />
        </label>
        <Button type="submit" disabled={busy}>
          {replyTo ? "Reply" : "Post"}
        </Button>
      </div>
    </form>
  );
}
