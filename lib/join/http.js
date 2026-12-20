export async function readJsonOrForm(request) {
  const type = (request.headers.get("content-type") || "").toLowerCase();
  if (type.includes("application/json")) {
    try {
      const data = await request.json();
      return data && typeof data === "object" ? data : {};
    } catch {
      return {};
    }
  }
  if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
    const form = await request.formData();
    const data = {};
    form.forEach(function (value, key) {
      data[key] = typeof value === "string" ? value : "";
    });
    return data;
  }
  const text = await request.text();
  if (!text) return {};
  try {
    const data = JSON.parse(text);
    return data && typeof data === "object" ? data : {};
  } catch {
    const params = new URLSearchParams(text);
    const data = {};
    params.forEach(function (value, key) { data[key] = value; });
    return data;
  }
}

export function clientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  const first = forwarded.split(",")[0].trim();
  if (first) return first.slice(0, 128);
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim().slice(0, 128);
  return "0.0.0.0";
}

export function wantsHtml(request) {
  const accept = (request.headers.get("accept") || "").toLowerCase();
  const type = (request.headers.get("content-type") || "").toLowerCase();
  if (type.includes("application/json")) return false;
  if (accept.includes("application/json") && !accept.includes("text/html")) return false;
  return accept.includes("text/html") || type.includes("application/x-www-form-urlencoded");
}

export function siteUrl() {
  return (process.env.SITE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
}

export async function nodeAdapter(handle) {
  return async function vercelHandler(req, res) {
    const host = req.headers.host || "127.0.0.1";
    const proto = (req.headers["x-forwarded-proto"] || "http").toString().split(",")[0];
    const url = proto + "://" + host + req.url;
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    const headers = new Headers();
    Object.keys(req.headers).forEach(function (key) {
      const value = req.headers[key];
      if (value == null) return;
      if (Array.isArray(value)) value.forEach(function (v) { headers.append(key, v); });
      else headers.set(key, String(value));
    });
    const method = req.method || "GET";
    const init = { method, headers };
    if (method !== "GET" && method !== "HEAD") init.body = body;
    const response = await handle(new Request(url, init));
    res.statusCode = response.status;
    response.headers.forEach(function (value, key) {
      res.setHeader(key, value);
    });
    const buf = Buffer.from(await response.arrayBuffer());
    res.end(buf);
  };
}
