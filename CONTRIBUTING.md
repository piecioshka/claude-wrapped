# Contributing

## Setup

Use the Node.js version from `.nvmrc`.

```bash
npm install
npm run dev
```

The web app runs at `http://127.0.0.1:3010` and talks to the local server on port 3011.

The server also answers to the host `claude-wrapped.localhost`, for a local reverse proxy.

To try the app on invented data instead of your own folder:

```bash
CLAUDE_CONFIG_DIR=e2e/fixtures/claude npm run dev
```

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
| `npm run images` | Makes every image in `docs/` again; needs `ffmpeg`, `gifsicle` and `pngquant` |
| `npm run ci` | Runs everything CI runs; the `pre-push` hook calls it on every push |

## Layout

- `bin/` - the command, only starts the compiled server
- `src/core/` - reads the Claude Code data folder and builds the report
- `src/server/` - local server, listens on `127.0.0.1` only and caches the report for 12 hours
- `src/shared/` - types used by the server and the web app; `app.ts` holds the name, the repository and the command
- `src/web/` - the web app: `layout/` is the top bar with the refresh button, `slides/` are the posters, `story/` plays them, `share/` draws the card and holds the share bar (download or copy to the clipboard), `export/` records the story as MP4, GIF or PNG
- `e2e/` - browser tests and the invented data folder they read
- `scripts/` - makes the images in `docs/` from an invented year

## Conventions

- Code, comments and commit messages in American English, Conventional Commits
- No runtime dependencies: everything is bundled or compiled. The first `npx` run still installs the dev dependencies and builds the app; later runs start fast
- Tests, screenshots and examples use invented data, never a real Claude Code folder
