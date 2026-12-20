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

export function MessageButton({ targetId }: { targetId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function open() {
    setBusy(true);
    setError(null);
    const supabase = createBrowserSupabase();
    const { data, error: err } = await supabase.rpc("open_or_create_dm", { p_other: targetId });
    setBusy(false);
    if (err || !data) {
      setError(err?.message ?? "Could not open the conversation.");
      return;
    }
    router.push(`/messages/${data}`);
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Button variant="outline" disabled={busy} onClick={() => void open()}>
        Message
      </Button>
      {error ? <span className="text-xs text-red-400">{error}</span> : null}
    </span>
  );
}

export function SafetyButtons({
  meId,
  targetId,
  blocked,
  muted,
}: {
  meId: string;
  targetId: string;
  blocked: boolean;
  muted: boolean;
}) {
  const [blockOn, setBlockOn] = useState(blocked);
  const [muteOn, setMuteOn] = useState(muted);
  const [reportNote, setReportNote] = useState<string | null>(null);
  const router = useRouter();

  async function toggleBlock() {
    const supabase = createBrowserSupabase();
    if (blockOn) {
      await supabase.from("blocks").delete().eq("blocker_id", meId).eq("blocked_id", targetId);
      setBlockOn(false);
    } else {
      await supabase.from("blocks").insert({ blocker_id: meId, blocked_id: targetId });
      setBlockOn(true);
    }
    router.refresh();
  }

  async function toggleMute() {
    const supabase = createBrowserSupabase();
    if (muteOn) {
      await supabase.from("mutes").delete().eq("muter_id", meId).eq("muted_id", targetId);
      setMuteOn(false);
    } else {
      await supabase.from("mutes").insert({ muter_id: meId, muted_id: targetId });
      setMuteOn(true);
    }
    router.refresh();
  }

  async function report() {
    const response = await fetch("/api/reports", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        targetType: "profile",
        targetId,
        reason: "Reported from a consultant profile. Review the public About and posts.",
      }),
    });
    const json = (await response.json()) as { error?: string };
    setReportNote(response.ok ? "Report sent to moderators." : json.error ?? "Could not send the report.");
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="ghost" size="sm" onClick={() => void toggleBlock()}>
        {blockOn ? "Unblock" : "Block"}
      </Button>
      <Button variant="ghost" size="sm" onClick={() => void toggleMute()}>
        {muteOn ? "Unmute" : "Mute"}
      </Button>
      <Button variant="ghost" size="sm" onClick={() => void report()}>
        Report
      </Button>
      {reportNote ? <p className="w-full text-xs text-[#b9b9b9]">{reportNote}</p> : null}
    </div>
  );
}
