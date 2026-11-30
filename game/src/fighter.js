// Ember Clash II — one fighter. One job: the state machine (idle, walk,
// jump, crouch, attack, block, hit, knocked down, KO) and the attack hitbox
// it puts out, from the move table in config.js.
import {
  FIGHTERS, GRAVITY, GROUND_Y, MAX_HEALTH, MAX_METER, MOVES, STEP, WALK_SPEED,
} from './config.js';

export const FIGHTER_STATES = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', CROUCH: 'crouch',
  ATTACK: 'attack', BLOCK: 'block', HIT: 'hit', DOWN: 'down', KO: 'ko', WIN: 'win',
};

// Frames of hit-stun per move that lands, before the defender can act again.
const HIT_STUN_FRAMES = { jab: 10, heavy: 16, low: 20, overhead: 16, super: 26 };
const BLOCK_STUN_FRAMES = { jab: 5, heavy: 9, low: 10, overhead: 9, super: 14 };

export class Fighter {
  constructor(defId, x, facingRight) {
    this.def = FIGHTERS[defId];
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facingRight = facingRight;
    this.state = FIGHTER_STATES.IDLE;
    this.stateFrames = 0;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.roundsWon = 0;
    this.currentMove = null;
    this.moveFrame = 0;
    this.hasHitThisSwing = false;
    this.dashFrames = 0;
    this.dashDirection = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.attackAnim = 0;
    this.walkAnim = 0;
    this.isBlocking = false;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get onGround() { return this.y >= GROUND_Y; }
  get busy() {
    return this.state === FIGHTER_STATES.ATTACK || this.state === FIGHTER_STATES.HIT
      || this.state === FIGHTER_STATES.DOWN || this.state === FIGHTER_STATES.KO;
  }

  get centerX() { return this.x + this.width / 2; }
  get feetY() { return this.y; }

  reset(x, facingRight) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facingRight = facingRight;
    this.state = FIGHTER_STATES.IDLE;
    this.stateFrames = 0;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.currentMove = null;
    this.moveFrame = 0;
    this.hasHitThisSwing = false;
    this.dashFrames = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.isBlocking = false;
  }

  /** Start an attack if the fighter can act; returns the move or null. */
  tryAttack(moveName) {
    if (this.busy || !this.onGround) return null;
    const base = MOVES[moveName];
    if (!base) return null;
    if (moveName === 'super' && this.meter < MAX_METER) return null;
    if (moveName === 'super') this.meter = 0;
    this.currentMove = moveName;
    this.moveFrame = 0;
    this.hasHitThisSwing = false;
    this.state = FIGHTER_STATES.ATTACK;
    this.stateFrames = 0;
    this.attackAnim = 0;
    return base;
  }

  totalMoveFrames(moveName) {
    const m = MOVES[moveName];
    const total = m.startup + m.active + m.recovery;
    return Math.round(total * this.def.recoveryScale);
  }

  /** The active hitbox while the swing is in its active window, else null. */
  activeHitbox() {
    if (this.state !== FIGHTER_STATES.ATTACK || !this.currentMove) return null;
    const m = MOVES[this.currentMove];
    const startup = Math.round(m.startup * this.def.recoveryScale);
    const active = Math.round(m.active * this.def.recoveryScale);
    if (this.moveFrame < startup || this.moveFrame >= startup + active) return null;
    const reach = m.reach * this.def.reachScale;
    const front = this.facingRight ? this.x + this.width : this.x - reach;
    const top = m.height === 'low' ? GROUND_Y - 46 : GROUND_Y - this.height - 6;
    const bottom = GROUND_Y - 4;
    return { x: front, y: top, width: reach, height: bottom - top, move: this.currentMove };
  }

  bodyBox() {
    const crouching = this.state === FIGHTER_STATES.CROUCH || this.state === FIGHTER_STATES.BLOCK;
    const h = crouching ? this.height * 0.68 : this.height;
    return { x: this.x, y: GROUND_Y - h, width: this.width, height: h };
  }

  takeHit(moveName, blocked) {
    const m = MOVES[moveName];
    const scale = this.def.damageScale;
    if (blocked) {
      const chip = Math.max(1, Math.round(m.damage * 0.12 * scale));
      this.health = Math.max(0, this.health - chip);
      this.state = FIGHTER_STATES.BLOCK;
      this.stateFrames = 0;
      this.hitStunLeft = BLOCK_STUN_FRAMES[moveName];
      this.meter = Math.min(MAX_METER, this.meter + 4);
      return { damage: chip, blocked: true, knockdown: false };
    }
    const damage = Math.round(m.damage * scale);
    this.health = Math.max(0, this.health - damage);
    this.meter = Math.min(MAX_METER, this.meter + 5);
    this.state = this.health <= 0 ? FIGHTER_STATES.KO : (m.knockdown ? FIGHTER_STATES.DOWN : FIGHTER_STATES.HIT);
    this.stateFrames = 0;
    this.hitStunLeft = HIT_STUN_FRAMES[moveName];
    this.currentMove = null;
    return { damage, blocked: false, knockdown: Boolean(m.knockdown) };
  }

  addMeter(amount) {
    this.meter = Math.min(MAX_METER, this.meter + amount);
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
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    if (this.state === FIGHTER_STATES.KO || this.state === FIGHTER_STATES.WIN) {
      this.vx = 0;
      return;
    }

    // Hit-stun and knockdown count down, then the fighter stands again.
    if (this.state === FIGHTER_STATES.HIT || this.state === FIGHTER_STATES.BLOCK) {
      this.hitStunLeft -= 1;
      if (this.hitStunLeft <= 0) {
        this.state = FIGHTER_STATES.IDLE;
        this.stateFrames = 0;
      }
      this.vx *= 0.8;
    } else if (this.state === FIGHTER_STATES.DOWN) {
      this.hitStunLeft -= 1;
      if (this.hitStunLeft <= 0) {
        this.state = FIGHTER_STATES.IDLE;
        this.stateFrames = 0;
      }
      this.vx *= 0.85;
    } else if (this.state === FIGHTER_STATES.ATTACK) {
      this.moveFrame += 1;
      if (this.moveFrame >= this.totalMoveFrames(this.currentMove)) {
        this.currentMove = null;
        this.state = FIGHTER_STATES.IDLE;
        this.stateFrames = 0;
      }
      this.vx = 0;
    } else {
      // Free to act: face the opponent, walk, jump, crouch, block, attack.
      this.facingRight = opponent.centerX >= this.centerX;
      const away = this.facingRight ? input.held.left : input.held.right;
      const toward = this.facingRight ? input.held.right : input.held.left;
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

      if (this.onGround) {
        if (input.dashLeft) this.startDash(-1);
        if (input.dashRight) this.startDash(1);
        if (input.pressed.jump) {
          this.vy = -this.def.jumpSpeed;
          this.y -= 1;
          this.state = FIGHTER_STATES.JUMP;
        }
        // Attacks: one button each, plus super on a full meter.
        if (input.pressed.jab) this.tryAttack('jab');
        else if (input.pressed.heavy) this.tryAttack('heavy');
        else if (input.pressed.low) this.tryAttack('low');
        else if (input.pressed.overhead) this.tryAttack('overhead');
        else if (input.pressed.super) this.tryAttack('super');
      }
    }

    // Gravity and floor.
    if (!this.onGround || this.vy < 0) {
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

    // Move, then stay on the stage and out of the opponent's body.
    this.x += this.vx * dt;
    const minX = 24;
    const maxX = 1280 - 24 - this.width;
    if (this.x < minX) this.x = minX;
    if (this.x > maxX) this.x = maxX;
    const myBox = this.bodyBox();
    const opBox = opponent.bodyBox();
    const overlap = myBox.x < opBox.x + opBox.width && myBox.x + myBox.width > opBox.x
      && myBox.y < opBox.y + opBox.height && myBox.y + myBox.height > opBox.y;
    if (overlap && this.onGround && opponent.onGround) {
      const push = (myBox.width + opBox.width) / 2 - Math.abs(this.centerX - opponent.centerX) + 1;
      if (this.centerX < opponent.centerX) this.x -= push / 2;
      else this.x += push / 2;
    }
  }
}
