/* Night Desk — EXAMPLE DATA ONLY.
   Every person, toolkit, article, publication, discussion, number and date below is fictional
   example content for a prototype. Replace this file to swap in real data later. */
window.ND = {
  site: { name: "Night Desk", domain: "darknight.online", example: true },

  practices: ["Strategy", "Internal Audit", "GRC", "Operations", "Transformation", "Data and AI", "Commercial Due Diligence"],
  formats: ["Excel", "PowerPoint", "Word", "Checklist", "Framework"],
  sectors: ["Financial services", "Energy and utilities", "Public sector", "Healthcare", "Retail and consumer", "Industrials", "Technology", "Cross-sector"],

  contributors: [
    { id: "lena-marsh", name: "Lena Marsh", role: "Strategy consultant (example)", base: "Example City A", initials: "LM",
      bio: "Builds market-sizing and option-appraisal models. Writes about the last 48 hours before a board paper.",
      practices: ["Strategy", "Commercial Due Diligence"], lanterns: 412, contributions: 58, joined: "2025-03-14", seed: 7 },
    { id: "omar-vale", name: "Omar Vale", role: "Internal audit manager (example)", base: "Example City B", initials: "OV",
      bio: "Audit programmes, sampling worksheets and committee-ready reporting packs.",
      practices: ["Internal Audit", "GRC"], lanterns: 365, contributions: 47, joined: "2025-05-02", seed: 11 },
    { id: "sana-holt", name: "Sana Holt", role: "Operations and transformation lead (example)", base: "Example City C", initials: "SH",
      bio: "Operating-model maps, PMO trackers and the steerco pack that actually gets read.",
      practices: ["Operations", "Transformation"], lanterns: 298, contributions: 39, joined: "2025-06-21", seed: 3 },
    { id: "theo-lind", name: "Theo Lind", role: "Data and AI adviser (example)", base: "Example City D", initials: "TL",
      bio: "Analytics checklists and AI-use registers for assurance and strategy teams.",
      practices: ["Data and AI", "GRC"], lanterns: 241, contributions: 33, joined: "2025-08-09", seed: 19 },
    { id: "rhea-castel", name: "Rhea Castel", role: "Due diligence analyst (example)", base: "Example City E", initials: "RC",
      bio: "Commercial due diligence workplans and red-flag checklists for tight deal timetables.",
      practices: ["Commercial Due Diligence", "Strategy"], lanterns: 188, contributions: 26, joined: "2025-10-30", seed: 23 },
    { id: "jonas-ferro", name: "Jonas Ferro", role: "GRC consultant (example)", base: "Example City F", initials: "JF",
      bio: "Risk registers, control libraries and regulatory mapping templates.",
      practices: ["GRC", "Internal Audit"], lanterns: 152, contributions: 21, joined: "2026-01-18", seed: 29 }
  ],

  toolkits: [
    { id: "steerco-pack", title: "Steerco Pack Builder", practice: "Transformation", format: "PowerPoint", sector: "Cross-sector",
      summary: "A 12-slide steering committee pack: status on one page, decisions needed, risks, and a clean appendix.",
      version: "3.2", updated: "2026-11-28", licence: "CC BY 4.0", lanterns: 184, adapts: 61, author: "sana-holt",
      contributors: ["sana-holt", "lena-marsh", "omar-vale"],
      overview: [
        "Built for the night before the steerco. Start from the decisions you need, not from last month's deck.",
        "Each slide has a one-line purpose note and a worked example using fictional data. Delete the notes before you send."
      ],
      files: [
        { name: "Steerco pack template", type: "PowerPoint", size: "2.4 MB" },
        { name: "Decision log", type: "Excel", size: "180 KB" },
        { name: "Pre-read checklist", type: "Checklist", size: "1 page" },
        { name: "Worked example (fictional programme)", type: "PowerPoint", size: "3.1 MB" }
      ],
      versions: [
        { v: "3.2", date: "2026-11-28", note: "Added a one-page decisions slide and tightened the RAG definitions." },
        { v: "3.1", date: "2026-10-04", note: "Improved the risk heat map; fixed label overlap on 4:3 screens." },
        { v: "3.0", date: "2026-07-16", note: "Restructured around decisions needed rather than workstream updates." },
        { v: "2.0", date: "2026-02-11", note: "First version with a worked example." }
      ],
      related: ["pmo-tracker", "board-paper-check", "opmodel-canvas"] },
    { id: "market-sizing", title: "Market Sizing Model", practice: "Strategy", format: "Excel", sector: "Cross-sector",
      summary: "Top-down and bottom-up sizing in one workbook, with a triangulation sheet and sensitivity table.",
      version: "2.4", updated: "2026-11-19", licence: "CC BY 4.0", lanterns: 172, adapts: 58, author: "lena-marsh",
      contributors: ["lena-marsh", "rhea-castel"], related: ["cdd-workplan", "option-appraisal"] },
    { id: "ia-programme", title: "Risk-Based Audit Programme", practice: "Internal Audit", format: "Word", sector: "Financial services",
      summary: "Audit programme template from planning memo to fieldwork steps, with a risk and control matrix link.",
      version: "4.0", updated: "2026-11-12", licence: "CC BY-SA 4.0", lanterns: 156, adapts: 49, author: "omar-vale",
      contributors: ["omar-vale", "jonas-ferro"], related: ["sampling-sheet", "rcm-library"] },
    { id: "sampling-sheet", title: "Sampling Worksheet", practice: "Internal Audit", format: "Excel", sector: "Cross-sector",
      summary: "Sample size calculator with attribute and monetary-unit options, and an audit trail of selections.",
      version: "1.6", updated: "2026-10-30", licence: "CC BY 4.0", lanterns: 133, adapts: 44, author: "omar-vale",
      contributors: ["omar-vale", "theo-lind"], related: ["ia-programme", "analytics-checklist"] },
    { id: "rcm-library", title: "Risk and Control Library", practice: "GRC", format: "Excel", sector: "Financial services",
      summary: "A starter library of risks and controls with owners, frequency and test steps you can map to your framework.",
      version: "2.1", updated: "2026-10-22", licence: "CC BY-SA 4.0", lanterns: 121, adapts: 40, author: "jonas-ferro",
      contributors: ["jonas-ferro", "omar-vale"], related: ["reg-mapping", "ia-programme"] },
    { id: "reg-mapping", title: "Regulatory Mapping Template", practice: "GRC", format: "Excel", sector: "Public sector",
      summary: "Map requirements to policies, controls and evidence, with a gap view for the compliance committee.",
      version: "1.3", updated: "2026-09-27", licence: "CC BY-NC 4.0", lanterns: 98, adapts: 31, author: "jonas-ferro",
      contributors: ["jonas-ferro"], related: ["rcm-library", "ai-register"] },
    { id: "pmo-tracker", title: "PMO Tracker", practice: "Transformation", format: "Excel", sector: "Public sector",
      summary: "Milestones, RAID log and benefits in one tracker that feeds the steerco pack.",
      version: "2.8", updated: "2026-11-05", licence: "CC BY 4.0", lanterns: 141, adapts: 52, author: "sana-holt",
      contributors: ["sana-holt"], related: ["steerco-pack", "opmodel-canvas"] },
    { id: "opmodel-canvas", title: "Operating Model Canvas", practice: "Operations", format: "Framework", sector: "Healthcare",
      summary: "A one-page canvas covering processes, people, technology, governance and location, with prompts.",
      version: "1.9", updated: "2026-10-11", licence: "CC BY 4.0", lanterns: 109, adapts: 37, author: "sana-holt",
      contributors: ["sana-holt", "lena-marsh"], related: ["pmo-tracker", "steerco-pack"] },
    { id: "analytics-checklist", title: "Full-Population Analytics Checklist", practice: "Data and AI", format: "Checklist", sector: "Retail and consumer",
      summary: "Steps to test a whole population instead of a sample: data request, completeness checks, exceptions.",
      version: "1.4", updated: "2026-11-21", licence: "CC BY 4.0", lanterns: 92, adapts: 28, author: "theo-lind",
      contributors: ["theo-lind", "omar-vale"], related: ["sampling-sheet", "ai-register"] },
    { id: "ai-register", title: "AI Use Register", practice: "Data and AI", format: "Excel", sector: "Technology",
      summary: "Record each AI use case with owner, data used, human review step and risk rating.",
      version: "1.1", updated: "2026-11-02", licence: "CC BY-SA 4.0", lanterns: 87, adapts: 26, author: "theo-lind",
      contributors: ["theo-lind", "jonas-ferro"], related: ["reg-mapping", "analytics-checklist"] },
    { id: "cdd-workplan", title: "Commercial Due Diligence Workplan", practice: "Commercial Due Diligence", format: "Word", sector: "Industrials",
      summary: "A two-week workplan with interview guides, data request list and a red-flag log.",
      version: "2.0", updated: "2026-10-18", licence: "CC BY-NC 4.0", lanterns: 104, adapts: 33, author: "rhea-castel",
      contributors: ["rhea-castel", "lena-marsh"], related: ["market-sizing", "option-appraisal"] },
    { id: "option-appraisal", title: "Option Appraisal Framework", practice: "Strategy", format: "Framework", sector: "Energy and utilities",
      summary: "Score strategic options against weighted criteria, with a sensitivity view and a one-slide summary.",
      version: "1.7", updated: "2026-09-14", licence: "CC BY 4.0", lanterns: 95, adapts: 30, author: "lena-marsh",
      contributors: ["lena-marsh"], related: ["market-sizing", "cdd-workplan"] },
    { id: "board-paper-check", title: "2 am Board Paper Check", practice: "Strategy", format: "Checklist", sector: "Cross-sector",
      summary: "Twenty checks before a board paper goes out: numbers tie, asks are clear, appendix is optional.",
      version: "1.2", updated: "2026-11-25", licence: "CC BY 4.0", lanterns: 118, adapts: 41, author: "lena-marsh",
      contributors: ["lena-marsh", "sana-holt"], related: ["steerco-pack", "option-appraisal"] }
  ],

  discussionsOnToolkit: [
    { who: "omar-vale", when: "2026-11-29 01:12", text: "Used v3.2 for a programme board last week. The decisions slide cut the meeting by twenty minutes." },
    { who: "lena-marsh", when: "2026-11-29 01:40", text: "Suggest an optional slide for dependencies across workstreams. I can contribute a draft." },
    { who: "sana-holt", when: "2026-11-29 09:05", text: "Good idea. Add it as a contribution and I will review it for v3.3." }
  ],

  insights: [
    { id: "night-before-steerco", title: "The night before the steerco: a 90-minute routine", author: "sana-holt", date: "2026-12-01", read: "7 min", tag: "Transformation",
      excerpt: "Most steerco packs fail at 11 pm, not at 9 am. A short routine for the last evening.",
      body: [
        "Most steering committee packs are not lost in the meeting. They are lost the night before, when a team adds one more slide for every open question.",
        "Start from the decisions. Write the three decisions you need on a blank page. Every slide that does not support one of them moves to the appendix.",
        "Then check the numbers once. Status, budget and milestones should tie to the same tracker. If two slides disagree, the committee will spend the meeting on the disagreement.",
        "Finally, read the pack as the chair would: first page, then the asks, then stop. If the story works in two minutes, go to bed."
      ],
      checklist: ["Three decisions written down", "Every slide supports a decision or moves to the appendix", "Numbers tie to one tracker", "Two-minute read by the chair works"] },
    { id: "2am-model-check", title: "The 2 am model check", author: "lena-marsh", date: "2026-11-24", read: "6 min", tag: "Strategy",
      excerpt: "Five checks that catch most spreadsheet errors before a partner sees them." },
    { id: "red-eye-reading", title: "Red-eye reading: preparing for a client on the overnight flight", author: "rhea-castel", date: "2026-11-17", read: "5 min", tag: "Commercial Due Diligence",
      excerpt: "What to read, what to skip and what to write down before you land." },
    { id: "full-population", title: "Stop sampling what you can test in full", author: "theo-lind", date: "2026-11-10", read: "8 min", tag: "Data and AI",
      excerpt: "When full-population testing is practical, and the data request that makes it work." },
    { id: "committee-report", title: "Audit reports a committee reads once and acts on", author: "omar-vale", date: "2026-11-03", read: "6 min", tag: "Internal Audit",
      excerpt: "Shorter findings, clearer owners and dates that mean something." },
    { id: "control-library", title: "A control library is not a spreadsheet of controls", author: "jonas-ferro", date: "2026-10-27", read: "7 min", tag: "GRC",
      excerpt: "How to keep a library current when the regulation changes faster than the review cycle." }
  ],

  publications: [
    { id: "pub-steerco", type: "Playbook", title: "The Steerco Playbook", author: "sana-holt", year: "2026", pages: 34,
      summary: "How to run a steering committee that makes decisions: agenda, pack, minutes and follow-up." },
    { id: "pub-modelling", type: "Playbook", title: "Late-Night Modelling Standards", author: "lena-marsh", year: "2026", pages: 28,
      summary: "Layout, naming and check rules for models that other people can pick up at 2 am." },
    { id: "pub-ai-assurance", type: "Paper", title: "Human Review in AI-Assisted Assurance", author: "theo-lind", year: "2026", pages: 18,
      summary: "Where a person must sign off when AI drafts or checks audit and compliance work." },
    { id: "pub-ia-report", type: "Report", title: "Example Report: Audit Committee Reporting Practices", author: "omar-vale", year: "2026", pages: 22,
      summary: "An illustrative review of report formats and what makes findings actionable. Example content only." },
    { id: "pub-cdd", type: "Playbook", title: "Two-Week Due Diligence", author: "rhea-castel", year: "2025", pages: 30,
      summary: "A day-by-day plan for commercial due diligence on a compressed timetable." },
    { id: "pub-grc", type: "Paper", title: "Keeping Regulatory Maps Current", author: "jonas-ferro", year: "2025", pages: 16,
      summary: "A light method for tracking regulatory change against controls and evidence." }
  ],

  discussions: [
    { id: "d1", title: "How do you structure the decisions slide in a steerco pack?", author: "sana-holt", channel: "Transformation", replies: 14, lanterns: 22, last: "2026-12-01 01:48" },
    { id: "d2", title: "Attribute sampling vs full-population testing for payments", author: "theo-lind", channel: "Internal Audit", replies: 9, lanterns: 15, last: "2026-11-30 23:20" },
    { id: "d3", title: "Best way to show market-sizing triangulation on one slide?", author: "lena-marsh", channel: "Strategy", replies: 11, lanterns: 18, last: "2026-11-30 02:05" },
    { id: "d4", title: "Red-flag log format for a two-week CDD", author: "rhea-castel", channel: "Commercial Due Diligence", replies: 6, lanterns: 9, last: "2026-11-29 00:41" },
    { id: "d5", title: "Mapping one control to several regulations without duplication", author: "jonas-ferro", channel: "GRC", replies: 8, lanterns: 12, last: "2026-11-28 22:57" },
    { id: "d6", title: "What goes in an AI use register for a small team?", author: "theo-lind", channel: "Data and AI", replies: 5, lanterns: 7, last: "2026-11-27 21:30" }
  ]
};
