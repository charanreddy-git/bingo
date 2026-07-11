# Bug Bingo

A competitive coding contest platform styled as a VS Code-like web application. Participants get a 5×5 BINGO board of buggy code snippets. Fix the bugs, pass the test cases, complete BINGO patterns for bonus points.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Vanilla HTML5, CSS3, JavaScript · Monaco Editor |
| **Backend** | [Bun](https://bun.sh/) HTTP server |
| **Database** | PostgreSQL (pg pool) — single source of truth |
| **Execution** | Judge0 API |

### Database Tables

| Table | Purpose |
|---|---|
| `teams` | Registered teams — name, language, score, solved cells |
| `questions` | All problem fields: title, statement, input/output format, constraints, samples, judging test cases |
| `question_templates` | Language-specific buggy starter code per problem |

---

## Quick Start

Requires **Bun** and a **PostgreSQL** connection.

```bash
# 1. Install dependencies
bun install

# 2. Configure secrets
cp .env.example .env
# Fill in DATABASE_URL, JUDGE0_HOST, RAPIDAPI_KEY in .env

# 3. Seed questions to PostgreSQL
bun run scripts/sync_db.js

# 4. Start
bun start
```

Open `http://localhost:3001`.

Contest timing is in **`contest.env`** (committed to Git):

```ini
CONTEST_START_TIME="11-07-2026T14:52:00"   # DD-MM-YYYYTHH:MM:SS
CONTEST_TIMEZONE="+05:30"
CONTEST_DURATION=90                          # minutes
SUBMISSION_RATE_LIMIT=30                     # seconds between submits per team
```

---

## Authoring Questions

All contest problems live in **two places**:

```
qns/
├── questions.json          ← Human-readable problem metadata (~120 KB)
└── tests/
    ├── 0_input.txt         ← Full judging test input  for problem #0
    ├── 0_output.txt        ← Full expected output     for problem #0
    ├── 1_input.txt
    ├── 1_output.txt
    └── ...
```

### `qns/questions.json` — Problem Metadata

Each entry follows competitive programming conventions:

```json
{
  "id": 0,
  "title": "Boundary Elements of a Matrix",
  "difficulty": "Easy | Medium | Hard",

  "problem_statement": "You are given a matrix of N×M integers...",
  "input_format": "- First line: T (number of test cases)\n- For each test case:\n  - First line: N M\n  - Next N lines: M integers",
  "output_format": "For each test case, print boundary elements in clockwise order, space-separated.",
  "constraints": "1 ≤ T ≤ 100\n1 ≤ N, M ≤ 100\n-10^9 ≤ A[i][j] ≤ 10^9",

  "sample_input": "2\n3 4\n1 2 3 4\n5 6 7 8\n9 10 11 12\n1 5\n4 5 6 7 8",
  "sample_output": "1 2 3 4 8 12 11 10 9 5\n4 5 6 7 8",

  "explanation": "For the 3×4 matrix: top row → right column → bottom row reversed → left column up.",
  "note": null,

  "starter_code": {
    "python": "# Buggy code here\ndef solve(): pass",
    "cpp":    "// Buggy code here\nint main() { }",
    "c":      "// Buggy code here\nint main() { }",
    "java":   "// Buggy code here\nclass Solution { }"
  },

  "test_file":   "0_input.txt",
  "output_file": "0_output.txt"
}
```

### Field Reference

| Field | Required | Description |
|---|---|---|
| `id` | ✅ | Integer `0`–`24`, maps to Bingo grid cell |
| `title` | ✅ | Short title shown on the grid |
| `difficulty` | ✅ | `"Easy"`, `"Medium"`, or `"Hard"` |
| `problem_statement` | ✅ | Full problem description (Markdown OK) |
| `input_format` | ✅ | Describes the structure of input |
| `output_format` | ✅ | Describes the expected output format |
| `constraints` | ✅ | Value ranges, limits (e.g. `1 ≤ N ≤ 10^5`) |
| `sample_input` | ✅ | Small example input shown to contestants |
| `sample_output` | ✅ | Correct output for sample input |
| `explanation` | ⬜ | Walk-through of the sample (optional) |
| `note` | ⬜ | Edge-case warnings, tips (optional) |
| `starter_code` | ✅ | Object with keys `python`, `c`, `cpp`, `java` — the **buggy** code contestants must fix |
| `test_file` | ✅ | Filename in `qns/tests/` for full judge input (`{id}_input.txt`) |
| `output_file` | ✅ | Filename in `qns/tests/` for full expected output (`{id}_output.txt`) |

### `qns/tests/` — Judging Test Cases

Each problem has two plain-text files:
- **`{id}_input.txt`** — full stdin sent to Judge0 (can be many MB)
- **`{id}_output.txt`** — full expected stdout Judge0 compares against

These are stored separately from `questions.json` so the metadata file stays small and readable.

### Applying Changes

```bash
# After editing questions.json or any tests/ file:
bun run scripts/sync_db.js
```

- No server restart needed.
- Changes are live on the **next submission** or **next page load**.

### Adding a New Problem

1. Add an entry to `qns/questions.json`.
2. Create `qns/tests/{id}_input.txt` and `qns/tests/{id}_output.txt`.
3. Run `bun run scripts/sync_db.js`.

### Updating a Test Case Mid-Contest

```bash
# Edit qns/tests/3_input.txt and/or 3_output.txt, then:
bun run scripts/sync_db.js

# Or update directly via SQL:
UPDATE questions SET test_input = '<new input>', updated_at = NOW() WHERE id = 3;

# Or via the admin API (requires ADMIN_SECRET_KEY in .env):
curl -X PATCH http://localhost:3001/api/admin/questions/3 \
  -H "x-admin-key: $ADMIN_SECRET_KEY" \
  -H "Content-Type: application/json" \
  -d '{"test_input": "5\n1 2 3 4 5\n", "expected_output": "15\n"}'
```

---

## How to Play

1. Register with a team name and pick a language (Python / C / C++ / Java).
2. Click any cell on the 5×5 Bingo grid.
3. Read the problem — statement, input format, constraints, sample I/O are all shown.
4. Fix the buggy starter code in Monaco Editor.
5. Press **Submit** (`Ctrl/Cmd + Enter`) — judged against the full test file via Judge0.
6. Get Bingo (row / column / diagonal) for massive bonus points!

---

## Admin Dashboard

Instead of editing environment variables and restarting the server during a contest, administrators can manage the live contest from **`http://localhost:3001/admin`**.

1. Set `ADMIN_SECRET_KEY` in `.env`:
   ```ini
   ADMIN_SECRET_KEY="your-secret-password"
   ```
2. Navigate to **`/admin`** and log in with your `ADMIN_SECRET_KEY`.
3. From the dashboard you can:
   - **Contest Settings**: Live-update Contest Start Time, Timezone, Duration, and Submission Rate Limit with zero server restarts.
   - **Questions**: Enable or disable specific problems in real time.
   - **Teams**: View registered teams, live scores, solved counts, and reset a team's submission history if needed.

---

## Project Structure

```
bingo/
├── server.js               Bun HTTP server entrypoint
├── contest.env             Contest timing config (committed)
├── .env                    Secrets: DATABASE_URL, API keys (gitignored)
│
├── qns/
│   ├── questions.json      ✏️  Problem metadata — edit this to change problems
│   └── tests/
│       ├── 0_input.txt     ✏️  Full judge input for problem #0
│       ├── 0_output.txt    ✏️  Full expected output for problem #0
│       └── ...
│
├── scripts/
│   ├── sync_db.js              Seed / update PostgreSQL from questions.json + tests/
│   └── migrate_to_structured.js  One-time migration from old qns/questions/ folders
│
├── src/
│   ├── api.js              All API route handlers
│   ├── db.js               PostgreSQL pool + schema init
│   ├── game.js             Bingo grid layout + score calculation
│   └── judge.js            Judge0 API integration
│
└── public/
    ├── index.html
    ├── app.js
    ├── styles.css
    ├── components/
    │   └── game.js         Bingo game UI component
    └── data/
        └── languages.js    Language config (Monaco IDs, Judge0 IDs)
```
