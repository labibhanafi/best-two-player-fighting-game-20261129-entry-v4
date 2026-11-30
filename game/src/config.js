// Ember Clash III — shared constants, the four-fighter roster, the move
// table, both stages and the CPU difficulty ladder. One job: every number
// the combat, CPU, rendering and shot-staging code agrees on.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const GROUND_Y = 620;
export const STEP = 1 / 60;
export const ROUND_TIME_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const PUSHBACK_ON_HIT = 90;
export const GRAVITY = 2200;
export const COMBO_WINDOW_SECONDS = 1.2;
export const ATTRACT_IDLE_SECONDS = 14;

// A move: how long before it can hit, how long it stays out, how long it
// leaves you open, how far it reaches, how hard it hits and how long the
// game freezes on contact. Every fighter shares the move names; the numbers
// below, scaled per fighter, are what make each match-up learnable.
export const MOVES = {
  jab:      { startup: 4,  active: 3,  recovery: 8,  reach: 78,  damage: 5,  hitstop: 3,  knockback: 60,  meterGain: 8,  height: 'mid',  label: 'Jab' },
  heavy:    { startup: 9,  active: 4,  recovery: 18, reach: 112, damage: 11, hitstop: 5,  knockback: 170, meterGain: 12, height: 'mid',  label: 'Heavy' },
  low:      { startup: 8,  active: 4,  recovery: 16, reach: 98,  damage: 8,  hitstop: 4,  knockback: 120, meterGain: 10, height: 'low',  label: 'Low sweep', knockdown: true },
  overhead: { startup: 14, active: 4,  recovery: 20, reach: 92,  damage: 10, hitstop: 5,  knockback: 150, meterGain: 11, height: 'high', label: 'Overhead' },
  super:    { startup: 12, active: 6,  recovery: 26, reach: 190, damage: 26, hitstop: 9,  knockback: 320, meterGain: 0,  height: 'mid',  label: 'Super', knockdown: true, costsMeter: 100 },
};
export const MOVE_NAMES = Object.keys(MOVES);

// The roster: four silhouettes that read apart at a glance — a broad smith
// with a hammer, a slim dancer with twin blades, a hulking brute with iron
// gauntlets, a tall lancer with a long spear. Same move names, different
// bodies and numbers, so every pairing is a different fight.
export const FIGHTERS = {
  kora: {
    id: 'kora',
    name: 'KORA',
    title: 'the Ember Smith',
    style: 'Hammer · heavy hits, long reach, slow recovery',
    color: '#ff7a1a',
    dark: '#c22e00',
    glow: '#ffb347',
    height: 196,
    width: 84,
    walkSpeed: 230,
    jumpSpeed: 720,
    healthScale: 1.0,
    damageScale: 1.15,
    reachScale: 1.12,
    recoveryScale: 1.1,
    superName: 'FORGE BURST',
    superColor: '#ff5a00',
  },
  sable: {
    id: 'sable',
    name: 'SABLE',
    title: 'the Gale Dancer',
    style: 'Twin blades · fastest feet, quick recovery, light hits',
    color: '#19c8d8',
    dark: '#0a6d8f',
    glow: '#7ef0ff',
    height: 176,
    width: 60,
    walkSpeed: 306,
    jumpSpeed: 800,
    healthScale: 0.95,
    damageScale: 0.95,
    reachScale: 0.95,
    recoveryScale: 0.85,
    superName: 'GALE CYCLONE',
    superColor: '#00e5ff',
  },
  ghor: {
    id: 'ghor',
    name: 'GHOR',
    title: 'the Ash Brute',
    style: 'Iron gauntlets · huge damage, short reach, slowest hands',
    color: '#d84a35',
    dark: '#571d16',
    glow: '#ff8a5c',
    height: 214,
    width: 108,
    walkSpeed: 218,
    jumpSpeed: 690,
    healthScale: 1.18,
    damageScale: 1.35,
    reachScale: 0.96,
    recoveryScale: 0.99,
    superName: 'ASHFALL MAUL',
    superColor: '#ff2a1a',
  },
  zia: {
    id: 'zia',
    name: 'ZIA',
    title: 'the Storm Lancer',
    style: 'Spear · longest reach in the game, mid weight, crisp pokes',
    color: '#8a5cff',
    dark: '#3d2a7a',
    glow: '#e3ccff',
    height: 188,
    width: 62,
    walkSpeed: 246,
    jumpSpeed: 780,
    healthScale: 1.0,
    damageScale: 0.9,
    reachScale: 1.18,
    recoveryScale: 1.08,
    superName: 'TEMPEST THRUST',
    superColor: '#b78aff',
  },
};
export const FIGHTER_IDS = Object.keys(FIGHTERS);

// Two stages, two moods: the volcanic Twin Forge (drifting embers) and the
// rain-drowned bell tower (streaking rain, cold moonlight). The renderer
// reads everything from here, so a stage is data, not code branches.
export const STAGES = {
  forge: {
    id: 'forge',
    name: 'THE TWIN FORGE',
    tagline: 'a volcanic smithy — lava trench, chains and forge gears',
    wallTop: '#2a1210',
    wallBottom: '#120a08',
    floorTop: '#3a2418',
    floorBottom: '#160d08',
    accent: '#ffb347',
    accentDim: 'rgba(255,140,50,0.16)',
    ambient: 'embers',
    skyGlow: 'rgba(255,106,0,0.25)',
  },
  bell: {
    id: 'bell',
    name: 'THE DROWNED BELL',
    tagline: 'a flooded bell tower — cold rain, deep water, one great bell',
    wallTop: '#1d2f42',
    wallBottom: '#0a141f',
    floorTop: '#26384a',
    floorBottom: '#0a1016',
    accent: '#9fd8ff',
    accentDim: 'rgba(120,190,255,0.14)',
    ambient: 'rain',
    skyGlow: 'rgba(120,190,255,0.18)',
  },
};
export const STAGE_IDS = Object.keys(STAGES);

// CPU difficulty ladder. reactionFrames: how stale the CPU's picture of the
// fight is. blockChance: how often it guards a readable attack. aggression:
// how much of its time it spends walking in and swinging. comboSkill: how
// often it strings a second and third hit. mistakeRate: random whiffs.
export const CPU_LEVELS = {
  recruit: {
    id: 'recruit', name: 'RECRUIT', reactionFrames: 15, blockChance: 0.22,
    aggression: 0.34, comboSkill: 0.18, superChance: 0.25, mistakeRate: 0.26,
    jumpChance: 0.05,
  },
  fighter: {
    id: 'fighter', name: 'FIGHTER', reactionFrames: 8, blockChance: 0.5,
    aggression: 0.56, comboSkill: 0.5, superChance: 0.6, mistakeRate: 0.12,
    jumpChance: 0.09,
  },
  champion: {
    id: 'champion', name: 'CHAMPION', reactionFrames: 4, blockChance: 0.76,
    aggression: 0.8, comboSkill: 0.82, superChance: 0.92, mistakeRate: 0.04,
    jumpChance: 0.13,
  },
};
export const CPU_LEVEL_IDS = Object.keys(CPU_LEVELS);

// Announcer callouts: short, loud, and only when the fight earns them.
export const CALLOUTS = {
  firstStrike: { title: 'FIRST STRIKE!', sub: 'first clean hit of the round' },
  finalRound: { title: 'FINAL ROUND', sub: 'winner takes the match' },
  danger: { title: 'DANGER!', sub: 'one hit from the fall' },
  comeback: { title: 'COMEBACK!', sub: 'from the brink — the lead changes hands' },
};
