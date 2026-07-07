const teamsState = new Map(); // team_id -> { grid: [], solvedSet: Set() }

function calculateBingoStats(grid, solvedSet) {
  let lines = 0;
  let diagonals = 0;
  // rows
  for (let r = 0; r < 5; r++) {
    let rowSolved = true;
    for (let c = 0; c < 5; c++) {
      if (!solvedSet.has(grid[r * 5 + c])) rowSolved = false;
    }
    if (rowSolved) lines++;
  }
  // cols
  for (let c = 0; c < 5; c++) {
    let colSolved = true;
    for (let r = 0; r < 5; r++) {
      if (!solvedSet.has(grid[r * 5 + c])) colSolved = false;
    }
    if (colSolved) lines++;
  }
  // diag 1
  let d1Solved = true;
  for (let i = 0; i < 5; i++) {
    if (!solvedSet.has(grid[i * 5 + i])) d1Solved = false;
  }
  if (d1Solved) diagonals++;

  // diag 2
  let d2Solved = true;
  for (let i = 0; i < 5; i++) {
    if (!solvedSet.has(grid[i * 5 + (4 - i)])) d2Solved = false;
  }
  if (d2Solved) diagonals++;

  return { lines, diagonals, total: lines + diagonals };
}

function getTeamState(team_id) {
  if (!teamsState.has(team_id)) {
    // Hardcoded layout requested by user (0-based indices corresponding to 1-based question numbers)
    const grid = [
      8, 0, 7, 1, 9,
      10, 12, 11, 2, 3,
      13, 14, 4, 16, 17,
      5, 18, 19, 21, 22,
      20, 6, 23, 24, 15
    ];
    teamsState.set(team_id, { grid, solvedSet: new Set() });
  }
  return teamsState.get(team_id);
}

module.exports = { calculateBingoStats, getTeamState, teamsState };
