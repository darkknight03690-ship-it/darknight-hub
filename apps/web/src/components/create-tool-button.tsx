"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { createBrowserSupabase } from "@/lib/supabase/client";
import type { ToolKind } from "@/lib/tools/catalog";

export function CreateToolButton({
  kind,
  title,
  seed,
}: {
  kind: ToolKind;
  title: string;
  seed: Record<string, unknown>;
}) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function create() {
    setBusy(true);
    const supabase = createBrowserSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const { data, error } = await supabase
      .from("tool_projects")
      .insert({ owner_id: user.id, tool_kind: kind, title: title.replace(/^EXAMPLE:\s*/, "Untitled: "), data: seed, is_example: false })
      .select("id")
      .single();
    setBusy(false);
    if (error || !data) return;
    router.push(`/tools/${kind}/${data.id}`);
  }

  return (
    <Button size="sm" disabled={busy} onClick={() => void create()}>
      New project
    </Button>
  );
}
