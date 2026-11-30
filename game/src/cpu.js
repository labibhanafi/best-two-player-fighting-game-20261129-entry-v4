// Ember Clash IV — the CPU brain. One job: turn a difficulty level and the
// state of the fight into the same button shape a keyboard produces, so a
// lone player (or the attract-mode demo) gets a real match. The CPU reads
// the fight through a reaction delay, guards readable attacks, times parries
// on attacks it can read, throws up close, juggles a staggered foe, strings
// combos as its skill allows, and burns its super when the moment pays —
// RECRUIT fumbles, CHAMPION barely does.
import { CPU_LEVELS, MAX_METER, MOVES } from './config.js';
import { FIGHTER_STATES } from './fighter.js';
import { MATCH_PHASES } from './combat.js';
import { PlayerInput } from './input.js';

const ATTACK_BUTTONS = ['jab', 'heavy', 'low', 'overhead'];

export class CpuController {
  /** side: 0 drives match.p1, 1 drives match.p2. levelId from CPU_LEVELS. */
  constructor(side, levelId) {
    this.side = side;
    this.level = CPU_LEVELS[levelId] ?? CPU_LEVELS.fighter;
    this.input = new PlayerInput({}); // keyMap unused: buttons set directly
    this.plan = 'idle';
    this.planFrames = 0;
    this.comboLeft = 0;
    this.decisionCooldown = 0;
    this.seenFoeMove = null;
    this.seenFrames = 0;
  }

  me(match) { return this.side === 0 ? match.p1 : match.p2; }
  foe(match) { return this.side === 0 ? match.p2 : match.p1; }

  /** The input object for this step; call once per simulation step. */
  nextInput(match) {
    const input = this.input;
    input.setScripted({});
    if (match.phase !== MATCH_PHASES.FIGHT) return input;
    const me = this.me(match);
    const foe = this.foe(match);
    if (me.busy || me.state === FIGHTER_STATES.KO) return input;

    this.watchFoe(foe);
    if (this.decisionCooldown > 0) this.decisionCooldown -= 1;
    if (this.planFrames > 0) this.planFrames -= 1;
    if (this.planFrames <= 0 || this.decisionCooldown <= 0) this.decide(match, me, foe);
    this.execute(input, me, foe);
    return input;
  }

  /** Track the foe's current attack so the guard decision can react to it
   * only after the difficulty's reaction delay has passed. */
  watchFoe(foe) {
    const move = foe.state === FIGHTER_STATES.ATTACK ? foe.currentMove : null;
    if (move !== this.seenFoeMove) {
      this.seenFoeMove = move;
      this.seenFrames = 0;
    } else if (move) {
      this.seenFrames += 1;
    }
  }

  /** The centre distance at which one of my moves connects with this foe. */
  strikeRange(me, foe, moveName) {
    return MOVES[moveName].reach * me.def.reachScale + me.width / 2 + foe.width / 2;
  }

  decide(match, me, foe) {
    const level = this.level;
    const distance = Math.abs(foe.centerX - me.centerX);
    const myReach = this.strikeRange(me, foe, 'heavy');
    this.decisionCooldown = 6 + Math.floor(Math.random() * 8);

    // Defence first: a readable foe attack inside its range gets guarded,
    // crouch-guarded against lows, stood up against overheads.
    if (this.seenFoeMove && this.seenFrames >= level.reactionFrames
      && distance < MOVES[this.seenFoeMove].reach * foe.def.reachScale + foe.width + 30) {
      if (Math.random() < level.blockChance) {
        this.plan = MOVES[this.seenFoeMove].height === 'low' ? 'blockLow' : 'block';
        this.planFrames = 16;
        return;
      }
    }

    // Parry: a foe swing still winding up is a parry opening — catch it
    // and the foe staggers. Lows and throws beat the parry, so only
    // mid/high swings are worth the read.
    if (foe.state === FIGHTER_STATES.ATTACK && foe.movePhase(foe.currentMove) === 'startup'
      && MOVES[foe.currentMove].height !== 'low'
      && distance < MOVES[foe.currentMove].reach * foe.def.reachScale + foe.width + 40
      && Math.random() < level.parrySkill) {
      this.plan = 'parry';
      this.planFrames = 10;
      return;
    }

    // Throw: up close, a grab beats a guard and a parry both — but never
    // into a swing already out, or the grabber eats the hit.
    if (distance <= this.strikeRange(me, foe, 'throw') + 8
      && foe.state !== FIGHTER_STATES.ATTACK
      && Math.random() < level.throwSkill) {
      this.plan = 'throw';
      this.planFrames = 4;
      return;
    }

    // A full meter at mid range is a super waiting to happen.
    if (me.meter >= MAX_METER && distance < this.strikeRange(me, foe, 'super')
      && Math.random() < level.superChance) {
      this.plan = 'super';
      this.planFrames = 4;
      return;
    }

    // Punish a stagger: the foe hangs open after a parry — open with a
    // heavy, then keep the juggle going while they are still airborne.
    if (foe.state === FIGHTER_STATES.STAGGER && distance < myReach + 30) {
      this.plan = 'punish';
      this.comboLeft = Math.random() < level.juggleSkill ? 2 : 0;
      this.planFrames = 6;
      return;
    }

    // Juggle: the foe is still in the air from a launch — keep hitting
    // instead of letting them land and recover.
    if (foe.juggleLeft > 0 && distance <= this.strikeRange(me, foe, 'jab') + 10
      && Math.random() < level.juggleSkill) {
      this.plan = 'juggle';
      this.planFrames = 5;
      return;
    }

    // Punish a whiff: the foe is recovering from a swing that missed.
    if (foe.state === FIGHTER_STATES.ATTACK && foe.movePhase(foe.currentMove) === 'recovery'
      && distance < myReach + 26 && Math.random() < level.aggression + 0.2) {
      this.plan = 'punish';
      this.planFrames = 6;
      return;
    }

    if (this.comboLeft > 0 && distance <= myReach) {
      this.plan = 'combo';
      this.planFrames = 5;
      return;
    }

    const roll = Math.random();
    // Out-ranged fighters must close the gap, not swing at air: dash in
    // more against a longer weapon, and never strike from outside reach.
    const outRanged = foe.def.reachScale > me.def.reachScale + 0.05;
    if (distance > myReach + 90) {
      if (roll < level.jumpChance) this.plan = 'jumpIn';
      else if (roll < level.aggression * (outRanged ? 0.65 : 0.4)) this.plan = 'dashIn';
      else this.plan = 'approach';
      this.planFrames = 14;
    } else if (distance > myReach) {
      if (roll < level.aggression + 0.15) this.plan = 'approach';
      else if (roll < level.aggression + 0.3) this.plan = 'dashIn';
      else this.plan = 'wait';
      this.planFrames = 10;
    } else {
      // In range: attack strings, a rare step back, the odd mistake.
      if (roll < level.mistakeRate) this.plan = 'whiff';
      else if (roll < 0.78) {
        this.plan = 'strike';
        this.comboLeft = Math.random() < level.comboSkill ? (Math.random() < 0.4 ? 2 : 1) : 0;
      } else if (roll < 0.86 && foe.state === FIGHTER_STATES.ATTACK) this.plan = 'retreat';
      else this.plan = 'wait';
      this.planFrames = 8;
    }
  }

  execute(input, me, foe) {
    const toward = foe.centerX >= me.centerX ? 'right' : 'left';
    const away = toward === 'right' ? 'left' : 'right';
    const held = {};
    const tap = (button) => { held[button] = true; };
    switch (this.plan) {
      case 'approach':
        tap(toward);
        break;
      case 'dashIn':
        tap(toward);
        if (this.planFrames === 13) {
          if (toward === 'left') input.dashLeft = true;
          else input.dashRight = true;
        }
        break;
      case 'jumpIn':
        tap(toward);
        tap('jump');
        break;
      case 'retreat':
        tap(away);
        break;
      case 'block':
        tap(away);
        break;
      case 'blockLow':
        tap('crouch');
        break;
      case 'strike':
      case 'combo': {
        // Only swing what can reach: filter the move list by the live
        // distance, then weight the jab up close (it starts fastest, so
        // it wins the exchange against a quicker foe's startup).
        const distance = Math.abs(foe.centerX - me.centerX);
        const reachable = ATTACK_BUTTONS.filter((name) => distance <= this.strikeRange(me, foe, name) + 4);
        const pool = reachable.length > 0 ? reachable : ['heavy'];
        let pick = pool[Math.floor(Math.random() * pool.length)];
        if (distance <= this.strikeRange(me, foe, 'jab') && Math.random() < 0.45) pick = 'jab';
        tap(pick);
        if (this.plan === 'combo' && this.comboLeft > 0) this.comboLeft -= 1;
        this.plan = 'wait';
        break;
      }
      case 'punish':
        tap('heavy');
        this.plan = 'wait';
        break;
      case 'parry':
        tap('parry');
        this.plan = 'wait';
        break;
      case 'throw':
        tap('throw');
        this.plan = 'wait';
        break;
      case 'juggle': {
        // Alternate jab and heavy while the foe hangs in the air.
        tap(me.juggleCount % 2 === 0 ? 'jab' : 'heavy');
        this.plan = 'wait';
        break;
      }
      case 'whiff':
        tap('jab'); // a jab at the air: the mistake the level promised
        this.plan = 'wait';
        break;
      case 'super':
        tap('super');
        this.plan = 'wait';
        break;
      default:
        break; // 'wait' / 'idle': hold position, guard stays honest
    }
    input.setScripted(held);
    if (this.plan === 'dashIn' && this.planFrames === 13) {
      // setScripted clears the dash flags; re-raise after it.
      if (toward === 'left') input.dashLeft = true;
      else input.dashRight = true;
    }
  }

  endFrame() {
    this.input.endFrame();
  }
}

/** The demo director: two CPU controllers at a lively level, so the title
 * screen's attract mode plays a real, watchable match on its own. */
export function makeDemoControllers() {
  return [new CpuController(0, 'fighter'), new CpuController(1, 'champion')];
}
