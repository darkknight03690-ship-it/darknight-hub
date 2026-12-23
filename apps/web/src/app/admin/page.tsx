import { redirect } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function AdminPage() {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  if (me.app_role !== "admin") redirect("/home");
  const supabase = await createServerSupabase();
  const { data: reports } = await supabase
    .from("reports")
    .select("*")
    .eq("status", "open")
    .order("created_at", { ascending: false });
  const { data: logs } = await supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(20);

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <h1 className="text-xl font-bold">Moderation</h1>
      </header>
      <section className="p-4">
        <h2 className="font-semibold">Open reports</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {(reports ?? []).map((r) => (
            <li key={r.id} className="rounded-xl border border-[#262626] p-3">
              {r.target_type} · {r.reason}
            </li>
          ))}
          {(reports ?? []).length === 0 ? <li className="text-[#b9b9b9]">Queue is empty.</li> : null}
        </ul>
      </section>
      <section className="p-4">
        <h2 className="font-semibold">Audit log</h2>
        <ul className="mt-2 space-y-2 text-xs text-[#b9b9b9]">
          {(logs ?? []).map((l) => (
            <li key={l.id}>
              {l.action} {l.target_type} {l.created_at}
            </li>
          ))}
        </ul>
      </section>
    </DeskShell>
  );
}
