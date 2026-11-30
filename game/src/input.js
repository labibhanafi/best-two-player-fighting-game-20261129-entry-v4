// Ember Clash III — keyboard input. One job: turn raw key events into the
// per-player button state the fighter state machine reads, including
// edge-triggered presses and double-tap dashes. The CPU controller and the
// screenshot stager produce the same button shape without a keyboard.
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', crouch: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', low: 'KeyV', overhead: 'KeyB', super: 'KeyH',
  parry: 'KeyT', throw: 'KeyC',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', crouch: 'ArrowDown',
  jab: 'KeyK', heavy: 'KeyL', low: 'Comma', overhead: 'Period', super: 'Slash',
  parry: 'Semicolon', throw: 'Quote',
};
const DASH_WINDOW_SECONDS = 0.28;
const BUTTON_NAMES = [
  'left', 'right', 'jump', 'crouch', 'jab', 'heavy', 'low', 'overhead', 'super',
  'parry', 'throw',
];

export function emptyButtons() {
  const buttons = {};
  for (const name of BUTTON_NAMES) buttons[name] = false;
  return buttons;
}

/** A player's live button state, with pressed-this-frame edges. */
export class PlayerInput {
  constructor(keyMap) {
    this.keyMap = keyMap;
    this.held = emptyButtons();
    this.pressed = emptyButtons();
    this.lastTapAt = { left: -10, right: -10 };
    this.dashLeft = false;
    this.dashRight = false;
  }

  buttonFor(code) {
    for (const name of BUTTON_NAMES) {
      if (this.keyMap[name] === code) return name;
    }
    return null;
  }

  keyDown(code, now) {
    const button = this.buttonFor(code);
    if (button === null || this.held[button]) {
      if (button !== null) this.held[button] = true;
      return;
    }
    this.pressed[button] = true;
    this.held[button] = true;
    if (button === 'left' || button === 'right') {
      if (now - this.lastTapAt[button] < DASH_WINDOW_SECONDS) {
        if (button === 'left') this.dashLeft = true;
        else this.dashRight = true;
      }
      this.lastTapAt[button] = now;
    }
  }

  keyUp(code) {
    const button = this.buttonFor(code);
    if (button !== null) this.held[button] = false;
  }

  /** Clear the one-frame edges after the simulation step has read them. */
  endFrame() {
    this.pressed = emptyButtons();
    this.dashLeft = false;
    this.dashRight = false;
  }

  /** A scripted input for the CPU and the screenshot stager: set the held
   * buttons directly; rising edges become presses so attacks fire too. */
  setScripted(buttons) {
    const next = emptyButtons();
    for (const name of BUTTON_NAMES) next[name] = Boolean(buttons[name]);
    for (const name of BUTTON_NAMES) {
      this.pressed[name] = next[name] && !this.held[name];
    }
    this.held = next;
  }
}

/** Both players' input, fed by one pair of key listeners. */
export class Keyboard {
  constructor() {
    this.p1 = new PlayerInput(P1_KEYS);
    this.p2 = new PlayerInput(P2_KEYS);
    this.lastKeyAt = 0;
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      this.lastKeyAt = performance.now() / 1000;
      const now = this.lastKeyAt;
      this.p1.keyDown(event.code, now);
      this.p2.keyDown(event.code, now);
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
    };
    this.onKeyUp = (event) => {
      this.p1.keyUp(event.code);
      this.p2.keyUp(event.code);
    };
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }

  endFrame() {
    this.p1.endFrame();
    this.p2.endFrame();
  }
}
