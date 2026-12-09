import { z } from "zod";

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => value === "" || /^https?:\/\//i.test(value), "Use an http(s) link.");

export const postCreateSchema = z.object({
  body: z.string().trim().max(4000).default(""),
  replyToId: z.string().uuid().optional(),
  quoteOfId: z.string().uuid().optional(),
  newsItemId: z.string().uuid().optional(),
  libraryItemId: z.string().uuid().optional(),
  media: z
    .array(
      z.object({
        bucket: z.string().max(40).default("post-media"),
        path: z.string().min(1).max(500),
        name: z.string().max(180).optional(),
        mime: z.string().max(80).optional(),
      }),
    )
    .max(4)
    .default([]),
}).refine(
  (value) => value.body.length > 0 || value.media.length > 0 || Boolean(value.quoteOfId || value.newsItemId || value.libraryItemId),
  { message: "Write a note or attach an image." },
);

export const messageCreateSchema = z.object({
  conversationId: z.string().uuid(),
  body: z.string().trim().max(8000).default(""),
  replyToId: z.string().uuid().optional(),
  attachments: z
    .array(
      z.object({
        path: z.string().min(1).max(500),
        name: z.string().max(180),
        mime: z.string().max(80),
        size: z.number().int().nonnegative().max(10_485_760),
      }),
    )
    .max(4)
    .default([]),
}).refine((value) => value.body.length > 0 || value.attachments.length > 0, {
  message: "Write a message or attach a file.",
});

export const groupCreateSchema = z.object({
  title: z.string().trim().min(1).max(80),
  memberIds: z.array(z.string().uuid()).max(20).default([]),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  headline: z.string().trim().max(160).default(""),
  roleTitle: z.string().trim().max(80).default(""),
  firm: z.string().trim().max(80).default(""),
  location: z.string().trim().max(80).default(""),
  bio: z.string().trim().max(1000).default(""),
  websiteUrl: httpUrl.default(""),
  linkedinUrl: httpUrl.default(""),
  skills: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  practices: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  industries: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  languages: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  avatarPath: z.string().max(500).nullable().optional(),
  coverPath: z.string().max(500).nullable().optional(),
});

export const experienceSchema = z.object({
  company: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(80),
  startedOn: z.string().max(10).nullable().optional(),
  endedOn: z.string().max(10).nullable().optional(),
  isCurrent: z.boolean().default(false),
  summary: z.string().trim().max(500).default(""),
});

export const educationSchema = z.object({
  school: z.string().trim().min(1).max(80),
  credential: z.string().trim().max(80).default(""),
  field: z.string().trim().max(80).default(""),
  startedOn: z.string().max(10).nullable().optional(),
  endedOn: z.string().max(10).nullable().optional(),
});

export const certificationSchema = z.object({
  name: z.string().trim().min(1).max(80),
  issuer: z.string().trim().max(80).default(""),
  issuedOn: z.string().max(10).nullable().optional(),
  credentialUrl: httpUrl.default(""),
});

export const reportSchema = z.object({
  targetType: z.enum(["profile", "post", "message", "agent", "community"]),
  targetId: z.string().uuid(),
  reason: z.string().trim().min(8).max(2000),
});

export const onboardingSchema = z.object({
  name: z.string().trim().min(1).max(80),
  firm: z.string().trim().max(80).default(""),
  role: z.string().trim().max(80).default(""),
  location: z.string().trim().max(80).default(""),
  bio: z.string().trim().max(500).default(""),
});

export const messageEditSchema = z.object({
  body: z.string().trim().min(1).max(8000),
});
