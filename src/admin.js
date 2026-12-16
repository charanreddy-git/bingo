const {adminAuthorized}=require("./auth");
const {QuestionError,detail,save,validateGrid,verifyQuestion}=require("./questions");
const judge=require("./judge");
function requireAdmin(req){return {authorized:adminAuthorized(req)};}

async function handleAdmin(req, { pool, settings, invalidateLeaderboard, warmManifestCache,pipeline }) {
  const url = new URL(req.url);

  if(!requireAdmin(req).authorized)return new Response("Unauthorized",{status:401});
  const match=url.pathname.match(/^\/api\/admin\/questions(?:\/(\d+))?$/);
  if(match){
    try{
      const id=match[1]===undefined?null:Number(match[1]);
      if(id!==null&&(!Number.isSafeInteger(id)||id>2147483647))throw new QuestionError("Invalid ID");
      if(req.method==="GET"){
        if(id!==null)return Response.json(await detail(pool,id),{headers:{"Cache-Control":"no-store"}});
        return Response.json((await pool.query("SELECT id,title,difficulty,is_active,(validation_hash IS NOT NULL) AS validated FROM questions ORDER BY id")).rows);
      }
      if((req.method==="POST"&&id===null)||(req.method==="PATCH"&&id!==null)){
        if(settings.startTime>0&&Date.now()>=settings.startTime&&Date.now()<settings.startTime+settings.duration)throw new QuestionError("Question editing is locked during the contest",409);
        const body=await req.json();
        let verified=null;
        if(body?.reference_solutions){
          const old=id===null?{difficulty:"Medium",test_input:"",expected_output:"",starter_code:{}}:await detail(pool,id);
          const merged={...old,...body};
          verified=await verifyQuestion(merged,{...old.starter_code,...body.starter_code},body.reference_solutions,judge);
        }
        if(settings.startTime>0&&Date.now()>=settings.startTime&&Date.now()<settings.startTime+settings.duration)throw new QuestionError("Contest started; editing locked",409);
        const savedId=await save(pool,body,id,settings.getBingoGrid(),verified);
        await warmManifestCache();return Response.json({success:true,id:savedId});
      }
      return new Response("Method not allowed",{status:405});
    }catch(e){return Response.json({error:e instanceof QuestionError?e.message:"Question operation failed"},{status:e.status||500});}
  }
  // Archive standings before clearing scores; keep accounts and question bank.
  if(url.pathname==="/api/admin/contest/reset"&&req.method==="POST"){
    const body=await req.json();
    if(body?.confirm!=="RESET CONTEST")return Response.json({error:"Confirmation required"},{status:400});
    if(!settings.startTime||Date.now()<settings.startTime+settings.duration||pipeline.activeSubmissions.size)return Response.json({error:"Only an ended contest with no pending submissions can be reset"},{status:409});
    const db=await pool.connect();
    let archiveId;
    try{
      await db.query("BEGIN");
      const rows=await db.query("SELECT team_name,language,score,solved,solved_ids,last_submission FROM teams ORDER BY score DESC,solved DESC,last_submission ASC");
      const archive=await db.query("INSERT INTO contest_archives(contest_start_ms,settings,standings) VALUES($1,$2::jsonb,$3::jsonb) RETURNING id",[settings.startTime,JSON.stringify({...settings.getAll(),grid:settings.getBingoGrid()}),JSON.stringify(rows.rows)]);
      archiveId=archive.rows[0].id;
      await db.query("UPDATE teams SET score=0,solved=0,solved_ids='',last_submission=NULL,last_attempt_at=NULL");
      await db.query("UPDATE contest_settings SET value='',updated_at=NOW() WHERE key='contest_start_time'");
      await db.query("COMMIT");
    }catch(e){await db.query("ROLLBACK");return Response.json({error:"Contest reset failed"},{status:500});}
    finally{db.release();}
    // Apply committed reset immediately even if a later read fails.
    settings._applyRow({contest_start_time:""});
    invalidateLeaderboard();
    return Response.json({success:true,archive_id:archiveId});
  }
  if(url.pathname==="/api/admin/contest/archives"&&req.method==="GET"){
    try{
      return Response.json((await pool.query("SELECT id,archived_at,contest_start_ms,settings,standings FROM contest_archives ORDER BY id DESC LIMIT 100")).rows);
    }catch{return Response.json({error:"Admin operation failed"},{status:500});}
  }
  if(url.pathname==="/api/admin/submissions"&&req.method==="GET"){
    try{
      return Response.json((await pool.query("SELECT h.created_at,h.question_id,h.verdict,t.team_name FROM submission_history h JOIN teams t ON t.id=h.team_internal_id WHERE h.contest_start_ms=COALESCE(NULLIF($1,0),(SELECT MAX(contest_start_ms) FROM submission_history)) ORDER BY h.id DESC LIMIT 200",[settings.startTime])).rows);
    }catch{return Response.json({error:"Admin operation failed"},{status:500});}
  }

  // GET/POST /api/admin/settings
  if (url.pathname === "/api/admin/settings") {
    const auth = requireAdmin(req);
    if (!auth.authorized) return new Response("Unauthorized", { status: 401 });

    if (req.method === "GET") {
      try {
        const res = await pool.query(
          "SELECT key, value, label, updated_at FROM contest_settings ORDER BY key"
        );
        return Response.json({ settings: res.rows, live: settings.getAll() });
      } catch (err) {
        return Response.json({ error: err instanceof QuestionError ? err.message : "Admin operation failed" }, { status: err instanceof QuestionError ? err.status : 500 });
      }
    }

    if (req.method === "POST") {
      try {
        const body = await req.json();
        if (!body || typeof body !== "object" || Array.isArray(body)) throw new QuestionError("Invalid settings");
        if (Object.hasOwn(body,"bingo_grid")) throw new QuestionError("Use the grid editor");
        if (settings.startTime > 0 && Date.now() >= settings.startTime && Date.now() < settings.startTime + settings.duration) throw new QuestionError("Settings are locked during a live contest",409);
        for (const [key, min, max] of [["contest_duration", 1, 1440], ["submission_rate_limit", 1, 600]]) {
          if (Object.hasOwn(body, key)) {
            const raw = typeof body[key] === "number"
              ? String(body[key])
              : (typeof body[key] === "string" ? body[key].trim() : "");
            if (!/^\d+$/.test(raw)) throw new QuestionError("Invalid " + key);
            const num = Number(raw);
            if (!Number.isSafeInteger(num) || num < min || num > max) throw new QuestionError("Invalid " + key);
            body[key] = raw;
          }
        }
        if (Object.hasOwn(body,"contest_timezone") && !/^[+-](?:0[0-9]|1[0-4]):[0-5][0-9]$/.test(body.contest_timezone)) throw new QuestionError("Use a timezone offset such as +05:30");
        if (body.contest_start_time) {
          const m = String(body.contest_start_time).match(/^(\d{2})-(\d{2})-(\d{4})T(\d{2}):(\d{2}):(\d{2})$/);
          const tz = body.contest_timezone || settings.timezone;
          if (!m) throw new QuestionError("Invalid start time");
          const [, dd, mm, yyyy, hh, min, ss] = m.map(Number);
          const utcCheck = new Date(Date.UTC(yyyy, mm - 1, dd, hh, min, ss));
          const validCalendar =
            utcCheck.getUTCFullYear() === yyyy &&
            utcCheck.getUTCMonth() === mm - 1 &&
            utcCheck.getUTCDate() === dd &&
            utcCheck.getUTCHours() === hh &&
            utcCheck.getUTCMinutes() === min &&
            utcCheck.getUTCSeconds() === ss;
          if (!validCalendar || !Number.isFinite(Date.parse(`${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:${m[6]}${tz}`))) {
            throw new QuestionError("Invalid start time");
          }
        }
        if(settings.startTime&&Date.now()>=settings.startTime+settings.duration)throw new QuestionError("Archive and reset the ended contest before changing settings",409);
        if(body.contest_start_time) await validateGrid(pool,settings.getBingoGrid());
        await settings.setMany(body);
        await settings.reload();
        return Response.json({ success: true, live: settings.getAll() });
      } catch (err) {
        return Response.json({ error: err instanceof QuestionError ? err.message : "Admin operation failed" }, { status: err instanceof QuestionError ? err.status : 500 });
      }
    }
  }

  // GET/POST /api/admin/grid
  if (url.pathname === "/api/admin/grid" && (req.method === "GET" || req.method === "POST")) {
    const auth = requireAdmin(req);
    if (!auth.authorized) return new Response("Unauthorized", { status: 401 });

    if (req.method === "GET") {
      try {
        const grid = settings.getBingoGrid();

        const qRes = await pool.query(
          "SELECT id, title, difficulty, problem_statement, input_format, output_format, constraints, sample_input, sample_output FROM questions WHERE is_active = TRUE ORDER BY id"
        );
        const questionsMap = Object.fromEntries(qRes.rows.map(q => [q.id, q]));

        return Response.json({ grid, questions: questionsMap });
      } catch (err) {
        return Response.json({ error: err instanceof QuestionError ? err.message : "Admin operation failed" }, { status: err instanceof QuestionError ? err.status : 500 });
      }
    }

    if (req.method === "POST") {
      try {
        const { grid } = await req.json();
        if(settings.startTime>0&&Date.now()>=settings.startTime&&Date.now()<settings.startTime+settings.duration)throw new QuestionError("Grid locked during contest",409);
        if(settings.startTime&&Date.now()>=settings.startTime+settings.duration)throw new QuestionError("Archive and reset the ended contest before changing grid",409);
        await validateGrid(pool,grid);
        await settings.set("bingo_grid",grid.join(","));
        invalidateLeaderboard();
        return Response.json({ success: true, grid: settings.getBingoGrid() });
      } catch (err) {
        return Response.json({ error: err instanceof QuestionError ? err.message : "Admin operation failed" }, { status: err instanceof QuestionError ? err.status : 500 });
      }
    }
  }

  // GET /api/admin/teams
  if (url.pathname === "/api/admin/teams" && req.method === "GET") {
    const auth = requireAdmin(req);
    if (!auth.authorized) return new Response("Unauthorized", { status: 401 });

    try {
      const res = await pool.query(
        `SELECT team_name, language, score, solved, solved_ids, last_submission, created_at
         FROM teams ORDER BY score DESC, solved DESC, last_submission ASC`
      );
      return Response.json({ teams: res.rows, total: res.rowCount });
    } catch (err) {
      return Response.json({ error: err instanceof QuestionError ? err.message : "Admin operation failed" }, { status: err instanceof QuestionError ? err.status : 500 });
    }
  }

  // POST /api/admin/teams/reset
  if (url.pathname === "/api/admin/teams/reset" && req.method === "POST") {
    const auth = requireAdmin(req);
    if (!auth.authorized) return new Response("Unauthorized", { status: 401 });

    try {
      if(settings.startTime||pipeline.activeSubmissions.size)return Response.json({error:"Reset individual teams only before scheduling a contest"},{status:409});
      const { team_name } = await req.json();
      if (!team_name) return Response.json({ error: "team_name required" }, { status: 400 });
      const res = await pool.query(
        `UPDATE teams SET score = 0, solved = 0, solved_ids = '', last_submission = NULL, last_attempt_at = NULL
         WHERE LOWER(team_name) = LOWER($1) RETURNING team_name`,
        [team_name]
      );
      if (res.rowCount === 0) return Response.json({ error: "Team not found" }, { status: 404 });
      invalidateLeaderboard();
      return Response.json({ success: true, reset: res.rows[0].team_name });
    } catch (err) {
      return Response.json({ error: err instanceof QuestionError ? err.message : "Admin operation failed" }, { status: err instanceof QuestionError ? err.status : 500 });
    }
  }

  return null; // Not an admin route
}

module.exports = { handleAdmin };
