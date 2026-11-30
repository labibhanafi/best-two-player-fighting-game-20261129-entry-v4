// Ember Clash III — one fighter. One job: the state machine (idle, walk,
// jump, crouch, attack, block, hit, knocked down, KO) and the attack hitbox
// it puts out, from the move table in config.js. Also keeps the fighter's
// match statistics (hits, damage, best combo) for the winner screen.
import {
  FIGHTERS, GRAVITY, GROUND_Y, MAX_HEALTH, MAX_METER, MOVES, VIEW_WIDTH,
} from './config.js';

export const FIGHTER_STATES = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', CROUCH: 'crouch',
  ATTACK: 'attack', BLOCK: 'block', HIT: 'hit', DOWN: 'down', KO: 'ko', WIN: 'win',
};

// Frames of hit-stun per move that lands, before the defender can act again.
const HIT_STUN_FRAMES = { jab: 10, heavy: 16, low: 20, overhead: 16, super: 26 };
const BLOCK_STUN_FRAMES = { jab: 5, heavy: 9, low: 10, overhead: 9, super: 14 };
const STAGE_MIN_X = 24;

export class Fighter {
  constructor(defId, x, facingRight) {
    this.def = FIGHTERS[defId];
    this.homeX = x;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facingRight = facingRight;
    this.state = FIGHTER_STATES.IDLE;
    this.stateFrames = 0;
    this.maxHealth = Math.round(MAX_HEALTH * (this.def.healthScale ?? 1));
    this.health = this.maxHealth;
    this.meter = 0;
    this.roundsWon = 0;
    this.currentMove = null;
    this.moveFrame = 0;
    this.hasHitThisSwing = false;
    this.hitStunLeft = 0;
    this.dashFrames = 0;
    this.dashDirection = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.attackAnim = 0;
    this.walkAnim = 0;
    this.flinchFrames = 0;
    this.isBlocking = false;
    this.stats = { hits: 0, blocked: 0, damageDealt: 0, bestCombo: 0, supersFired: 0 };
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get onGround() { return this.y >= GROUND_Y; }
  get centerX() { return this.x + this.width / 2; }
  get busy() {
    return this.state === FIGHTER_STATES.ATTACK || this.state === FIGHTER_STATES.HIT
      || this.state === FIGHTER_STATES.DOWN || this.state === FIGHTER_STATES.KO;
  }
  get healthFraction() { return this.health / this.maxHealth; }

  resetForRound(x, facingRight) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facingRight = facingRight;
    this.state = FIGHTER_STATES.IDLE;
    this.stateFrames = 0;
    this.health = this.maxHealth;
    this.meter = 0;
    this.currentMove = null;
    this.moveFrame = 0;
    this.hasHitThisSwing = false;
    this.hitStunLeft = 0;
    this.dashFrames = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.flinchFrames = 0;
    this.isBlocking = false;
  }

  resetStats() {
    this.stats = { hits: 0, blocked: 0, damageDealt: 0, bestCombo: 0, supersFired: 0 };
  }

  /** Start an attack if the fighter can act; returns the move or null. */
  tryAttack(moveName) {
    if (this.busy || !this.onGround) return null;
    const move = MOVES[moveName];
    if (!move) return null;
    if (move.costsMeter) {
      if (this.meter < move.costsMeter) return null;
      this.meter -= move.costsMeter;
      this.stats.supersFired += 1;
    }
    this.currentMove = moveName;
    this.moveFrame = 0;
    this.hasHitThisSwing = false;
    this.state = FIGHTER_STATES.ATTACK;
    this.stateFrames = 0;
    this.attackAnim = 0;
    return move;
  }

  totalMoveFrames(moveName) {
    const m = MOVES[moveName];
    return Math.round((m.startup + m.active + m.recovery) * this.def.recoveryScale);
  }

  movePhase(moveName) {
    const m = MOVES[moveName];
    const startup = Math.round(m.startup * this.def.recoveryScale);
    const active = Math.round(m.active * this.def.recoveryScale);
    if (this.moveFrame < startup) return 'startup';
    if (this.moveFrame < startup + active) return 'active';
    return 'recovery';
  }

  /** The active hitbox while the swing is in its active window, else null. */
  activeHitbox() {
    if (this.state !== FIGHTER_STATES.ATTACK || !this.currentMove) return null;
    if (this.movePhase(this.currentMove) !== 'active') return null;
    const m = MOVES[this.currentMove];
    const reach = m.reach * this.def.reachScale;
    const front = this.facingRight ? this.x + this.width : this.x - reach;
    const top = m.height === 'low' ? GROUND_Y - 46 : GROUND_Y - this.height - 6;
    return { x: front, y: top, width: reach, height: GROUND_Y - 4 - top, move: this.currentMove };
  }

  bodyBox() {
    const crouching = this.state === FIGHTER_STATES.CROUCH || this.state === FIGHTER_STATES.BLOCK;
    const h = crouching ? this.height * 0.68 : this.height;
    return { x: this.x, y: GROUND_Y - h, width: this.width, height: h };
  }

  /** Take a hit (or a blocked hit) and report what happened. */
  takeHit(moveName, blocked) {
    const m = MOVES[moveName];
    if (blocked) {
      const chip = Math.max(1, Math.round(m.damage * 0.12));
      this.health = Math.max(0, this.health - chip);
      this.state = FIGHTER_STATES.BLOCK;
      this.stateFrames = 0;
      this.hitStunLeft = BLOCK_STUN_FRAMES[moveName];
      this.addMeter(4);
      return { damage: chip, blocked: true, knockdown: false };
    }
    const damage = Math.max(1, Math.round(m.damage * this.def.damageScale));
    this.health = Math.max(0, this.health - damage);
    this.addMeter(5);
    this.flinchFrames = 6;
    this.state = this.health <= 0
      ? FIGHTER_STATES.KO
      : (m.knockdown ? FIGHTER_STATES.DOWN : FIGHTER_STATES.HIT);
    this.stateFrames = 0;
    this.hitStunLeft = HIT_STUN_FRAMES[moveName];
    this.currentMove = null;
    return { damage, blocked: false, knockdown: Boolean(m.knockdown) };
  }

  addMeter(amount) {
    this.meter = Math.min(MAX_METER, this.meter + amount);
  }

  noteCombo(count) {
    if (count > this.stats.bestCombo) this.stats.bestCombo = count;
  }

  startDash(direction) {
    if (this.busy || !this.onGround || this.dashFrames > 0) return;
    this.dashFrames = 12;
    this.dashDirection = direction;
  }

  /** One fixed step of the fighter's own physics and state. */
  step(input, opponent, dt) {
    this.stateFrames += 1;
    this.attackAnim += dt;
    if (this.flinchFrames > 0) this.flinchFrames -= 1;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    if (this.state === FIGHTER_STATES.KO || this.state === FIGHTER_STATES.WIN) {
      this.vx = 0;
      return;
    }

    if (this.state === FIGHTER_STATES.HIT || this.state === FIGHTER_STATES.BLOCK
      || this.state === FIGHTER_STATES.DOWN) {
      // Stunned or down: count down, slide to a stop, then stand again.
      this.hitStunLeft -= 1;
      if (this.hitStunLeft <= 0) {
        this.state = FIGHTER_STATES.IDLE;
        this.stateFrames = 0;
      }
      this.vx *= this.state === FIGHTER_STATES.DOWN ? 0.85 : 0.8;
    } else if (this.state === FIGHTER_STATES.ATTACK) {
      this.moveFrame += 1;
      if (this.moveFrame >= this.totalMoveFrames(this.currentMove)) {
        this.currentMove = null;
        this.state = FIGHTER_STATES.IDLE;
        this.stateFrames = 0;
      }
      this.vx = 0;
    } else {
      this.actOnInput(input, opponent, dt);
    }

    this.applyGravity(dt);
    this.integrateAndCollide(opponent, dt);
  }

  actOnInput(input, opponent, dt) {
    // Free to act: face the opponent, walk, jump, crouch, block, attack.
    this.facingRight = opponent.centerX >= this.centerX;
    const away = this.facingRight ? input.held.left : input.held.right;
    this.isBlocking = away || input.held.crouch;
    if (this.dashFrames > 0) {
      this.dashFrames -= 1;
      this.vx = this.dashDirection * this.def.walkSpeed * 2.6;
      this.state = FIGHTER_STATES.WALK;
    } else if (!this.onGround) {
      this.state = FIGHTER_STATES.JUMP;
      if (input.held.left) this.vx = -this.def.walkSpeed * 0.9;
      else if (input.held.right) this.vx = this.def.walkSpeed * 0.9;
      else this.vx *= 0.98;
    } else if (input.held.crouch) {
      this.state = FIGHTER_STATES.CROUCH;
      this.vx = 0;
    } else if (input.held.left || input.held.right) {
      this.state = FIGHTER_STATES.WALK;
      this.walkAnim += dt * 10;
      this.vx = input.held.left ? -this.def.walkSpeed : this.def.walkSpeed;
    } else {
      this.state = FIGHTER_STATES.IDLE;
      this.vx = 0;
    }

    if (!this.onGround) return;
    if (input.dashLeft) this.startDash(-1);
    if (input.dashRight) this.startDash(1);
    if (input.pressed.jump) {
      this.vy = -this.def.jumpSpeed;
      this.y -= 1;
      this.state = FIGHTER_STATES.JUMP;
      return;
    }
    if (input.pressed.jab) this.tryAttack('jab');
    else if (input.pressed.heavy) this.tryAttack('heavy');
    else if (input.pressed.low) this.tryAttack('low');
    else if (input.pressed.overhead) this.tryAttack('overhead');
    else if (input.pressed.super) this.tryAttack('super');
  }

  applyGravity(dt) {
    if (this.onGround && this.vy >= 0) return;
    this.vy += GRAVITY * dt;
    this.y += this.vy * dt;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      if (this.state === FIGHTER_STATES.JUMP) {
        this.state = FIGHTER_STATES.IDLE;
        this.stateFrames = 0;
      }
    }
  }

  integrateAndCollide(opponent, dt) {
    this.x += this.vx * dt;
    const maxX = VIEW_WIDTH - STAGE_MIN_X - this.width;
    if (this.x < STAGE_MIN_X) this.x = STAGE_MIN_X;
    if (this.x > maxX) this.x = maxX;
    // Bodies never overlap on the ground: shove apart, half each.
    const mine = this.bodyBox();
    const theirs = opponent.bodyBox();
    const overlap = mine.x < theirs.x + theirs.width && mine.x + mine.width > theirs.x
      && mine.y < theirs.y + theirs.height && mine.y + mine.height > theirs.y;
    if (overlap && this.onGround && opponent.onGround) {
      const push = (mine.width + theirs.width) / 2 - Math.abs(this.centerX - opponent.centerX) + 1;
      this.x += this.centerX < opponent.centerX ? -push / 2 : push / 2;
    }
  }
}
