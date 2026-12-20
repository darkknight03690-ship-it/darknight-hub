import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = join(ROOT, "scripts/join-site-server.mjs");

function startSite(port) {
  return new Promise(function (resolve, reject) {
    const child = spawn(process.execPath, [SCRIPT], {
      cwd: ROOT,
      env: Object.assign({}, process.env, {
        JOIN_SITE_PORT: String(port),
        JOIN_SITE_HOST: "127.0.0.1"
      }),
      stdio: ["ignore", "pipe", "pipe"]
    });
    let stdout = "";
    const timer = setTimeout(function () {
      child.kill("SIGTERM");
      reject(new Error("join-site-server did not start: " + stdout));
    }, 5000);
    child.stdout.on("data", function (chunk) {
      stdout += chunk.toString();
      if (stdout.indexOf("join-site http://") !== -1) {
        clearTimeout(timer);
        resolve(child);
      }
    });
    child.on("error", function (err) {
      clearTimeout(timer);
      reject(err);
    });
    child.on("exit", function (code) {
      if (code && code !== 0 && stdout.indexOf("join-site http://") === -1) {
        clearTimeout(timer);
        reject(new Error("join-site-server exited " + code));
      }
    });
  });
}

function getStatus(port, path) {
  return new Promise(function (resolve, reject) {
    const req = http.request({ hostname: "127.0.0.1", port: port, path: path, method: "GET" }, function (res) {
      res.resume();
      res.on("end", function () { resolve(res.statusCode); });
    });
    req.on("error", reject);
    req.end();
  });
}

test("malformed percent-encoding returns 400 and leaves the server up", async function () {
  const port = 18000 + Math.floor(Math.random() * 1000);
  const child = await startSite(port);
  try {
    assert.equal(await getStatus(port, "/bad%encoding"), 400);
    assert.equal(await getStatus(port, "/index.html"), 200);
  } finally {
    child.kill("SIGTERM");
  }
});
