# Claude Wrapped

<!-- prettier-ignore-start -->
[![CI](https://github.com/piecioshka/claude-wrapped/actions/workflows/ci.yml/badge.svg)](https://github.com/piecioshka/claude-wrapped/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://piecioshka.mit-license.org)
<!-- prettier-ignore-end -->

**Which Claude Code animal are you?** One command turns your 2026 with Claude Code into an animated story, with a card to show off at the end.

[![Claude wrote you 286 books: one slide of the story](docs/demo-poster.png)](docs/demo.gif)

[▶️ Play the demo](docs/demo.gif), or watch your own:

```bash
npx github:piecioshka/claude-wrapped
```

No account, no API key, no upload. Your browser opens and the story starts. The first run can take a minute.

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

<table>
  <tr>
    <td rowspan="3"><img src="docs/screenshots/card.png" width="345" alt="The share card: a conductor with 864 sessions, 142 active days and 286 books of text"></td>
    <td><img src="docs/screenshots/archetype.png" width="300" alt="Slide: You are a Conductor"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/streak.png" width="300" alt="Slide: 21 days in a row"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/hours.png" width="300" alt="Slide: You start most often at 10:00"></td>
  </tr>
</table>

## Features ✨

- 🎬 A story, not a dashboard _(it plays by itself; pause, skip and go back whenever you like)_
- 📱 A card that fits a phone story _(PNG, 1080x1920)_
- 🙈 Project names stay off the card _(until you decide to show them)_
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

The finished report, project names included, is saved in `~/.cache/claude-wrapped/report.json`. Delete it whenever you like. On a shared computer, other accounts can open the page while Claude Wrapped is running.

## Requirements 🧰

- [Claude Code](https://claude.com/claude-code), used at least once in 2026
- [Node.js](https://nodejs.org) 22.13 or newer, and Git

## Contributing 🤝

Setup, scripts and architecture are in [CONTRIBUTING.md](CONTRIBUTING.md).

## License ⚖️

[The MIT License](https://piecioshka.mit-license.org) @ 2026. The bundled [Anybody](https://github.com/Etcetera-Type-Co/Anybody) typeface comes under the [SIL Open Font License](src/web/public/anybody-font-license.txt).

Claude Wrapped is an unofficial project. It is not affiliated with or endorsed by Anthropic.
