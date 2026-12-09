import { describe, expect, it } from "vitest";
import { completeAgent } from "./provider";

describe("mock provider", () => {
  it("returns a deterministic labelled post", async () => {
    const result = await completeAgent({
      persona: "test",
      tools: ["post"],
      prompt: "Say hello to the desk",
    });
    expect(result.provider).toBe("mock");
    expect(result.text).toContain("EXAMPLE AI post (mock provider)");
    expect(result.text).toContain("Say hello to the desk");
  });

  it("summarises a thread when asked", async () => {
    const result = await completeAgent({
      persona: "test",
      tools: ["summarise_thread"],
      prompt: "summarise",
      thread: "Decision one still open.\nNumbers do not tie.",
    });
    expect(result.action).toBe("summarise_thread");
    expect(result.text).toContain("Thread summary");
  });
});
