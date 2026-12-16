const {teamToken,newRecovery,recoveryHash,adminAuthorized}=require("./auth");
const crypto = require("crypto");
const { pool } = require("./db");
const { calculateBingoStats } = require("./game");
const { JUDGE0_HOST, judgeHeaders } = require("./judge");
const { SubmissionPipeline, parseSolvedIds } = require("./submission");
const { ContestSettings } = require("./settings");
const { handleAdmin } = require("./admin");

// ── Contest Settings (live-reloadable from DB) ────────────────────────────────
const settings = new ContestSettings({ db: pool });

// Non-blocking — falls back to defaults if DB isn't up yet

const pipeline = new SubmissionPipeline({
  db: pool,
  judge: require("./judge"),
  settings,
  bingoGrid: () => settings.getBingoGrid(),
  onAccepted: invalidateLeaderboard,
  getQuestionTestData: getCachedJudgeData,
});

// ── Leaderboard: 5s TTL cache, single-flight, ETag, invalidated on Accepted ──
let leaderboardCache = null; // { json, etag, time }
let leaderboardInFlight = null;
function invalidateLeaderboard() { leaderboardCache = null; }

// ── Question & judge test caches: cleared on admin question mutations ─────────
let manifestCache = null;
const questionDetailCache = new Map(); // `${id}:${language}` -> row
const judgeTestCache = new Map();      // id -> { test_input, expected_output, test_input_b64, expected_output_b64 }

async function getCachedJudgeData(pid) {
  if (judgeTestCache.has(pid)) return judgeTestCache.get(pid);
  const qRes = await pool.query(
    "SELECT test_input, expected_output FROM questions WHERE id = $1 AND is_active = TRUE",
    [pid]
  );
  if (qRes.rows.length === 0) return null;
  const row = qRes.rows[0];
  const entry = {
    test_input: row.test_input,
    expected_output: row.expected_output,
    test_input_b64: Buffer.from(row.test_input ?? "", "utf8").toString("base64"),
    expected_output_b64: Buffer.from(row.expected_output ?? "", "utf8").toString("base64"),
  };
  judgeTestCache.set(pid, entry);
  return entry;
}

async function warmManifestCache() {
  try {
    const res = await pool.query(
      "SELECT id, title, difficulty FROM questions WHERE is_active = TRUE ORDER BY id ASC"
    );
    manifestCache = res.rows;
    questionDetailCache.clear();
    judgeTestCache.clear();
    console.log(`[Cache] Question manifest warmed (${manifestCache.length} problems)`);
  } catch (err) {
    console.error("[Cache] Failed to warm manifest:", err.message);
  }
}
// Warm immediately on module load (server already has a DB pool by this point)
async function initApi(){await settings.load();if(!settings._loaded)throw new Error("Settings unavailable");await warmManifestCache();if(!manifestCache)throw new Error("Question bank unavailable");}

let adminMutation=false;
const adminFailures=new Map();

function getClientIp(req, server) {
  if (process.env.TRUST_PROXY === "true") {
    const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (forwarded) return forwarded;
  }
  return server?.requestIP?.(req)?.address || "unknown";
}

function rejectInvalidAdmin(req, server) {
  const ip = getClientIp(req, server), now = Date.now(), entry = adminFailures.get(ip);
  if (adminFailures.size >= 4096) for (const [key, v] of adminFailures) if (now - v.start >= 60000) adminFailures.delete(key);
  if (entry && now - entry.start < 60000) {
    if (++entry.count > 10) return new Response("Too many attempts", { status: 429, headers: { "Retry-After": "60" } });
  } else if (adminFailures.size < 4096) {
    adminFailures.set(ip, { start: now, count: 1 });
  } else {
    return new Response("Too many attempts", { status: 429 });
  }
  return new Response("Unauthorized", { status: 401 });
}

async function handleApiRequest(req, server) {
  const url = new URL(req.url);

  // ── Admin routes (delegated) ──────────────────────────────────────────────
  if (url.pathname.startsWith("/api/admin/")) {
    const mutation=!["GET","HEAD"].includes(req.method);
    if(!adminAuthorized(req)){
      return rejectInvalidAdmin(req, server);
    }
    if(mutation&&adminMutation)return Response.json({error:"Another admin operation is running"},{status:409});
    if(mutation)adminMutation=true;
    try{return await handleAdmin(req,{pool,settings,invalidateLeaderboard,warmManifestCache,pipeline})||new Response("Not found",{status:404});}
    finally{if(mutation)adminMutation=false;}
  }

  // ── Health check ──────────────────────────────────────────────────────────
  if (url.pathname === "/api/judge/health") {
    try {
      await pool.query("SELECT 1");
      const resp = await fetch(`${JUDGE0_HOST}/about`, {
        signal: AbortSignal.timeout(3000),headers:judgeHeaders(),
      });
      return Response.json({ available: resp.ok });
    } catch (err) {
      return Response.json({ available: false });
    }
  }

  // ── Contest metadata ──────────────────────────────────────────────────────
  if (url.pathname === "/api/contest_status") {
    return Response.json({ ...settings.getAll(), serverTime: Date.now() });
  }

  // ── Register / login ──────────────────────────────────────────────────────
  if (url.pathname === "/api/register" && req.method === "POST") {
    const { team_name, language } = await req.json();
    if (typeof team_name!=="string" || !team_name.trim() || !["python","c","cpp","java"].includes(language))
      return Response.json({ error: "Missing fields" }, { status: 400 });
    if (team_name.length > 50)
      return Response.json({ error: "Team name must be 50 characters or less" }, { status: 400 });

    if(settings.startTime&&Date.now()>=settings.startTime+settings.duration)return Response.json({status:"error",error:"Registration closed"},{status:403});
    if(process.env.REGISTRATION_CLOSED==="true")return Response.json({status:"error",error:"Registration closed"},{status:403});
    const team_id=crypto.randomUUID(),recovery_code=newRecovery();
    const db=await pool.connect();
    try{
      const limit=Number(process.env.MAX_TEAMS||1000);
      if(!Number.isSafeInteger(limit)||limit<1)throw new Error("Invalid MAX_TEAMS");
      await db.query("BEGIN");
      await db.query("SELECT pg_advisory_xact_lock(572901)");
      const count=await db.query("SELECT count(*)::int AS n FROM teams");
      if(count.rows[0].n>=limit){await db.query("ROLLBACK");return Response.json({status:"error",error:"Registration limit reached"},{status:403});}
      await db.query("INSERT INTO teams(team_id,team_name,language,recovery_hash) VALUES($1,$2,$3,$4)",[team_id,team_name.trim(),language,recoveryHash(recovery_code)]);
      await db.query("COMMIT");
      return Response.json({status:"success",team_id,recovery_code,grid:settings.getBingoGrid()});
    }catch(err){
      await db.query("ROLLBACK");
      return Response.json({status:"error",error:err.code==="23505"?"Team name already taken. Use your recovery code or original browser.":"Registration failed"},{status:err.code==="23505"?409:500});
    }finally{db.release();}
  }

  if(url.pathname==="/api/team/recover"&&req.method==="POST"){
    const body=await req.json(),hash=recoveryHash(body?.recovery_code);
    if(!hash)return Response.json({error:"Invalid recovery code"},{status:401});
    try{
      const r=await pool.query("SELECT team_id FROM teams WHERE recovery_hash=$1",[hash]);
      if(!r.rows.length)return Response.json({error:"Invalid recovery code"},{status:401});
      return Response.json({status:"success",team_id:r.rows[0].team_id});
    }catch{return Response.json({error:"Service unavailable"},{status:500});}
  }
  if(url.pathname==="/api/team/recovery-code"&&req.method==="POST"){
    const token=teamToken(req);if(!token)return Response.json({error:"Unauthorized"},{status:401});
    try{
      const recovery_code=newRecovery(),r=await pool.query("UPDATE teams SET recovery_hash=$2 WHERE team_id=$1 RETURNING id",[token,recoveryHash(recovery_code)]);
      if(!r.rows.length)return Response.json({error:"Unauthorized"},{status:401});
      return Response.json({recovery_code});
    }catch{return Response.json({error:"Service unavailable"},{status:500});}
  }

  // ── Team status ───────────────────────────────────────────────────────────
  if (url.pathname === "/api/team_status" && req.method === "GET") {
    const team_id = teamToken(req);
    if (!team_id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(team_id))
      return Response.json({ error: "Invalid team_id" }, { status: 400 });

    try {
      const result = await pool.query(
        "SELECT score, solved, solved_ids, language, team_name FROM teams WHERE team_id = $1",
        [team_id]
      );
      if (result.rows.length === 0)
        return Response.json({ error: "Team not found" }, { status: 404 });

      const row = result.rows[0];
      const solvedArr = parseSolvedIds(row.solved_ids);

      return Response.json({
        score: row.score,
        solved: row.solved,
        language: row.language,
        team_name: row.team_name,
        solved_bugs: solvedArr,
        grid: settings.getBingoGrid(),
      });
    } catch (err) {
      return Response.json({ error: "Service unavailable" }, { status: 500 });
    }
  }

  // ── Leaderboard (5s TTL, single-flight, ETag/304, invalidated on Accepted) ─
  if (url.pathname === "/api/leaderboard" && req.method === "GET") {
    try {
      const ifNoneMatch = req.headers.get("if-none-match");
      if (leaderboardCache && Date.now() - leaderboardCache.time < 5000) {
        if (ifNoneMatch === leaderboardCache.etag) {
          return new Response(null, { status: 304, headers: { ETag: leaderboardCache.etag } });
        }
        return new Response(leaderboardCache.json, {
          status: 200,
          headers: { "Content-Type": "application/json", ETag: leaderboardCache.etag },
        });
      }

      if (!leaderboardInFlight) {
        leaderboardInFlight = (async () => {
          const result = await pool.query(`
            SELECT team_name, language, score, solved, solved_ids
            FROM teams
            ORDER BY score DESC, solved DESC, last_submission ASC
          `);
          const grid = settings.getBingoGrid();
          const formatted = result.rows.map((row, idx) => {
            const solvedIds = row.solved_ids ? row.solved_ids.split(",").map(Number).filter(n => !isNaN(n)) : [];
            const bingos = calculateBingoStats(grid, new Set(solvedIds));
            return { rank: idx + 1, team_name: row.team_name, language: row.language, score: row.score, solved: row.solved, bingos: bingos.lines + bingos.diagonals };
          });
          const json = JSON.stringify(formatted);
          const etag = `W/"${crypto.createHash("sha1").update(json).digest("base64url")}"`;
          const entry = { json, etag, time: Date.now() };
          leaderboardCache = entry;
          return entry;
        })().finally(() => { leaderboardInFlight = null; });
      }

      const entry = await leaderboardInFlight;
      if (ifNoneMatch === entry.etag) {
        return new Response(null, { status: 304, headers: { ETag: entry.etag } });
      }
      return new Response(entry.json, {
        status: 200,
        headers: { "Content-Type": "application/json", ETag: entry.etag },
      });
    } catch (err) {
      return Response.json({ error: "Service unavailable" }, { status: 500 });
    }
  }

  // ── Questions manifest — served from in-memory cache warmed at startup ──────
  if (url.pathname === "/api/questions/manifest" && req.method === "GET") {
    if (req.headers.has("x-admin-key") && !adminAuthorized(req)) {
      return rejectInvalidAdmin(req, server);
    }
    const isAdmin = adminAuthorized(req);
    if (!isAdmin && (!settings.startTime || Date.now() < settings.startTime)) {
      return new Response("Contest has not started yet.", { status: 403 });
    }
    if (manifestCache) return Response.json(isAdmin?manifestCache:manifestCache.filter(q=>settings.getBingoGrid().includes(q.id)));
    // Fallback: cache not ready yet (rare race at startup)
    try {
      await warmManifestCache();
      return Response.json(isAdmin?(manifestCache||[]):(manifestCache||[]).filter(q=>settings.getBingoGrid().includes(q.id)));
    } catch (err) {
      return Response.json({ error: "Service unavailable" }, { status: 500 });
    }
  }

  const qMatch = url.pathname.match(/^\/api\/questions\/(\d+)$/);
  if (qMatch && req.method === "GET") {
    if (req.headers.has("x-admin-key") && !adminAuthorized(req)) {
      return rejectInvalidAdmin(req, server);
    }
    const isAdmin = adminAuthorized(req);
    if (!isAdmin && (!settings.startTime || Date.now() < settings.startTime)) {
      return new Response("Contest has not started yet.", { status: 403 });
    }
    const idStr = qMatch[1];
    const id = parseInt(idStr, 10);
    const language = url.searchParams.get("language") || "python";

    if (Number.isSafeInteger(id) && id<=2147483647 && (isAdmin || settings.getBingoGrid().includes(id))) {
      const cacheKey = `${id}:${language}`;
      if (!isAdmin && questionDetailCache.has(cacheKey)) {
        return Response.json(questionDetailCache.get(cacheKey));
      }
      try {
        const result = await pool.query(
          `SELECT
              q.id,
              q.title,
              q.difficulty,
              q.problem_statement,
              q.input_format,
              q.output_format,
              q.constraints,
              q.sample_input,
              q.sample_output,
              q.explanation,
              q.note,
              COALESCE(t.buggy_code, '// No template available') AS code
           FROM questions q
           LEFT JOIN question_templates t
             ON q.id = t.question_id AND t.language = $2
           WHERE q.id = $1 AND q.is_active = TRUE`,
          [id, language]
        );
        if (result.rows.length === 0) {
          return Response.json({ error: "Question not found" }, { status: 404 });
        }
        if (!isAdmin) questionDetailCache.set(cacheKey, result.rows[0]);
        return Response.json(result.rows[0]);
      } catch (err) {
        return Response.json({ error: "Service unavailable" }, { status: 500 });
      }
    }
  }

  // ── Submit ────────────────────────────────────────────────────────────────
  if (url.pathname === "/api/judge/submit" && req.method === "POST") {
    const body = await req.json();
    const {code,language_id}=body;
    const team_id=teamToken(req);
    const pid = body.pid;
    if(typeof code!=="string"||!code.trim()||code.length>100000||![92,103,105,91].includes(language_id)||!Number.isSafeInteger(pid)||pid<0||pid>2147483647||typeof team_id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(team_id)){
      return Response.json(
        { status: "error", stderr: "Missing required fields" },
        { status: 400 }
      );
    }

    const result = await pipeline.submit({ teamId: team_id, pid, code, languageId: language_id });

    const statusMap = {
      error: 400,
      compilation_error: 400,
      rate_limited: 429,
      timeout: 400,
      runtime_error: 400,
      judge_error: 503,
      wrong_answer: 400,
      success: 200,
    };
    const httpStatus = statusMap[result.status] || 502;

    return Response.json(result, { status: httpStatus });
  }

  return null; // Not handled by API
}

module.exports = { initApi, handleApiRequest, settings, reloadSettings: () => settings.reload() };
