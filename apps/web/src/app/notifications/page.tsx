"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { EmptyState } from "@/components/empty-state";
import { createBrowserSupabase } from "@/lib/supabase/client";

type Note = {
  id: string;
  kind: string;
  body: string;
  created_at: string;
  read_at: string | null;
};

export default function NotificationsPage() {
  const router = useRouter();
  const [me, setMe] = useState<{ id: string; slug: string; name: string; initials: string; app_role: string; account_kind: string } | null>(null);
  const [items, setItems] = useState<Note[]>([]);

  useEffect(() => {
    const supabase = createBrowserSupabase();
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    void (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        router.push("/login");
        return;
      }
      const { data: profile } = await supabase.from("profiles").select("*").eq("id", auth.user.id).single();
      if (!profile || cancelled) return;
      setMe(profile);
      const { data } = await supabase
        .from("notifications")
        .select("id, kind, body, created_at, read_at")
        .eq("profile_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(50);
      setItems(data ?? []);
      await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("profile_id", profile.id).is("read_at", null);
      channel = supabase
        .channel(`alerts-page-${profile.id}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "notifications", filter: `profile_id=eq.${profile.id}` },
          (payload) => {
            setItems((current) => [payload.new as Note, ...current]);
          },
        )
        .subscribe();
    })();
    return () => {
      cancelled = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [router]);

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <h1 className="text-xl font-bold">Alerts</h1>
        <p className="mt-1 text-sm text-[#c8c8c8]">Follows, replies and messages land here in real time.</p>
      </header>
      {items.length === 0 ? (
        <EmptyState title="Quiet desk" body="When a peer replies or messages you, it shows here so you do not miss a handover." />
      ) : (
        <ul>
          {items.map((n) => (
            <li key={n.id} className="border-b border-[#262626] p-4 text-sm leading-6">
              <p className="font-semibold capitalize">{n.kind.replace("_", " ")}</p>
              <p className="text-[#c8c8c8]">{n.body}</p>
              <p className="text-xs text-[#c8c8c8]">{new Date(n.created_at).toUTCString()}</p>
            </li>
          ))}
        </ul>
      )}
    </DeskShell>
  );
}
