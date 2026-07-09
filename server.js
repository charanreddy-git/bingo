const path = require("path");
const fs = require("fs");

// ── Load non-secret contest config (contest.env is committed to git) ──────────
// Secrets (DATABASE_URL, API keys) live in .env which is gitignored and
// auto-loaded by Bun. contest.env values are only applied if not already set
// by .env or the host environment (e.g. Render dashboard env vars).
(function loadContestEnv() {
  const configPath = path.join(process.cwd(), "contest.env");
  if (!fs.existsSync(configPath)) return;
  const lines = fs.readFileSync(configPath, "utf-8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx < 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    // Strip inline comments: "90 # in minutes" → "90"
    const commentIdx = val.indexOf(" #");
    if (commentIdx >= 0) val = val.slice(0, commentIdx).trim();
    // Strip surrounding quotes
    if ((val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    // Never override values already set by .env / system environment
    if (process.env[key] === undefined) process.env[key] = val;
  }
})();
// ─────────────────────────────────────────────────────────────────────────────


const { initDB } = require("./src/db");
const { handleApiRequest, CONTEST_START_TIME } = require("./src/api");
const { loadTestCases } = require("./src/testCache");
const { startWorker } = require("./src/worker");

// Cache the public directory path — avoids repeated process.cwd() calls per request
const PUBLIC_DIR = path.join(process.cwd(), "public");

// Initialize database and load test cache
initDB();
loadTestCases();
startWorker();

// Cache-Control values
// - HTML: no-cache so browsers always revalidate (gets fresh HTML on deploy)
// - JSON data files: 5 min short TTL (they update only when build_questions.js runs)
// - JS/CSS/other: 1 hour, stale-while-revalidate for smooth deploys
const CACHE_HEADERS = {
  html:    { "Cache-Control": "no-cache, must-revalidate" },
  json:    { "Cache-Control": "public, max-age=300, stale-while-revalidate=60" },
  default: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
};

function getCacheHeaders(filePath) {
  if (filePath.endsWith(".html")) return CACHE_HEADERS.html;
  if (filePath.endsWith(".json")) return CACHE_HEADERS.json;
  return CACHE_HEADERS.default;
}

Bun.serve({
  port: process.env.PORT || 3001,
  async fetch(req, server) {
    const url = new URL(req.url);

    if (url.pathname === "/health") {
      return Response.json({
        status: "healthy",
        timestamp: new Date().toISOString(),
      });
    }

    // Handle API requests
    if (url.pathname.startsWith("/api/")) {
      try {
        const apiResponse = await handleApiRequest(req, server);
        if (apiResponse) return apiResponse;
      } catch(err) {
        console.error("API Error:", err.message);
        return Response.json({ error: "Invalid payload or internal error" }, { status: 400 });
      }
    }

    // Secure problem data before contest starts
    if (url.pathname.startsWith("/data/") && url.pathname.endsWith(".json")) {
      if (Date.now() < CONTEST_START_TIME) {
        return new Response("Contest has not started yet.", { status: 403 });
      }
    }

    // Static files
    const filePath = path.join(
      PUBLIC_DIR,
      url.pathname === "/" ? "index.html" : url.pathname,
    );
    const file = Bun.file(filePath);
    if (await file.exists()) {
      return new Response(file, { headers: getCacheHeaders(filePath) });
    }

    return new Response("Not found", { status: 404 });
  },
});

console.log(
  `Bug Bingo running at http://localhost:${process.env.PORT || 3001}`,
);
