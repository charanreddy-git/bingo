/**
 * sync_db.js
 *
 * Reads qns/questions.json (metadata + starter_code) and
 * qns/tests/{id}_input.txt + {id}_output.txt (judging test cases)
 * and upserts everything into PostgreSQL.
 *
 * Usage: bun run scripts/sync_db.js
 */

const fs   = require("fs");
const path = require("path");

// Optional dotenv loading (Bun auto-loads .env; this is for node compatibility)
try {
  require("dotenv").config({ path: path.join(__dirname, "../.env") });
} catch (e) {}

// Load contest.env non-secret config
(function loadContestEnv() {
  const configPath = path.join(__dirname, "../contest.env");
  if (!fs.existsSync(configPath)) return;
  for (const line of fs.readFileSync(configPath, "utf-8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx < 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    const commentIdx = val.indexOf(" #");
    if (commentIdx >= 0) val = val.slice(0, commentIdx).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
})();

const { pool, initDB } = require("../src/db");

const questionsJsonPath = path.join(__dirname, "../qns/questions.json");
const testsDir          = path.join(__dirname, "../qns/tests");

async function syncQuestions() {
  console.log("[Sync] Initializing DB schema...");
  await initDB();

  if (!fs.existsSync(questionsJsonPath)) {
    console.error(`[Sync] Not found: ${questionsJsonPath}`);
    process.exit(1);
  }

  const questions = JSON.parse(fs.readFileSync(questionsJsonPath, "utf8"));
  console.log(`[Sync] Found ${questions.length} questions in questions.json.\n`);

  for (const q of questions) {
    const pid = q.id;

    // ── Load test cases from qns/tests/ ──────────────────────────────────
    const inputFile  = path.join(testsDir, `${pid}_input.txt`);
    const outputFile = path.join(testsDir, `${pid}_output.txt`);

    const testInput      = fs.existsSync(inputFile)  ? fs.readFileSync(inputFile,  "utf8") : "";
    const expectedOutput = fs.existsSync(outputFile) ? fs.readFileSync(outputFile, "utf8") : "";

    if (!testInput)      console.warn(`[Sync] WARNING: No test input found for problem #${pid}`);
    if (!expectedOutput) console.warn(`[Sync] WARNING: No expected output found for problem #${pid}`);

    // ── Upsert into questions table ───────────────────────────────────────
    await pool.query(
      `INSERT INTO questions (
         id, title, difficulty, is_active,
         problem_statement, input_format, output_format,
         constraints, sample_input, sample_output,
         explanation, note,
         test_input, expected_output,
         updated_at
       )
       VALUES ($1,$2,$3,TRUE,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,NOW())
       ON CONFLICT (id) DO UPDATE SET
         title             = EXCLUDED.title,
         difficulty        = EXCLUDED.difficulty,
         problem_statement = EXCLUDED.problem_statement,
         input_format      = EXCLUDED.input_format,
         output_format     = EXCLUDED.output_format,
         constraints       = EXCLUDED.constraints,
         sample_input      = EXCLUDED.sample_input,
         sample_output     = EXCLUDED.sample_output,
         explanation       = EXCLUDED.explanation,
         note              = EXCLUDED.note,
         test_input        = EXCLUDED.test_input,
         expected_output   = EXCLUDED.expected_output,
         updated_at        = NOW()`,
      [
        pid,
        q.title       || `Question ${pid + 1}`,
        q.difficulty  || "Medium",
        q.problem_statement || "",
        q.input_format      || "",
        q.output_format     || "",
        q.constraints       || "",
        q.sample_input      || "",
        q.sample_output     || "",
        q.explanation       || null,
        q.note              || null,
        testInput,
        expectedOutput,
      ]
    );

    // ── Upsert language templates into question_templates ─────────────────
    const starterCodes = q.starter_code || {};
    for (const [lang, buggyCode] of Object.entries(starterCodes)) {
      await pool.query(
        `INSERT INTO question_templates (question_id, language, buggy_code)
         VALUES ($1, $2, $3)
         ON CONFLICT (question_id, language) DO UPDATE SET
           buggy_code = EXCLUDED.buggy_code`,
        [pid, lang, buggyCode || `// No template provided for ${lang}.`]
      );
    }

    console.log(`[Sync] ✓ Problem #${pid}: "${q.title}"`);
  }

  console.log(`\n[Sync] All ${questions.length} questions synced to PostgreSQL!`);
  await pool.end();
}

syncQuestions().catch((err) => {
  console.error("[Sync] Fatal error:", err.message);
  process.exit(1);
});
