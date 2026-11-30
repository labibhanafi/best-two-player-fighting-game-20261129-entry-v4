// Ember Clash II — keyboard input. One job: turn raw key events into the
// per-player button state the fighter state machine reads, including
// edge-triggered presses and double-tap dashes.
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', crouch: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', low: 'KeyV', overhead: 'KeyB', super: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', crouch: 'ArrowDown',
  jab: 'KeyK', heavy: 'KeyL', low: 'Comma', overhead: 'Period', super: 'Slash',
};
const DASH_WINDOW_SECONDS = 0.28;

function emptyButtons() {
  return {
    left: false, right: false, jump: false, crouch: false,
    jab: false, heavy: false, low: false, overhead: false, super: false,
  };
}

/** A player's live button state, with pressed-this-frame edges. */
export class PlayerInput {
  constructor(keyMap) {
    this.keyMap = keyMap;
    this.held = emptyButtons();
    this.pressed = emptyButtons();
    this.lastTapLeft = -10;
    this.lastTapRight = -10;
    this.dashLeft = false;
    this.dashRight = false;
    this.now = 0;
  }

  buttonFor(code) {
    for (const [button, key] of Object.entries(this.keyMap)) {
      if (key === code) return button;
    }
    return null;
  }

  keyDown(code, now) {
    const button = this.buttonFor(code);
    if (button === null) return;
    this.now = now;
    if (!this.held[button]) {
      this.pressed[button] = true;
      if (button === 'left' && now - this.lastTapLeft < DASH_WINDOW_SECONDS) this.dashLeft = true;
      if (button === 'right' && now - this.lastTapRight < DASH_WINDOW_SECONDS) this.dashRight = true;
      if (button === 'left') this.lastTapLeft = now;
      if (button === 'right') this.lastTapRight = now;
    }
    this.held[button] = true;
  }

  keyUp(code) {
    const button = this.buttonFor(code);
    if (button === null) return;
    this.held[button] = false;
  }

  /** Clear the one-frame edges after the simulation step has read them. */
  endFrame() {
    this.pressed = emptyButtons();
    this.dashLeft = false;
    this.dashRight = false;
  }

  /** A scripted input for the screenshot stager: set held buttons directly. */
  setScripted(buttons) {
    const next = emptyButtons();
    for (const name of Object.keys(next)) next[name] = Boolean(buttons[name]);
    // Rising edges become presses so attacks fire from scripts too.
    for (const name of Object.keys(next)) {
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
    this.anyKeyTime = 0;
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      const now = performance.now() / 1000;
      this.anyKeyTime = now;
      this.p1.keyDown(event.code, now);
      this.p2.keyDown(event.code, now);
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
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
