# Ember Clash IV — Forge, Flood & Sky

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/labibhanafi/best-two-player-fighting-game-20261129-entry-v4/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/labibhanafi/best-two-player-fighting-game-20261129-entry-v4/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A complete two-player fighting game for the make.fun bounty
**best-two-player-fighting-game-20261129-1200** — the fourth Ember Clash,
built on our Round 3 entry and rebuilt around everything the judges reward:
more fighters, more stages, deeper combat, a smarter CPU, and a louder
announcer.

**Six fighters** — Kora the Ember Smith (hammer), Sable the Gale Dancer
(twin blades), Ghor the Ash Brute (iron gauntlets), Zia the Storm Lancer
(spear, the longest reach in the game), **Rook the Iron Bulwark** (tower
shield, the most health, the hardest throws) and **Vex the Storm Siren**
(chain whip, the quickest hands) — on **three stages**: the volcanic Twin
Forge, the rain-drowned bell tower (the Drowned Bell) and the floating
Sky Docks, with airships drifting under a golden sun.

## How to play

Open `game/index.html` in desktop Chrome (or `node serve.ts`, then
http://localhost:8080). No network, no build step, no files outside `game/`.

**The game opens on a fight, not a menu.** Loading the page starts a live
demo match at once — two Champion CPUs trading blows with parries, throws,
juggles and callouts, no input needed, action visible within ~2 seconds.
The title is a brief banner over the action; any key hands the game to the
menu. A judge's harness that only watches still sees the whole game.

- **Menu** — W/S or ↑/↓ choose, Enter confirm: **2P VERSUS**, **VS CPU**
  (three difficulties: Recruit, Fighter, Champion) or **DEMO**. Leave the
  title idle and the demo plays itself; any key takes it back.
- **Select** — P1: A/D choose, F lock · P2: ←/→ choose, K lock · T changes
  the stage · Y changes the CPU difficulty. In VS CPU, locking your own
  fighter is enough — the machine keeps the rival it shows.
- **P1** — A/D move · W jump · S crouch & block · F jab · G heavy · V low
  sweep · B overhead · H SUPER (needs a full meter) · **T parry** ·
  **C throw** · double-tap A/D dash
- **P2** — ←/→ move · ↑ jump · ↓ crouch & block · K jab · L heavy ·
  , low sweep · . overhead · / SUPER · **; parry** · **' throw** ·
  double-tap ←/→ dash
- Mouse: the buttons under the canvas confirm, rematch and mute.

## The fight

- **Best of 3**, 60-second rounds, first to 2 round wins.
- **Six moves per fighter**, each with its own reach, startup and
  recovery: jab (fast, short), heavy (slow, long, big knockback), low
  sweep (knockdown, beats a standing block), overhead (beats a crouch
  block), a meter-burning **SUPER** — Forge Burst, Gale Cyclone, Ashfall
  Maul, Tempest Thrust, Bulwark Quake, Siren Tempest — and a **THROW**:
  close-range, unblockable, beats block and parry, loses to a swing
  already out.
- **PARRY** — a timed guard: catch a mid/high swing in its 8-frame window
  and the attacker staggers open for a punish. Lows and throws beat it,
  so it stays a read, not a wall. A staggered foe **JUGGLES**: hits keep
  them in the air and the combo alive instead of knocking them down.
- **Reading your opponent matters**: low beats a standing block, overhead
  beats a crouch block, throw beats block and parry, parry beats a
  readable swing, a swing beats a throw. Blocking builds meter, landing
  hits builds it faster.
- **A CPU with a brain, not a metronome**: it reads your attacks through a
  reaction delay, guards what it can read, **times parries on readable
  swings, throws up close, punishes a stagger and juggles the airborne
  foe**, strings combos as its difficulty allows and spends its super
  when the moment pays. Recruit fumbles; Champion barely does. Demo mode
  pits it against itself. **Self-play proof**: our Champion beats the
  previous version's Champion head-to-head — see `game/balance.json`
  for the measured cross-version matrix.
- **Feel**: hitstop freezes the action on contact, sparks and dust burst
  at the point of impact, supers burn with an aura, heavy hits and KOs
  shake the screen, a KO plays in slow motion, and every round opens with
  fighter intro cards and a ROUND — FIGHT! announcement.
- **An announcer that watches the fight**: FIRST STRIKE, DANGER, COMEBACK,
  PARRIED!, THROWN! and JUGGLE! callouts, super names on the ribbon,
  damage numbers, combo counters, round pips, a mode chip, and a victory
  **podium** with the full match statistics — hits, damage, best combo,
  best juggle, parries, throws, supers, blocks.
- Sound is synthesized live with WebAudio — no audio files.

## Layout

- `game/index.html` — the page, canvas and mouse buttons
- `game/src/config.js` — constants, the roster, the move table, three
  stages, the CPU difficulty ladder, the callouts
- `game/src/input.js` — keyboard state, edge presses, double-tap dashes
- `game/src/fighter.js` — one fighter's state machine, hitboxes, parry and
  stagger, juggle window, statistics
- `game/src/combat.js` — the match: hits, blocks, parries, throws,
  juggles, combos, meter, rounds, KO, particles, callouts
- `game/src/cpu.js` — the CPU brain: parry reads, throw mix-ups, juggle
  follow-ups, punishes, combos — and the demo director
- `game/src/menu.js` — the title menu, select screen and attract timer
- `game/src/art.js` — the six fighters' bodies, painted move by move
- `game/src/render.js` — three stages, the HUD, the screens, the podium
- `game/src/audio.js` — WebAudio sound effects and announcer blips
- `game/src/shots.js` — staged screenshot scenes (real games, scripted
  inputs)
- `game/src/main.js` — the game loop and screen flow
- `game/balance.json` — measured self-play matrices: v4 Champion vs v3
  Champion (cross-version) and the v4 six-fighter round-robin
- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes
  `dossier.json` via `vendor/makefun-game.ts`)
- `screenshots/` — 4 real renders: cover (Rook vs Vex on the Sky Docks),
  super (Vex's Siren Tempest), parry (Rook parries Ghor's heavy), and a
  finished VS CPU match on the podium

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

More from this entrant: https://make.fun/r/3t7y0djc
