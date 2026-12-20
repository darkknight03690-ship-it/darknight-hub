import { execSync } from "node:child_process";

export function localKeys() {
  const env = Object.fromEntries(
    execSync("supabase status -o env", { encoding: "utf8" })
      .trim()
      .split("\n")
      .map((line) => {
        const i = line.indexOf("=");
        return [line.slice(0, i), line.slice(i + 1).replace(/^"|"$/g, "")];
      })
  );
  return {
    url: env.API_URL || env.SERVICE_URL || "http://127.0.0.1:54321",
    anon: env.ANON_KEY,
    service: env.SERVICE_ROLE_KEY
  };
}

export function rest(keys, path, { method = "GET", token, body, extra = {} } = {}) {
  const headers = {
    apikey: keys.anon,
    Authorization: "Bearer " + (token || keys.anon),
    ...extra
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    headers.Prefer = headers.Prefer || "return=representation";
  }
  return fetch(keys.url + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
}

export async function createUser(keys, email, password = "test-pass-12345") {
  const res = await fetch(keys.url + "/auth/v1/admin/users", {
    method: "POST",
    headers: {
      apikey: keys.service,
      Authorization: "Bearer " + keys.service,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, password, email_confirm: true })
  });
  const data = await res.json();
  if (!res.ok) throw new Error("createUser: " + JSON.stringify(data));
  return data;
}

export async function signIn(keys, email, password = "test-pass-12345") {
  const res = await fetch(keys.url + "/auth/v1/token?grant_type=password", {
    method: "POST",
    headers: {
      apikey: keys.anon,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (!res.ok) throw new Error("signIn: " + JSON.stringify(data));
  return data;
}

export async function sql(sqlText) {
  return execSync(`supabase db query ${JSON.stringify(sqlText)}`, { encoding: "utf8" });
}

export function uniqueEmail(prefix) {
  return prefix + "-" + Date.now() + "-" + Math.random().toString(16).slice(2, 8) + "@example.invalid";
}

export async function readJson(res) {
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data, text };
}
