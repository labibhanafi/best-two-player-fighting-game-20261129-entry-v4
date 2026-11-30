// Ember Clash II — the match. One job: resolve hits between the two
// fighters, run the round clock, the best-of-3, hitstop, slow-mo KO and the
// particles/sparks the render layer draws.
import {
  COMBO_WINDOW_SECONDS, FIGHTERS, GROUND_Y, MAX_HEALTH, MAX_METER,
  MOVES, ROUND_TIME_SECONDS, ROUNDS_TO_WIN, STEP, VIEW_WIDTH,
} from './config.js';
import { FIGHTER_STATES, Fighter } from './fighter.js';

export const MATCH_PHASES = {
  TITLE: 'title', INTRO: 'intro', FIGHT: 'fight', ROUND_END: 'round_end', MATCH_END: 'match_end',
};

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export class Spark {
  constructor(x, y, color, count, speed) {
    this.particles = [];
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      const p = {
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 60,
        life: 0.25 + Math.random() * 0.3,
        maxLife: 0.55,
        size: 2 + Math.random() * 4,
        color,
      };
      // Pre-scatter: the burst is already open when the frame is drawn,
      // so a frozen screenshot shows a spark, not a single dot.
      const age = Math.random() * 0.16;
      p.x += p.vx * age;
      p.y += p.vy * age;
      p.vy += 500 * age;
      p.life -= age;
      this.particles.push(p);
    }
  }
}

export class Match {
  constructor() {
    this.p1 = new Fighter('kora', 380, true);
    this.p2 = new Fighter('sable', 1280 - 380 - FIGHTERS.sable.width, false);
    this.phase = MATCH_PHASES.TITLE;
    this.phaseTime = 0;
    this.round = 1;
    this.timer = ROUND_TIME_SECONDS;
    this.hitstopFrames = 0;
    this.slowMoFrames = 0;
    this.shakeFrames = 0;
    this.shakePower = 0;
    this.sparks = [];
    this.embers = [];
    this.winner = null;
    this.roundWinner = null;
    this.paused = false;
    this.announce = '';
    this.announceSub = '';
    this.comboPopups = [];
    this.lastHitAt = 0;
    this.elapsed = 0;
    for (let i = 0; i < 46; i += 1) {
      this.embers.push({
        x: Math.random() * VIEW_WIDTH, y: Math.random() * 560,
        vy: -(12 + Math.random() * 30), sway: Math.random() * Math.PI * 2,
        size: 1 + Math.random() * 2.4, alpha: 0.25 + Math.random() * 0.5,
      });
    }
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.winner = null;
    this.startRound();
  }

  startRound() {
    this.p1.reset(380, true);
    this.p2.reset(1280 - 380 - FIGHTERS.sable.width, false);
    this.timer = ROUND_TIME_SECONDS;
    this.phase = MATCH_PHASES.INTRO;
    this.phaseTime = 0;
    this.hitstopFrames = 0;
    this.slowMoFrames = 0;
    this.shakeFrames = 0;
    this.sparks = [];
    this.comboPopups = [];
    this.roundWinner = null;
    this.announce = `ROUND ${this.round}`;
    this.announceSub = `${this.p1.def.name}  vs  ${this.p2.def.name}`;
  }

  /** Block check: holding away, or crouching against a low; overhead beats a crouch block. */
  isBlocked(attacker, defender, moveName) {
    if (!defender.isBlocking || !defender.onGround) return false;
    const m = MOVES[moveName];
    const crouching = defender.state === FIGHTER_STATES.CROUCH || defender.state === FIGHTER_STATES.BLOCK;
    if (m.height === 'high' && crouching) return false;
    if (m.height === 'low' && !crouching) return false;
    return true;
  }

  resolveHits() {
    for (const [attacker, defender] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      if (attacker.hasHitThisSwing) continue;
      const hitbox = attacker.activeHitbox();
      if (!hitbox) continue;
      const body = defender.bodyBox();
      if (!boxesOverlap(hitbox, body)) continue;
      attacker.hasHitThisSwing = true;
      const moveName = hitbox.move;
      const move = MOVES[moveName];
      const blocked = this.isBlocked(attacker, defender, moveName);
      const result = defender.takeHit(moveName, blocked);
      attacker.addMeter(move.meterGain);
      // Combo tracking on the attacker.
      if (!blocked) {
        attacker.combo = this.elapsed - this.lastHitAt < COMBO_WINDOW_SECONDS ? attacker.combo + 1 : 1;
        attacker.comboTimer = COMBO_WINDOW_SECONDS;
        this.lastHitAt = this.elapsed;
        if (attacker.combo >= 2) {
          this.comboPopups.push({
            text: `${attacker.combo} HITS!`, x: defender.centerX, y: defender.bodyBox().y - 30,
            life: 0.9, color: attacker.def.glow,
          });
        }
      }
      // Contact point for the spark, at the edge of the defender's body.
      const contactX = attacker.facingRight ? defender.bodyBox().x : defender.bodyBox().x + defender.bodyBox().width;
      const contactY = hitbox.y + hitbox.height / 2;
      const sparkColor = blocked ? '#9fd8ff' : (moveName === 'super' ? attacker.def.superColor : '#ffd23f');
      this.sparks.push(new Spark(contactX, contactY, sparkColor, blocked ? 10 : 18, blocked ? 220 : 420));
      this.hitstopFrames = Math.max(this.hitstopFrames, move.hitstop);
      if (moveName === 'heavy' || moveName === 'super') {
        this.shakeFrames = moveName === 'super' ? 14 : 7;
        this.shakePower = moveName === 'super' ? 12 : 6;
      }
      // Knockback shove.
      const dir = attacker.facingRight ? 1 : -1;
      defender.x += dir * move.knockback * 0.16;
      if (defender.health <= 0) this.endRound(attacker, defender);
    }
  }

  endRound(winner, loser) {
    if (this.phase === MATCH_PHASES.ROUND_END || this.phase === MATCH_PHASES.MATCH_END) return;
    this.roundWinner = winner;
    winner.roundsWon += 1;
    loser.state = FIGHTER_STATES.KO;
    this.slowMoFrames = 55;
    this.shakeFrames = 18;
    this.shakePower = 10;
    this.phase = MATCH_PHASES.ROUND_END;
    this.phaseTime = 0;
    this.announce = 'K.O.!';
    this.announceSub = winner.def.superName;
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      this.winner = winner;
      this.phase = MATCH_PHASES.MATCH_END;
      this.announce = `${winner.def.name} WINS!`;
      this.announceSub = `${winner.def.title} takes the Twin Forge`;
      winner.state = FIGHTER_STATES.WIN;
    }
  }

  timeOut() {
    if (this.phase !== MATCH_PHASES.FIGHT) return;
    if (this.p1.health === this.p2.health) {
      this.roundWinner = null;
      this.phase = MATCH_PHASES.ROUND_END;
      this.phaseTime = 0;
      this.announce = 'TIME UP — DRAW';
      this.announceSub = 'No winner this round';
      return;
    }
    const winner = this.p1.health > this.p2.health ? this.p1 : this.p2;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    loser.state = FIGHTER_STATES.KO;
    this.endRound(winner, loser);
    this.announce = 'TIME UP';
  }

  /** One fixed step: input, fighters, hits, clock, particles. */
  step(input1, input2) {
    this.elapsed += STEP;
    // Ambient embers always drift.
    for (const ember of this.embers) {
      ember.y += ember.vy * STEP;
      ember.sway += STEP * 2;
      ember.x += Math.sin(ember.sway) * 14 * STEP;
      if (ember.y < -6) {
        ember.y = 560 + Math.random() * 40;
        ember.x = Math.random() * VIEW_WIDTH;
      }
    }
    for (const spark of this.sparks) {
      for (const p of spark.particles) {
        p.life -= STEP;
        p.x += p.vx * STEP;
        p.y += p.vy * STEP;
        p.vy += 500 * STEP;
      }
      spark.particles = spark.particles.filter((p) => p.life > 0);
    }
    this.sparks = this.sparks.filter((s) => s.particles.length > 0);
    for (const popup of this.comboPopups) popup.life -= STEP;
    this.comboPopups = this.comboPopups.filter((p) => p.life > 0);
    if (this.shakeFrames > 0) this.shakeFrames -= 1;
    if (this.slowMoFrames > 0) this.slowMoFrames -= 1;

    if (this.phase === MATCH_PHASES.TITLE) return;
    this.phaseTime += STEP;

    if (this.phase === MATCH_PHASES.INTRO) {
      if (this.phaseTime < 0.9) {
        this.announce = `ROUND ${this.round}`;
        this.announceSub = `${this.p1.def.name}  vs  ${this.p2.def.name}`;
      } else if (this.phaseTime < 1.5) {
        this.announce = 'FIGHT!';
        this.announceSub = '';
      } else {
        this.phase = MATCH_PHASES.FIGHT;
        this.phaseTime = 0;
        this.announce = '';
      }
      return;
    }

    if (this.phase === MATCH_PHASES.ROUND_END) {
      if (this.phaseTime > 2.4) {
        if (this.roundWinner === null) {
          this.startRound();
        } else if (this.winner) {
          this.phase = MATCH_PHASES.MATCH_END;
          this.phaseTime = 0;
        } else {
          this.round += 1;
          this.startRound();
        }
      }
      return;
    }
    if (this.phase === MATCH_PHASES.MATCH_END) return;

    // FIGHT phase: hitstop freezes the fighters but not the clock.
    if (this.hitstopFrames > 0) {
      this.hitstopFrames -= 1;
      return;
    }
    const timeScale = this.slowMoFrames > 0 ? 0.35 : 1;
    const dt = STEP * timeScale;
    this.p1.step(input1, this.p2, dt);
    this.p2.step(input2, this.p1, dt);
    this.resolveHits();
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0;
      this.timeOut();
    }
  }
}
