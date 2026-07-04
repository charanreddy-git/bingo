# Bug Bingo

A small debugging game you can run locally in the browser. Pick a language (Python, C, C++, Java), select a buggy snippet on a 5×5 board, fix it, and run tests to complete BINGO patterns.

## Quick start

You will need the **Bun** runtime installed (https://bun.sh).

Install dependencies and start the local server:

```bash
bun install
bun start
```

Then open http://localhost:3001 in your browser.

## How to Play

1. **Pick a language**: Choose Python, C, C++, or Java.
2. **Select a Bug**: Click any cell on the 5×5 grid.
3. **Fix the Bug**: Edit the buggy code snippet to solve the issue.
4. **Submit**: Click **Submit** (or press Ctrl/Cmd + Enter). Note: You can only submit once every 30 seconds.
5. **Win**: Complete BINGO patterns to earn points and claim victory!

## Judge0 Integration (Optional)

By default, the game uses a mock environment to simulate execution. For real execution, you can connect it to a Judge0 instance.

Start the app pointing to your Judge0 server:
```bash
JUDGE0_HOST=http://localhost:2358 bun start
```
The backend securely evaluates your code against both visible and hidden test cases.

## Contributing
Contributions are welcome! Please fork the repo, create a feature branch, and submit a PR with small, focused changes.
