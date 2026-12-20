import { describe, expect, it } from "vitest";
import { forYouScore, gccWeight } from "./ranking";

describe("forYouScore", () => {
  it("ranks a highly engaged recent post above an old unused one", () => {
    const now = new Date("2026-12-09T06:00:00Z");
    const hot = forYouScore({
      likeCount: 20,
      repostCount: 4,
      replyCount: 6,
      createdAt: "2026-12-09T04:00:00Z",
      now,
    });
    const cold = forYouScore({
      likeCount: 0,
      repostCount: 0,
      replyCount: 0,
      createdAt: "2026-12-01T04:00:00Z",
      now,
    });
    expect(hot).toBeGreaterThan(cold);
  });
});

describe("gccWeight", () => {
  it("boosts KSA and consulting items", () => {
    expect(gccWeight({ isKsa: true, isGcc: true, isConsulting: true, sourceWeight: 3 })).toBeGreaterThan(
      gccWeight({ isKsa: false, isGcc: false, isConsulting: false, sourceWeight: 3 }),
    );
  });
});
