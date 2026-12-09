import { redirect } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";

export default async function NotificationsPage() {
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("notifications")
    .select("id, kind, body, created_at, read_at, actor_id")
    .eq("profile_id", me.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <h1 className="text-xl font-bold">Alerts</h1>
      </header>
      <ul>
        {(data ?? []).map((n) => (
          <li key={n.id} className="border-b border-[#262626] p-4 text-sm">
            <p className="font-semibold">{n.kind}</p>
            <p className="text-[#b9b9b9]">{n.body}</p>
            <p className="text-xs text-[#a3a3a3]">{new Date(n.created_at).toUTCString()}</p>
          </li>
        ))}
      </ul>
    </DeskShell>
  );
}
