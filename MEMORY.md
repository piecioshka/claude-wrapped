# Memory

One fact per line: `- [YYYY-MM-DD] [category] fact`, categories `project`, `pitfall`, `decision`.

- [2026-12-05] [pitfall] `stats-cache.json` counts a message once per transcript line, so its token totals are about 2-3 times too high. Tokens, books and models come only from transcripts, deduplicated by message id; stats give sessions, active days and hours.
- [2026-12-05] [decision] Lifetime values from `stats-cache.json` (hours included) are used only while every `dailyActivity` date is in the report year; otherwise transcripts.
- [2026-12-05] [decision] Every slide and the card show the date range of their data, because Claude Code deletes old transcripts (30 days by default).
- [2026-12-05] [decision] The card names a model only if it is a Claude model; other names can be private.
- [2026-12-05] [pitfall] `npm run images` sometimes times out on a screenshot ("waiting for element to be stable"); run it again.
- [2026-12-05] [decision] The name stays Claude Wrapped, although `nateherkai/claude-wrapped` exists.
