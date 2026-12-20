import { describe, expect, it } from "vitest";
import { classifyNews, contentHash } from "./classify";
import { parseRss } from "./ingest";

describe("classifyNews", () => {
  it("tags KSA energy stories", () => {
    const tags = classifyNews("Aramco signs solar deal in Riyadh", "", "Global");
    expect(tags.isKsa).toBe(true);
    expect(tags.isGcc).toBe(true);
    expect(tags.industries).toContain("Energy");
  });
});

describe("parseRss", () => {
  it("reads channel items without inventing titles", () => {
    const xml = `<?xml version="1.0"?><rss version="2.0"><channel>
      <item>
        <title>Official headline</title>
        <link>https://www.arabnews.com/node/example</link>
        <guid>https://www.arabnews.com/node/example</guid>
        <pubDate>Tue, 09 Dec 2026 06:00:00 GMT</pubDate>
        <description>Summary from the feed</description>
      </item>
    </channel></rss>`;
    const items = parseRss(xml);
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe("Official headline");
    expect(items[0].url).toContain("arabnews.com");
  });
});

describe("contentHash", () => {
  it("is stable", () => {
    expect(contentHash("https://a.example/x", "T")).toBe(contentHash("https://a.example/x", "T"));
  });
});
