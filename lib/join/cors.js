const ALWAYS = [
  "https://darknight.online",
  "https://www.darknight.online",
  "http://darknight.online",
  "http://www.darknight.online",
  "https://darkknight03690-ship-it.github.io",
  "http://127.0.0.1:8000",
  "http://localhost:8000",
  "http://127.0.0.1:4173",
  "http://localhost:4173"
];

function extraOrigins() {
  const raw = process.env.JOIN_CORS_ORIGINS || "";
  return raw.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
}

export function allowOrigin(origin) {
  if (!origin) return "";
  const allowed = ALWAYS.concat(extraOrigins());
  if (allowed.indexOf(origin) !== -1) return origin;
  try {
    const u = new URL(origin);
    if ((u.hostname === "127.0.0.1" || u.hostname === "localhost") && (u.protocol === "http:" || u.protocol === "https:")) {
      return origin;
    }
  } catch {
    return "";
  }
  return "";
}

export function corsHeaders(request, extra) {
  const origin = allowOrigin(request.headers.get("origin") || "");
  const headers = Object.assign({
    "Vary": "Origin",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  }, extra || {});
  if (origin) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization, Accept";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return headers;
}

export function json(request, status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: corsHeaders(request, { "Content-Type": "application/json; charset=utf-8" })
  });
}

export function preflight(request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export function redirect(request, location) {
  return new Response(null, {
    status: 303,
    headers: corsHeaders(request, { Location: location })
  });
}
