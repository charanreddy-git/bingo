const fs = require('fs');
const path = require('path');

const testCases = new Map();

function loadTestCases() {
  const qnsDir = path.join(process.cwd(), 'qns', 'questions');
  if (!fs.existsSync(qnsDir)) {
    console.warn("Questions directory not found at", qnsDir);
    return;
  }
  
  const folders = fs.readdirSync(qnsDir).filter(f => f.startsWith('Q') && fs.statSync(path.join(qnsDir, f)).isDirectory());
  
  for (const folder of folders) {
    // Q01 -> pid = 0
    const pid = parseInt(folder.substring(1), 10) - 1;
    const testFile = path.join(qnsDir, folder, 'test.txt');
    const expectedFile = path.join(qnsDir, folder, 'expected_output.txt');
    
    if (fs.existsSync(testFile) && fs.existsSync(expectedFile)) {
      const input = fs.readFileSync(testFile, 'utf-8');
      const expectedOutput = fs.readFileSync(expectedFile, 'utf-8');
      testCases.set(pid, { input, expectedOutput });
    }
  }
  console.log(`Loaded ${testCases.size} test cases into memory.`);
}

function getTestCase(pid) {
  return testCases.get(pid);
}

module.exports = { loadTestCases, getTestCase };
