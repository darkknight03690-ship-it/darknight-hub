import { notFound, redirect } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { Messenger } from "@/components/messenger";
import { getCurrentProfile } from "@/lib/current-user";
import { pageMeta } from "@/lib/meta";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export const metadata = pageMeta("Chat", "Direct messages on Night Desk. Not end-to-end encrypted.");

export default async function ConversationPage({ params }: PageProps<"/messages/[id]">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const { id } = await params;
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  const supabase = await createServerSupabase();
  const { data: convo } = await supabase.from("conversations").select("id").eq("id", id).maybeSingle();
  if (!convo) notFound();
  const [{ data: convos }, { data: recent }] = await Promise.all([
    supabase.rpc("list_my_conversations"),
    supabase
      .from("messages")
      .select("id, body, created_at, sender_id, reply_to_id, attachments, edited_at, deleted_at, profiles!messages_sender_id_fkey ( name, slug, initials, avatar_path, account_kind )")
      .eq("conversation_id", id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  const messages = (recent ?? []).slice().reverse();

  return (
    <DeskShell me={me} hideRail>
      <Messenger
        meId={me.id}
        meName={me.name}
        selectedId={id}
        initialConvos={convos ?? []}
        initialMessages={messages ?? []}
      />
    </DeskShell>
  );
}
