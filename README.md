# Tideledger 🎣

[![make.fun bounty](https://make.fun/og/bounty/best-fishing-game-20261213-1200.png)](https://make.fun/bounty/best-fishing-game-20261213-1200)

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/jekpotnihye/tideledger-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/jekpotnihye/tideledger-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

An original fishing game for the make.fun bounty
[**Make the best fishing game**](https://make.fun/bounty/best-fishing-game-20261213-1200):
five days on a dawn dock, one ledger, and a 600-coin goal to buy the dock
before the last dusk.

![A Crown Carp leaping on a taut line, the day's ledger counting beside it](screenshots/1-fight.jpg)

## How it plays

- **Cast with intent.** Three spots — Sunny Shallows, Reed Beds, Deep
  Channel — each with its own species, depth and bite speed. Hold Space or
  the mouse to charge, release to land inside the glowing water.
- **Read the bite.** Nibbles are lies; strike only when the **!** bursts over
  the bobber. Strike early and you scare the fish off.
- **Fight the surge.** Hold to reel, but every species telegraphs its surge
  (a warning ring, a straining line) — release then, or the line snaps.
  Reel too timidly and it slips the hook.
- **Count the day.** Every catch is weighed, priced and written into the
  Tideledger panel: species, rarity stars, kilograms, coins, the day's
  worth. At dusk the shop sells rods, line, bait and lanterns for tomorrow.
- **Time matters.** Dawn stirs the legendary Aurora Koi, dusk wakes the
  Moon Catfish, and a lantern stretches every fish's biting hours.

11 species (plus one old boot), a full dawn-to-dusk day cycle, synthesised
WebAudio water/birds/reels, keyboard + mouse, `M` mute, `F` fullscreen.
No libraries, no network, no build step — plain canvas and ES modules.

## Run it

```bash
node serve.ts            # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

Requires Node.js 22.18+ and a desktop browser. Screenshot presets:
`?shot=fight|cast|caught|shop&seed=7`.

## Layout

- `main.ts` — hand-in program: copies `game/` + `screenshots/`, writes `dossier.json`
- `game/` — the playable game (`index.html` + `src/*.js`, one job per file)
- `screenshots/` — four real renders of the game
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `serve.ts`, `shots.json`, `progress.md` — local play and screenshot recipes

MIT licensed. Built for [make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200).
