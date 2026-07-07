# Bug Bingo

A competitive coding contest platform styled as a VS Code-like web application. Participants are presented with a 5x5 BINGO board of buggy code snippets. The objective is to identify and fix the bugs in the provided snippets so that they pass all underlying test cases. Solving cells on the board rewards points, and completing full rows, columns, or diagonals (Bingo) yields bonus points.

## Tech Stack & Architecture

- **Frontend (Client):** Vanilla HTML5, CSS3, JavaScript. Custom dark-themed "IDE-like" UI embedded with **Monaco Editor**.
- **Backend (Server):** Built with [Bun](https://bun.sh/) (`server.js`). Handles API routes for registration, game state, and judging.
- **Database:** **PostgreSQL** (`pg` driver) for managing teams, scores, solved bugs, bingo lines, and submission queue.
- **Execution Engine:** **Judge0 API** to compile and run submitted code against hidden test cases.

## Quick Start

You will need the **Bun** runtime installed, along with **PostgreSQL**.

1. **Install dependencies:**
   ```bash
   bun install
   ```

2. **Database Setup:**
   Create a PostgreSQL database and configure your environment:
   ```bash
   cp .env.example .env
   ```
   Update `.env` with your Postgres connection string in `DATABASE_URL`.

3. **Start the local server:**
   ```bash
   bun start
   ```

4. Open `http://localhost:3001` in your browser.

## How to Play

1. **Pick a language**: Choose Python, C, C++, or Java upon registration.
2. **Select a Bug**: Click any cell on the 5×5 grid.
3. **Fix the Bug**: Edit the buggy code snippet in the Monaco Editor to solve the issue.
4. **Submit**: Click **Submit** (or press Ctrl/Cmd + Enter). Code is securely evaluated against hidden test cases using Judge0. Base points are awarded for a successful submission.
5. **Win**: Complete BINGO patterns (rows, columns, or diagonals) to earn bonus points and claim victory!

## Development Workflow

- **Updating Questions**:
  Raw problem descriptions and buggy code reside in `qns/questions/Q*`.
  After updating a question in the `qns` folder, you **must run**:
  ```bash
  node scripts/build_questions.js
  ```
  This extracts test inputs, computes expected outputs using a Python solution, formats the question titles, and regenerates the JSON datasets in `public/data/`.

- **Test Cases**:
  The backend directly loads `test.txt` and `expected_output.txt` from the `qns/questions` directories into a memory cache when `server.js` boots. **If test cases or questions are modified, the backend server must be restarted.**

- **Grid Mapping**:
  The fixed 5x5 board layout is hardcoded in `src/game.js` as an array of 0-based indices corresponding to the `Q*` folders.

## Judge0 Integration (Optional)

By default, the game uses a mock environment to simulate execution. For real execution, you can connect it to a Judge0 instance.

Configure Judge0 in your `.env`:
```
JUDGE0_HOST="http://localhost:2358"
```
Or start the app with the variable inline:
```bash
JUDGE0_HOST=http://localhost:2358 bun start
```

## Contributing
Contributions are welcome! Please fork the repo, create a feature branch, and submit a PR with small, focused changes.
