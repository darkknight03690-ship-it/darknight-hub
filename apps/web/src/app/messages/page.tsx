import Link from "next/link";
import { redirect } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";

export default async function MessagesPage() {
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  const supabase = await createServerSupabase();
  const { data: memberships } = await supabase
    .from("conversation_members")
    .select("conversation_id, conversations ( id, is_group, title )")
    .eq("profile_id", me.id);
  const convos = (memberships ?? []).map((m) => {
    const c = Array.isArray(m.conversations) ? m.conversations[0] : m.conversations;
    return c;
  }).filter(Boolean);

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <h1 className="text-xl font-bold">Messages</h1>
        <p className="text-sm text-[#b9b9b9]">1:1 and group chats over Realtime.</p>
      </header>
      <ul>
        {convos.map((c) => (
          <li key={c!.id} className="border-b border-[#262626] p-4">
            <Link href={`/messages/${c!.id}`} className="font-semibold">
              {c!.is_group ? c!.title || "Group" : "Direct message"}
            </Link>
          </li>
        ))}
      </ul>
    </DeskShell>
  );
}
