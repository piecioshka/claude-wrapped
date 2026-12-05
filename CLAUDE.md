# Claude Wrapped

A local "year in review" for Claude Code: a Node server on `127.0.0.1` reads the Claude Code data folder and a React app plays the result as animated slides with a share card.

@MEMORY.md

## Rules

- Setup, scripts and layout are in [CONTRIBUTING.md](CONTRIBUTING.md).
- Never read a real Claude Code folder in tests, screenshots or examples. Point `CLAUDE_CONFIG_DIR` at a fixture (`e2e/fixtures/`) and use invented numbers only.
- No runtime dependencies: everything the app needs is bundled or compiled.
- Raise `REPORT_FORMAT` in `src/shared/report.ts` whenever `WrappedReport` or a counting rule changes; it invalidates cached reports.
- After changing a slide, the card or the sample report, run `npm run images` and look at the results.
- `npm run ci` runs everything CI runs, and the `pre-push` hook calls it.
- Facts worth keeping about this repo go to [MEMORY.md](MEMORY.md).
