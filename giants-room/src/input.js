// Keyboard + mouse state. "pressed/released" are one-shot edges, cleared once per physics step.
const Input = {
  keys: new Set(), pressed: new Set(), released: new Set(),
  mouseDX: 0, mouseDY: 0, locked: false,

  init(canvas) {
    addEventListener('keydown', e => {
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat) { this.keys.add(e.code); this.pressed.add(e.code); }
    });
    addEventListener('keyup', e => { this.keys.delete(e.code); this.released.add(e.code); });
    addEventListener('blur', () => this.keys.clear());
    
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; });
    addEventListener('mousemove', e => {
      if (this.locked || (e.buttons & 1)) { this.mouseDX += e.movementX; this.mouseDY += e.movementY; }
    });
  },
  lock() { const c = document.getElementById('gl'); if (c && !this.locked && c.requestPointerLock) c.requestPointerLock(); },
  down(code) { return this.keys.has(code); },
  endStep() { this.pressed.clear(); this.released.clear(); },
  takeMouse() { const r = [this.mouseDX, this.mouseDY]; this.mouseDX = this.mouseDY = 0; return r; },
};
