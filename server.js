const path = require("path");
const { loadContestEnv } = require("./src/env");

// Load non-secret contest config (contest.env is committed to git)
// Secrets (DATABASE_URL, API keys) live in .env which is gitignored and
// auto-loaded by Bun. contest.env values are only applied if not already set
// by .env or the host environment.
loadContestEnv();


const { initDB } = require("./src/db");
const { handleApiRequest, settings } = require("./src/api");

// Cache the public directory path — avoids repeated process.cwd() calls per request
const PUBLIC_DIR = path.join(process.cwd(), "public");

// Initialize database schema (idempotent — safe to call on every boot)
initDB();

// Cache-Control values
// - HTML: no-cache so browsers always revalidate (gets fresh HTML on deploy)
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
      if (settings.startTime > 0 && Date.now() < settings.startTime) {
        return new Response("Contest has not started yet.", { status: 403 });
      }
    }

    // Static files
    let targetFile = url.pathname;
    if (targetFile === "/") targetFile = "index.html";
    if (targetFile === "/admin") targetFile = "admin.html";
    if (targetFile === "/leaderboard") targetFile = "leaderboard.html";

    const filePath = path.join(PUBLIC_DIR, targetFile);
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
