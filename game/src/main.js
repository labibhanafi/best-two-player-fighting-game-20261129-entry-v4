// Ember Clash II — the game loop and screens. One job: own the canvas, the
// clock and the phase transitions (title → intro → fight → winner), and wire
// input, sound and rendering together. A ?shot=cover|super|block|winner
// query stages one frozen frame of a real game instead of playing.
import { STEP, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { Keyboard } from './input.js';
import { Match, MATCH_PHASES } from './combat.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const match = new Match();
const renderer = new Renderer(canvas);
const sounds = new SoundBank();
const keyboard = new Keyboard();
keyboard.attach();
// Test hook: lets an automated play-test read the match state.
window.__emberClash = { match, keyboard, sounds };

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
let lastTime = performance.now();
let accumulator = 0;
let previousHealth = [match.p1.health, match.p2.health];
let previousPhase = match.phase;
let previousMeter = [match.p1.meter, match.p2.meter];

function playHitSound(moveName, blocked) {
  if (blocked) sounds.block();
  else if (moveName === 'heavy' || moveName === 'super') sounds.heavyHit();
  else sounds.hit();
}

function watchForSounds() {
  const health = [match.p1.health, match.p2.health];
  for (let i = 0; i < 2; i += 1) {
    if (health[i] < previousHealth[i]) {
      const attacker = i === 0 ? match.p2 : match.p1;
      playHitSound(attacker.currentMove ?? 'jab', false);
    }
  }
  previousHealth = health;
  if (match.phase !== previousPhase) {
    if (match.phase === MATCH_PHASES.FIGHT) sounds.roundStart();
    if (match.phase === MATCH_PHASES.ROUND_END) sounds.ko();
    if (match.phase === MATCH_PHASES.MATCH_END) sounds.win();
    previousPhase = match.phase;
  }
  const meter = [match.p1.meter, match.p2.meter];
  for (let i = 0; i < 2; i += 1) {
    if (meter[i] >= 100 && previousMeter[i] < 100) sounds.superReady();
  }
  previousMeter = meter;
}

function onKeyDown(event) {
  sounds.ensure();
  if (event.code === 'Enter' && match.phase === MATCH_PHASES.TITLE) {
    match.startMatch();
    return;
  }
  if (event.code === 'KeyR' && match.phase === MATCH_PHASES.MATCH_END) {
    match.startMatch();
    return;
  }
  if (event.code === 'KeyM') {
    sounds.toggleMute();
  }
  if (event.code === 'KeyP' && match.phase === MATCH_PHASES.FIGHT) {
    match.paused = !match.paused;
  }
}

window.addEventListener('keydown', onKeyDown);

function frame(now) {
  const delta = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  if (!match.paused) {
    accumulator += delta;
    while (accumulator >= STEP) {
      match.step(keyboard.p1, keyboard.p2);
      keyboard.endFrame();
      accumulator -= STEP;
    }
  } else {
    keyboard.endFrame();
  }
  watchForSounds();
  renderer.draw(match, now / 1000);
  requestAnimationFrame(frame);
}

if (shotName) {
  // Screenshot mode: stage one frozen frame of a real game and draw it once.
  stageShot(shotName, match);
  renderer.draw(match, 1.2);
  document.title = `Ember Clash II — shot ${shotName}`;
} else {
  requestAnimationFrame(frame);
}
