import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { hasPublicEnv, UNCONFIGURED_MESSAGE } from "@/lib/env";

const SECRETISH = /service_role|SUPABASE_|AI_API_KEY|Bearer\s+[A-Za-z0-9._-]+|sk-[A-Za-z0-9]+/gi;

export function publicErrorMessage(error: unknown, fallback = "Something went wrong. Try again.") {
  if (error instanceof ZodError) {
    return error.issues.map((issue) => issue.message).join(" ");
  }
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error && "message" in error
        ? String((error as { message: string }).message)
        : "";
  if (raw) {
    const cleaned = raw.replace(SECRETISH, "[redacted]");
    if (/jwt|permission|rls|row-level|42501/i.test(cleaned)) {
      return "You do not have permission to do that.";
    }
    return cleaned.slice(0, 280) || fallback;
  }
  return fallback;
}

export function unconfiguredJson() {
  if (hasPublicEnv()) return null;
  return NextResponse.json({ error: UNCONFIGURED_MESSAGE }, { status: 503 });
}

export function jsonError(error: unknown, status = 400) {
  const message = typeof error === "string" ? error : publicErrorMessage(error);
  return NextResponse.json({ error: message }, { status });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new Error("Send a JSON body.");
  }
}
