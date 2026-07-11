/**
 * migrate_to_structured.js
 *
 * One-time migration script.
 * Reads from qns/questions/Q01..Q26 (old format):
 *   - question.md  → parses into structured fields
 *   - test.txt     → copies to qns/tests/{pid}_input.txt
 *   - expected_output.txt → copies to qns/tests/{pid}_output.txt
 *   - c/wrong.c, python/wrong.py, etc. → starter_code fields
 *
 * Writes:
 *   - qns/questions.json (lean metadata, NO test case blobs)
 *   - qns/tests/{pid}_input.txt
 *   - qns/tests/{pid}_output.txt
 */

const fs = require("fs");
const path = require("path");

const questionsDir = path.join(__dirname, "../qns/questions");
const testsDir     = path.join(__dirname, "../qns/tests");
const outputPath   = path.join(__dirname, "../qns/questions.json");

const languages = ["c", "cpp", "java", "python"];
const extMap    = { c: "c", cpp: "cpp", java: "java", python: "py" };

if (!fs.existsSync(testsDir)) fs.mkdirSync(testsDir, { recursive: true });

/**
 * Parse a question.md file into structured fields.
 * The md files use ## headings like:
 *   ## Problem Statement
 *   ## Input Format
 *   ## Output Format
 *   ## Constraints
 *   ## Sample Input  (fenced code block)
 *   ## Sample Output (fenced code block)
 *   (optionally) ## Explanation / ## Notes / ## Note
 */
function parseMarkdown(md) {
  const result = {
    title: "",
    problem_statement: "",
    input_format: "",
    output_format: "",
    constraints: "",
    sample_input: "",
    sample_output: "",
    explanation: "",
    note: "",
  };

  // Pull sections by ## heading
  const sectionRegex = /^##\s+(.+)$/gm;
  const sections = [];
  let match;
  while ((match = sectionRegex.exec(md)) !== null) {
    sections.push({ heading: match[1].trim(), pos: match.index });
  }

  function getSectionText(heading) {
    const idx = sections.findIndex(
      (s) => s.heading.toLowerCase() === heading.toLowerCase()
    );
    if (idx === -1) return "";
    const start = sections[idx].pos + `## ${sections[idx].heading}`.length;
    const end = idx + 1 < sections.length ? sections[idx + 1].pos : md.length;
    return md.slice(start, end).trim();
  }

  // Title: first line starting with #
  const titleMatch = md.match(/^#\s+(.+)$/m);
  if (titleMatch) {
    result.title = titleMatch[1].trim();
  } else {
    // Fallback: first paragraph of Problem Statement
    const psText = getSectionText("Problem Statement");
    result.title = psText.split("\n")[0].replace(/\*\*/g, "").replace(/`/g, "").trim().slice(0, 80);
  }

  result.problem_statement = getSectionText("Problem Statement");
  result.input_format      = getSectionText("Input Format");
  result.output_format     = getSectionText("Output Format");
  result.constraints       = getSectionText("Constraints");

  // Extract code block content for sample input/output
  function extractCodeBlock(text) {
    const fence = text.match(/```(?:text|plaintext)?\n([\s\S]*?)```/);
    return fence ? fence[1].trimEnd() : text.replace(/```/g, "").trim();
  }

  result.sample_input  = extractCodeBlock(getSectionText("Sample Input"));
  result.sample_output = extractCodeBlock(getSectionText("Sample Output"));
  result.explanation   = getSectionText("Explanation") || getSectionText("Explanation / Notes") || "";
  result.note          = getSectionText("Note") || getSectionText("Notes") || "";

  return result;
}

const qDirs = fs.readdirSync(questionsDir).filter((f) => f.startsWith("Q")).sort();
const allQuestions = [];

for (let index = 0; index < qDirs.length; index++) {
  const qDir  = qDirs[index];
  const qPath = path.join(questionsDir, qDir);
  const pid   = index; // 0-based
  const qNum  = index + 1;

  // ── 1. Parse question.md ────────────────────────────────────────────────
  const mdPath = path.join(qPath, "question.md");
  let parsed = {
    title: `Question ${qNum}`,
    problem_statement: "Fix the bug in the provided code so it passes all test cases.",
    input_format: "",
    output_format: "",
    constraints: "",
    sample_input: "",
    sample_output: "",
    explanation: "",
    note: "",
  };
  if (fs.existsSync(mdPath)) {
    parsed = { ...parsed, ...parseMarkdown(fs.readFileSync(mdPath, "utf8")) };
  }

  // If title not found in md, derive from problem_statement
  if (!parsed.title || parsed.title === `Question ${qNum}`) {
    const firstLine = parsed.problem_statement.split("\n")[0];
    let clean = firstLine.replace(/\*\*/g, "").replace(/`/g, "").trim();
    if (clean.length > 80) clean = clean.slice(0, 80) + "...";
    parsed.title = clean || `Question ${qNum}`;
  }

  // ── 2. Copy test.txt → qns/tests/{pid}_input.txt ───────────────────────
  const testPath = path.join(qPath, "test.txt");
  if (fs.existsSync(testPath)) {
    fs.copyFileSync(testPath, path.join(testsDir, `${pid}_input.txt`));
  }

  // ── 3. Copy expected_output.txt → qns/tests/{pid}_output.txt ───────────
  const expectedPath = path.join(qPath, "expected_output.txt");
  if (fs.existsSync(expectedPath)) {
    fs.copyFileSync(expectedPath, path.join(testsDir, `${pid}_output.txt`));
  }

  // ── 4. Read starter codes ───────────────────────────────────────────────
  const starterCode = {};
  for (const lang of languages) {
    const ext     = extMap[lang];
    const langDir = path.join(qPath, lang);
    let code      = "";
    if (fs.existsSync(langDir)) {
      const wrongFile = fs.readdirSync(langDir).find((f) => f.toLowerCase() === `wrong.${ext}`);
      if (wrongFile) {
        code = fs.readFileSync(path.join(langDir, wrongFile), "utf8");
      }
    }
    starterCode[lang] = code || `// No buggy code provided for ${lang}.`;
  }

  // ── 5. Build lean question object (NO test blobs) ──────────────────────
  allQuestions.push({
    id:                pid,
    title:             parsed.title,
    difficulty:        "Medium",

    // Competitive-programming style fields
    problem_statement: parsed.problem_statement,
    input_format:      parsed.input_format,
    output_format:     parsed.output_format,
    constraints:       parsed.constraints,
    sample_input:      parsed.sample_input,
    sample_output:     parsed.sample_output,
    explanation:       parsed.explanation || null,
    note:              parsed.note || null,

    // Starter code per language (buggy code for contestants)
    starter_code: starterCode,

    // Test cases referenced by file (NOT inlined)
    // → qns/tests/{id}_input.txt  and  qns/tests/{id}_output.txt
    test_file: `${pid}_input.txt`,
    output_file: `${pid}_output.txt`,
  });

  console.log(`[Migrate] Processed Problem #${pid} (${qDir}): "${parsed.title}"`);
}

fs.writeFileSync(outputPath, JSON.stringify(allQuestions, null, 2), "utf8");

const outputStats = fs.statSync(outputPath);
console.log(`\n[Migrate] Done!`);
console.log(`  questions.json  → ${(outputStats.size / 1024).toFixed(1)} KB`);
console.log(`  test files      → qns/tests/ (${qDirs.length * 2} files)`);
