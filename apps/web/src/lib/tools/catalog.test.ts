import { describe, expect, it } from "vitest";
import { attributeSampleSize, emptyToolData, TOOLS, toolDataSchema } from "./catalog";

describe("tools catalogue", () => {
  it("ships all ten solution tools", () => {
    expect(TOOLS).toHaveLength(10);
  });

  it("parses empty EXAMPLE-safe data for every tool", () => {
    for (const tool of TOOLS) {
      expect(() => toolDataSchema[tool.kind].parse(emptyToolData(tool.kind))).not.toThrow();
    }
  });
});

describe("attributeSampleSize", () => {
  it("never exceeds the population", () => {
    expect(attributeSampleSize(10)).toBeLessThanOrEqual(10);
    expect(attributeSampleSize(0)).toBe(0);
    expect(attributeSampleSize(1200)).toBeGreaterThan(20);
  });
});
