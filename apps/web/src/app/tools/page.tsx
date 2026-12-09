import Link from "next/link";
import { DeskShell } from "@/components/desk-shell";
import { getCurrentProfile } from "@/lib/current-user";
import { TOOLS } from "@/lib/tools/catalog";

export default async function ToolsPage() {
  const me = await getCurrentProfile();
  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <h1 className="text-xl font-bold">Solution tools</h1>
        <p className="text-sm text-[#b9b9b9]">
          Create a project, fill it in, save it, export PDF / XLSX / DOCX. Private to you unless you share it. EXAMPLE seed data only.
        </p>
      </header>
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        {TOOLS.map((tool) => (
          <Link
            key={tool.kind}
            href={`/tools/${tool.kind}`}
            className="rounded-[22px] border border-[#262626] bg-[#161616] p-4 hover:border-[rgba(20,195,112,.38)]"
          >
            <h2 className="font-semibold">{tool.name}</h2>
            <p className="mt-2 text-sm text-[#b9b9b9]">{tool.blurb}</p>
          </Link>
        ))}
      </div>
    </DeskShell>
  );
}
