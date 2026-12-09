import { notFound, redirect } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { MessagePane } from "@/components/message-pane";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";

export default async function ConversationPage({ params }: PageProps<"/messages/[id]">) {
  const { id } = await params;
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  const supabase = await createServerSupabase();
  const { data: convo } = await supabase.from("conversations").select("*").eq("id", id).maybeSingle();
  if (!convo) notFound();
  const { data: messages } = await supabase
    .from("messages")
    .select("id, body, created_at, sender_id, profiles!messages_sender_id_fkey ( name, slug )")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true });

  return (
    <DeskShell me={me}>
      <MessagePane conversationId={id} meId={me.id} initial={messages ?? []} />
    </DeskShell>
  );
}
