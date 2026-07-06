const teamsState = new Map(); // team_id -> { grid: [], solvedSet: Set() }

function calculateBingoLines(grid, solvedSet) {
  let lines = 0;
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
  if (d1Solved) lines++;

  // diag 2
  let d2Solved = true;
  for (let i = 0; i < 5; i++) {
    if (!solvedSet.has(grid[i * 5 + (4 - i)])) d2Solved = false;
  }
  if (d2Solved) lines++;

  return lines;
}

function getTeamState(team_id) {
  if (!teamsState.has(team_id)) {
    // Deterministic random using team_id string as seed
    let seed = 0;
    for (let i = 0; i < team_id.length; i++) seed += team_id.charCodeAt(i);
    const grid = [...Array(25).keys()];
    // seeded shuffle
    for (let i = grid.length - 1; i > 0; i--) {
      seed = (seed * 9301 + 49297) % 233280;
      const rnd = seed / 233280;
      const j = Math.floor(rnd * (i + 1));
      [grid[i], grid[j]] = [grid[j], grid[i]];
    }
    teamsState.set(team_id, { grid, solvedSet: new Set() });
  }
  return teamsState.get(team_id);
}

module.exports = { calculateBingoLines, getTeamState, teamsState };
