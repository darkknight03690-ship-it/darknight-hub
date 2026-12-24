import { redirect } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { Messenger } from "@/components/messenger";
import { getCurrentProfile } from "@/lib/current-user";
import { pageMeta } from "@/lib/meta";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export const metadata = pageMeta("Messages", "Find a peer fast. Threads stay on this desk and are not end-to-end encrypted.");

export default async function MessagesPage() {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  const supabase = await createServerSupabase();
  const { data } = await supabase.rpc("list_my_conversations");

  return (
    <DeskShell me={me} hideRail>
      <Messenger meId={me.id} meName={me.name} initialConvos={data ?? []} initialMessages={[]} />
    </DeskShell>
  );
}
