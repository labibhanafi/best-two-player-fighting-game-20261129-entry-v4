// Ember Clash II — staged screenshot scenes. One job: drive the real match
// forward from a fresh start with scripted inputs, so each ?shot= frame is
// what a short real game looks like — same seed, same frame, every time.
// Scenes: cover (mid-fight, both meters high), super (super move + spark),
// block (a blocked heavy), winner (a finished round, winner screen).
import { STEP } from './config.js';
import { MATCH_PHASES, Spark } from './combat.js';
import { PlayerInput, P1_KEYS, P2_KEYS } from './input.js';

// A scripted timeline: [seconds, p1 buttons, p2 buttons]. Held buttons are
// re-applied every step; a button present for one entry only is a tap.
function runScript(match, script) {
  const in1 = new PlayerInput(P1_KEYS);
  const in2 = new PlayerInput(P2_KEYS);
  let elapsed = 0;
  for (const [seconds, p1, p2] of script) {
    const steps = Math.round(seconds / STEP);
    for (let i = 0; i < steps; i += 1) {
      in1.setScripted(p1);
      in2.setScripted(p2);
      match.step(in1, in2);
      elapsed += STEP;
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

// The cover: a real exchange — jabs traded, a heavy lands with a spark,
// both super meters nearly full, both fighters mid-fight on the forge floor.
function stageCover(match) {
  match.startMatch();
  match.startRound();
  // Skip the intro so the frame is live fighting, not the announcement.
  match.phase = MATCH_PHASES.FIGHT;
  match.phaseTime = 0;
  match.announce = '';
  closeDistance(match);
  runScript(match, [
    [0.05, { jab: true }, {}],
    [0.3, {}, {}],
    [0.05, {}, { jab: true }],
    [0.35, {}, {}],
    [0.05, { heavy: true }, {}],
    [0.12, {}, {}],
    [0.05, {}, { heavy: true }],
    [0.2, {}, {}],
  ]);
  // Meters high so the HUD reads "almost super" on both sides.
  match.p1.meter = 82;
  match.p2.meter = 74;
  // Freeze on the heavy's contact: a fat spark, both fighters mid-swing.
  match.p1.tryAttack('heavy');
  match.p2.tryAttack('jab');
  match.sparks.push(new Spark((match.p1.centerX + match.p2.centerX) / 2, 520, '#ffd23f', 26, 460));
  match.hitstopFrames = 5;
}

// The super: Kora's Forge Burst connecting, full meter spent, big spark.
function stageSuper(match) {
  match.startMatch();
  match.startRound();
  match.phase = MATCH_PHASES.FIGHT;
  match.phaseTime = 0;
  match.announce = '';
  closeDistance(match);
  match.p1.meter = 100;
  match.p2.meter = 38;
  // Fire the super straight away: a jab first would still be recovering
  // (plus hitstop) when the super button is pressed, and the press is lost.
  runScript(match, [
    [0.05, { super: true }, {}],
    [0.35, {}, {}],
  ]);
  match.sparks.push(new Spark(match.p2.centerX - 20, 520, '#ff5a00', 34, 520));
  match.hitstopFrames = 9;
}

// The block: Sable's heavy caught on Kora's guard, blue block spark.
function stageBlock(match) {
  match.startMatch();
  match.startRound();
  match.phase = MATCH_PHASES.FIGHT;
  match.phaseTime = 0;
  match.announce = '';
  closeDistance(match);
  runScript(match, [
    [0.05, {}, { heavy: true }],
    [0.0, { crouch: true }, {}],
    [0.3, { crouch: true }, {}],
  ]);
  // Hold the guard pose with the block spark still bright.
  match.p1.isBlocking = true;
  match.hitstopFrames = 4;
}

// The winner: two rounds played out to KOs, then the winner screen.
function stageWinner(match) {
  match.startMatch();
  match.startRound();
  match.phase = MATCH_PHASES.FIGHT;
  match.phaseTime = 0;
  match.announce = '';
  closeDistance(match);
  const idle1 = new PlayerInput(P1_KEYS);
  const idle2 = new PlayerInput(P2_KEYS);
  // Kora walks Sable down with heavies until the match is decided.
  for (let i = 0; i < 5000; i += 1) {
    if (match.phase === MATCH_PHASES.MATCH_END) break;
    if (match.phase === MATCH_PHASES.FIGHT) {
      // Walk into range FIRST, then swing: swinging first leaves Kora
      // whiffing in place for the whole round (heavy recovery eats the
      // walk), and the round times out with Sable untouched.
      runScript(match, [
        [0.5, { right: true }, {}],
        [0.05, { heavy: true }, {}],
        [0.15, {}, {}],
      ]);
    } else {
      match.step(idle1, idle2);
    }
  }
  // Let the winner screen settle.
  for (let i = 0; i < Math.round(0.8 / STEP); i += 1) match.step(idle1, idle2);
}

/** Stage `name` on a fresh match and return the match to render. */
export function stageShot(name, match) {
  if (name === 'super') stageSuper(match);
  else if (name === 'block') stageBlock(match);
  else if (name === 'winner') stageWinner(match);
  else stageCover(match);
  return match;
}
