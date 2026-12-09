"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { createBrowserSupabase } from "@/lib/supabase/client";

export function SaveLibraryButton({ itemId, saved }: { itemId: string; saved: boolean }) {
  const [isSaved, setSaved] = useState(saved);
  const [note, setNote] = useState<string | null>(null);

  async function toggle() {
    const supabase = createBrowserSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setNote("Sign in to save");
      return;
    }
    if (isSaved) {
      const { error } = await supabase.from("library_saves").delete().eq("item_id", itemId).eq("profile_id", user.id);
      if (!error) setSaved(false);
      setNote(error ? error.message : "Removed from saved");
      return;
    }
    const { error } = await supabase.from("library_saves").insert({ item_id: itemId, profile_id: user.id });
    if (!error) setSaved(true);
    setNote(error ? error.message : "Saved to your library");
  }

  return (
    <div>
      <Button size="sm" variant={isSaved ? "secondary" : "outline"} onClick={() => void toggle()}>
        {isSaved ? "Saved" : "Save"}
      </Button>
      {note ? <p className="mt-1 text-xs text-[#a3a3a3]">{note}</p> : null}
    </div>
  );
}
