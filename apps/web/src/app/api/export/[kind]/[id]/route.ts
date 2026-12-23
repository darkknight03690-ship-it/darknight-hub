import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { exportDocx, exportPdf, exportXlsx } from "@/lib/tools/export";
import { TOOL_KINDS, type ToolKind } from "@/lib/tools/catalog";
import { unconfiguredJson } from "@/lib/api";

export async function GET(
  request: Request,
  context: { params: Promise<{ kind: string; id: string }> },
) {
  const unconfigured = unconfiguredJson();
  if (unconfigured) return unconfigured;
  const { kind, id } = await context.params;
  if (!TOOL_KINDS.includes(kind as ToolKind)) {
    return NextResponse.json({ error: "Unknown tool" }, { status: 404 });
  }
  const format = new URL(request.url).searchParams.get("format") ?? "pdf";
  const supabase = await createServerSupabase();
  const { data: project, error } = await supabase.from("tool_projects").select("*").eq("id", id).maybeSingle();
  if (error || !project) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const data = (project.data ?? {}) as Record<string, unknown>;
  const slug = project.title.replace(/[^A-Za-z0-9]+/g, "-").slice(0, 40);
  if (format === "xlsx") {
    const buf = await exportXlsx(kind as ToolKind, project.title, data);
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "content-disposition": `attachment; filename="${slug}.xlsx"`,
      },
    });
  }
  if (format === "docx") {
    const buf = await exportDocx(kind as ToolKind, project.title, data);
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "content-type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "content-disposition": `attachment; filename="${slug}.docx"`,
      },
    });
  }
  const pdf = await exportPdf(kind as ToolKind, project.title, data);
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${slug}.pdf"`,
    },
  });
}
