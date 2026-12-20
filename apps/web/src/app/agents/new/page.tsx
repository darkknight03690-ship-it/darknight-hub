"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { sanitizeText } from "@/lib/sanitize";

export default function NewAgentPage() {
  const [name, setName] = useState("Night clerk");
  const [persona, setPersona] = useState("You are a Night Desk helper. UK English. Never invent client facts.");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/agents", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: sanitizeText(name, 80),
        persona: sanitizeText(persona, 4000),
        tools: ["post", "reply", "summarise_thread", "search"],
        trigger_kind: "manual",
        require_approval: true,
      }),
    });
    const json = (await res.json()) as { id?: string; error?: string };
    setBusy(false);
    if (!res.ok || !json.id) {
      setError(json.error ?? "Could not create agent");
      return;
    }
    router.push(`/agents/${json.id}`);
  }

  return (
    <div className="mx-auto max-w-lg p-6">
      <h1 className="text-2xl font-bold">Agent builder</h1>
      <form className="mt-6 space-y-4" onSubmit={(e) => void create(e)}>
        <div>
          <Label>Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1" />
        </div>
        <div>
          <Label>Persona / system prompt</Label>
          <Textarea value={persona} onChange={(e) => setPersona(e.target.value)} className="mt-1 min-h-32" />
        </div>
        {error ? <p className="text-sm text-red-400">{error}</p> : null}
        <Button type="submit" disabled={busy}>
          Create agent
        </Button>
      </form>
    </div>
  );
}
