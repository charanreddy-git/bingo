function requireAdmin(req) {
  const key = req.headers.get("x-admin-key");
  if (!process.env.ADMIN_SECRET_KEY || key !== process.env.ADMIN_SECRET_KEY) {
    return { authorized: false };
  }
  return { authorized: true };
}

async function handleAdmin(req, { pool, settings, invalidateLeaderboard, warmManifestCache }) {
  const url = new URL(req.url);

  // POST /api/admin/questions — create a new question
  if (url.pathname === "/api/admin/questions" && req.method === "POST") {
    const auth = requireAdmin(req);
    if (!auth.authorized) return new Response("Unauthorized", { status: 401 });

    try {
      const body = await req.json();
      if (!body.title || !body.problem_statement) {
        return Response.json({ error: "title and problem_statement are required" }, { status: 400 });
      }

      // Auto-assign next ID
      const maxRes = await pool.query("SELECT COALESCE(MAX(id), -1) + 1 AS next_id FROM questions");
      const newId = maxRes.rows[0].next_id;

      await pool.query(
        `INSERT INTO questions (id, title, difficulty, is_active, problem_statement, input_format, output_format, constraints, sample_input, sample_output, explanation, note, test_input, expected_output)
         VALUES ($1, $2, $3, TRUE, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
          newId,
          body.title,
          body.difficulty || "Medium",
          body.problem_statement,
          body.input_format || null,
          body.output_format || null,
          body.constraints || null,
          body.sample_input || null,
          body.sample_output || null,
          body.explanation || null,
          body.note || null,
          body.test_input || body.sample_input || "",
          body.expected_output || body.sample_output || "",
        ]
      );

      // Insert starter code templates if provided
      if (body.starter_code && typeof body.starter_code === "object") {
        for (const [lang, code] of Object.entries(body.starter_code)) {
          await pool.query(
            `INSERT INTO question_templates (question_id, language, buggy_code)
             VALUES ($1, $2, $3)
             ON CONFLICT (question_id, language) DO UPDATE SET buggy_code = EXCLUDED.buggy_code`,
            [newId, lang, code]
          );
        }
      }

      await warmManifestCache();
      return Response.json({ success: true, id: newId });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  // PATCH /api/admin/questions/:id
  if (url.pathname.match(/^\/api\/admin\/questions\/\d+$/) && req.method === "PATCH") {
    const auth = requireAdmin(req);
    if (!auth.authorized) return new Response("Unauthorized", { status: 401 });

    const id = parseInt(url.pathname.split("/").pop(), 10);
    if (isNaN(id)) return Response.json({ error: "Invalid ID" }, { status: 400 });

    try {
      const body = await req.json();
      const allowed = ["title", "difficulty", "is_active", "problem_statement", "input_format",
                       "output_format", "constraints", "sample_input", "sample_output",
                       "explanation", "note", "test_input", "expected_output"];
      const sets = [];
      const vals = [];
      for (const key of allowed) {
        if (body[key] !== undefined) {
          vals.push(body[key]);
          sets.push(`${key} = $${vals.length}`);
        }
      }
      if (sets.length === 0 && !body.starter_code)
        return Response.json({ error: "No valid fields to update" }, { status: 400 });

      if (sets.length > 0) {
        vals.push(id);
        await pool.query(
          `UPDATE questions SET ${sets.join(", ")}, updated_at = NOW() WHERE id = $${vals.length}`,
          vals
        );
      }

      if (body.starter_code && typeof body.starter_code === 'object') {
        for (const [lang, buggyCode] of Object.entries(body.starter_code)) {
          await pool.query(
            `INSERT INTO question_templates (question_id, language, buggy_code)
             VALUES ($1, $2, $3)
             ON CONFLICT (question_id, language) DO UPDATE SET
               buggy_code = EXCLUDED.buggy_code`,
            [id, lang, buggyCode]
          );
        }
      }

      await warmManifestCache();
      return Response.json({ success: true, updated_id: id, fields: sets.map(s => s.split(" ")[0]) });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500 });
    }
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
        return Response.json({ error: err.message }, { status: 500 });
      }
    }

    if (req.method === "POST") {
      try {
        const body = await req.json();
        await settings.setMany(body);
        await settings.reload();
        return Response.json({ success: true, live: settings.getAll() });
      } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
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
        return Response.json({ error: err.message }, { status: 500 });
      }
    }

    if (req.method === "POST") {
      try {
        const { grid } = await req.json();
        if (!Array.isArray(grid) || grid.length !== 25) {
          return Response.json({ error: "Grid must be an array of exactly 25 problem IDs" }, { status: 400 });
        }
        await settings.set("bingo_grid", grid.map(Number).join(","));
        return Response.json({ success: true, grid: settings.getBingoGrid() });
      } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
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
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  // POST /api/admin/teams/reset
  if (url.pathname === "/api/admin/teams/reset" && req.method === "POST") {
    const auth = requireAdmin(req);
    if (!auth.authorized) return new Response("Unauthorized", { status: 401 });

    try {
      const { team_name } = await req.json();
      if (!team_name) return Response.json({ error: "team_name required" }, { status: 400 });
      const res = await pool.query(
        `UPDATE teams SET score = 0, solved = 0, solved_ids = '', last_submission = NULL
         WHERE LOWER(team_name) = LOWER($1) RETURNING team_name`,
        [team_name]
      );
      if (res.rowCount === 0) return Response.json({ error: "Team not found" }, { status: 404 });
      invalidateLeaderboard();
      return Response.json({ success: true, reset: res.rows[0].team_name });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  return null; // Not an admin route
}

module.exports = { handleAdmin };
