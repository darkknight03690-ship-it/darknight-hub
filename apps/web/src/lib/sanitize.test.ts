import { describe, expect, it } from "vitest";
import { extractHashtags, extractMentions, sanitizeText, sanitizeUrl } from "./sanitize";

describe("sanitizeText", () => {
  it("strips tags and truncates", () => {
    expect(sanitizeText("<script>alert(1)</script>hello")).toBe("hello");
    expect(sanitizeText("x".repeat(10), 4)).toBe("xxxx");
  });
});

describe("sanitizeUrl", () => {
  it("allows http(s) only", () => {
    expect(sanitizeUrl("https://www.vision2030.gov.sa/en")).toContain("vision2030");
    expect(sanitizeUrl("javascript:alert(1)")).toBeNull();
  });
});

describe("extractors", () => {
  it("finds hashtags and mentions", () => {
    expect(extractHashtags("Hello #KSA #NightShift")).toEqual(["ksa", "nightshift"]);
    expect(extractMentions("see @lena-marsh")).toEqual(["lena-marsh"]);
  });
});
