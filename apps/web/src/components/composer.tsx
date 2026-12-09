"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { sanitizeText } from "@/lib/sanitize";

export function Composer({
  meId,
  replyTo,
  newsItemId,
  libraryItemId,
  placeholder = "What’s on the desk tonight?",
}: {
  meId: string;
  replyTo?: string;
  newsItemId?: string;
  libraryItemId?: string;
  placeholder?: string;
}) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function submit() {
    setBusy(true);
    setError(null);
    const supabase = createBrowserSupabase();
    const { error: err } = await supabase.from("posts").insert({
      author_id: meId,
      body: sanitizeText(body),
      reply_to_id: replyTo ?? null,
      news_item_id: newsItemId ?? null,
      library_item_id: libraryItemId ?? null,
    });
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    setBody("");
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
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder}
        maxLength={4000}
        className="min-h-24 bg-[#0e0e0e]"
      />
      {error ? <p className="mt-2 text-sm text-red-400">{error}</p> : null}
      <div className="mt-3 flex justify-end">
        <Button type="submit" disabled={busy || body.trim().length === 0}>
          {replyTo ? "Reply" : "Post"}
        </Button>
      </div>
    </form>
  );
}
