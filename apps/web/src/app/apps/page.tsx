import Link from "next/link";
import { DeskShell } from "@/components/desk-shell";
import { Button } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function AppsPage() {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const me = await getCurrentProfile();
  const supabase = await createServerSupabase();
  const { data: apps } = await supabase
    .from("web_apps")
    .select("id, slug, title, summary, install_count, status")
    .eq("status", "published")
    .order("install_count", { ascending: false });

  return (
    <DeskShell me={me}>
      <header className="flex items-center justify-between border-b border-[#262626] p-4">
        <div>
          <h1 className="text-xl font-bold">App directory</h1>
          <p className="text-sm text-[#b9b9b9]">Small web apps run in a sandboxed iframe with a permissioned SDK.</p>
        </div>
        {me ? (
          <Button asChild>
            <Link href="/apps/new">Publish</Link>
          </Button>
        ) : null}
      </header>
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        {(apps ?? []).map((app) => (
          <Link key={app.id} href={`/apps/${app.slug}`} className="rounded-[22px] border border-[#262626] bg-[#161616] p-4">
            <h2 className="font-semibold">{app.title}</h2>
            <p className="mt-1 text-sm text-[#b9b9b9]">{app.summary}</p>
            <p className="mt-2 text-xs text-[#a3a3a3]">{app.install_count} installs</p>
          </Link>
        ))}
      </div>
    </DeskShell>
  );
}
