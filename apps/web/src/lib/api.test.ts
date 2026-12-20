import { describe, expect, it } from "vitest";
import { publicErrorMessage } from "./api";

describe("publicErrorMessage", () => {
  it("redacts service-role style secrets", () => {
    const message = publicErrorMessage(new Error("header Bearer abc.def.ghi failed"));
    expect(message).not.toMatch(/abc\.def\.ghi/);
    expect(message).toContain("[redacted]");
  });

  it("maps permission errors to a plain sentence", () => {
    expect(publicErrorMessage({ message: "new row violates RLS policy" })).toBe(
      "You do not have permission to do that.",
    );
  });
});
