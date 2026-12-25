import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function newToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token, secret) {
  if (!secret) throw new Error("JOIN_TOKEN_SECRET is not configured");
  return createHash("sha256").update(secret).update(".").update(token).digest("hex");
}

export function safeEqual(a, b) {
  const left = Buffer.from(String(a || ""), "utf8");
  const right = Buffer.from(String(b || ""), "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function hashRateKey(kind, value, secret) {
  if (!secret) throw new Error("JOIN_TOKEN_SECRET is not configured");
  return createHash("sha256").update(secret).update(":").update(kind).update(":").update(String(value || "")).digest("hex");
}

export function unsubTokenForEmail(emailNorm, secret) {
  return hashToken("unsub:" + String(emailNorm || ""), secret);
}
