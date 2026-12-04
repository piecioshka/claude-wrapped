# Contributing

## Setup

Use the Node.js version from `.nvmrc`.

```bash
npm install
npm run dev
```

The web app runs at `http://127.0.0.1:3010` and talks to the local server on port 3011.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Starts the server and the web app, both reload on change |
| `npm run build` | Builds the web app and compiles the server into `dist/` |
| `npm start` | Runs the built app, the same way `npx` does |
| `npm test` | Runs unit tests |
| `npm run e2e` | Builds the app and runs headless browser tests |
| `npm run typecheck` | Checks types |
| `npm run lint` | Runs ESLint |
| `npm run format` | Formats every file with Prettier |
| `npm run ci` | Runs everything CI runs; the `pre-push` hook calls it on every push |

## Layout

- `bin/` - the command, only starts the compiled server
- `src/core/` - reads the Claude Code data folder
- `src/server/` - local server, listens on `127.0.0.1` only
- `src/shared/` - types used by the server and the web app
- `src/web/` - the web app
- `e2e/` - browser tests

## Conventions

- Code, comments and commit messages in American English, Conventional Commits
- No runtime dependencies: everything is bundled or compiled, so `npx` starts fast
- Tests, screenshots and examples use invented data, never a real Claude Code folder
