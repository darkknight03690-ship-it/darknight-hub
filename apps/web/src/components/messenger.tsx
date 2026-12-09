"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Paperclip, Search } from "lucide-react";
import { formatDistanceToNowStrict } from "date-fns";
import { AvatarMark } from "@/components/avatar-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/empty-state";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { messageCreateSchema } from "@/lib/schemas";
import type { ChatAttachment } from "@/lib/media";

export type ConvoRow = {
  conversation_id: string;
  is_group: boolean;
  title: string;
  last_body: string;
  last_at: string;
  unread: number;
  other_id: string | null;
  other_name: string | null;
  other_slug: string | null;
  other_initials: string | null;
  other_avatar: string | null;
  other_kind: string | null;
  other_last_read_at: string | null;
};

type Msg = {
  id: string;
  body: string;
  created_at: string;
  sender_id: string;
  reply_to_id: string | null;
  attachments: ChatAttachment[] | null;
  edited_at: string | null;
  deleted_at: string | null;
  profiles?: { name: string; slug: string; initials: string; avatar_path: string | null; account_kind: string } | { name: string; slug: string; initials: string; avatar_path: string | null; account_kind: string }[] | null;
};

function one<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function titleOf(row: ConvoRow) {
  if (row.is_group) return row.title || "Group";
  return row.other_name || "Direct message";
}

function RelativeTime({ iso, addSuffix = false }: { iso: string; addSuffix?: boolean }) {
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => {
    const write = () => setLabel(formatDistanceToNowStrict(new Date(iso), { addSuffix }));
    write();
    const id = window.setInterval(write, 30_000);
    return () => window.clearInterval(id);
  }, [iso, addSuffix]);
  return <time dateTime={iso}>{label ?? "\u00a0"}</time>;
}

export function Messenger({
  meId,
  meName,
  selectedId,
  initialConvos,
  initialMessages,
}: {
  meId: string;
  meName: string;
  selectedId?: string;
  initialConvos: ConvoRow[];
  initialMessages: Msg[];
}) {
  const router = useRouter();
  const supabase = useMemo(() => createBrowserSupabase(), []);
  const [convos, setConvos] = useState(initialConvos);
  const [messages, setMessages] = useState(initialMessages);
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<Msg | null>(null);
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [attaching, setAttaching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [typing, setTyping] = useState<string[]>([]);
  const [online, setOnline] = useState<string[]>([]);
  const [otherRead, setOtherRead] = useState<string | null>(
    initialConvos.find((c) => c.conversation_id === selectedId)?.other_last_read_at ?? null,
  );
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<{ id: string; body: string }[]>([]);
  const [groupOpen, setGroupOpen] = useState(false);
  const [groupTitle, setGroupTitle] = useState("");
  const [groupQuery, setGroupQuery] = useState("");
  const [groupPick, setGroupPick] = useState<string[]>([]);
  const [people, setPeople] = useState<{ id: string; name: string; slug: string }[]>([]);
  const bottom = useRef<HTMLDivElement>(null);
  const live = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const selected = convos.find((c) => c.conversation_id === selectedId);

  const reloadConvos = useCallback(async () => {
    const { data } = await supabase.rpc("list_my_conversations");
    if (data) setConvos(data as ConvoRow[]);
  }, [supabase]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length, selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    const channel = supabase
      .channel(`dm-${selectedId}`, { config: { broadcast: { ack: false }, presence: { key: meId } } })
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages", filter: `conversation_id=eq.${selectedId}` },
        async () => {
          const { data } = await supabase
            .from("messages")
            .select("id, body, created_at, sender_id, reply_to_id, attachments, edited_at, deleted_at, profiles!messages_sender_id_fkey ( name, slug, initials, avatar_path, account_kind )")
            .eq("conversation_id", selectedId)
            .order("created_at", { ascending: false })
            .limit(80);
          if (!cancelled) setMessages(((data as Msg[]) ?? []).slice().reverse());
          void reloadConvos();
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "conversation_members", filter: `conversation_id=eq.${selectedId}` },
        (payload) => {
          const row = payload.new as { profile_id: string; last_read_at: string | null };
          if (row.profile_id !== meId) setOtherRead(row.last_read_at);
        },
      )
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        const from = (payload as { from?: string; name?: string }).from;
        const name = (payload as { name?: string }).name ?? "Someone";
        if (!from || from === meId) return;
        setTyping((current) => Array.from(new Set([...current, name])));
        window.setTimeout(() => {
          setTyping((current) => current.filter((item) => item !== name));
        }, 2000);
      })
      .on("presence", { event: "sync" }, () => {
        setOnline(Object.keys(channel.presenceState()));
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          live.current = channel;
          await channel.track({ at: Date.now() });
          await supabase.rpc("mark_conversation_read", { p_conversation: selectedId });
          void reloadConvos();
        }
      });
    return () => {
      cancelled = true;
      live.current = null;
      void supabase.removeChannel(channel);
    };
  }, [selectedId, meId, supabase, reloadConvos]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    setBusy(true);
    setError(null);
    const parsed = messageCreateSchema.safeParse({
      conversationId: selectedId,
      body,
      replyToId: replyTo?.id,
      attachments,
    });
    if (!parsed.success) {
      setBusy(false);
      setError(parsed.error.issues[0]?.message ?? "Check the message.");
      return;
    }
    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    const json = (await response.json()) as { error?: string };
    setBusy(false);
    if (!response.ok) {
      setError(json.error ?? "Send failed. The note is still in the box.");
      return;
    }
    setBody("");
    setReplyTo(null);
    setAttachments([]);
    if (selected?.other_kind === "agent") {
      void fetch("/api/messages/agent-reply", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ conversationId: selectedId, prompt: parsed.data.body }),
      });
    }
  }

  async function attach(files: FileList | null) {
    if (!files?.length || !selectedId) return;
    setAttaching(true);
    setError(null);
    const next: ChatAttachment[] = [];
    try {
      for (const file of Array.from(files).slice(0, 4)) {
        const path = `${selectedId}/${meId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]+/g, "-")}`;
        const { error: upErr } = await supabase.storage.from("chat").upload(path, file, { upsert: false });
        if (upErr) {
          setError(upErr.message);
          return;
        }
        next.push({ path, name: file.name, mime: file.type, size: file.size });
      }
      setAttachments((current) => [...current, ...next].slice(0, 4));
    } finally {
      setAttaching(false);
    }
  }

  async function signed(path: string) {
    const { data } = await supabase.storage.from("chat").createSignedUrl(path, 3600);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function searchThread() {
    if (!selectedId || !query.trim()) {
      setHits([]);
      return;
    }
    const { data } = await supabase.rpc("search_conversation_messages", {
      p_conversation: selectedId,
      p_q: query.trim(),
    });
    setHits((data as { id: string; body: string }[]) ?? []);
  }

  async function createGroup(e: React.FormEvent) {
    e.preventDefault();
    const response = await fetch("/api/conversations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: groupTitle, memberIds: groupPick }),
    });
    const json = (await response.json()) as { id?: string; error?: string };
    if (!response.ok || !json.id) {
      setError(json.error ?? "Could not create the group.");
      return;
    }
    setGroupOpen(false);
    router.push(`/messages/${json.id}`);
  }

  async function loadOlder() {
    if (!selectedId || !messages[0]) return;
    const { data } = await supabase
      .from("messages")
      .select("id, body, created_at, sender_id, reply_to_id, attachments, edited_at, deleted_at, profiles!messages_sender_id_fkey ( name, slug, initials, avatar_path, account_kind )")
      .eq("conversation_id", selectedId)
      .lt("created_at", messages[0].created_at)
      .order("created_at", { ascending: false })
      .limit(50);
    const rows = ((data as Msg[]) ?? []).slice().reverse();
    setMessages((current) => [...rows, ...current]);
  }

  async function findPeople(term: string) {
    setGroupQuery(term);
    if (term.trim().length < 2) {
      setPeople([]);
      return;
    }
    const { data } = await supabase.rpc("search_desk", { p_q: term, p_limit: 8 });
    setPeople(
      ((data as { kind: string; id: string; title: string; slug: string }[]) ?? [])
        .filter((row) => row.kind === "person" && row.id !== meId)
        .map((row) => ({ id: row.id, name: row.title, slug: row.slug })),
    );
  }

  function onType() {
    void live.current?.send({
      type: "broadcast",
      event: "typing",
      payload: { from: meId, name: meName },
    });
  }

  const list = (
    <section className={`flex min-h-0 min-w-0 flex-col overflow-x-hidden border-[#262626] ${selectedId ? "hidden lg:flex lg:w-[320px] lg:border-r" : "flex flex-1"}`}>
      <header className="flex items-center justify-between gap-2 border-b border-[#262626] p-4">
        <h1 className="min-w-0 truncate text-xl font-bold">Messages</h1>
        <Button size="sm" variant="outline" className="shrink-0" onClick={() => setGroupOpen((v) => !v)}>
          New group
        </Button>
      </header>
      {groupOpen ? (
        <form className="space-y-2 border-b border-[#262626] p-4" onSubmit={(e) => void createGroup(e)}>
          <Input value={groupTitle} onChange={(e) => setGroupTitle(e.target.value)} placeholder="Group name" required />
          <Input value={groupQuery} onChange={(e) => void findPeople(e.target.value)} placeholder="Add people" />
          <ul className="text-sm">
            {people.map((person) => (
              <li key={person.id}>
                <label className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={groupPick.includes(person.id)}
                    onChange={() =>
                      setGroupPick((current) =>
                        current.includes(person.id) ? current.filter((id) => id !== person.id) : [...current, person.id],
                      )
                    }
                  />
                  {person.name} @{person.slug}
                </label>
              </li>
            ))}
          </ul>
          <Button type="submit" size="sm">
            Create group
          </Button>
        </form>
      ) : null}
      <ul className="flex-1 overflow-y-auto">
        {convos.length === 0 ? (
          <EmptyState
            title="No threads yet"
            body="Message a peer from their profile when you need a second pair of eyes at 1 am."
            actionHref="/search"
            actionLabel="Find a peer"
          />
        ) : null}
        {convos.map((row) => (
          <li key={row.conversation_id}>
            <Link
              href={`/messages/${row.conversation_id}`}
              className={`flex min-w-0 items-center gap-3 p-4 ${row.conversation_id === selectedId ? "bg-[#1c1c1c]" : "hover:bg-[#161616]"}`}
            >
              <AvatarMark
                name={titleOf(row)}
                initials={row.other_initials ?? "G"}
                avatarPath={row.other_avatar}
                size="sm"
                online={Boolean(row.other_id && online.includes(row.other_id))}
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold">{titleOf(row)}</span>
                  <span className="shrink-0 text-[11px] text-[#c8c8c8]">
                    <RelativeTime iso={row.last_at} />
                  </span>
                </span>
                <span className="flex items-center justify-between gap-2 text-sm text-[#c8c8c8]">
                  <span className="truncate">{row.last_body || "No messages yet"}</span>
                  {row.unread > 0 ? (
                    <span className="rounded-full bg-[#14c370] px-1.5 text-[11px] font-bold text-[#0e0e0e]">{row.unread}</span>
                  ) : null}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );

  if (!selectedId) {
    return <div className="flex h-[calc(100dvh-4rem)] min-w-0 overflow-x-hidden lg:h-dvh">{list}</div>;
  }

  return (
    <div className="flex h-dvh min-w-0 overflow-x-hidden">
      {list}
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-[#262626] p-3 md:p-4">
          <Link
            href="/messages"
            aria-label="Back to conversations"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[#c8c8c8] lg:hidden"
          >
            <ArrowLeft className="size-4" aria-hidden />
          </Link>
          <AvatarMark
            name={selected ? titleOf(selected) : "Conversation"}
            initials={selected?.other_initials ?? "G"}
            avatarPath={selected?.other_avatar}
            size="sm"
            online={Boolean(selected?.other_id && online.includes(selected.other_id))}
          />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-bold">{selected ? titleOf(selected) : "Conversation"}</h1>
            <p className="text-xs text-[#c8c8c8]">
              {selected?.other_id && online.includes(selected.other_id) ? "Active now" : "Messages stay on this desk. Not end-to-end encrypted."}
            </p>
          </div>
        </header>
        <form
          className="flex gap-2 border-b border-[#262626] px-3 py-2"
          onSubmit={(e) => {
            e.preventDefault();
            void searchThread();
          }}
        >
          <Search className="mt-2.5 size-4 shrink-0 text-[#c8c8c8]" aria-hidden />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search this conversation"
            aria-label="Search this conversation"
          />
        </form>
        {hits.length ? (
          <ul className="border-b border-[#262626] px-4 py-2 text-sm">
            {hits.map((hit) => (
              <li key={hit.id} className="truncate text-[#c8c8c8]">
                {hit.body}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.length >= 50 ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => void loadOlder()}>
              Older messages
            </Button>
          ) : null}
          {messages.length === 0 ? (
            <EmptyState
              title="Start the thread"
              body="Ask for a second pair of eyes, or drop the pack note here so the handover is not lost."
            />
          ) : null}
          {messages.map((m) => {
            const profile = one(m.profiles);
            const mine = m.sender_id === meId;
            const seen = mine && otherRead && new Date(otherRead) >= new Date(m.created_at);
            return (
              <div key={m.id} className={`max-w-[min(36rem,85%)] ${mine ? "ml-auto" : ""}`}>
                <div className={`rounded-2xl px-3 py-2 text-sm leading-6 ${mine ? "bg-[#14c370] text-[#0e0e0e]" : "bg-[#161616]"}`}>
                  <p className={`text-[11px] ${mine ? "opacity-70" : "text-[#c8c8c8]"}`}>
                    {profile?.name ?? "Member"}
                    {profile?.account_kind === "agent" ? " · AI" : ""}
                  </p>
                  {m.reply_to_id ? <p className="text-[11px] opacity-70">Reply</p> : null}
                  <p>{m.deleted_at ? "Message deleted" : m.body}</p>
                  {m.edited_at && !m.deleted_at ? <p className="text-[11px] opacity-70">Edited</p> : null}
                  {(m.attachments ?? []).map((file) => (
                    <button
                      key={file.path}
                      type="button"
                      className="mt-1 block underline"
                      onClick={() => void signed(file.path)}
                    >
                      {file.name}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[11px] text-[#c8c8c8]">
                  {seen ? "Seen" : <RelativeTime iso={m.created_at} addSuffix />}
                  {mine && !m.deleted_at ? (
                    <>
                      {" · "}
                      <button type="button" className="underline" onClick={() => setReplyTo(m)}>
                        Reply
                      </button>
                      {" · "}
                      <button
                        type="button"
                        className="underline"
                        onClick={() => {
                          const next = window.prompt("Edit message", m.body);
                          if (!next) return;
                          void fetch("/api/messages", {
                            method: "PATCH",
                            headers: { "content-type": "application/json" },
                            body: JSON.stringify({ id: m.id, body: next }),
                          });
                        }}
                      >
                        Edit
                      </button>
                      {" · "}
                      <button
                        type="button"
                        className="underline"
                        onClick={() =>
                          void fetch("/api/messages", {
                            method: "PATCH",
                            headers: { "content-type": "application/json" },
                            body: JSON.stringify({ id: m.id, deleted: true }),
                          })
                        }
                      >
                        Delete
                      </button>
                    </>
                  ) : null}
                </p>
              </div>
            );
          })}
          {typing.length ? <p className="text-sm text-[#3dda8a]">{typing.join(", ")} is typing…</p> : null}
          <div ref={bottom} />
        </div>
        {replyTo ? (
          <p className="px-4 text-xs text-[#c8c8c8]">
            Replying to {one(replyTo.profiles)?.name ?? "message"} ·{" "}
            <button type="button" className="underline" onClick={() => setReplyTo(null)}>
              Cancel
            </button>
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="px-4 text-sm text-red-400">
            {error}
          </p>
        ) : null}
        <form className="flex items-end gap-2 border-t border-[#262626] p-3" onSubmit={(e) => void send(e)}>
          <label className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-[#c8c8c8]">
            <Paperclip className="size-4" aria-hidden />
            <span className="sr-only">Attach a file</span>
            <input type="file" className="sr-only" onChange={(e) => void attach(e.target.files)} />
          </label>
          <Input
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              onType();
            }}
            placeholder="Message"
            aria-label="Message"
          />
          <Button type="submit" disabled={busy || attaching}>
            {attaching ? "Attaching…" : "Send"}
          </Button>
        </form>
        {attaching || attachments.length ? (
          <p className="px-4 pb-3 text-xs text-[#c8c8c8]" aria-live="polite" data-testid="pending-attachments">
            {attaching ? "Uploading file…" : `Ready to send: ${attachments.map((item) => item.name).join(", ")}`}
          </p>
        ) : null}
      </section>
    </div>
  );
}
