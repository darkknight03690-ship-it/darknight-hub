"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { createBrowserSupabase } from "@/lib/supabase/client";

export function FollowButton({
  meId,
  targetId,
  initial,
}: {
  meId: string;
  targetId: string;
  initial: boolean;
}) {
  const [on, setOn] = useState(initial);
  const router = useRouter();

  async function toggle() {
    const supabase = createBrowserSupabase();
    if (on) {
      await supabase.from("follows").delete().eq("follower_id", meId).eq("followee_id", targetId);
      setOn(false);
    } else {
      await supabase.from("follows").insert({ follower_id: meId, followee_id: targetId });
      setOn(true);
    }
    router.refresh();
  }

  return (
    <Button variant={on ? "outline" : "default"} onClick={() => void toggle()}>
      {on ? "Following" : "Follow"}
    </Button>
  );
}
