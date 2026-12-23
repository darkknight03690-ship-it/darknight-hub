#!/usr/bin/env node
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = process.env.UNCONFIGURED_PORT || "3456";
const origin = `http://127.0.0.1:${PORT}`;
const ART =
  process.env.UNCONFIGURED_ART ||
  (existsSync("/opt/cursor/artifacts") ? "/opt/cursor/artifacts" : root);

const PAGE_ROUTES = [
  "/",
  "/login",
  "/onboarding",
  "/settings",
  "/notifications",
  "/home",
  "/explore",
  "/search",
  "/admin",
  "/bookmarks",
  "/communities",
  "/communities/example",
  "/hashtag/desk",
  "/library",
  "/library/example",
  "/messages",
  "/messages/00000000-0000-4000-8000-000000000000",
  "/news",
  "/news/00000000-0000-4000-8000-000000000000",
  "/post/00000000-0000-4000-8000-000000000000",
  "/tools",
  "/tools/sop",
  "/tools/sop/00000000-0000-4000-8000-000000000000",
  "/tools/erm",
  "/tools/governance",
  "/tools/data_ai",
  "/tools/internal_audit",
  "/tools/icofr",
  "/tools/sox",
  "/tools/financial_crime",
  "/tools/aml",
  "/tools/testing",
  "/u/example",
  "/agents",
  "/agents/new",
  "/agents/00000000-0000-4000-8000-000000000000",
  "/agents/00000000-0000-4000-8000-000000000000/runs",
  "/apps",
  "/apps/new",
  "/apps/example",
  "/sandbox/apps/example/1",
  "/auth/callback",
];

const API_ROUTES = [
  { path: "/api/posts", method: "POST" },
  { path: "/api/agents", method: "POST" },
  { path: "/api/agents/run", method: "POST" },
  { path: "/api/conversations", method: "POST" },
  { path: "/api/messages", method: "POST" },
  { path: "/api/messages", method: "PATCH" },
  { path: "/api/messages/agent-reply", method: "POST" },
  { path: "/api/news/refresh", method: "POST" },
  { path: "/api/profile", method: "PATCH" },
  { path: "/api/profile/experience", method: "POST" },
  { path: "/api/reports", method: "POST" },
  { path: "/api/export/sop/00000000-0000-4000-8000-000000000000", method: "GET" },
  { path: "/api/cron/news", method: "GET" },
  { path: "/api/cron/agents", method: "GET" },
];

function run(cmd, args, extraEnv = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: root,
      env: {
        ...process.env,
        ...extraEnv,
        NEXT_PUBLIC_SUPABASE_URL: "",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
        SUPABASE_SERVICE_ROLE_KEY: "",
        CRON_SECRET: "",
      },
      stdio: ["ignore", "inherit", "inherit"],
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(" ")} exited ${code}`));
    });
  });
}

async function waitForServer(url, timeoutMs = 60_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url, { redirect: "manual" });
      if (res.status) return;
    } catch {
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  throw new Error(`server did not start at ${url}`);
}

async function request(path, method = "GET") {
  const res = await fetch(`${origin}${path}`, {
    method,
    redirect: "manual",
    headers: method === "POST" || method === "PATCH" ? { "content-type": "application/json" } : undefined,
    body: method === "POST" || method === "PATCH" ? "{}" : undefined,
  });
  return { path, method, status: res.status };
}

const env = {
  NEXT_PUBLIC_SUPABASE_URL: "",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
  SUPABASE_SERVICE_ROLE_KEY: "",
  CRON_SECRET: "",
  PORT,
  HOSTNAME: "127.0.0.1",
};

await run("npx", ["next", "build"], env);

const server = spawn("npx", ["next", "start", "-H", "127.0.0.1", "-p", PORT], {
  cwd: root,
  env: { ...process.env, ...env },
  stdio: ["ignore", "inherit", "inherit"],
});
server.on("error", (err) => {
  console.error(err);
  process.exit(1);
});

try {
  await waitForServer(`${origin}/login`);
  const pages = [];
  for (const path of PAGE_ROUTES) {
    pages.push(await request(path));
  }
  const apis = [];
  for (const route of API_ROUTES) {
    apis.push(await request(route.path, route.method));
  }

  const fiveHundreds = [...pages, ...apis].filter((row) => row.status >= 500 && row.status !== 503);
  const badApis = apis.filter((row) => row.status !== 503);
  mkdirSync(ART, { recursive: true });
  const report = { pages, apis, fiveHundreds, badApis };
  writeFileSync(join(ART, "unconfigured-routes.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));

  if (fiveHundreds.length) {
    throw new Error(`HTTP 5xx (not 503) on ${fiveHundreds.map((r) => `${r.method} ${r.path} ${r.status}`).join(", ")}`);
  }
  if (badApis.length) {
    throw new Error(`API/cron expected 503, got ${badApis.map((r) => `${r.method} ${r.path} ${r.status}`).join(", ")}`);
  }
} finally {
  server.kill("SIGTERM");
  await Promise.race([once(server, "exit"), new Promise((r) => setTimeout(r, 4000))]);
  if (server.exitCode == null && server.signalCode == null) server.kill("SIGKILL");
}
