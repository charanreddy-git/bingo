/**
 * split_questions.js
 *
 * Reads the existing monolithic *-bugs.json files and splits them into:
 *   public/data/{lang}/manifest.json   — lightweight array of {title, difficulty}
 *   public/data/{lang}/q{n}.json       — full question data for index n
 *
 * Run once after build_questions.js, or after any question update:
 *   node scripts/split_questions.js
 */

const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '../public/data');
const languages = ['c', 'cpp', 'java', 'python'];

for (const lang of languages) {
  const srcFile = path.join(dataDir, `${lang}-bugs.json`);
  if (!fs.existsSync(srcFile)) {
    console.warn(`Skipping ${lang}: ${srcFile} not found`);
    continue;
  }

  const bugs = JSON.parse(fs.readFileSync(srcFile, 'utf8'));
  const langDir = path.join(dataDir, lang);
  if (!fs.existsSync(langDir)) fs.mkdirSync(langDir, { recursive: true });

  // Write manifest — only what the grid/header needs on load
  const manifest = bugs.map(b => ({
    title: b.title,
    difficulty: b.difficulty,
  }));
  fs.writeFileSync(
    path.join(langDir, 'manifest.json'),
    JSON.stringify(manifest)   // minified — no pretty-print needed
  );

  // Write individual question files
  bugs.forEach((bug, idx) => {
    fs.writeFileSync(
      path.join(langDir, `q${idx}.json`),
      JSON.stringify({
        id: bug.id,
        title: bug.title,
        difficulty: bug.difficulty,
        description: bug.description,
        code: bug.code,
        test_case: bug.test_case,
        expected_output: bug.expected_output,
      })
    );
  });

  console.log(`[${lang}] manifest.json + ${bugs.length} question files written to public/data/${lang}/`);
}

console.log('Done. Split files ready.');
