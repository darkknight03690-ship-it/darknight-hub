const EMAIL_MAX = 254;
const EMAIL_RE = /^[a-z0-9._%+\-']+@[a-z0-9.\-]+\.[a-z]{2,}$/i;

export function normaliseEmail(raw) {
  if (typeof raw !== "string") return "";
  return raw.normalize("NFC").trim().toLowerCase();
}

export function validateEmail(raw) {
  const email = typeof raw === "string" ? raw.normalize("NFC").trim() : "";
  const emailNorm = normaliseEmail(email);
  if (!emailNorm || emailNorm.length > EMAIL_MAX) {
    return { ok: false, email: "", emailNorm: "" };
  }
  if (emailNorm.includes("..") || emailNorm.startsWith(".") || emailNorm.includes("@.")) {
    return { ok: false, email: "", emailNorm: "" };
  }
  if (!EMAIL_RE.test(emailNorm)) {
    return { ok: false, email: "", emailNorm: "" };
  }
  return { ok: true, email, emailNorm };
}

export function honeypotFilled(value) {
  return typeof value === "string" && value.trim() !== "";
}
