# tidebound-relics

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/pzy-bit/tidebound-relics/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/pzy-bit/tidebound-relics/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Tidebound Relics** is an original roguelike deckbuilder that plays offline in a desktop browser. You are the last keeper of a drowned tower: climb eight flooded floors on a branching room map, draft cards after every battle, claim run-changing relics from elites, rest, trade and gamble at strange events — then snuff the Lantern Warden before the tide takes the light.

- **Complete run loop** — title with 3 difficulties, branching map (battle / elite / rest / merchant / event / boss), card rewards, shop with deck-thinning, rest-site forging (upgrades), events with real trade-offs, victory/defeat scoring and seeded restarts.
- **Deep combat** — 27-card pool (attacks, skills, powers; common to rare), Energy, Block, Strength, Vulnerable, Weak, Burn, multi-hit and area attacks, exhaust, targeted enemies, and **readable enemy intents** above every foe, including telegraphed charge attacks.
- **Builds that differ** — 8 relics (extra draw, starting Block/Strength, burn aura, gold, healing…) plus card upgrades make every climb draft a different deck.
- **Polish** — hand-drawn SVG keeper and bestiary, animated cards that lift on hover, floating damage numbers, screen shake, banners, WebAudio sound effects, keyboard play (1–9, E), deck viewer and a help panel. No assets, no network requests: pure HTML/CSS/JS.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` through any static file server. `node main.ts` hands the game in (copies `game/` and `screenshots/` to `/output`, or `MAKEFUN_OUTPUT_DIR`, and writes `dossier.json`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=7crjabkc&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
