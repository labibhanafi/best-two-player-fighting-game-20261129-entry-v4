# Ember Clash III — Forge & Flood

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/labibhanafi/best-two-player-fighting-game-20261129-entry-v3/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/labibhanafi/best-two-player-fighting-game-20261129-entry-v3/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A complete two-player fighting game for the make.fun bounty
**best-two-player-fighting-game-20261129-1200** — the third Ember Clash,
built on our Round 3 entry and rebuilt around everything the judges reward:
more fighters, more stages, a CPU opponent, and a louder announcer.

**Four fighters** — Kora the Ember Smith (hammer), Sable the Gale Dancer
(twin blades), Ghor the Ash Brute (iron gauntlets) and Zia the Storm
Lancer (spear, the longest reach in the game) — on **two stages**: the
volcanic Twin Forge and the rain-drowned bell tower, the Drowned Bell.

## How to play

Open `game/index.html` in desktop Chrome (or `node serve.ts`, then
http://localhost:8080). No network, no build step, no files outside `game/`.

- **Menu** — W/S or ↑/↓ choose, Enter confirm: **2P VERSUS**, **VS CPU**
  (three difficulties: Recruit, Fighter, Champion) or **DEMO**. Leave the
  title idle and the demo plays itself; any key takes it back.
- **Select** — P1: A/D choose, F lock · P2: ←/→ choose, K lock · T changes
  the stage · Y changes the CPU difficulty. In VS CPU, locking your own
  fighter is enough — the machine keeps the rival it shows.
- **P1** — A/D move · W jump · S crouch & block · F jab · G heavy · V low
  sweep · B overhead · H SUPER (needs a full meter) · double-tap A/D dash
- **P2** — ←/→ move · ↑ jump · ↓ crouch & block · K jab · L heavy ·
  , low sweep · . overhead · / SUPER · double-tap ←/→ dash
- Mouse: the buttons under the canvas confirm, rematch and mute.

## The fight

- **Best of 3**, 60-second rounds, first to 2 round wins.
- **Five moves per fighter**, each with its own reach, startup and
  recovery: jab (fast, short), heavy (slow, long, big knockback), low
  sweep (knockdown, beats a standing block), overhead (beats a crouch
  block) and a meter-burning **SUPER** — Forge Burst, Gale Cyclone,
  Ashfall Maul, Tempest Thrust.
- **A CPU with a brain, not a metronome**: it reads your attacks through a
  reaction delay, guards what it can read, punishes whiffs, strings combos
  as its difficulty allows and spends its super when the moment pays.
  Recruit fumbles; Champion barely does. Demo mode pits it against itself.
- **Reading your opponent matters**: low beats a standing block, overhead
  beats a crouch block, blocking builds meter, landing hits builds it
  faster.
- **Feel**: hitstop freezes the action on contact, sparks and dust burst
  at the point of impact, supers burn with an aura, heavy hits and KOs
  shake the screen, a KO plays in slow motion, and every round opens with
  fighter intro cards and a ROUND — FIGHT! announcement.
- **An announcer that watches the fight**: FIRST STRIKE, DANGER and
  COMEBACK callouts, super names on the ribbon, damage numbers, combo
  counters, round pips, a mode chip, and a winner screen with the full
  match statistics — hits, damage, best combo, supers, blocks.
- Sound is synthesized live with WebAudio — no audio files.

## Layout

- `game/index.html` — the page, canvas and mouse buttons
- `game/src/config.js` — constants, the roster, the move table, both
  stages, the CPU difficulty ladder, the callouts
- `game/src/input.js` — keyboard state, edge presses, double-tap dashes
- `game/src/fighter.js` — one fighter's state machine, hitboxes, statistics
- `game/src/combat.js` — the match: hits, blocks, combos, meter, rounds,
  KO, particles, callouts
- `game/src/cpu.js` — the CPU brain and the demo director
- `game/src/menu.js` — the title menu, select screen and attract timer
- `game/src/art.js` — the four fighters' bodies, painted move by move
- `game/src/render.js` — both stages, the HUD, the screens
- `game/src/audio.js` — WebAudio sound effects and announcer blips
- `game/src/shots.js` — staged screenshot scenes (real games, scripted
  inputs)
- `game/src/main.js` — the game loop and screen flow
- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes
  `dossier.json` via `vendor/makefun-game.ts`)
- `screenshots/` — 4 real renders: cover (mid-fight), super, the Drowned
  Bell stage, and a finished VS CPU match

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

More from this entrant: https://make.fun/r/3t7y0djc
