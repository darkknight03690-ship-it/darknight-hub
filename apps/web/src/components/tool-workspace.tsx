"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { attributeSampleSize, type ToolDef } from "@/lib/tools/catalog";
import { ShareToolButton } from "@/components/share-tool-button";

type Project = {
  id: string;
  title: string;
  tool_kind: string;
  data: Record<string, unknown>;
  is_example: boolean;
};

export function ToolWorkspace({ def, project }: { def: ToolDef; project: Project }) {
  const [title, setTitle] = useState(project.title);
  const [data, setData] = useState<Record<string, unknown>>(project.data ?? {});
  const [note, setNote] = useState<string | null>(null);
  const [population, setPopulation] = useState("1200");
  const heat = useMemo(() => {
    if (def.kind !== "erm") return [];
    const risks = (data.risks as { likelihood?: string | number; impact?: string | number; title?: string }[]) ?? [];
    return risks.map((r) => ({
      title: String(r.title ?? ""),
      score: Number(r.likelihood ?? 0) * Number(r.impact ?? 0),
    }));
  }, [data, def.kind]);

  function setField(key: string, value: unknown) {
    setData((d) => ({ ...d, [key]: value }));
  }

  async function save() {
    const supabase = createBrowserSupabase();
    const { error } = await supabase.from("tool_projects").update({ title, data }).eq("id", project.id);
    setNote(error ? error.message : "Saved");
  }

  function download(fmt: "pdf" | "xlsx" | "docx") {
    const a = document.createElement("a");
    a.href = `/api/export/${def.kind}/${project.id}?format=${fmt}`;
    a.rel = "noopener";
    a.click();
  }

  return (
    <div>
      <header className="border-b border-[#262626] p-4">
        {project.is_example ? <p className="example-banner w-fit">EXAMPLE data</p> : null}
        <Label className="mt-3 block">Project title</Label>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1" />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => void save()}>
            Save
          </Button>
          <Button size="sm" variant="outline" onClick={() => download("pdf")}>
            Export PDF
          </Button>
          <Button size="sm" variant="outline" onClick={() => download("xlsx")}>
            Export XLSX
          </Button>
          <Button size="sm" variant="outline" onClick={() => download("docx")}>
            Export DOCX
          </Button>
        </div>
        {note ? <p className="mt-2 text-sm text-[#b9b9b9]">{note}</p> : null}
        <ShareToolButton projectId={project.id} />
      </header>
      <div className="space-y-6 p-4">
        {def.fields.map((field) => {
          if (field.kind === "text") {
            return (
              <div key={field.key}>
                <Label>{field.label}</Label>
                <Input
                  className="mt-1"
                  value={String(data[field.key] ?? "")}
                  onChange={(e) => setField(field.key, e.target.value)}
                />
              </div>
            );
          }
          if (field.kind === "textarea") {
            return (
              <div key={field.key}>
                <Label>{field.label}</Label>
                <Textarea
                  className="mt-1"
                  value={String(data[field.key] ?? "")}
                  onChange={(e) => setField(field.key, e.target.value)}
                />
              </div>
            );
          }
          if (field.kind !== "rows") return null;
          const rows = (Array.isArray(data[field.key]) ? data[field.key] : []) as Record<string, unknown>[];
          return (
            <div key={field.key}>
              <div className="flex items-center justify-between">
                <Label>{field.label}</Label>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    setField(field.key, [...rows, Object.fromEntries(field.columns.map((c) => [c.key, ""]))])
                  }
                >
                  Add row
                </Button>
              </div>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="text-[#a3a3a3]">
                      {field.columns.map((c) => (
                        <th key={c.key} className="p-1 font-medium">
                          {c.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, i) => (
                      <tr key={i}>
                        {field.columns.map((c) => (
                          <td key={c.key} className="p-1">
                            <Input
                              value={String(row[c.key] ?? "")}
                              onChange={(e) => {
                                const next = rows.map((r, idx) =>
                                  idx === i ? { ...r, [c.key]: e.target.value } : r,
                                );
                                setField(field.key, next);
                              }}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
        {def.kind === "erm" ? (
          <section>
            <h2 className="font-semibold">Heat map (from likelihood × impact)</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {heat.map((h, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="w-40 truncate">{h.title || "Untitled"}</span>
                  <span className="h-2 rounded bg-[#14c370]" style={{ width: `${Math.min(100, h.score * 4)}%` }} />
                  <span className="text-[#a3a3a3]">{h.score}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {def.kind === "testing" ? (
          <section className="rounded-[18px] border border-[#262626] bg-[#161616] p-4">
            <h2 className="font-semibold">Testing-of-controls sample helper</h2>
            <p className="mt-1 text-sm text-[#b9b9b9]">
              Attribute sample at 90% confidence, 5% expected deviation, 5% precision. This is a utility, not a
              statistical opinion.
            </p>
            <Label className="mt-3 block">Population size</Label>
            <Input className="mt-1 max-w-40" value={population} onChange={(e) => setPopulation(e.target.value)} />
            <p className="mt-2 text-sm">
              Suggested sample size:{" "}
              <strong>{attributeSampleSize(Number.parseInt(population, 10) || 0)}</strong>
            </p>
          </section>
        ) : null}
      </div>
    </div>
  );
}
