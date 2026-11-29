// input.js — keyboard and mouse input for both players, with edge-triggered presses
// (so an attack fires once per key press) and a small input buffer for responsive moves.
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  jab: 'Comma', kick: 'Period', special: 'Slash',
};

const BUFFER_FRAMES = 8;

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.pressed = new Set();
    this.buffer = []; // { code, framesLeft }
    this.mouse = { x: 0, y: 0, clicked: false };
    this.onKey = null; // callback(code) for menu keys like Enter / R / M
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.held.add(e.code);
        this.pressed.add(e.code);
        this.buffer.push({ code: e.code, framesLeft: BUFFER_FRAMES });
        if (this.onKey) this.onKey(e.code);
      }
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => { this.held.clear(); this.buffer.length = 0; });
    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
      this.mouse.clicked = true;
    });
  }

  endFrame() {
    this.pressed.clear();
    for (const b of this.buffer) b.framesLeft--;
    this.buffer = this.buffer.filter((b) => b.framesLeft > 0);
    this.mouse.clicked = false;
  }

  isHeld(code) { return this.held.has(code); }
  wasPressed(code) { return this.pressed.has(code); }
  buffered(code) { return this.buffer.some((b) => b.code === code); }
  consumeBuffer(code) {
    const i = this.buffer.findIndex((b) => b.code === code);
    if (i >= 0) { this.buffer.splice(i, 1); return true; }
    return false;
  }
}

// Read one player's movement + attack intent from the shared keyboard state.
export function readPlayerInput(input, keys) {
  return {
    left: input.isHeld(keys.left),
    right: input.isHeld(keys.right),
    jump: input.wasPressed(keys.up) || input.buffered(keys.up),
    block: input.isHeld(keys.down),
    crouch: input.isHeld(keys.down),
    jab: input.consumeBuffer(keys.jab),
    kick: input.consumeBuffer(keys.kick),
    special: input.consumeBuffer(keys.special),
  };
}
