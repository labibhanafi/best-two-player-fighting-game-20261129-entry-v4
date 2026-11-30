// Ember Clash III — the match. One job: resolve hits between the two
// fighters, run the round clock and the best-of-3, hitstop, slow-mo KO,
// the particle field (sparks, dust, super auras), the announcer callouts
// and the per-fighter statistics the winner screen shows.
import {
  CALLOUTS, COMBO_WINDOW_SECONDS, FIGHTERS, MOVES, ROUND_TIME_SECONDS,
  ROUNDS_TO_WIN, STAGES, STEP, VIEW_WIDTH,
} from './config.js';
import { FIGHTER_STATES, Fighter } from './fighter.js';

export const MATCH_PHASES = {
  INTRO: 'intro', FIGHT: 'fight', ROUND_END: 'round_end', MATCH_END: 'match_end',
};

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export class Match {
  constructor(options = {}) {
    this.p1Id = options.p1Id ?? 'kora';
    this.p2Id = options.p2Id ?? 'sable';
    this.stage = STAGES[options.stageId ?? 'forge'];
    this.mode = options.mode ?? 'versus'; // 'versus' | 'cpu' | 'demo'
    this.levelId = options.levelId ?? 'fighter'; // CPU difficulty, for the HUD chip
    this.p1 = new Fighter(this.p1Id, 380, true);
    this.p2 = new Fighter(this.p2Id, VIEW_WIDTH - 380 - FIGHTERS[this.p2Id].width, false);
    this.phase = MATCH_PHASES.INTRO;
    this.phaseTime = 0;
    this.round = 1;
    this.timer = ROUND_TIME_SECONDS;
    this.hitstopFrames = 0;
    this.slowMoFrames = 0;
    this.shakeFrames = 0;
    this.shakePower = 0;
    this.particles = [];
    this.ambient = [];
    this.popups = [];
    this.callout = null;
    this.winner = null;
    this.roundWinner = null;
    this.paused = false;
    this.announce = '';
    this.announceSub = '';
    this.elapsed = 0;
    this.lastHitAt = -10;
    this.roundFirstHitDone = false;
    this.dangerCalled = { p1: false, p2: false };
    this.comebackCalled = false;
    this.supersSeen = [0, 0];
    this.seedAmbient();
  }

  seedAmbient() {
    this.ambient = [];
    if (this.stage.ambient === 'rain') {
      for (let i = 0; i < 78; i += 1) {
        this.ambient.push({
          kind: 'rain',
          x: Math.random() * (VIEW_WIDTH + 200) - 100,
          y: Math.random() * 620,
          speed: 620 + Math.random() * 260,
          len: 14 + Math.random() * 16,
        });
      }
    } else if (this.stage.ambient === 'clouds') {
      for (let i = 0; i < 26; i += 1) {
        this.ambient.push({
          kind: 'cloud',
          x: Math.random() * VIEW_WIDTH, y: 40 + Math.random() * 420,
          speed: 8 + Math.random() * 18, size: 30 + Math.random() * 70,
          alpha: 0.10 + Math.random() * 0.14,
        });
      }
    } else {
      for (let i = 0; i < 46; i += 1) {
        this.ambient.push({
          kind: 'ember',
          x: Math.random() * VIEW_WIDTH, y: Math.random() * 560,
          vy: -(12 + Math.random() * 30), sway: Math.random() * Math.PI * 2,
          size: 1 + Math.random() * 2.4, alpha: 0.25 + Math.random() * 0.5,
        });
      }
    }
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.p1.resetStats();
    this.p2.resetStats();
    this.round = 1;
    this.winner = null;
    this.supersSeen = [0, 0];
    this.startRound();
  }

  startRound() {
    this.p1.resetForRound(380, true);
    this.p2.resetForRound(VIEW_WIDTH - 380 - this.p2.width, false);
    this.timer = ROUND_TIME_SECONDS;
    this.phase = MATCH_PHASES.INTRO;
    this.phaseTime = 0;
    this.hitstopFrames = 0;
    this.slowMoFrames = 0;
    this.shakeFrames = 0;
    this.particles = [];
    this.popups = [];
    this.callout = null;
    this.roundWinner = null;
    this.roundFirstHitDone = false;
    this.dangerCalled = { p1: false, p2: false };
    this.comebackCalled = false;
    this.announce = this.round >= 3 ? 'FINAL ROUND' : `ROUND ${this.round}`;
    this.announceSub = `${this.p1.def.name}  vs  ${this.p2.def.name}`;
    if (this.round >= 3) this.showCallout(CALLOUTS.finalRound, 1.4);
  }

  showCallout(callout, seconds = 1.1) {
    this.callout = { title: callout.title, sub: callout.sub, life: seconds, maxLife: seconds };
  }

  /** A burst of loose particles: sparks on a hit, dust on a dash or landing,
   * a coloured aura while a super burns. Rendered by kind. */
  burst(x, y, color, count, speed, kind = 'spark') {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      const p = {
        kind, x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - (kind === 'dust' ? 20 : 60),
        life: 0.25 + Math.random() * 0.3,
        maxLife: 0.55,
        size: 2 + Math.random() * 4,
        color,
      };
      // Pre-scatter: the burst is already open when the frame is drawn, so
      // a frozen screenshot shows a burst, not a single dot.
      const age = Math.random() * 0.16;
      p.x += p.vx * age;
      p.y += p.vy * age;
      p.vy += 500 * age;
      p.life -= age;
      this.particles.push(p);
    }
  }

  /** Block check: holding away, or crouching against a low; overhead beats a crouch block. Throws are unblockable. */
  isBlocked(defender, moveName) {
    if (!defender.isBlocking || !defender.onGround) return false;
    const m = MOVES[moveName];
    if (m.unblockable) return false;
    const crouching = defender.state === FIGHTER_STATES.CROUCH || defender.state === FIGHTER_STATES.BLOCK;
    if (m.height === 'high' && crouching) return false;
    if (m.height === 'low' && !crouching) return false;
    return true;
  }

  /** A timed parry lands: the defender caught the swing, the attacker
   * staggers open for a punish and a juggle. No damage — the read is the
   * reward, plus a fat meter gain for the defender. */
  resolveParry(defender, attacker) {
    defender.stats.parries += 1;
    defender.addMeter(15);
    attacker.enterStagger();
    attacker.juggleCount = 0;
    defender.juggleCount = 0;
    this.showCallout(CALLOUTS.parry, 1.0);
    this.popups.push({
      text: 'PARRIED!', x: defender.centerX, y: defender.bodyBox().y - 30,
      life: 0.9, maxLife: 0.9, color: '#9fd8ff', size: 30,
    });
    const body = attacker.bodyBox();
    this.burst(defender.centerX, body.y + 40, '#9fd8ff', 22, 380);
    this.burst(defender.centerX, body.y + 40, '#ffffff', 10, 260);
    this.hitstopFrames = Math.max(this.hitstopFrames, 10);
    this.shakeFrames = 6;
    this.shakePower = 4;
  }

  resolveHits() {
    for (const [attacker, defender] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      if (attacker.hasHitThisSwing) continue;
      const hitbox = attacker.activeHitbox();
      if (!hitbox) continue;
      if (!boxesOverlap(hitbox, defender.bodyBox())) continue;
      const moveName = hitbox.move;
      const move = MOVES[moveName];
      // A throw loses to a swing already out: the grabber eats the hit.
      if (moveName === 'throw' && defender.state === FIGHTER_STATES.ATTACK) continue;
      attacker.hasHitThisSwing = true;
      // A timed parry catches a mid/high swing: the attacker staggers.
      // Lows and throws beat the parry, so it stays a read, not a wall.
      if (defender.state === FIGHTER_STATES.PARRY && defender.parryFrames > 0
        && move.height !== 'low' && !move.unblockable) {
        this.resolveParry(defender, attacker);
        continue;
      }
      const blocked = this.isBlocked(defender, moveName);
      const result = defender.takeHit(moveName, blocked, { throwScale: attacker.def.throwScale ?? 1 });
      attacker.addMeter(move.meterGain);
      if (moveName === 'throw' && !result.blocked) attacker.stats.throws += 1;
      this.registerHit(attacker, defender, moveName, result);
      // Contact point for the burst, at the edge of the defender's body.
      const body = defender.bodyBox();
      const contactX = attacker.facingRight ? body.x : body.x + body.width;
      const contactY = hitbox.y + hitbox.height / 2;
      const color = blocked ? '#9fd8ff' : (moveName === 'super' ? attacker.def.superColor : '#ffd23f');
      this.burst(contactX, contactY, color, blocked ? 10 : 18, blocked ? 220 : 420);
      this.hitstopFrames = Math.max(this.hitstopFrames, move.hitstop);
      if (moveName === 'heavy' || moveName === 'super') {
        this.shakeFrames = moveName === 'super' ? 14 : 7;
        this.shakePower = moveName === 'super' ? 12 : 6;
      }
      const dir = attacker.facingRight ? 1 : -1;
      defender.x += dir * move.knockback * 0.16;
      if (defender.health <= 0) this.endRound(attacker, defender);
    }
  }

  /** Book-keeping for one landed (or blocked) hit: stats, combo, popups,
   * and the announcer's first-strike / danger / comeback callouts. */
  registerHit(attacker, defender, moveName, result) {
    if (result.blocked) {
      defender.stats.blocked += 1;
      return;
    }
    attacker.stats.hits += 1;
    attacker.stats.damageDealt += result.damage;
    if (this.elapsed - this.lastHitAt < COMBO_WINDOW_SECONDS) attacker.combo += 1;
    else attacker.combo = 1;
    attacker.comboTimer = COMBO_WINDOW_SECONDS;
    this.lastHitAt = this.elapsed;
    attacker.noteCombo(attacker.combo);
    if (result.juggle) {
      attacker.juggleCount += 1;
      attacker.noteJuggle(attacker.juggleCount);
      this.popups.push({
        text: `JUGGLE x${attacker.juggleCount}!`, x: defender.centerX, y: defender.bodyBox().y - 30,
        life: 0.9, maxLife: 0.9, color: '#ffd23f', size: 30,
      });
      if (attacker.juggleCount === 1) this.showCallout(CALLOUTS.juggle, 1.0);
    } else {
      attacker.juggleCount = 0;
    }
    if (moveName === 'throw') {
      this.showCallout(CALLOUTS.throw, 0.9);
      this.popups.push({
        text: 'THROWN!', x: defender.centerX, y: defender.bodyBox().y - 30,
        life: 0.9, maxLife: 0.9, color: attacker.def.glow, size: 28,
      });
    }
    if (attacker.combo >= 2) {
      this.popups.push({
        text: `${attacker.combo} HITS!`, x: defender.centerX, y: defender.bodyBox().y - 30,
        life: 0.9, maxLife: 0.9, color: attacker.def.glow, size: 30,
      });
    }
    if (result.damage >= 9) {
      this.popups.push({
        text: `-${result.damage}`, x: defender.centerX, y: defender.bodyBox().y - 64,
        life: 0.7, maxLife: 0.7, color: '#ffffff', size: 22,
      });
    }
    if (!this.roundFirstHitDone) {
      this.roundFirstHitDone = true;
      this.showCallout(CALLOUTS.firstStrike, 0.9);
    }
    const key = defender === this.p1 ? 'p1' : 'p2';
    if (!this.dangerCalled[key] && defender.healthFraction <= 0.25 && defender.health > 0) {
      this.dangerCalled[key] = true;
      this.showCallout(CALLOUTS.danger, 1.0);
    }
    const attackerWasDown = attacker === this.p1 ? this.dangerCalled.p1 : this.dangerCalled.p2;
    if (!this.comebackCalled && attackerWasDown && attacker.health > defender.health) {
      this.comebackCalled = true;
      this.showCallout(CALLOUTS.comeback, 1.2);
    }
  }

  watchSuperCallouts() {
    const fighters = [this.p1, this.p2];
    for (let i = 0; i < 2; i += 1) {
      if (fighters[i].stats.supersFired > this.supersSeen[i]) {
        this.supersSeen[i] = fighters[i].stats.supersFired;
        const f = fighters[i];
        this.showCallout({ title: `${f.def.superName}!`, sub: `${f.def.name} burns the full meter` }, 1.0);
        this.burst(f.centerX, 480, f.def.superColor, 30, 380, 'aura');
      }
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
      this.announceSub = `${winner.def.title} takes the stage`;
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

  stepAmbient() {
    for (const p of this.ambient) {
      if (p.kind === 'rain') {
        p.y += p.speed * STEP;
        p.x -= p.speed * 0.18 * STEP;
        if (p.y > 640) {
          p.y = -20;
          p.x = Math.random() * (VIEW_WIDTH + 200) - 100;
        }
      } else if (p.kind === 'cloud') {
        p.x += p.speed * STEP;
        if (p.x > VIEW_WIDTH + 140) {
          p.x = -140;
          p.y = 40 + Math.random() * 420;
        }
      } else {
        p.y += p.vy * STEP;
        p.sway += STEP * 2;
        p.x += Math.sin(p.sway) * 14 * STEP;
        if (p.y < -6) {
          p.y = 560 + Math.random() * 40;
          p.x = Math.random() * VIEW_WIDTH;
        }
      }
    }
  }

  stepParticles() {
    for (const p of this.particles) {
      p.life -= STEP;
      p.x += p.vx * STEP;
      p.y += p.vy * STEP;
      p.vy += (p.kind === 'dust' ? 60 : 500) * STEP;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const popup of this.popups) {
      popup.life -= STEP;
      popup.y -= 26 * STEP;
    }
    this.popups = this.popups.filter((p) => p.life > 0);
    if (this.callout) {
      this.callout.life -= STEP;
      if (this.callout.life <= 0) this.callout = null;
    }
    if (this.shakeFrames > 0) this.shakeFrames -= 1;
    if (this.slowMoFrames > 0) this.slowMoFrames -= 1;
  }

  /** One fixed step: fighters, hits, clock, particles, phases. */
  step(input1, input2) {
    this.elapsed += STEP;
    this.stepAmbient();
    this.stepParticles();

    this.phaseTime += STEP;
    if (this.phase === MATCH_PHASES.INTRO) {
      if (this.phaseTime < 0.9) {
        this.announce = this.round >= 3 ? 'FINAL ROUND' : `ROUND ${this.round}`;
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
        if (this.roundWinner === null || this.winner) {
          if (this.winner) {
            this.phase = MATCH_PHASES.MATCH_END;
            this.phaseTime = 0;
          } else {
            this.startRound();
          }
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
    const dt = STEP * (this.slowMoFrames > 0 ? 0.35 : 1);
    const before = [this.p1.dashFrames, this.p2.dashFrames];
    this.p1.step(input1, this.p2, dt);
    this.p2.step(input2, this.p1, dt);
    // A dash that just started kicks up dust at the fighter's feet.
    const fighters = [this.p1, this.p2];
    for (let i = 0; i < 2; i += 1) {
      if (before[i] === 0 && fighters[i].dashFrames > 0) {
        this.burst(fighters[i].centerX, 616, '#cbb59a', 7, 130, 'dust');
      }
    }
    this.watchSuperCallouts();
    this.resolveHits();
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0;
      this.timeOut();
    }
  }
}
