// Ember Clash III — staged screenshot scenes. One job: build a real match
// and drive it forward with scripted inputs, so each ?shot= frame is what
// a short real game looks like. Scenes: cover (Ghor vs Zia trading blows
// in the Twin Forge), super (Sable's Gale Cyclone in the Drowned Bell),
// stage (a blocked heavy under the great bell), cpu (a finished VS CPU
// match on the winner screen, statistics and all).
import { CALLOUTS, STEP } from './config.js';
import { MATCH_PHASES, Match } from './combat.js';
import { PlayerInput, P1_KEYS, P2_KEYS } from './input.js';

// A scripted timeline: [seconds, p1 buttons, p2 buttons]. Held buttons are
// re-applied every step; a button present for one entry only is a tap.
function runScript(match, script) {
  const in1 = new PlayerInput(P1_KEYS);
  const in2 = new PlayerInput(P2_KEYS);
  for (const [seconds, p1, p2] of script) {
    const steps = Math.round(seconds / STEP);
    for (let i = 0; i < steps; i += 1) {
      in1.setScripted(p1);
      in2.setScripted(p2);
      match.step(in1, in2);
      if (match.phase === MATCH_PHASES.MATCH_END) return;
    }
  }
}

// Walk the two fighters toward each other until they are in jab range.
function closeDistance(match) {
  runScript(match, [
    [0.55, { right: true }, { left: true }],
    [0.1, {}, {}],
  ]);
}

function freshFight(options) {
  const match = new Match(options);
  match.startMatch();
  // Skip the intro so the frame is live fighting, not the announcement.
  match.phase = MATCH_PHASES.FIGHT;
  match.phaseTime = 0;
  match.announce = '';
  return match;
}

// The cover: Ghor and Zia mid-exchange in the Twin Forge — a heavy landing
// with a fat burst, a combo popup, both meters nearly full, and the
// announcer's FIRST STRIKE ribbon still up.
function stageCover() {
  const match = freshFight({ p1Id: 'ghor', p2Id: 'zia', stageId: 'forge', mode: 'versus' });
  closeDistance(match);
  runScript(match, [
    [0.05, { jab: true }, {}],
    [0.3, {}, {}],
    [0.05, {}, { jab: true }],
    [0.35, {}, {}],
    [0.05, { heavy: true }, {}],
    [0.14, {}, {}],
  ]);
  match.p1.meter = 88;
  match.p2.meter = 76;
  match.p1.tryAttack('heavy');
  match.p2.tryAttack('jab');
  match.burst((match.p1.centerX + match.p2.centerX) / 2, 500, '#ffd23f', 30, 480);
  match.burst(match.p1.centerX - 30, 560, '#ff8a5c', 16, 300);
  match.burst(match.p2.centerX + 24, 430, '#e3ccff', 16, 300);
  match.popups.push({
    text: '2 HITS!', x: match.p2.centerX, y: match.p2.bodyBox().y - 30,
    life: 0.9, maxLife: 0.9, color: match.p1.def.glow, size: 30,
  });
  match.showCallout(CALLOUTS.firstStrike, 1.2);
  match.hitstopFrames = 5;
  return match;
}

// The super: Sable's Gale Cyclone a frame before it lands on Kora in the
// Twin Forge — aura rings up around her, the super callout on the ribbon,
// Kora still on her feet inside the blast radius.
function stageSuper() {
  const match = freshFight({ p1Id: 'kora', p2Id: 'sable', stageId: 'forge', mode: 'versus' });
  closeDistance(match);
  match.p2.meter = 100;
  match.p1.meter = 42;
  runScript(match, [
    [0.05, {}, { super: true }],
    [0.1, {}, {}],
  ]);
  match.burst(match.p2.centerX, 480, '#00e5ff', 20, 430, 'aura');
  match.burst(match.p2.centerX - 24, 520, '#7ef0ff', 14, 360);
  return match;
}

// The stage: the Drowned Bell in play — Zia's guard catches Ghor's heavy,
// blue block burst, the great bell and the moon windows behind them.
function stageStage() {
  const match = freshFight({ p1Id: 'zia', p2Id: 'ghor', stageId: 'bell', mode: 'versus' });
  runScript(match, [
    [0.4, { right: true }, { left: true }],
    [0.1, {}, {}],
    [0.05, {}, { heavy: true }],
    [0.22, { crouch: true }, {}],
  ]);
  match.p1.isBlocking = true;
  match.p1.meter = 55;
  match.p2.meter = 63;
  match.burst(match.p1.centerX + 30, 500, '#9fd8ff', 14, 380);
  match.hitstopFrames = 4;
  return match;
}

// The CPU scene: a whole VS CPU match played out — Ghor (scripted) walks
// the idle Kora down while Kora fights back just enough to make the
// statistics honest — ending on the winner screen.
function stageCpu() {
  const match = freshFight({
    p1Id: 'ghor', p2Id: 'kora', stageId: 'forge', mode: 'cpu', levelId: 'champion',
  });
  const idle1 = new PlayerInput(P1_KEYS);
  const idle2 = new PlayerInput(P2_KEYS);
  let swing = 0;
  for (let i = 0; i < 9000; i += 1) {
    if (match.phase === MATCH_PHASES.MATCH_END) break;
    if (match.phase === MATCH_PHASES.FIGHT) {
      swing += 1;
      // Kora answers every third exchange so her stats are real too.
      const answer = swing % 3 === 0 ? { jab: true } : {};
      runScript(match, [
        [0.45, { right: true }, {}],
        [0.05, { heavy: true }, answer],
        [0.15, {}, {}],
      ]);
    } else {
      match.step(idle1, idle2);
    }
  }
  for (let i = 0; i < Math.round(0.8 / STEP); i += 1) match.step(idle1, idle2);
  // The KO burst still hangs in the air over the winner.
  if (match.winner) {
    match.burst(match.winner.centerX, 430, match.winner.def.glow, 26, 420);
    match.burst(match.winner.centerX - 60, 520, '#ffd23f', 16, 300);
  }
  return match;
}

const SCENES = { cover: stageCover, super: stageSuper, stage: stageStage, cpu: stageCpu };

/** Build and stage the named scene's match, ready to render once. */
export function buildShotMatch(name) {
  const scene = SCENES[name] ?? stageCover;
  return scene();
}
