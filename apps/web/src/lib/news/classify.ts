const KSA = [
  "saudi",
  "ksa",
  "riyadh",
  "jeddah",
  "neom",
  "vision 2030",
  "aramco",
  "tadawul",
  "sama",
  "cma",
  "zatca",
  "pdpl",
  "sdaia",
];
const GCC = ["gcc", "uae", "dubai", "abu dhabi", "qatar", "doha", "kuwait", "bahrain", "oman", "gulf"];
const CONSULTING = [
  "mckinsey",
  "bcg",
  "bain",
  "consulting",
  "consultant",
  "strategy",
  "management consultant",
];
const INDUSTRIES: Record<string, string[]> = {
  Energy: ["oil", "gas", "aramco", "opec", "renewable", "solar", "electricity", "utilities"],
  "Financial services": ["bank", "tadawul", "capital market", "ipo", "sukuk", "insurance"],
  Healthcare: ["health", "hospital", "pharma"],
  Government: ["vision 2030", "ministry", "sovereign", "pif"],
  Technology: ["ai", "data", "cyber", "digital"],
  "Real estate": ["real estate", "roshn", "housing"],
  Manufacturing: ["manufactur", "industrial", "nidlp", "factory"],
  Telecoms: ["telecom", "5g", "stc", "mobile operator"],
};

export function classifyNews(title: string, summary: string, sourceRegion: string) {
  const hay = `${title} ${summary}`.toLowerCase();
  const isKsa = sourceRegion === "KSA" || KSA.some((w) => hay.includes(w));
  const isGcc = isKsa || sourceRegion === "GCC" || GCC.some((w) => hay.includes(w));
  const isConsulting = CONSULTING.some((w) => hay.includes(w));
  const industries = Object.entries(INDUSTRIES)
    .filter(([, words]) => words.some((w) => hay.includes(w)))
    .map(([name]) => name);
  const topics: string[] = [];
  if (isKsa) topics.push("KSA");
  if (isGcc) topics.push("GCC");
  if (isConsulting) topics.push("Consulting");
  return { isKsa, isGcc, isConsulting, industries, topics, regions: isKsa ? ["KSA"] : isGcc ? ["GCC"] : ["Global"] };
}

export function contentHash(url: string, title: string): string {
  let h = 2166136261;
  const s = `${url}|${title}`;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}
