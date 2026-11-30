// Ember Clash II — shared constants, fighter definitions and the move table.
// One job: every number the combat, rendering and shot-staging code agrees on.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const GROUND_Y = 620;
export const STEP = 1 / 60;
export const ROUND_TIME_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const WALK_SPEED = 260;
export const JUMP_SPEED = 760;
export const GRAVITY = 2200;
export const PUSHBACK_ON_HIT = 90;
export const COMBO_WINDOW_SECONDS = 1.2;

// A move: how long before it can hit, how long it stays out, how long it
// leaves you open, how far it reaches, how hard it hits and how long the
// game freezes on contact. Every fighter shares the move names; the numbers
// below are what make the match-up learnable.
export const MOVES = {
  jab:      { startup: 4,  active: 3,  recovery: 8,  reach: 78,  damage: 5,  hitstop: 3,  knockback: 60,  meterGain: 8,  height: 'mid',  label: 'Jab' },
  heavy:    { startup: 10, active: 4,  recovery: 18, reach: 112, damage: 11, hitstop: 5,  knockback: 170, meterGain: 12, height: 'mid',  label: 'Heavy' },
  low:      { startup: 8,  active: 4,  recovery: 16, reach: 98,  damage: 8,  hitstop: 4,  knockback: 120, meterGain: 10, height: 'low',  label: 'Low sweep', knockdown: true },
  overhead: { startup: 14, active: 4,  recovery: 20, reach: 92,  damage: 10, hitstop: 5,  knockback: 150, meterGain: 11, height: 'high', label: 'Overhead' },
  super:    { startup: 12, active: 6,  recovery: 26, reach: 190, damage: 26, hitstop: 9,  knockback: 320, meterGain: 0,  height: 'mid',  label: 'Super', knockdown: true, costsMeter: 100 },
};

// Fighter definitions: silhouette, palette and tempo. Kora is the slow,
// heavy ember smith; Sable is the fast, light gale dancer. Same move names,
// different numbers, so the match-up reads at a glance.
export const FIGHTERS = {
  kora: {
    id: 'kora',
    name: 'KORA',
    title: 'the Ember Smith',
    color: '#ff7a1a',
    dark: '#c22e00',
    glow: '#ffb347',
    height: 196,
    width: 84,
    walkSpeed: 230,
    jumpSpeed: 720,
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
    color: '#19c8d8',
    dark: '#0a6d8f',
    glow: '#7ef0ff',
    height: 176,
    width: 60,
    walkSpeed: 300,
    jumpSpeed: 800,
    damageScale: 0.9,
    reachScale: 0.95,
    recoveryScale: 0.85,
    superName: 'GALE CYCLONE',
    superColor: '#00e5ff',
  },
};

export const STAGE = {
  name: 'THE TWIN FORGE',
  wallTop: '#2a1210',
  wallBottom: '#120a08',
  floorTop: '#3a2418',
  floorBottom: '#160d08',
  lava: '#ff6a00',
  lavaGlow: '#ffb347',
};
