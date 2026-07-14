function calculateBingoStats(grid, solvedSet) {
  let lines = 0;
  let diagonals = 0;

  // rows
  for (let r = 0; r < 5; r++) {
    if (Array.from({ length: 5 }, (_, c) => grid[r * 5 + c]).every(p => solvedSet.has(p))) lines++;
  }
  // cols
  for (let c = 0; c < 5; c++) {
    if (Array.from({ length: 5 }, (_, r) => grid[r * 5 + c]).every(p => solvedSet.has(p))) lines++;
  }
  // main diagonal
  if (Array.from({ length: 5 }, (_, i) => grid[i * 5 + i]).every(p => solvedSet.has(p))) diagonals++;
  // anti-diagonal
  if (Array.from({ length: 5 }, (_, i) => grid[i * 5 + (4 - i)]).every(p => solvedSet.has(p))) diagonals++;

  return { lines, diagonals, total: lines + diagonals };
}

module.exports = { calculateBingoStats };
