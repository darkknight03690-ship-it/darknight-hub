"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createBrowserSupabase } from "@/lib/supabase/client";

export function ShareToolButton({ projectId }: { projectId: string }) {
  const [slug, setSlug] = useState("");
  const [note, setNote] = useState<string | null>(null);

  async function share() {
    const supabase = createBrowserSupabase();
    const handle = slug.replace(/^@/, "").trim();
    const { data: profile } = await supabase.from("profiles").select("id, name").eq("slug", handle).maybeSingle();
    if (!profile) {
      setNote("No member with that @handle");
      return;
    }
    const { error } = await supabase.from("tool_shares").upsert({
      project_id: projectId,
      profile_id: profile.id,
      role: "editor",
    });
    setNote(error ? error.message : `Shared with ${profile.name}`);
  }

  return (
    <div className="mt-4 rounded-[18px] border border-[#262626] bg-[#161616] p-3">
      <Label>Share with a teammate (their @handle)</Label>
      <div className="mt-2 flex gap-2">
        <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="night-e2e" />
        <Button size="sm" variant="outline" onClick={() => void share()}>
          Share
        </Button>
      </div>
      {note ? <p className="mt-2 text-xs text-[#a3a3a3]">{note}</p> : null}
    </div>
  );
}
