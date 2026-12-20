import { describe, expect, it } from "vitest";
import { experienceSchema, messageCreateSchema, postCreateSchema, profileUpdateSchema } from "./schemas";

describe("postCreateSchema", () => {
  it("rejects an empty post", () => {
    const result = postCreateSchema.safeParse({ body: "  " });
    expect(result.success).toBe(false);
  });

  it("accepts a short note", () => {
    const result = postCreateSchema.safeParse({ body: "Closing the pack." });
    expect(result.success).toBe(true);
  });
});

describe("messageCreateSchema", () => {
  it("needs a conversation and content", () => {
    expect(messageCreateSchema.safeParse({ conversationId: "not-a-uuid", body: "hi" }).success).toBe(false);
    expect(
      messageCreateSchema.safeParse({
        conversationId: "a7777777-7777-4777-8777-777777777777",
        body: "Can you look at the SOP?",
      }).success,
    ).toBe(true);
  });
});

describe("experienceSchema", () => {
  it("needs a company and title", () => {
    expect(experienceSchema.safeParse({ company: "", title: "Analyst" }).success).toBe(false);
    expect(experienceSchema.safeParse({ company: "EXAMPLE Co", title: "Analyst" }).success).toBe(true);
  });
});

describe("profileUpdateSchema", () => {
  it("requires a name and rejects javascript urls", () => {
    expect(profileUpdateSchema.safeParse({ name: "" }).success).toBe(false);
    const bad = profileUpdateSchema.safeParse({ name: "Lena", websiteUrl: "javascript:alert(1)" });
    expect(bad.success).toBe(false);
  });
});
