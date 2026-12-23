import { notFound } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { getCurrentProfile } from "@/lib/current-user";
import { createServerSupabase } from "@/lib/supabase/server";
import { InstallAppButton } from "@/components/install-app-button";
import { SandboxFrame } from "@/components/sandbox-frame";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export default async function AppDetailPage({ params }: PageProps<"/apps/[slug]">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const { slug } = await params;
  const me = await getCurrentProfile();
  const supabase = await createServerSupabase();
  const { data: app } = await supabase.from("web_apps").select("*").eq("slug", slug).maybeSingle();
  if (!app) notFound();
  const { data: version } = await supabase
    .from("web_app_versions")
    .select("*")
    .eq("app_id", app.id)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <DeskShell me={me}>
      <header className="flex items-center justify-between border-b border-[#262626] p-4">
        <div>
          <h1 className="text-xl font-bold">{app.title}</h1>
          <p className="text-sm text-[#b9b9b9]">{app.summary}</p>
        </div>
        {me ? <InstallAppButton appId={app.id} /> : null}
      </header>
      {version ? <SandboxFrame appId={app.id} version={version.version} me={me} /> : <p className="p-4">No version yet.</p>}
    </DeskShell>
  );
}
