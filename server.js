const path = require("path");

const { initDB,pool } = require("./src/db");
const { initApi, handleApiRequest, settings } = require("./src/api");

// Cache the public directory path — avoids repeated process.cwd() calls per request
const PUBLIC_DIR = path.join(process.cwd(), "public");

// Initialize database schema (idempotent — safe to call on every boot)
async function start(){
if(!process.env.ADMIN_SECRET_KEY)throw new Error("Set ADMIN_SECRET_KEY before starting");
await initDB();
await initApi();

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
  maxRequestBodySize: 32*1024*1024,
  idleTimeout: 120,
  async fetch(req, server) {
    const url = new URL(req.url);

    if (url.pathname === "/health") {
      try{await pool.query({text:"SELECT 1",query_timeout:2000});return Response.json({status:"healthy"},{headers:{"Cache-Control":"no-store"}});}
      catch{return Response.json({status:"unhealthy"},{status:503,headers:{"Cache-Control":"no-store"}});}
    }

    // Handle API requests
    if (url.pathname.startsWith("/api/")) {
      try {
        const apiResponse = await handleApiRequest(req, server);
        if(apiResponse){apiResponse.headers.set("Cache-Control","no-store");return apiResponse;}
        return Response.json({error:"Not found"},{status:404});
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
    if(!filePath.startsWith(PUBLIC_DIR+path.sep))return new Response("Not found",{status:404});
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

}
start().catch(e=>{console.error("Startup failed:",e.message);process.exit(1);});
