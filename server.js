const path = require("path");
const { initDB } = require("./src/db");
const { handleApiRequest } = require("./src/api");
const { loadTestCases } = require("./src/testCache");

// Initialize database and load test cache
initDB();
loadTestCases();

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
      const apiResponse = await handleApiRequest(req, server);
      if (apiResponse) return apiResponse;
    }

    // Static files
    const filePath = path.join(
      process.cwd(),
      "public",
      url.pathname === "/" ? "index.html" : url.pathname,
    );
    const file = Bun.file(filePath);
    if (await file.exists()) return new Response(file);

    return new Response("Not found", { status: 404 });
  },
});

console.log(
  `Bug Bingo running at http://localhost:${process.env.PORT || 3001}`,
);
