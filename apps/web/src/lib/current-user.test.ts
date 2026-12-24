import { afterEach, describe, expect, it } from "vitest";
import { getCurrentProfile } from "./current-user";

describe("getCurrentProfile", () => {
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  });

  it("returns null when public env is missing", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    await expect(getCurrentProfile()).resolves.toBeNull();
  });
});
