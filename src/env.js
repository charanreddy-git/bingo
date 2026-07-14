const fs = require("fs");
const path = require("path");

function _parseFile(filePath, override) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf-8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx < 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    const commentIdx = val.indexOf(" #");
    if (commentIdx >= 0) val = val.slice(0, commentIdx).trim();
    if ((val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

function loadDotEnv(filename = ".env") {
  const filePath = path.resolve(process.cwd(), filename);
  _parseFile(filePath);
}

function loadContestEnv(filename = "contest.env") {
  const filePath = path.join(process.cwd(), filename);
  _parseFile(filePath);
}

module.exports = { loadDotEnv, loadContestEnv };
