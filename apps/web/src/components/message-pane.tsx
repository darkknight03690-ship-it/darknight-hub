"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { sanitizeText } from "@/lib/sanitize";

type Msg = {
  id: string;
  body: string;
  created_at: string;
  sender_id: string;
  profiles?: { name: string; slug: string } | { name: string; slug: string }[] | null;
};

export function MessagePane({
  conversationId,
  meId,
  initial,
}: {
  conversationId: string;
  meId: string;
  initial: Msg[];
}) {
  const [messages, setMessages] = useState(initial);
  const [body, setBody] = useState("");

  useEffect(() => {
    const supabase = createBrowserSupabase();
    const channel = supabase
      .channel(`dm-${conversationId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          setMessages((m) => [...m, payload.new as Msg]);
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [conversationId]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createBrowserSupabase();
    await supabase.from("messages").insert({
      conversation_id: conversationId,
      sender_id: meId,
      body: sanitizeText(body, 8000),
    });
    setBody("");
  }

  return (
    <div className="flex h-[calc(100vh-0px)] flex-col">
      <header className="border-b border-[#262626] p-4">
        <h1 className="text-xl font-bold">Conversation</h1>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((m) => {
          const profile = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
          return (
            <div key={m.id} className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${m.sender_id === meId ? "ml-auto bg-[#14c370] text-[#0e0e0e]" : "bg-[#161616]"}`}>
              <p className="text-[11px] opacity-70">{profile?.name ?? m.sender_id}</p>
              <p>{m.body}</p>
            </div>
          );
        })}
      </div>
      <form className="flex gap-2 border-t border-[#262626] p-3" onSubmit={(e) => void send(e)}>
        <Input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message" />
        <Button type="submit">Send</Button>
      </form>
    </div>
  );
}
