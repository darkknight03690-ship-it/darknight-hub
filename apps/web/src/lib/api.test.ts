import { afterEach, describe, expect, it } from "vitest";
import { publicErrorMessage, unconfiguredJson } from "./api";
import { UNCONFIGURED_MESSAGE } from "./env";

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

describe("unconfiguredJson", () => {
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  });

  it("returns 503 JSON when public env is missing", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const res = unconfiguredJson();
    expect(res).not.toBeNull();
    expect(res!.status).toBe(503);
    expect(await res!.json()).toEqual({ error: UNCONFIGURED_MESSAGE });
  });

  it("returns null when public env is set", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
    expect(unconfiguredJson()).toBeNull();
  });
});
