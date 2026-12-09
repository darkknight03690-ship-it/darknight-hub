"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { createBrowserSupabase } from "@/lib/supabase/client";

export function InstallAppButton({ appId }: { appId: string }) {
  const [done, setDone] = useState(false);
  async function install() {
    const supabase = createBrowserSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("web_app_installs").upsert({ app_id: appId, profile_id: user.id });
    setDone(true);
  }
  return (
    <Button size="sm" onClick={() => void install()} disabled={done}>
      {done ? "Installed" : "Install"}
    </Button>
  );
}
