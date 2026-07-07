# Bug Bingo - LLM & Agent Developer Context

## Project Overview
**Bug Bingo** is a competitive coding contest platform styled as a VS Code-like web application. Participants are presented with a 5x5 BINGO board of buggy code snippets. The objective is to identify and fix the bugs in the provided snippets so that they pass all underlying test cases. Solving cells on the board rewards points, and completing full rows, columns, or diagonals (Bingo) yields bonus points.

## Tech Stack & Architecture
- **Frontend (Client):** 
  - Vanilla HTML5, CSS3, JavaScript.
  - No major UI frameworks; styling is heavily customized for a sleek, dark-themed, "IDE-like" appearance.
  - **Monaco Editor** is embedded to provide the coding environment within the browser.
- **Backend (Server):** 
  - Built with **Bun** for the HTTP server (`server.js`).
  - Contains API routes for registration, contest state management, and code judging.
- **Database:** 
  - **PostgreSQL** via the `pg` driver (`src/db.js`). 
  - Manages teams, scores, solved bugs, bingo lines, and a submission queue.
- **Code Execution Engine:** 
  - Uses an external **Judge0 API** (`src/judge.js`) to compile and run participant-submitted code against hidden test cases.

## Core Game Flow
1. **Landing & Registration (`public/index.html`):** 
   - A countdown runs until the contest starts.
   - Users register a team name and select a programming language (C, C++, Java, or Python).
2. **Game Interface (`public/components/game.js`):** 
   - Displays a 5x5 grid of numbered cells (1 to 25).
   - Upon clicking a cell, the buggy code is loaded into the Monaco Editor.
   - The user fixes the bug and hits "Submit".
3. **Execution & Verification (`src/api.js`):** 
   - Code is sent to the Bun backend (`/api/judge/submit`).
   - The server fetches the expected standard input and output from its memory cache (`src/testCache.js`).
   - Sends the submission to Judge0. If the output perfectly matches the expected output, the bug is considered solved.
4. **Scoring (`src/game.js`):**
   - Each solved bug awards `+50` base points. 
   - Completing a Bingo line (row, column, or diagonal) awards a `+100` point bonus.
   - The UI displays real-time updates of the grid, showing completed cells turning green.

## Repository Structure
```
/Developer/bingo/
├── public/                 # Frontend assets served to the client
│   ├── index.html          # Main HTML entrypoint (Landing + Game Screen)
│   ├── styles.css          # Vanilla CSS for styling (responsive, dark theme)
│   ├── app.js              # Application entry logic & API requests
│   ├── components/         # Frontend JS components
│   │   ├── game.js         # Core Bingo grid logic, scoring UI, cell rendering
│   │   ├── editor.js       # Monaco editor initialization & management
│   │   └── resizer.js      # Resizable panel logic for the UI
│   └── data/               # Pre-compiled JSON datasets for buggy code
│       ├── c-bugs.json, cpp-bugs.json, java-bugs.json, python-bugs.json
├── qns/                    # Problem generation source directory
│   ├── README.md           # The Bingo board layout mapping and text
│   └── questions/          # Contains Q01 to Q29 (each has question.md, test.txt, expected_output.txt, and language-specific wrong code)
├── scripts/                
│   └── build_questions.js  # Node script to compile `qns/questions/*` into the `public/data/*-bugs.json` datasets.
├── src/                    # Backend source code
│   ├── api.js              # Request handlers (/register, /team_status, /judge/submit)
│   ├── db.js               # Postgres database initialization and queries
│   ├── game.js             # Server-side bingo board definition and scoring logic
│   ├── judge.js            # Judge0 API integration wrapper
│   └── testCache.js        # Loads test.txt & expected_output.txt into memory on startup
├── server.js               # Main Bun HTTP server entrypoint
└── package.json            # Node/Bun dependencies (e.g., pg)
```

## Important Development Workflows & Scripts
1. **Updating Questions:** 
   - Raw problem descriptions and buggy code reside in `qns/questions/Q*`.
   - After updating a question in the `qns` folder, you **must run** `node scripts/build_questions.js`. This extracts the `test.txt` inputs, computes `expected_output.txt` using the Python solution, formats the question titles, and regenerates the JSON datasets in `public/data/`.
2. **Test Cases (`src/testCache.js`):**
   - The backend directly loads `test.txt` and `expected_output.txt` from the `qns/questions` directories when `server.js` boots.
   - **If test cases or questions are modified, the backend server must be restarted.**
3. **Grid Mapping:** 
   - The fixed 5x5 board layout is hardcoded in `src/game.js` as an array of 0-based indices corresponding to the `Q*` folders. (e.g., index `8` maps to `Q09`).

## Recent Refactoring Notes
- The UI originally displayed `QXX` internal labels on grid cells, confusing users. This was recently refactored to cleanly display sequential grid indices `1` to `25` on the board, while problem titles dynamically drop the internal `QXX:` prefix in the problem statement panel. 
- The landing screen is fully responsive for mobile participants. 

## Instructions for Future Agents/LLMs
- **CSS:** Avoid relying on CSS frameworks like Tailwind. Update `styles.css` directly.
- **Tools Usage:** The database is Postgres; use standard parameterized queries in `pg`. The application runs on Bun. Do not alter core HTTP serving logic in `server.js` unless necessary.
- **Testing code:** Since Judge0 handles execution, when testing bug fixes locally, you may need to ensure your local Judge0 instance is healthy, or mock the Judge0 execution.
