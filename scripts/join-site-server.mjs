#!/usr/bin/env node
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(join(fileURLToPath(new URL("..", import.meta.url))));
const PORT = Number(process.env.JOIN_SITE_PORT || 8000);
const HOST = process.env.JOIN_SITE_HOST || "127.0.0.1";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".woff2": "font/woff2"
};

function denied(rel) {
  const parts = rel.split(sep);
  if (parts.some(function (p) { return p.startsWith(".") || p === "node_modules"; })) return true;
  if (rel === ".env" || rel.startsWith(".env.")) return true;
  if (rel.startsWith("supabase" + sep + ".temp") || rel.startsWith("supabase" + sep + ".branches")) return true;
  return false;
}

const server = createServer(function (req, res) {
  let raw;
  try {
    raw = decodeURIComponent((req.url || "/").split("?")[0]);
  } catch {
    res.statusCode = 400;
    res.end("Bad request");
    return;
  }
  let rel = normalize(raw).replace(/^(\.\.[/\\])+/, "").replace(/^[/\\]+/, "");
  if (!rel || rel.endsWith(sep)) rel = join(rel, "index.html");
  if (denied(rel)) {
    res.statusCode = 404;
    res.end("Not found");
    return;
  }
  const file = resolve(ROOT, rel);
  if (file !== ROOT && !file.startsWith(ROOT + sep)) {
    res.statusCode = 404;
    res.end("Not found");
    return;
  }
  if (!existsSync(file) || !statSync(file).isFile()) {
    res.statusCode = 404;
    res.end("Not found");
    return;
  }
  res.setHeader("Content-Type", TYPES[extname(file).toLowerCase()] || "application/octet-stream");
  res.setHeader("Cache-Control", "no-store");
  createReadStream(file).pipe(res);
});

server.listen(PORT, HOST, function () {
  process.stdout.write("join-site http://" + HOST + ":" + PORT + " root=" + relative(process.cwd(), ROOT) + "\n");
});
