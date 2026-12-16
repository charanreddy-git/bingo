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
// - JS/CSS: 1 hour, stale-while-revalidate for smooth deploys (versioned with ?v=)
const CACHE_HEADERS = {
  html:    { "Cache-Control": "no-cache, must-revalidate" },
  assets:  { "Cache-Control": "public, max-age=3600, stale-while-revalidate=60" },
  json:    { "Cache-Control": "public, max-age=300, stale-while-revalidate=60" },
  default: { "Cache-Control": "no-cache, must-revalidate" },
};

function getCacheHeaders(filePath) {
  if (filePath.endsWith(".html")) return CACHE_HEADERS.html;
  if (filePath.endsWith(".js") || filePath.endsWith(".css")) return CACHE_HEADERS.assets;
  if (filePath.endsWith(".json")) return CACHE_HEADERS.json;
  return CACHE_HEADERS.default;
}

function withSecurityHeaders(res) {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "same-origin");
  return res;
}

const MAX_PUBLIC_BODY_BYTES = 256 * 1024;
const COMPRESSIBLE_TYPES = /^(text\/|application\/javascript|application\/json)/i;

async function maybeCompress(req, res) {
  if (res.status === 304 || res.status === 204 || res.headers.has("Content-Encoding")) return res;
  const accept = req.headers.get("accept-encoding") || "";
  if (!accept.includes("gzip")) return res;
  const type = res.headers.get("content-type") || "";
  if (!COMPRESSIBLE_TYPES.test(type)) return res;
  const buf = await res.arrayBuffer();
  if (buf.byteLength < 1024) {
    return new Response(buf, { status: res.status, headers: res.headers });
  }
  const headers = new Headers(res.headers);
  headers.set("Content-Encoding", "gzip");
  headers.set("Vary", "Accept-Encoding");
  headers.delete("Content-Length");
  return new Response(Bun.gzipSync(new Uint8Array(buf)), { status: res.status, headers });
}

async function readLimitedRequest(req, limit) {
  const cl = req.headers.get("content-length");
  if (cl !== null && Number(cl) > limit) return null;
  if (!req.body) return req;
  const reader = req.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { merged.set(chunk, offset); offset += chunk.byteLength; }
  return new Request(req.url, { method: req.method, headers: req.headers, body: merged });
}

Bun.serve({
  port: process.env.PORT || 3001,
  maxRequestBodySize: 32*1024*1024,
  idleTimeout: 120,
  async fetch(req, server) {
    const url = new URL(req.url);

    if (url.pathname === "/health") {
      try{await pool.query({text:"SELECT 1",query_timeout:2000});return withSecurityHeaders(Response.json({status:"healthy"},{headers:{"Cache-Control":"no-store"}}));}
      catch{return withSecurityHeaders(Response.json({status:"unhealthy"},{status:503,headers:{"Cache-Control":"no-store"}}));}
    }

    // Handle API requests
    if (url.pathname.startsWith("/api/")) {
      const isLargeAdminUpload = url.pathname.startsWith("/api/admin/questions");
      let apiReq = req;
      if (!isLargeAdminUpload && !["GET", "HEAD"].includes(req.method)) {
        apiReq = await readLimitedRequest(req, MAX_PUBLIC_BODY_BYTES);
        if (!apiReq) {
          return withSecurityHeaders(Response.json({ error: "Payload too large" }, { status: 413 }));
        }
      }
      try {
        const apiResponse = await handleApiRequest(apiReq, server);
        if(apiResponse){
          apiResponse.headers.set("Cache-Control","no-store");
          return await maybeCompress(req, withSecurityHeaders(apiResponse));
        }
        return withSecurityHeaders(Response.json({error:"Not found"},{status:404}));
      } catch(err) {
        if (err instanceof SyntaxError) {
          return withSecurityHeaders(Response.json({ error: "Invalid JSON payload" }, { status: 400 }));
        }
        console.error("API Error:", err.message);
        return withSecurityHeaders(Response.json({ error: "Internal server error" }, { status: 500 }));
      }
    }

    // Secure problem data before contest starts
    if (url.pathname.startsWith("/data/") && url.pathname.endsWith(".json")) {
      if (!settings.startTime || Date.now() < settings.startTime) {
        return withSecurityHeaders(new Response("Contest has not started yet.", { status: 403, headers: { "Cache-Control": "no-store" } }));
      }
    }

    // Static files
    let targetFile = url.pathname;
    if (targetFile === "/") targetFile = "index.html";
    if (targetFile === "/admin") targetFile = "admin.html";
    if (targetFile === "/leaderboard") targetFile = "leaderboard.html";

    const filePath = path.join(PUBLIC_DIR, targetFile);
    if(!filePath.startsWith(PUBLIC_DIR+path.sep))return withSecurityHeaders(new Response("Not found",{status:404}));
    const file = Bun.file(filePath);
    if (await file.exists()) {
      const etag = `W/"${file.size}-${file.lastModified}"`;
      const headers = { ...getCacheHeaders(filePath), ETag: etag };
      if (req.headers.get("if-none-match") === etag) {
        return withSecurityHeaders(new Response(null, { status: 304, headers }));
      }
      const res = new Response(file, { headers });
      return await maybeCompress(req, withSecurityHeaders(res));
    }

    return withSecurityHeaders(new Response("Not found", { status: 404 }));
  },
});

console.log(
  `Bug Bingo running at http://localhost:${process.env.PORT || 3001}`,
);

}
start().catch(e=>{console.error("Startup failed:",e.message);process.exit(1);});
