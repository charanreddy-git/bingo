// The Bingo grid is identical for every team.
// Each number is a 0-based problem ID (matches questions.id in the DB).
// Default layout — overridden at runtime by contest_settings.bingo_grid
let BINGO_GRID = [
   8,  0,  7,  1,  9,
  10, 12, 11,  2,  3,
  13, 14,  4, 16, 17,
   5, 18, 19, 21, 22,
  20,  6, 23, 24, 15
];

function setBingoGrid(arr) {
  if (Array.isArray(arr) && arr.length === 25) {
    BINGO_GRID = arr.map(Number);
  }
}

function getBingoGrid() {
  return BINGO_GRID;
}

// Returns a fresh { grid, solvedSet } derived purely from DB data.
// No in-memory Map — no memory leak, no stale state after restarts.
function getTeamState(_team_id, solvedIds = []) {
  const solvedSet = new Set(Array.isArray(solvedIds) ? solvedIds.map(Number) : []);
  return { grid: BINGO_GRID, solvedSet };
}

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

module.exports = { getBingoGrid, setBingoGrid, getTeamState, calculateBingoStats };
