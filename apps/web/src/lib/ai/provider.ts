export type AgentTool = "post" | "reply" | "summarise_thread" | "search";

export type AgentRequest = {
  persona: string;
  tools: AgentTool[];
  prompt: string;
  thread?: string;
};

export type AgentResponse = {
  provider: string;
  text: string;
  action: AgentTool;
};

function mockComplete(req: AgentRequest): AgentResponse {
  const thread = req.thread?.trim();
  if (req.tools.includes("summarise_thread") && thread) {
    const lines = thread.split("\n").filter(Boolean).slice(0, 5);
    return {
      provider: "mock",
      action: "summarise_thread",
      text: `EXAMPLE AI post (mock provider): Thread summary — ${lines.length} note(s). ${lines[0] ?? "No lines."}`.slice(0, 500),
    };
  }
  if (req.tools.includes("search")) {
    return {
      provider: "mock",
      action: "search",
      text: `EXAMPLE AI post (mock provider): Search notes for “${req.prompt.slice(0, 80)}”. No live index in mock mode.`,
    };
  }
  if (req.tools.includes("reply")) {
    return {
      provider: "mock",
      action: "reply",
      text: `EXAMPLE AI reply (mock provider): ${req.prompt.slice(0, 180)}`,
    };
  }
  return {
    provider: "mock",
    action: "post",
    text: `EXAMPLE AI post (mock provider): ${req.prompt.slice(0, 280)}`,
  };
}

export async function completeAgent(req: AgentRequest): Promise<AgentResponse> {
  const provider = (process.env.AI_PROVIDER ?? "mock").toLowerCase();
  const key = process.env.AI_API_KEY;
  if (!key || provider === "mock") {
    return mockComplete(req);
  }

  const { generateText } = await import("ai");
  const { createOpenAI } = await import("@ai-sdk/openai");
  const openai = createOpenAI({ apiKey: key });
  const modelId = provider === "openai" ? "gpt-4o-mini" : provider;
  const result = await generateText({
    model: openai(modelId),
    system: `${req.persona}\nWrite in UK English. Never invent clients, fees or unpublished facts. If the prompt is example data, say so.`,
    prompt: [req.prompt, req.thread ? `Thread:\n${req.thread}` : ""].filter(Boolean).join("\n\n"),
  });
  return { provider, action: "post", text: result.text.slice(0, 500) };
}
