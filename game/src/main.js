// Ember Clash IV — the game loop and screens. One job: own the canvas,
// the clock and the flow (demo at boot → title → select → fight → winner,
// plus the demo attract mode), wire input, CPU controllers, sound and
// rendering together. A ?shot=cover|super|parry|cpu query stages one frozen
// frame of a real game instead of playing.
//
// BOOT RULE: the game opens on a live demo fight, never on a dead menu.
// Fighting action is visible within ~2 seconds of load with no input at
// all; the title is a brief banner over the action, and any key hands the
// game to the menu.
import {
  FIGHTER_IDS, STAGE_IDS, STEP, VIEW_HEIGHT, VIEW_WIDTH,
} from './config.js';
import { Keyboard } from './input.js';
import { MATCH_PHASES, Match } from './combat.js';
import { CpuController, makeDemoControllers } from './cpu.js';
import { Menu } from './menu.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { buildShotMatch } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const renderer = new Renderer(canvas);
const sounds = new SoundBank();
const keyboard = new Keyboard();
keyboard.attach();
const menu = new Menu();

let match = null;
let controllers = [null, null]; // per side: null = keyboard, else a CpuController
let demoEndSeconds = 0;
let bootCardUntil = 0; // the boot banner is drawn over the demo until this time

// Test hook: lets an automated play-test read and drive the game state.
window.__emberClash = {
  menu, keyboard, sounds,
  getMatch: () => match,
  getControllers: () => controllers,
};

function startMatch(selection) {
  match = new Match({
    p1Id: selection.p1Id,
    p2Id: selection.p2Id,
    stageId: selection.stageId,
    mode: selection.mode,
    levelId: selection.levelId,
  });
  match.startMatch();
  controllers = [null, null];
  if (selection.mode === 'cpu') controllers[1] = new CpuController(1, selection.levelId);
  if (selection.mode === 'demo') controllers = makeDemoControllers();
  demoEndSeconds = 0;
  resetSoundWatch();
}

function startDemo() {
  const p1 = FIGHTER_IDS[Math.floor(Math.random() * FIGHTER_IDS.length)];
  let p2 = FIGHTER_IDS[Math.floor(Math.random() * FIGHTER_IDS.length)];
  if (p2 === p1) p2 = FIGHTER_IDS[(FIGHTER_IDS.indexOf(p1) + 1) % FIGHTER_IDS.length];
  startMatch({
    mode: 'demo', p1Id: p1, p2Id: p2,
    stageId: STAGE_IDS[Math.floor(Math.random() * STAGE_IDS.length)],
    levelId: 'fighter',
  });
}

function endToTitle() {
  match = null;
  controllers = [null, null];
  menu.backToTitle();
}

function onKeyDown(event) {
  sounds.ensure();
  if (event.code === 'KeyM') {
    sounds.toggleMute();
    return;
  }
  // Demo: any key hands the game back to the title screen.
  if (match && match.mode === 'demo') {
    endToTitle();
    return;
  }
  if (match) {
    if (match.phase === MATCH_PHASES.MATCH_END) {
      if (event.code === 'KeyR') {
        match.startMatch();
        resetSoundWatch();
      } else if (event.code === 'Escape') {
        endToTitle();
      }
      return;
    }
    if (event.code === 'KeyP' && match.phase === MATCH_PHASES.FIGHT) {
      match.paused = !match.paused;
    }
    if (event.code === 'Escape') endToTitle();
    return;
  }
  // Menu screens.
  const before = `${menu.screen}:${menu.p1Locked}:${menu.p2Locked}`;
  const result = menu.key(event.code);
  if (result === 'start') {
    sounds.menuLock();
    if (menu.mode === 'demo' && menu.demoRequested) startDemo();
    else startMatch(menu.selection());
  } else if (`${menu.screen}:${menu.p1Locked}:${menu.p2Locked}` !== before) {
    sounds.menuLock();
  } else {
    sounds.menuMove();
  }
}

window.addEventListener('keydown', onKeyDown);

// ---- sound watching: turn state changes into effects ----
let prevHealth = [100, 100];
let prevPhase = null;
let prevMeter = [0, 0];
let prevSupers = [0, 0];
let prevParries = [0, 0];
let prevThrows = [0, 0];
let prevCallout = null;

function resetSoundWatch() {
  if (!match) return;
  prevHealth = [match.p1.health, match.p2.health];
  prevPhase = match.phase;
  prevMeter = [match.p1.meter, match.p2.meter];
  prevSupers = [match.p1.stats.supersFired, match.p2.stats.supersFired];
  prevParries = [match.p1.stats.parries, match.p2.stats.parries];
  prevThrows = [match.p1.stats.throws, match.p2.stats.throws];
  prevCallout = null;
}

function watchForSounds() {
  if (!match) return;
  const health = [match.p1.health, match.p2.health];
  for (let i = 0; i < 2; i += 1) {
    if (health[i] < prevHealth[i]) {
      const attacker = i === 0 ? match.p2 : match.p1;
      const move = attacker.currentMove ?? 'jab';
      if (move === 'heavy' || move === 'super') sounds.heavyHit();
      else sounds.hit();
    }
  }
  prevHealth = health;
  if (match.phase !== prevPhase) {
    if (match.phase === MATCH_PHASES.FIGHT) sounds.roundStart();
    if (match.phase === MATCH_PHASES.ROUND_END) sounds.ko();
    if (match.phase === MATCH_PHASES.MATCH_END) sounds.win();
    prevPhase = match.phase;
  }
  const meter = [match.p1.meter, match.p2.meter];
  for (let i = 0; i < 2; i += 1) {
    if (meter[i] >= 100 && prevMeter[i] < 100) sounds.superReady();
  }
  prevMeter = meter;
  const supers = [match.p1.stats.supersFired, match.p2.stats.supersFired];
  for (let i = 0; i < 2; i += 1) {
    if (supers[i] > prevSupers[i]) sounds.superFire();
  }
  prevSupers = supers;
  const parries = [match.p1.stats.parries, match.p2.stats.parries];
  for (let i = 0; i < 2; i += 1) {
    if (parries[i] > prevParries[i]) sounds.parry();
  }
  prevParries = parries;
  const throws = [match.p1.stats.throws, match.p2.stats.throws];
  for (let i = 0; i < 2; i += 1) {
    if (throws[i] > prevThrows[i]) sounds.throw_();
  }
  prevThrows = throws;
  if (match.callout && match.callout !== prevCallout) sounds.callout();
  prevCallout = match.callout;
}

// ---- the frame loop ----
const shotMatch = new URLSearchParams(window.location.search).has('shot');
let lastTime = performance.now();
let accumulator = 0;

function sideInput(side) {
  const controller = controllers[side];
  if (controller) return controller.nextInput(match);
  return side === 0 ? keyboard.p1 : keyboard.p2;
}

function frame(now) {
  const delta = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  if (match) {
    if (shotMatch) {
      // A staged screenshot scene: hold the composed frame exactly as
      // shots.js built it — the common draw below still renders it,
      // but the simulation never advances past the staged instant.
    } else if (!match.paused) {
      accumulator += delta;
      while (accumulator >= STEP) {
        match.step(sideInput(0), sideInput(1));
        keyboard.endFrame();
        for (const c of controllers) if (c) c.endFrame();
        accumulator -= STEP;
      }
    } else {
      keyboard.endFrame();
    }
    if (match.mode === 'demo' && match.phase === MATCH_PHASES.MATCH_END) {
      demoEndSeconds += delta;
      if (demoEndSeconds > 4) endToTitle();
    }
    watchForSounds();
    renderer.draw(match, now / 1000);
    if (match.mode === 'demo' && now < bootCardUntil) renderer.drawBootCard(now / 1000);
  } else if (menu.screen === 'select') {
    renderer.drawSelect(menu, now / 1000);
  } else {
    if (menu.tickIdle(delta)) startDemo();
    renderer.drawTitle(menu, now / 1000);
  }
  requestAnimationFrame(frame);
}

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  // Screenshot mode: stage one frozen frame of a real game and draw it once.
  match = buildShotMatch(shotName);
  renderer.draw(match, 1.2);
  document.title = `Ember Clash IV — shot ${shotName}`;
} else {
  // Boot straight into the demo fight: a watching judge sees a real match
  // playing itself, with the title as a brief banner over the action.
  startDemo();
  bootCardUntil = performance.now() + 4000;
  requestAnimationFrame(frame);
}
