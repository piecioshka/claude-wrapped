# Claude Wrapped

<!-- prettier-ignore-start -->
[![CI](https://github.com/piecioshka/claude-wrapped/actions/workflows/ci.yml/badge.svg)](https://github.com/piecioshka/claude-wrapped/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://piecioshka.mit-license.org)
<!-- prettier-ignore-end -->

**You and Claude Code had quite a year. Watch it back.**

How many books' worth of text did Claude write for you? Which project ate your weekends? Are you a night owl or an early bird? One command turns the history already on your disk into an animated story, with a card to show off at the end.

```bash
npx github:piecioshka/claude-wrapped
```

No account, no API key, no upload. Your browser opens and the story starts.

> [!IMPORTANT]
>
> Work in progress. The command already runs, but it opens an empty page: the slides described below are still being built.

## Your year in ten slides 🎬

| Slide             | What it tells you                                  |
| ----------------- | -------------------------------------------------- |
| 2026              | Where your story begins                            |
| Sessions          | How often you showed up                            |
| Words             | What Claude wrote for you, counted in books        |
| Favorite model    | The one you kept coming back to                    |
| Top projects      | The five repositories that got most of your time   |
| Tools and skills  | What Claude reached for most                       |
| Time of day       | When you really work, not when you say you do      |
| Streak and record | Your longest run of days and your busiest day      |
| Your type         | Which of the five kinds of programmer you are      |
| Your card         | A picture ready for your friends, team or timeline |

## Which one are you? 🔮

- 🦉 **Night owl** - the best commits happen after 22:00
- 🐓 **Early bird** - done before the first meeting
- 🎼 **Conductor** - why write code when you can direct a team of agents
- 🏃 **Marathoner** - day after day after day
- 🧭 **Explorer** - there is always one more repository

## Features ✨

- 🎬 A story, not a dashboard _(it plays by itself; pause, skip and go back whenever you like)_
- 🖼️ A card made for sharing _(1080x1920 PNG, the size of a phone story)_
- 🔒 Private by design _(your conversations never leave your computer)_
- 🙈 Project names stay off the card _(until you decide to show them)_
- 📏 Honest numbers _(only text Claude wrote, no inflated token counts, no guessed months)_
- 🌍 English and Polish
- 🌗 Light and dark theme
- ⌨️ Full keyboard control _(press `?` for the list)_

## Privacy 🔐

Claude Wrapped reads the Claude Code folder on your disk (`~/.claude`) and shows the result on a page only your computer can open. Nothing is uploaded, and no AI model reads your conversations to make the story.

## Requirements 🧰

- [Claude Code](https://claude.com/claude-code), used at least once in 2026
- [Node.js](https://nodejs.org) 22.13 or newer

## Contributing 🤝

Setup, scripts and architecture are in [CONTRIBUTING.md](CONTRIBUTING.md).

## License ⚖️

[The MIT License](https://piecioshka.mit-license.org) @ 2026

Claude Wrapped is an unofficial project. It is not affiliated with or endorsed by Anthropic.
