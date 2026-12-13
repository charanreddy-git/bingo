/**
 * sync_db.js
 *
 * Reads qns/questions.json (metadata + starter_code) and
 * qns/tests/{id}_input.txt + {id}_output.txt (judging test cases)
 * and upserts everything into PostgreSQL.
 *
 * Usage: bun run scripts/sync_db.js
 */

const fs = require("fs");
const path = require("path");
const { loadDotEnv } = require("../src/env");

loadDotEnv();

const { pool, initDB } = require("../src/db");

if (!process.argv[2]) { console.error("Usage: bun run scripts/sync_db.js /path/to/private-question-bank"); process.exit(1); }
const source=path.resolve(process.argv[2]);
const questionsJsonPath=path.join(source,"questions.json");
const testsDir=path.join(source,"tests");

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

    if (!fs.existsSync(inputFile) || !expectedOutput.trim()) throw new Error("Missing judging data for problem "+pid);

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
         validation_hash   = NULL,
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
