import Link from "next/link";
import { DeskShell } from "@/components/desk-shell";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function CommunitiesPage() {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const me = await getCurrentProfile();
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("communities").select("*").order("name");
  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <h1 className="text-xl font-bold">Communities</h1>
      </header>
      <ul>
        {(data ?? []).map((c) => (
          <li key={c.id} className="border-b border-[#262626] p-4">
            <Link href={`/communities/${c.slug}`} className="font-semibold">
              {c.name}
            </Link>
            <p className="text-sm text-[#b9b9b9]">{c.description}</p>
          </li>
        ))}
      </ul>
    </DeskShell>
  );
}
