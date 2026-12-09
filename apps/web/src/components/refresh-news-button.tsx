"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function RefreshNewsButton() {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const router = useRouter();

  async function run() {
    setBusy(true);
    setNote(null);
    const res = await fetch("/api/news/refresh", { method: "POST" });
    const json = (await res.json()) as { inserted?: number; error?: string; errors?: string[] };
    setBusy(false);
    setNote(json.error ?? `Cached ${json.inserted ?? 0} items`);
    router.refresh();
  }

  return (
    <div className="text-right">
      <Button size="sm" variant="outline" disabled={busy} onClick={() => void run()}>
        {busy ? "Fetching…" : "Refresh feeds"}
      </Button>
      {note ? <p className="mt-1 text-xs text-[#a3a3a3]">{note}</p> : null}
    </div>
  );
}
