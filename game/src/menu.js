// Ember Clash III — the front of the game. One job: the title menu (2P
// versus, versus CPU, demo), the select screen (four fighters, two stages,
// three CPU difficulties) and the attract-mode timer that starts a demo
// match when the title sits idle. Pure state — the renderer draws it and
// main.js acts on the choices.
import {
  ATTRACT_IDLE_SECONDS, CPU_LEVEL_IDS, FIGHTER_IDS, STAGE_IDS,
} from './config.js';

export const MENU_MODES = [
  { id: 'versus', label: '2P VERSUS', sub: 'two keyboards, one screen' },
  { id: 'cpu', label: 'VS CPU', sub: 'a lone player against the machine' },
  { id: 'demo', label: 'DEMO', sub: 'watch the machine fight itself' },
];

export class Menu {
  constructor() {
    this.screen = 'title'; // 'title' | 'select' | 'fight'
    this.modeIndex = 0;
    this.p1Pick = 0; // index into FIGHTER_IDS
    this.p2Pick = 1;
    this.p1Locked = false;
    this.p2Locked = false;
    this.stagePick = 0; // index into STAGE_IDS
    this.levelPick = 1; // index into CPU_LEVEL_IDS (default FIGHTER)
    this.idleSeconds = 0;
    this.demoRequested = false;
  }

  get mode() { return MENU_MODES[this.modeIndex].id; }

  /** The finished selection, once both sides are locked (or demo chosen). */
  selection() {
    return {
      mode: this.mode,
      p1Id: FIGHTER_IDS[this.p1Pick],
      p2Id: FIGHTER_IDS[this.p2Pick],
      stageId: STAGE_IDS[this.stagePick],
      levelId: CPU_LEVEL_IDS[this.levelPick],
    };
  }

  /** Feed one key code; returns 'start' when a match should begin. */
  key(code) {
    this.idleSeconds = 0;
    if (this.screen === 'title') return this.titleKey(code);
    if (this.screen === 'select') return this.selectKey(code);
    return null;
  }

  titleKey(code) {
    if (code === 'ArrowUp' || code === 'KeyW') {
      this.modeIndex = (this.modeIndex + MENU_MODES.length - 1) % MENU_MODES.length;
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      this.modeIndex = (this.modeIndex + 1) % MENU_MODES.length;
    } else if (code === 'Enter') {
      if (this.mode === 'demo') {
        this.demoRequested = true;
        return 'start';
      }
      this.screen = 'select';
      this.p1Locked = false;
      // In CPU mode the machine's fighter is pre-locked as a random rival;
      // the player can still change it with the P2 keys before locking P1.
      this.p2Locked = false;
    }
    return null;
  }

  selectKey(code) {
    if (!this.p1Locked) {
      if (code === 'KeyA') this.p1Pick = (this.p1Pick + FIGHTER_IDS.length - 1) % FIGHTER_IDS.length;
      else if (code === 'KeyD') this.p1Pick = (this.p1Pick + 1) % FIGHTER_IDS.length;
      else if (code === 'KeyF' || code === 'Enter') this.p1Locked = true;
    }
    if (!this.p2Locked) {
      if (code === 'ArrowLeft') this.p2Pick = (this.p2Pick + FIGHTER_IDS.length - 1) % FIGHTER_IDS.length;
      else if (code === 'ArrowRight') this.p2Pick = (this.p2Pick + 1) % FIGHTER_IDS.length;
      else if (code === 'KeyK') this.p2Locked = true;
    }
    if (code === 'KeyT') this.stagePick = (this.stagePick + 1) % STAGE_IDS.length;
    if (code === 'KeyY' && this.mode === 'cpu') {
      this.levelPick = (this.levelPick + 1) % CPU_LEVEL_IDS.length;
    }
    if (code === 'Escape') {
      this.screen = 'title';
      return null;
    }
    if (this.p1Locked && this.p2Locked) {
      this.screen = 'fight';
      return 'start';
    }
    // In CPU mode, locking your own fighter is enough: the machine keeps
    // the rival it is showing.
    if (this.mode === 'cpu' && this.p1Locked) {
      this.p2Locked = true;
      this.screen = 'fight';
      return 'start';
    }
    return null;
  }

  /** Advance the attract timer; true when the demo should start. */
  tickIdle(dt) {
    if (this.screen !== 'title') return false;
    this.idleSeconds += dt;
    return this.idleSeconds >= ATTRACT_IDLE_SECONDS;
  }

  backToTitle() {
    this.screen = 'title';
    this.idleSeconds = 0;
    this.demoRequested = false;
  }
}
