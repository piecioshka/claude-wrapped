# Claude Wrapped

<!-- prettier-ignore-start -->
[![CI](https://github.com/piecioshka/claude-wrapped/actions/workflows/ci.yml/badge.svg)](https://github.com/piecioshka/claude-wrapped/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://piecioshka.mit-license.org)
<!-- prettier-ignore-end -->

**Which Claude Code animal are you?** One command turns your 2026 with Claude Code into an animated story, with a card to show off at the end.

<a href="docs/demo.gif"><img src="docs/demo-poster.png" width="320" alt="Claude wrote you 286 books: one slide of the story"></a>

[▶️ Play the demo](docs/demo.gif), or [watch your own](#how-to-run-it-).

## How to run it 🚀

1. Make sure you have [Node.js](https://nodejs.org) 22.13 or newer and Git, and that you have used [Claude Code](https://claude.com/claude-code) at least once in 2026.
2. Open a terminal and run:

   ```bash
   npx github:piecioshka/claude-wrapped
   ```

3. Wait for your browser to open; the story starts by itself. The first run downloads and builds the app, so it can take a minute. If no browser opens, go to the address the terminal prints, e.g. `http://127.0.0.1:3000`.
4. When you are done, press `Ctrl+C` in the terminal to stop it.

No account, no API key, no upload.

The report is kept for 12 hours, so the next run opens at once. Worked with Claude Code since then? Press the refresh button in the top bar, and the story is counted again.

| Want to | Run |
| --- | --- |
| read another Claude Code folder | `CLAUDE_CONFIG_DIR=/path/to/.claude npx github:piecioshka/claude-wrapped` |
| pick the port | `PORT=4000 npx github:piecioshka/claude-wrapped` |
| keep the browser closed | `npx github:piecioshka/claude-wrapped --no-open` |

## Which one are you? 🔮

![Night owl, early bird, conductor, marathoner and explorer, drawn as an owl, a bird, an octopus, a tortoise and a cat](docs/animals.png)

| You are       | When                                               |
| ------------- | -------------------------------------------------- |
| 🦉 Night owl  | 20% of your sessions start between 22:00 and 05:00 |
| 🐦 Early bird | 20% of your sessions start between 05:00 and 09:00 |
| 🐙 Conductor  | you send out one agent for every session           |
| 🐢 Marathoner | you keep going for 14 days in a row                |
| 🐱 Explorer   | you work on 40 projects                            |

More than one fits? The mark you beat by the most wins. None yet? You get the closest.

## A card to show off 🖼️

The **Share** button below the story saves a 25-second video (MP4), an animated GIF or the slide on screen (PNG), or copies that slide to the clipboard, ready to paste into a chat or a post. On the last slide the picture is the card. The eye button next to it shows or hides your project names everywhere.

<table>
  <tr>
    <td><img src="docs/screenshots/card.png" width="200" alt="The share card: a conductor with 864 sessions, 142 active days and 286 books of text"></td>
    <td><img src="docs/screenshots/archetype.png" width="200" alt="Slide: You are a Conductor"></td>
    <td><img src="docs/screenshots/streak.png" width="200" alt="Slide: 21 days in a row"></td>
    <td><img src="docs/screenshots/hours.png" width="200" alt="Slide: You start most often at 10:00"></td>
  </tr>
</table>

## Features ✨

- 🎬 A story, not a dashboard _(it plays by itself; pause, skip and go back whenever you like)_
- 📱 A card that fits a phone story _(PNG, 1080x1920)_
- 🎞️ Share the whole story as a video or a GIF, or one slide as a picture _(MP4 1080x1920, made in your browser)_
- 📋 Copy a slide or the card straight to the clipboard _(paste it anywhere, no file to look for)_
- 🔄 Fresh numbers on demand _(one button in the top bar counts your year again)_
- 🙈 Project names stay hidden _(until you show them; one switch covers the story, the card and every file)_
- 📏 Honest numbers _(only tokens Claude wrote, no guessed months, dates on every slide with data)_
- 🌍 English and Polish
- 🌗 Light and dark theme
- ⌨️ Full keyboard control _(press `?` for the list)_

## Keep your whole year 📅

Claude Code deletes transcripts after 30 days by default, and your tokens, projects, tools and skills go with them. To keep them longer, add this to `~/.claude/settings.json`:

```json
{
  "cleanupPeriodDays": 400
}
```

## Privacy 🔐

Claude Wrapped reads the Claude Code folder on your disk (`~/.claude`) and shows the result on a page that never leaves this computer. Nothing is uploaded, and no AI model reads your conversations to make the story.

The finished report, project names included, is saved in `~/.cache/claude-wrapped/report.json` and kept for 12 hours. Delete it whenever you like. On a shared computer, other accounts can open the page while Claude Wrapped is running.

## Contributing 🤝

Setup, scripts and architecture are in [CONTRIBUTING.md](CONTRIBUTING.md).

## License ⚖️

[The MIT License](https://piecioshka.mit-license.org) @ 2026. The bundled [Anybody](https://github.com/Etcetera-Type-Co/Anybody) typeface comes under the [SIL Open Font License](src/web/public/anybody-font-license.txt), the video encoder [Mediabunny](https://github.com/Vanilagy/mediabunny) under the [Mozilla Public License 2.0](https://www.mozilla.org/MPL/2.0/) and the GIF encoder [gifenc](https://github.com/mattdesl/gifenc) under the MIT License.

Claude Wrapped is an unofficial project. It is not affiliated with or endorsed by Anthropic.
