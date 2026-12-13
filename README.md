# Lantern Tide

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/dai-lizhi/lantern-tide-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/dai-lizhi/lantern-tide-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![Referral](https://make.fun/badge/referral/x88ww8ma)](https://make.fun/r/x88ww8ma)

A complete, original **fishing game** for the make.fun bounty
**best-fishing-game-20261213-1200** ("Make the best fishing game"). Vanilla
JavaScript, no libraries, no network — every file the page loads lives under
`game/`, all art is drawn from canvas primitives, and every sound is
synthesized with WebAudio.

You fish from a lantern-lit pier, dawn to dusk. **Charge a cast** (farther is
deeper, deeper is richer), **strike on the bite**, then **fight the fish on
line tension**: hold to reel, ease off when it surges, or the line snaps.
Every catch is counted in **Today's Log** with the day's worth against a
rising quota; sell the bucket at the **Harbour Shop** for better rods, reels
and bait, unlock **Kelp Cove** and **Moon Reef**, and fill the **Fish
Journal** with all fourteen species — from the humble Silver Sprat to the
glowing Fallen Starfish Koi.

## The day

- **Three waters** — Sunrise Pier, Kelp Cove (250 ◉ licence) and Moon Reef
  (900 ◉), each with its own palette, depth profile and species.
- **Fourteen species** across five rarities and three depth zones, each with
  its own body, pattern, weight range, value and fight.
- **Tension fighting** — surges are telegraphed by a tightening ring; tension
  in the green reels fastest, red snaps the line, slack shakes the hook.
- **Economy** — 4 rods (cast reach), 4 reels (retrieve + drag grace),
  4 baits (bite speed and rarity pull), sell-all bucket, harbour quests,
  quota bonus at lantern-light, day summary, then tomorrow's higher quota.
- **Journal** — every species landed, counts and personal bests; the rest
  wait as silhouettes with their home waters named.
- Seeded days (`?seed=`), saved progress, synthesized sound with mute.

## Play it

Open `game/index.html` in a desktop browser, or serve the folder
(`node serve.ts`, then http://localhost:8080). No network requests are made.

| Control | What it does |
| --- | --- |
| Hold Space / press-and-hold water | Charge the cast, release to cast |
| Space / click on the **!** | Strike — hook the fish |
| Hold Space / mouse | Reel in; release to ease tension during a surge |
| B | Cycle bait |
| R | Reel in empty |
| L / S / J / H | Log / Shop / Journal / Help |
| 1 / 2 / 3 | Travel between waters |
| M | Mute |
| Enter | Confirm / keep fishing / next day |

## Screenshots

Real renders of the game's own code, staged through `?shot=` with seed 7
(see `shots.json` for the exact URLs):

| Shot | Scene |
| --- | --- |
| `1-hooked.jpg` | A paper koi leaping on the line mid-surge, tension in the green, Today's Log counting 7 fish worth 416 ◉ |
| `2-waiting.jpg` | Kelp Cove: bobber in deep water, a curious shadow circling below |
| `3-caught.jpg` | Personal-best catch card: weight, value, today's count and worth |
| `4-shop.jpg` | Moon Reef at dusk with the Harbour Shop: sell, upgrade, bait |

## How it is built

```
game/
  index.html      the page (loads style.css + src/main.js, nothing else)
  style.css       harbour-at-dusk theme, sidebar, meters, cards
  src/data.js     14 species, 3 waters, rods, reels, baits, quests
  src/state.js    the rules: cast, bite, tension fight, log, shop, days
  src/art.js      sky, sea, pier, angler, line and every fish, from primitives
  src/render.js   canvas scene + DOM HUD, log/shop/journal sidebar, overlays
  src/sounds.js   WebAudio-synthesized effects, no audio files
  src/rng.js      seeded randomness — every day and screenshot reproducible
  src/shots.js    ?shot= screenshot staging through the game's own state
  src/main.js     input (keyboard + mouse), frame loop, action wiring
main.ts           hands game/ + screenshots/ to /output with dossier.json
vendor/           makefun-game.ts from the kit, unchanged
```

Verified by playing it: an auto-angler simulation lands ~11 fish a day
through the real rules, and headless-Chrome click-throughs (title → cast →
bite → fight → catch → shop) run with zero console errors.
