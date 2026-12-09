import { z } from "zod";

export const TOOL_KINDS = [
  "sop",
  "erm",
  "governance",
  "data_ai",
  "internal_audit",
  "icofr",
  "sox",
  "financial_crime",
  "aml",
  "testing",
] as const;

export type ToolKind = (typeof TOOL_KINDS)[number];

export type Field =
  | { key: string; label: string; kind: "text" | "textarea" }
  | { key: string; label: string; kind: "rows"; columns: { key: string; label: string }[] };

export type ToolDef = {
  kind: ToolKind;
  name: string;
  blurb: string;
  relatedLibrary: string[];
  fields: Field[];
  exampleTitle: string;
};

const row = (..._fields: { key: string; label: string }[][]) =>
  z.array(z.record(z.string(), z.union([z.string(), z.number(), z.boolean()]))).default([]);

export const toolDataSchema: Record<ToolKind, z.ZodType> = {
  sop: z.object({
    entity: z.string().default(""),
    purpose: z.string().default(""),
    scope: z.string().default(""),
    roles: row([{ key: "role", label: "Role" }, { key: "name", label: "Name" }]),
    steps: row([
      { key: "order", label: "Step" },
      { key: "action", label: "Action" },
      { key: "owner", label: "Owner" },
      { key: "record", label: "Record" },
    ]),
  }),
  erm: z.object({
    entity: z.string().default(""),
    risks: row([
      { key: "id", label: "ID" },
      { key: "title", label: "Risk" },
      { key: "category", label: "Category" },
      { key: "likelihood", label: "L (1-5)" },
      { key: "impact", label: "I (1-5)" },
      { key: "residual", label: "Residual" },
      { key: "owner", label: "Owner" },
      { key: "kri", label: "KRI" },
    ]),
  }),
  governance: z.object({
    entity: z.string().default(""),
    policies: row([
      { key: "name", label: "Policy" },
      { key: "owner", label: "Owner" },
      { key: "status", label: "Status" },
    ]),
    charters: row([
      { key: "body", label: "Body" },
      { key: "purpose", label: "Purpose" },
      { key: "meeting", label: "Cadence" },
    ]),
    raci: row([
      { key: "activity", label: "Activity" },
      { key: "R", label: "R" },
      { key: "A", label: "A" },
      { key: "C", label: "C" },
      { key: "I", label: "I" },
    ]),
  }),
  data_ai: z.object({
    entity: z.string().default(""),
    assets: row([
      { key: "name", label: "Asset" },
      { key: "classification", label: "Class" },
      { key: "owner", label: "Owner" },
    ]),
    use_cases: row([
      { key: "name", label: "Use case" },
      { key: "data", label: "Data" },
      { key: "human_review", label: "Human review" },
      { key: "risk", label: "Risk" },
    ]),
    assessments: row([
      { key: "use_case", label: "Use case" },
      { key: "pdpl", label: "PDPL / lawful basis" },
      { key: "residual", label: "Residual" },
    ]),
  }),
  internal_audit: z.object({
    entity: z.string().default(""),
    universe: row([
      { key: "id", label: "ID" },
      { key: "area", label: "Auditable area" },
      { key: "risk", label: "Risk" },
      { key: "cycle", label: "Cycle" },
    ]),
    plan: row([
      { key: "id", label: "Engagement" },
      { key: "title", label: "Title" },
      { key: "hours", label: "Hours" },
      { key: "quarter", label: "Quarter" },
    ]),
    findings: row([
      { key: "id", label: "ID" },
      { key: "title", label: "Finding" },
      { key: "rating", label: "Rating" },
      { key: "owner", label: "Owner" },
      { key: "due", label: "Due" },
    ]),
  }),
  icofr: z.object({
    entity: z.string().default(""),
    processes: row([
      { key: "id", label: "ID" },
      { key: "name", label: "Process" },
      { key: "assertion", label: "Assertion" },
    ]),
    controls: row([
      { key: "id", label: "ID" },
      { key: "process", label: "Process" },
      { key: "description", label: "Control" },
      { key: "frequency", label: "Frequency" },
      { key: "type", label: "Type" },
    ]),
    mapping: row([
      { key: "risk", label: "Risk" },
      { key: "control", label: "Control" },
    ]),
  }),
  sox: z.object({
    entity: z.string().default(""),
    scoping: row([
      { key: "item", label: "Account / process" },
      { key: "in_scope", label: "In scope" },
      { key: "reason", label: "Reason" },
    ]),
    tests: row([
      { key: "control", label: "Control" },
      { key: "sample", label: "Sample" },
      { key: "exceptions", label: "Exceptions" },
      { key: "result", label: "Result" },
    ]),
    deficiencies: row([
      { key: "title", label: "Deficiency" },
      { key: "severity", label: "Severity" },
      { key: "status", label: "Status" },
    ]),
  }),
  financial_crime: z.object({
    entity: z.string().default(""),
    typologies: row([
      { key: "name", label: "Typology" },
      { key: "sector", label: "Sector" },
    ]),
    assessments: row([
      { key: "area", label: "Area" },
      { key: "inherent", label: "Inherent" },
      { key: "residual", label: "Residual" },
    ]),
    cases: row([
      { key: "id", label: "ID" },
      { key: "opened", label: "Opened" },
      { key: "status", label: "Status" },
      { key: "summary", label: "Summary" },
    ]),
  }),
  aml: z.object({
    entity: z.string().default(""),
    ratings: row([
      { key: "customer", label: "Customer" },
      { key: "score", label: "Score" },
      { key: "band", label: "Band" },
    ]),
    kyc: row([
      { key: "item", label: "KYC item" },
      { key: "done", label: "Done" },
    ]),
    rules: row([
      { key: "name", label: "TM rule" },
      { key: "threshold", label: "Threshold" },
    ]),
    sars: row([
      { key: "id", label: "ID" },
      { key: "filed", label: "Filed" },
      { key: "note", label: "Note" },
    ]),
  }),
  testing: z.object({
    entity: z.string().default(""),
    workpapers: row([
      { key: "control", label: "Control" },
      { key: "population", label: "Population" },
      { key: "sample_size", label: "Sample" },
      { key: "method", label: "Method" },
      { key: "exceptions", label: "Exceptions" },
    ]),
    samples: row([
      { key: "n", label: "#" },
      { key: "item", label: "Item" },
      { key: "ok", label: "OK" },
    ]),
  }),
};

export const TOOLS: ToolDef[] = [
  {
    kind: "sop",
    name: "SOP development",
    blurb: "Purpose, scope, roles, numbered steps and records. Reuses the board-paper check idea from the static desk.",
    relatedLibrary: ["vision-2030-themes", "iia-global-standards-2024"],
    exampleTitle: "EXAMPLE: Close-of-play board pack SOP",
    fields: [
      { key: "entity", label: "Entity (example or your own)", kind: "text" },
      { key: "purpose", label: "Purpose", kind: "textarea" },
      { key: "scope", label: "Scope", kind: "textarea" },
      { key: "roles", label: "Roles", kind: "rows", columns: [{ key: "role", label: "Role" }, { key: "name", label: "Name" }] },
      {
        key: "steps",
        label: "Steps",
        kind: "rows",
        columns: [
          { key: "order", label: "Step" },
          { key: "action", label: "Action" },
          { key: "owner", label: "Owner" },
          { key: "record", label: "Record" },
        ],
      },
    ],
  },
  {
    kind: "erm",
    name: "Enterprise risk management",
    blurb: "Risk register, likelihood × impact and KRI tracking. Heat map is derived from the scores.",
    relatedLibrary: ["coso-internal-control-erm", "nca-cybersecurity"],
    exampleTitle: "EXAMPLE: North Lantern ERM register",
    fields: [
      { key: "entity", label: "Entity", kind: "text" },
      {
        key: "risks",
        label: "Risk register",
        kind: "rows",
        columns: [
          { key: "id", label: "ID" },
          { key: "title", label: "Risk" },
          { key: "category", label: "Category" },
          { key: "likelihood", label: "L (1-5)" },
          { key: "impact", label: "I (1-5)" },
          { key: "residual", label: "Residual" },
          { key: "owner", label: "Owner" },
          { key: "kri", label: "KRI" },
        ],
      },
    ],
  },
  {
    kind: "governance",
    name: "Governance",
    blurb: "Policies, board and committee charters, and a RACI.",
    relatedLibrary: ["vision-2030-themes", "cma-capital-market"],
    exampleTitle: "EXAMPLE: Audit committee charter pack",
    fields: [
      { key: "entity", label: "Entity", kind: "text" },
      {
        key: "policies",
        label: "Policies",
        kind: "rows",
        columns: [
          { key: "name", label: "Policy" },
          { key: "owner", label: "Owner" },
          { key: "status", label: "Status" },
        ],
      },
      {
        key: "charters",
        label: "Charters",
        kind: "rows",
        columns: [
          { key: "body", label: "Body" },
          { key: "purpose", label: "Purpose" },
          { key: "meeting", label: "Cadence" },
        ],
      },
      {
        key: "raci",
        label: "RACI",
        kind: "rows",
        columns: [
          { key: "activity", label: "Activity" },
          { key: "R", label: "R" },
          { key: "A", label: "A" },
          { key: "C", label: "C" },
          { key: "I", label: "I" },
        ],
      },
    ],
  },
  {
    kind: "data_ai",
    name: "Data, digital and AI",
    blurb: "Data assets, AI use-case register and a lightweight AI risk assessment. Aligns with the static AI use register toolkit.",
    relatedLibrary: ["sdaia-ai-2026", "nca-cybersecurity"],
    exampleTitle: "EXAMPLE: AI use register",
    fields: [
      { key: "entity", label: "Entity", kind: "text" },
      {
        key: "assets",
        label: "Data assets",
        kind: "rows",
        columns: [
          { key: "name", label: "Asset" },
          { key: "classification", label: "Class" },
          { key: "owner", label: "Owner" },
        ],
      },
      {
        key: "use_cases",
        label: "AI use cases",
        kind: "rows",
        columns: [
          { key: "name", label: "Use case" },
          { key: "data", label: "Data" },
          { key: "human_review", label: "Human review" },
          { key: "risk", label: "Risk" },
        ],
      },
      {
        key: "assessments",
        label: "AI risk assessments",
        kind: "rows",
        columns: [
          { key: "use_case", label: "Use case" },
          { key: "pdpl", label: "PDPL / lawful basis" },
          { key: "residual", label: "Residual" },
        ],
      },
    ],
  },
  {
    kind: "internal_audit",
    name: "Internal audit",
    blurb: "Universe, risk-based plan, engagement findings and report fields. Mirrors the risk-based audit programme toolkit.",
    relatedLibrary: ["iia-global-standards-2024"],
    exampleTitle: "EXAMPLE: FY26 risk-based plan",
    fields: [
      { key: "entity", label: "Entity", kind: "text" },
      {
        key: "universe",
        label: "Audit universe",
        kind: "rows",
        columns: [
          { key: "id", label: "ID" },
          { key: "area", label: "Auditable area" },
          { key: "risk", label: "Risk" },
          { key: "cycle", label: "Cycle" },
        ],
      },
      {
        key: "plan",
        label: "Plan",
        kind: "rows",
        columns: [
          { key: "id", label: "Engagement" },
          { key: "title", label: "Title" },
          { key: "hours", label: "Hours" },
          { key: "quarter", label: "Quarter" },
        ],
      },
      {
        key: "findings",
        label: "Findings",
        kind: "rows",
        columns: [
          { key: "id", label: "ID" },
          { key: "title", label: "Finding" },
          { key: "rating", label: "Rating" },
          { key: "owner", label: "Owner" },
          { key: "due", label: "Due" },
        ],
      },
    ],
  },
  {
    kind: "icofr",
    name: "ICOFR",
    blurb: "Process and control matrix with risk–control mapping for internal control over financial reporting.",
    relatedLibrary: ["coso-internal-control-erm", "cma-capital-market"],
    exampleTitle: "EXAMPLE: ICOFR process and control matrix",
    fields: [
      { key: "entity", label: "Entity", kind: "text" },
      {
        key: "processes",
        label: "Processes",
        kind: "rows",
        columns: [
          { key: "id", label: "ID" },
          { key: "name", label: "Process" },
          { key: "assertion", label: "Assertion" },
        ],
      },
      {
        key: "controls",
        label: "Controls",
        kind: "rows",
        columns: [
          { key: "id", label: "ID" },
          { key: "process", label: "Process" },
          { key: "description", label: "Control" },
          { key: "frequency", label: "Frequency" },
          { key: "type", label: "Type" },
        ],
      },
      {
        key: "mapping",
        label: "Risk–control mapping",
        kind: "rows",
        columns: [
          { key: "risk", label: "Risk" },
          { key: "control", label: "Control" },
        ],
      },
    ],
  },
  {
    kind: "sox",
    name: "SOX",
    blurb: "Scoping, control testing and deficiency evaluation (material weakness vs significant deficiency).",
    relatedLibrary: ["coso-internal-control-erm"],
    exampleTitle: "EXAMPLE: SOX scoping and testing",
    fields: [
      { key: "entity", label: "Entity", kind: "text" },
      {
        key: "scoping",
        label: "Scoping",
        kind: "rows",
        columns: [
          { key: "item", label: "Account / process" },
          { key: "in_scope", label: "In scope" },
          { key: "reason", label: "Reason" },
        ],
      },
      {
        key: "tests",
        label: "Control tests",
        kind: "rows",
        columns: [
          { key: "control", label: "Control" },
          { key: "sample", label: "Sample" },
          { key: "exceptions", label: "Exceptions" },
          { key: "result", label: "Result" },
        ],
      },
      {
        key: "deficiencies",
        label: "Deficiencies",
        kind: "rows",
        columns: [
          { key: "title", label: "Deficiency" },
          { key: "severity", label: "Severity" },
          { key: "status", label: "Status" },
        ],
      },
    ],
  },
  {
    kind: "financial_crime",
    name: "Financial crime",
    blurb: "Typologies, inherent/residual assessment and an investigations tracker. Example cases only.",
    relatedLibrary: ["fatf-recommendations"],
    exampleTitle: "EXAMPLE: Investigations tracker",
    fields: [
      { key: "entity", label: "Entity", kind: "text" },
      {
        key: "typologies",
        label: "Typologies",
        kind: "rows",
        columns: [
          { key: "name", label: "Typology" },
          { key: "sector", label: "Sector" },
        ],
      },
      {
        key: "assessments",
        label: "Risk assessment",
        kind: "rows",
        columns: [
          { key: "area", label: "Area" },
          { key: "inherent", label: "Inherent" },
          { key: "residual", label: "Residual" },
        ],
      },
      {
        key: "cases",
        label: "Investigations",
        kind: "rows",
        columns: [
          { key: "id", label: "ID" },
          { key: "opened", label: "Opened" },
          { key: "status", label: "Status" },
          { key: "summary", label: "Summary" },
        ],
      },
    ],
  },
  {
    kind: "aml",
    name: "AML",
    blurb: "Customer risk rating, KYC checklist, transaction-monitoring rules and a SAR log.",
    relatedLibrary: ["fatf-recommendations", "sama-central-bank"],
    exampleTitle: "EXAMPLE: Customer risk rating and SAR log",
    fields: [
      { key: "entity", label: "Entity", kind: "text" },
      {
        key: "ratings",
        label: "Customer risk ratings",
        kind: "rows",
        columns: [
          { key: "customer", label: "Customer" },
          { key: "score", label: "Score" },
          { key: "band", label: "Band" },
        ],
      },
      {
        key: "kyc",
        label: "KYC checklist",
        kind: "rows",
        columns: [
          { key: "item", label: "KYC item" },
          { key: "done", label: "Done" },
        ],
      },
      {
        key: "rules",
        label: "Monitoring rules",
        kind: "rows",
        columns: [
          { key: "name", label: "TM rule" },
          { key: "threshold", label: "Threshold" },
        ],
      },
      {
        key: "sars",
        label: "SAR log",
        kind: "rows",
        columns: [
          { key: "id", label: "ID" },
          { key: "filed", label: "Filed" },
          { key: "note", label: "Note" },
        ],
      },
    ],
  },
  {
    kind: "testing",
    name: "Testing of controls",
    blurb: "Control-testing and sample-testing workpapers, including the sampling-sheet idea from the static desk.",
    relatedLibrary: ["iia-global-standards-2024", "coso-internal-control-erm"],
    exampleTitle: "EXAMPLE: Control testing workpaper",
    fields: [
      { key: "entity", label: "Entity", kind: "text" },
      {
        key: "workpapers",
        label: "Workpapers",
        kind: "rows",
        columns: [
          { key: "control", label: "Control" },
          { key: "population", label: "Population" },
          { key: "sample_size", label: "Sample" },
          { key: "method", label: "Method" },
          { key: "exceptions", label: "Exceptions" },
        ],
      },
      {
        key: "samples",
        label: "Sample items",
        kind: "rows",
        columns: [
          { key: "n", label: "#" },
          { key: "item", label: "Item" },
          { key: "ok", label: "OK" },
        ],
      },
    ],
  },
];

export function toolByKind(kind: string): ToolDef | undefined {
  return TOOLS.find((t) => t.kind === kind);
}

export function emptyToolData(kind: ToolKind): Record<string, unknown> {
  return toolDataSchema[kind].parse({}) as Record<string, unknown>;
}

/** Attribute sample size helper used by the testing tool. */
export function attributeSampleSize(population: number, confidence = 0.9, expected = 0.05): number {
  const z = confidence >= 0.95 ? 1.96 : 1.645;
  const nInf = (z * z * expected * (1 - expected)) / (0.05 * 0.05);
  if (population <= 0) return 0;
  return Math.min(population, Math.max(1, Math.ceil(nInf / (1 + (nInf - 1) / population))));
}
