import { Document, Packer, Paragraph, TextRun, HeadingLevel } from "docx";
import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { toolByKind, type ToolKind } from "@/lib/tools/catalog";

function flatten(data: Record<string, unknown>): { heading: string; lines: string[] }[] {
  return Object.entries(data).map(([key, value]) => {
    if (Array.isArray(value)) {
      const lines = value.map((row) =>
        typeof row === "object" && row
          ? Object.entries(row as Record<string, unknown>)
              .map(([k, v]) => `${k}: ${String(v)}`)
              .join(" · ")
          : String(row),
      );
      return { heading: key, lines: lines.length ? lines : ["(empty)"] };
    }
    return { heading: key, lines: [String(value ?? "")] };
  });
}

export async function exportPdf(kind: ToolKind, title: string, data: Record<string, unknown>): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page = doc.addPage();
  let y = page.getHeight() - 48;
  const draw = (text: string, size = 11, isBold = false) => {
    if (y < 48) {
      page = doc.addPage();
      y = page.getHeight() - 48;
    }
    page.drawText(text.slice(0, 110), {
      x: 48,
      y,
      size,
      font: isBold ? bold : font,
    });
    y -= size + 8;
  };
  draw("Night Desk · EXAMPLE unless you replaced the seed", 9);
  draw(toolByKind(kind)?.name ?? kind, 16, true);
  draw(title, 13, true);
  for (const block of flatten(data)) {
    draw(block.heading, 12, true);
    for (const line of block.lines) draw(line);
  }
  return doc.save();
}

export async function exportXlsx(kind: ToolKind, title: string, data: Record<string, unknown>): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Night Desk";
  const cover = wb.addWorksheet("Cover");
  cover.addRow(["Night Desk solution tool"]);
  cover.addRow([toolByKind(kind)?.name ?? kind]);
  cover.addRow([title]);
  cover.addRow(["EXAMPLE data unless replaced"]);
  for (const [key, value] of Object.entries(data)) {
    if (!Array.isArray(value)) continue;
    const sheet = wb.addWorksheet(key.slice(0, 31));
    const rows = value as Record<string, unknown>[];
    const headers = rows[0] ? Object.keys(rows[0]) : ["value"];
    sheet.addRow(headers);
    for (const row of rows) {
      sheet.addRow(headers.map((h) => row[h] ?? ""));
    }
  }
  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf);
}

export async function exportDocx(kind: ToolKind, title: string, data: Record<string, unknown>): Promise<Buffer> {
  const children: Paragraph[] = [
    new Paragraph({ text: "Night Desk", heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ text: toolByKind(kind)?.name ?? kind, heading: HeadingLevel.HEADING_2 }),
    new Paragraph({ children: [new TextRun({ text: title, bold: true })] }),
    new Paragraph("EXAMPLE data unless you replaced the seed."),
  ];
  for (const block of flatten(data)) {
    children.push(new Paragraph({ text: block.heading, heading: HeadingLevel.HEADING_3 }));
    for (const line of block.lines) children.push(new Paragraph(line));
  }
  const doc = new Document({ sections: [{ children }] });
  return Buffer.from(await Packer.toBuffer(doc));
}
