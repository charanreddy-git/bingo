const teamsState = new Map(); // team_id -> { grid: [], solvedSet: Set() }

function getTeamState(team_id, solvedIds = null) {
  if (!teamsState.has(team_id)) {
    // Hardcoded 5×5 bingo grid (0-based problem IDs)
    const grid = [
       8,  0,  7,  1,  9,
      10, 12, 11,  2,  3,
      13, 14,  4, 16, 17,
       5, 18, 19, 21, 22,
      20,  6, 23, 24, 15
    ];
    const solvedSet = new Set(Array.isArray(solvedIds) ? solvedIds.map(Number) : []);
    teamsState.set(team_id, { grid, solvedSet });
  } else if (Array.isArray(solvedIds) && solvedIds.length > 0) {
    // Merge DB state into memory (e.g. after server restart)
    const state = teamsState.get(team_id);
    solvedIds.forEach(pid => state.solvedSet.add(Number(pid)));
  }
  return teamsState.get(team_id);
}

function calculateBingoStats(grid, solvedSet) {
  let lines = 0;
  let diagonals = 0;
  // rows
  for (let r = 0; r < 5; r++) {
    let ok = true;
    for (let c = 0; c < 5; c++) { if (!solvedSet.has(grid[r * 5 + c])) { ok = false; break; } }
    if (ok) lines++;
  }
  // cols
  for (let c = 0; c < 5; c++) {
    let ok = true;
    for (let r = 0; r < 5; r++) { if (!solvedSet.has(grid[r * 5 + c])) { ok = false; break; } }
    if (ok) lines++;
  }
  // diag 1
  let d1 = true;
  for (let i = 0; i < 5; i++) { if (!solvedSet.has(grid[i * 5 + i])) { d1 = false; break; } }
  if (d1) diagonals++;
  // diag 2
  let d2 = true;
  for (let i = 0; i < 5; i++) { if (!solvedSet.has(grid[i * 5 + (4 - i)])) { d2 = false; break; } }
  if (d2) diagonals++;

  return { lines, diagonals, total: lines + diagonals };
}

module.exports = { getTeamState, calculateBingoStats, teamsState };
