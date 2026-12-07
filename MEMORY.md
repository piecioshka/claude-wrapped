# Memory

One fact per line: `- [YYYY-MM-DD] [category] fact`, categories `project`, `pitfall`, `decision`.

- [2026-12-05] [pitfall] `stats-cache.json` counts a message once per transcript line, so its token totals are about 2-3 times too high. Tokens, books and models come only from transcripts, deduplicated by message id; stats give sessions, active days and hours.
- [2026-12-05] [decision] Lifetime values from `stats-cache.json` (hours included) are used only while every `dailyActivity` date is in the report year; otherwise transcripts.
- [2026-12-05] [decision] Every slide and the card show the date range of their data, because Claude Code deletes old transcripts (30 days by default).
- [2026-12-05] [decision] The card names a model only if it is a Claude model; other names can be private.
- [2026-12-05] [pitfall] `npm run images` sometimes times out on a screenshot ("waiting for element to be stable"); run it again.
- [2026-12-05] [decision] The name stays Claude Wrapped, although `nateherkai/claude-wrapped` exists.
- [2026-12-06] [decision] Exports (MP4, GIF, PNG of a slide) are made in the browser: a slide is laid out off screen at 540x960, serialized into an SVG `foreignObject` with the page CSS and the Anybody font as data URLs, and drawn on a 1080x1920 canvas frame by frame. No screen capture, no permission prompt.
- [2026-12-06] [pitfall] The export picture has no `html` or `body`: tokens and body type are copied onto `.export-root` (`src/web/export/snapshot.ts`), and CSS animations are switched off there. Motion comes only from `SlideClock` (`useEntrance`) and `printedAt` in `src/web/export/timeline.ts`, which mirrors `.print` in `slides.css`; change both together.
- [2026-12-06] [decision] Project names are hidden by default (`localStorage` `claude-wrapped:projects`); hidden names leave out the projects slide and the card's projects line, in the story and in every export.
- [2026-12-06] [decision] The card's year shows only half of its height at each edge (widest letters), and the captions sit right next to it, so the field gets the room. The card no longer keeps clear of the zones where phone stories put their own controls; the user chose room over those margins.
- [2026-12-07] [decision] The refresh button lives in the top bar (icon only, read time in its label), never on a slide: slides end up in exports.
- [2026-12-07] [pitfall] Copying to the clipboard must call `navigator.clipboard.write` before any `await` in the click, with the PNG as a promise inside `ClipboardItem`; Safari refuses a write that starts after the gesture.
- [2026-12-07] [pitfall] The story timer keeps the time left per slide for pauses; it must reset on every slide change, or a slide revisited from the end has 0 ms left and jumps forward at once.
