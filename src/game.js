function calculateBingoStats(grid, solvedSet) {
  let lines = 0;
  let diagonals = 0;

  // rows
  for (let r = 0; r < 5; r++) {
    const base = r * 5;
    let ok = true;
    for (let c = 0; c < 5; c++) {
      if (!solvedSet.has(grid[base + c])) { ok = false; break; }
    }
    if (ok) lines++;
  }
  // cols
  for (let c = 0; c < 5; c++) {
    let ok = true;
    for (let r = 0; r < 5; r++) {
      if (!solvedSet.has(grid[r * 5 + c])) { ok = false; break; }
    }
    if (ok) lines++;
  }
  // main diagonal
  let d1 = true;
  for (let i = 0; i < 5; i++) {
    if (!solvedSet.has(grid[i * 5 + i])) { d1 = false; break; }
  }
  if (d1) diagonals++;
  // anti-diagonal
  let d2 = true;
  for (let i = 0; i < 5; i++) {
    if (!solvedSet.has(grid[i * 5 + (4 - i)])) { d2 = false; break; }
  }
  if (d2) diagonals++;

  return { lines, diagonals, total: lines + diagonals };
}

module.exports = { calculateBingoStats };
