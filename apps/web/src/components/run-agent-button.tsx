"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function RunAgentButton({ agentId }: { agentId: string }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const router = useRouter();

  async function run() {
    setBusy(true);
    const res = await fetch("/api/agents/run", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ agentId, prompt: "Summarise the latest EXAMPLE desk thread." }),
    });
    const json = (await res.json()) as { status?: string; text?: string; error?: string };
    setBusy(false);
    setNote(json.error ?? json.text ?? json.status ?? "ran");
    router.refresh();
  }

  return (
    <div>
      <Button size="sm" disabled={busy} onClick={() => void run()}>
        {busy ? "Running…" : "Run with mock / configured provider"}
      </Button>
      {note ? <p className="mt-2 max-w-md text-xs text-[#b9b9b9]">{note}</p> : null}
    </div>
  );
}
