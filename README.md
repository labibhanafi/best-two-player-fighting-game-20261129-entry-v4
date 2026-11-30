# Ember Clash II — Twin Forge Brawl

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/labibhanafi/best-two-player-fighting-game-20261129-entry-v2/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/labibhanafi/best-two-player-fighting-game-20261129-entry-v2/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A complete two-player fighting game for the make.fun bounty
**best-two-player-fighting-game-20261129-1200** — a total rebuild (v2) of our
Round 2 entry, rebuilt from scratch in-session for Round 3.

**Kora the Ember Smith** (slow, heavy, long reach) vs **Sable the Gale
Dancer** (fast, light, long dash) in the Twin Forge — a volcanic smithy with
a lava trench, hanging chains, forge gears and drifting embers.

## How to play

Open `game/index.html` in desktop Chrome (or `node serve.ts`, then
http://localhost:8080). No network, no build step, no files outside `game/`.

- **P1** — A/D move · W jump · S crouch & block · F jab · G heavy · V low
  sweep · B overhead · H SUPER (needs a full meter) · double-tap A/D dash
- **P2** — ←/→ move · ↑ jump · ↓ crouch & block · K jab · L heavy ·
  , low sweep · . overhead · / SUPER · double-tap ←/→ dash
- Mouse: the buttons under the canvas start the fight, rematch and mute.

## The fight

- **Best of 3**, 60-second rounds, first to 2 round wins.
- **Five moves per fighter**, each with its own reach, startup and recovery:
  jab (fast, short), heavy (slow, long, big knockback), low sweep
  (knockdown, beats a standing block), overhead (beats a crouch block) and a
  meter-burning **SUPER** — Kora's Forge Burst, Sable's Gale Cyclone.
- **Reading your opponent matters**: low beats a standing block, overhead
  beats a crouch block, blocking builds meter, landing hits builds it faster.
- **Feel**: hitstop freezes the action on contact, hit sparks burst at the
  point of impact, heavy hits and KOs shake the screen, a KO plays in
  slow motion, and every round opens with a ROUND 1 — FIGHT! intro.
- **Depth you can see**: super meters under each health bar, a combo
  counter, round pips under the timer, and a winner screen with the final
  score. Sound is synthesized live with WebAudio — no audio files.

## Layout

- `game/index.html` — the page, canvas and mouse buttons
- `game/src/config.js` — constants, fighter definitions, the move table
- `game/src/input.js` — keyboard state, edge presses, double-tap dashes
- `game/src/fighter.js` — one fighter's state machine and hitboxes
- `game/src/combat.js` — the match: hits, blocks, combos, meter, rounds, KO
- `game/src/render.js` — the forge stage, both fighters, HUD, sparks, screens
- `game/src/audio.js` — WebAudio sound effects, no audio files
- `game/src/shots.js` — staged screenshot scenes (real games, scripted inputs)
- `game/src/main.js` — the game loop and screen transitions
- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes
  `dossier.json` via `vendor/makefun-game.ts`)
- `screenshots/` — 4 real renders of the game: cover (mid-fight), super,
  block, winner

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
