const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const questionsDir = path.join(__dirname, '../qns/questions');
const outputDir = path.join(__dirname, '../public/data');

const languages = ['c', 'cpp', 'java', 'python'];
const extMap = { c: 'c', cpp: 'cpp', java: 'java', python: 'py' };
const bugs = { c: [], cpp: [], java: [], python: [] };

if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

const qDirs = fs.readdirSync(questionsDir).filter(f => f.startsWith('Q')).sort();

qDirs.forEach((qDir, index) => {
  const qPath = path.join(questionsDir, qDir);
  const qNum = index + 1;

  // 1. Read question.md
  let title = `Question ${qNum}`;
  let description = "Fix the bug in the provided code so it passes all test cases.";
  const mdPath = path.join(qPath, 'question.md');
  if (fs.existsSync(mdPath)) {
    const lines = fs.readFileSync(mdPath, 'utf8').split('\n');
    let firstPara = "";
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() !== "") {
        firstPara = lines[i].trim();
        break;
      }
    }
    // Remove markdown bolding for the title and truncate if too long
    let cleanTitle = firstPara.replace(/\*\*/g, '').replace(/`/g, '');
    if (cleanTitle.length > 80) cleanTitle = cleanTitle.substring(0, 80) + '...';
    title = cleanTitle;
    
    // We'll keep the full description for the frontend
    description = lines.join('\n').trim();
  }

  // 2. Read test.txt (stdin)
  const testPath = path.join(qPath, 'test.txt');
  let fullStdin = "";
  if (fs.existsSync(testPath)) {
    fullStdin = fs.readFileSync(testPath, 'utf8');
  }

  // 3. Generate Expected Output using Python's correct solution
  let fullExpected = "";
  const pyCorrectPath = path.join(qPath, 'python', 'correct.py');
  if (fs.existsSync(pyCorrectPath) && fullStdin) {
    try {
      console.log(`Generating expected output for ${qDir} using Python...`);
      fullExpected = execSync(`python3 "${pyCorrectPath}"`, { input: fullStdin, maxBuffer: 1024 * 1024 * 50 }).toString();
    } catch (err) {
      console.error(`Error running correct.py for ${qDir}:`, err.message);
    }
  }

  // Generate short text for frontend
  const shortStdin = fullStdin.length > 200 ? fullStdin.slice(0, 200) + '... (truncated)' : fullStdin;
  const shortExpected = fullExpected.length > 200 ? fullExpected.slice(0, 200) + '... (truncated)' : fullExpected;

  // 4. Build JSON for each language
  languages.forEach(lang => {
    const ext = extMap[lang];
    
    // Find wrong.ext (could be wrong.py, Wrong.java, wrong.c, etc)
    const langDir = path.join(qPath, lang);
    let wrongCode = "";
    if (fs.existsSync(langDir)) {
      const wrongFile = fs.readdirSync(langDir).find(f => f.toLowerCase() === `wrong.${ext}`);
      if (wrongFile) {
        wrongCode = fs.readFileSync(path.join(langDir, wrongFile), 'utf8');
      } else {
        console.warn(`No wrong.${ext} found in ${langDir}`);
      }
    }

    bugs[lang].push({
      id: `${lang}_${qNum}`,
      title: title,
      difficulty: "Medium",
      description: description,
      code: wrongCode || "// No buggy code provided for this language.",
      test_case: shortStdin,
      expected_output: shortExpected,
      full_stdin: fullStdin,
      full_expected_output: fullExpected,
      hidden_cases: [] // Empty because full_stdin runs everything at once
    });
  });

  console.log(`Processed ${qDir} successfully.`);
});

languages.forEach(lang => {
  // Write monolithic JSON (kept for backward compatibility)
  fs.writeFileSync(
    path.join(outputDir, `${lang}-bugs.json`),
    JSON.stringify(bugs[lang], null, 2)
  );
  console.log(`Generated ${lang}-bugs.json`);

  // Write split format: manifest + per-question files
  const langDir = path.join(outputDir, lang);
  if (!fs.existsSync(langDir)) fs.mkdirSync(langDir, { recursive: true });

  const manifest = bugs[lang].map(b => ({ title: b.title, difficulty: b.difficulty }));
  fs.writeFileSync(path.join(langDir, 'manifest.json'), JSON.stringify(manifest));

  bugs[lang].forEach((bug, idx) => {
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
  console.log(`Generated split files for ${lang} (manifest + ${bugs[lang].length} question files)`);
});
