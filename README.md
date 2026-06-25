# Bug Bingo

A small debugging game you can run locally in the browser. Pick a language (Python, C, C++, Java), select a buggy snippet on a 5×5 board, fix it in the Monaco editor, and run tests to mark the cell as solved and complete BINGO patterns.

## Features

- 4 languages: Python, C, C++, Java
- 25 bugs per run (shuffled from the dataset)
- In-browser Monaco editor with Ctrl/Cmd + Enter to run
- Two execution modes:
  - **Judge0 mode (real execution)** when a Judge0 instance is reachable
  - **Mock mode (offline)** when Judge0 is unavailable (the app auto-falls back)
- Scoring, streaks, timer, and theme toggle

## Quick start

### Prerequisites

- Bun (recommended) or Node.js 18+ (the server uses built-in `fetch` and `AbortSignal.timeout()`)
- npm (if using Node.js)

### Install & run

Using Bun:
```bash
bun start
```

Using npm:
```bash
npm install
npm start
```

Then open:

- http://localhost:3001

You can change the port:

```bash
PORT=4000 npm start  # or PORT=4000 bun start
```

## Judge0 (optional)

By default the app tries to reach Judge0 at `http://localhost:2358`. If it can’t, the game continues in mock mode.

To use real execution:

1. Run a Judge0 instance reachable from the Node/Bun server.
2. Start this app with `JUDGE0_HOST` pointing to your Judge0 base URL.

```bash
JUDGE0_HOST=http://localhost:2358 bun start  # or npm start
```

Health endpoints you can use for quick checks:

- `GET /health` — server is up
- `GET /api/judge/health` — whether Judge0 is reachable

## How to play

1. Start the server and open the app in your browser.
2. Choose a language.
3. Click any cell on the 5×5 grid to load a buggy snippet.
4. Fix the bug in the editor.
5. Click **Run** (or press Ctrl/Cmd + Enter).
6. Pass the visible test and the hidden tests to mark the cell solved.

## Project structure

- [server.js](server.js) — Bun/Node backend server (serves static files and exposes the Judge0 wrapper API)
- [index.html](index.html) / [styles.css](styles.css) — UI shell and styling
- [app.js](app.js) — client entry point (language select, theme toggle, run button)
- [components/editor.js](components/editor.js) — Monaco editor wrapper
- [components/game.js](components/game.js) — core game state and flow logic
- [utils/judge0-executor.js](utils/judge0-executor.js) — calls the wrapper API and evaluates visible/hidden tests
- [utils/mock-executor.js](utils/mock-executor.js) — offline/mock execution fallback
- [utils/toast.js](utils/toast.js) — CSS-styled toast notifications
- [data/](data/) — aligned bug datasets per language

## Contributing

Contributions are welcome.

- Fork the repo and create a feature branch.
- Keep changes focused and small.
- If you add or modify bug datasets, ensure the JSON objects include `title`, `difficulty`, `code`, `test_case`, `expected_output`, and `hidden_cases`.

## License

No license file is included in this repository yet. If you intend to accept public contributions, add a license (for example MIT/Apache-2.0/GPL) and keep it consistent with any third-party dependencies.
