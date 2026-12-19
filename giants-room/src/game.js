// Game state machine + rules + UI. States: menu | playing | paused | note | won
const $ = id => document.getElementById(id);
const Game = {
  LIMIT: 360, warned: 0, thudT: 0, state: 'menu', L: null, player: null, camera: null, t: 0, time: 0, deaths: 0, cp: null, particles: [], toastT: 0, lockedMsgT: 0, pausedAt: 0, stepsDust: 0,

  init(player, camera) {
    this.player = player; this.camera = camera; this.newRun();
    $('btnStart').onclick = () => this.start(); $('btnResume').onclick = () => this.resume();
    $('btnRestart').onclick = () => { this.newRun(); this.start(); }; $('btnAgain').onclick = () => { this.newRun(); this.start(); };
    $('btnQuit').onclick = () => { this.newRun(); this.setState('menu'); };
    $('btnNote').onclick = () => this.closeNote(); $('btnRetry').onclick = () => { this.newRun(); this.start(); }; $('btnMenu2').onclick = () => { this.newRun(); this.setState('menu'); };
    document.addEventListener('pointerlockchange', () => { if (!Input.locked && this.state === 'playing') { this.pause(); } });
  },

  newRun() {
    this.L = buildLevel(); this.player.reset(this.L.spawn); this.camera.snap(); this.camera.yaw = 0; this.camera.pitch = 0.38;
    this.t = 0; this.time = 0; this.warned = 0; this.thudT = 0; this.deaths = 0; this.cp = null; this.particles = []; this.updateHud();
  },
  setState(s) {
    this.state = s;
    for (const [id, st] of [['menu', 'menu'], ['pause', 'paused'], ['note', 'note'], ['win', 'won'], ['lose', 'lost']]) $(id).style.display = s === st ? 'flex' : 'none';
    $('hud').style.display = (s === 'menu' || s === 'won' || s === 'lost') ? 'none' : 'block';
  },
  start() { Sfx.init(); this.setState('playing'); Input.lock(); },
  pause() { if (this.state !== 'playing') return; this.pausedAt = performance.now(); this.setState('paused'); this.release(); },
  resume() { if (this.state !== 'paused') return; this.setState('playing'); Input.lock(); },
  openNote(n) { $('noteTitle').textContent = n.title; $('noteText').textContent = n.text; Sfx.note(); this.setState('note'); this.release(); },
  closeNote() { if (this.state === 'note') { this.setState('playing'); Input.lock(); } },
  release() { if (document.exitPointerLock) document.exitPointerLock(); },   // free the cursor so menu buttons are clickable

  toast(msg, secs = 2.6) { $('toast').textContent = msg; $('toast').style.opacity = 1; this.toastT = secs; },

  // per-frame UI input (works in every state)
  frameInput(dt) {
    const before = this.state;
    if (this.toastT > 0 && (this.toastT -= dt) <= 0) $('toast').style.opacity = 0;
    const esc = Input.pressed.has('Escape') || Input.pressed.has('KeyP');
    if (this.state === 'playing' && esc) this.pause();
    else if (this.state === 'paused' && esc && performance.now() - this.pausedAt > 350) this.resume();
    else if (this.state === 'note' && (esc || Input.pressed.has('KeyE') || Input.pressed.has('Enter'))) this.closeNote();
    if (this.state !== before) Input.endStep();      // consume the key that caused the transition (E must not close AND re-open a note)
  },

  die(msg) {
    this.deaths++; Sfx.hit(); this.toast(msg + ' Back to ' + (this.cp ? 'your checkpoint' : 'the start') + '!', 2);
    const c = this.cp ? this.cp.pos : this.L.spawn; this.player.reset([c[0], this.cp ? 0.5 : c[1], c[2]]); this.camera.snap(); this.camera.shake = 0.3;
  },
  dust(pos, n) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 0.8 + Math.random() * 1.6;
      this.particles.push({ p: [pos[0], pos[1] - 0.45, pos[2]], v: [Math.cos(a) * s, 0.8 + Math.random(), Math.sin(a) * s], life: 0.5, size: 0.09 + Math.random() * 0.08 }); }
  },

  step(dt) {
    const L = this.L, p = this.player, cam = this.camera;
    this.t += dt; this.time += dt;
    p.update(dt, {
      moveX: (Input.down('KeyD') ? 1 : 0) - (Input.down('KeyA') ? 1 : 0), moveZ: (Input.down('KeyW') ? 1 : 0) - (Input.down('KeyS') ? 1 : 0),
      run: Input.down('ShiftLeft') || Input.down('ShiftRight'), jumpPressed: Input.pressed.has('Space'), jumpReleased: Input.released.has('Space'),
    }, cam.yaw, L.solids);
    if (p.justJumped) { Sfx.jump(); this.dust(p.pos, 5); }
    if (p.justLanded) { Sfx.land(); this.dust(p.pos, 9); cam.shake = Math.min(0.22, p.landImpact * 0.007); }
    if (p.grounded && p.speedH > 6 && (this.stepsDust -= dt) < 0) { this.stepsDust = 0.12; this.dust(p.pos, 1); }
    for (const q of this.particles) { q.life -= dt; q.v[1] -= 4 * dt; for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt; }
    this.particles = this.particles.filter(q => q.life > 0);

    for (const h of L.hazards) { h.update(this.t); if (boxOverlap(p.pos, PLAYER.half, h.aabb())) { this.die(h.kind === 'car' ? 'Beep beep! Hit by a toy car.' : 'Splat! Flattened by the ball.'); break; } }
    if (p.pos[1] < L.killY) this.die('You fell into the dust pit!');

    for (const k of L.keys) if (!k.got && Math.hypot(p.pos[0] - k.pos[0], p.pos[1] - k.pos[1], p.pos[2] - k.pos[2]) < 1.3) {
      k.got = true; Sfx.key(); const n = L.keys.filter(x => x.got).length; this.toast(`${k.name} key collected  (${n}/3)`);
      if (n === 3) { L.door.isOpen = true; Sfx.door(); this.toast('All 3 keys! The giant door is unlocked - run to it!', 4); }
    }
    const b = L.button; b.anim = lerp(b.anim, b.pressed ? 1 : 0, 1 - Math.exp(-12 * dt));
    if (!b.pressed && Math.hypot(p.pos[0] - b.pos[0], p.pos[2] - b.pos[2]) < 1.0 && Math.abs(p.pos[1] - 0.5 - b.pos[1]) < 0.6) {
      b.pressed = true; Sfx.button(); L.gate.isOpen = true; this.toast('CLICK! Far away, something heavy slides open...', 3.5);
      const i = L.solids.indexOf(L.gate.collider); if (i >= 0) L.solids.splice(i, 1);
    }
    L.gate.open = lerp(L.gate.open, L.gate.isOpen ? 1 : 0, 1 - Math.exp(-2.5 * dt));
    L.door.open = lerp(L.door.open, L.door.isOpen ? 1 : 0, 1 - Math.exp(-1.6 * dt));

    for (const c of L.checkpoints) if (Math.abs(p.pos[0] - c.pos[0]) < 1.6 && Math.abs(p.pos[2] - c.pos[2]) < 1.6 && Math.abs(p.pos[1] - 0.5 - c.pos[1]) < 3) {
      if (this.cp !== c) { this.cp = c; for (const o of L.checkpoints) o.active = o === c; Sfx.checkpoint(); this.toast('Checkpoint saved'); }
    }
    let near = null;
    for (const n of L.notes) if (Math.hypot(p.pos[0] - n.pos[0], p.pos[2] - n.pos[2]) < 2.3 && Math.abs(p.pos[1] - n.pos[1]) < 3) near = n;
    if (near && Input.pressed.has('KeyE')) this.openNote(near);

    if (boxOverlap(p.pos, PLAYER.half, L.door.trigger)) {
      if (L.door.isOpen && L.door.open > 0.6) this.win();
      else if (!L.door.isOpen && (this.lockedMsgT -= dt) < 0) { this.lockedMsgT = 2.5; Sfx.locked(); this.toast(`The door has 3 locks. Keys: ${L.keys.filter(k => k.got).length}/3`); }
    }
    // ---- the Giant is coming back: countdown, rising warnings, then game over ----
    const left = this.LIMIT - this.time;
    if (left < 180 && this.warned < 1) { this.warned = 1; Sfx.thud(0.4); this.toast('Distant footsteps... the Giant is on his way home!', 3.5); }
    if (left < 60 && this.warned < 2) { this.warned = 2; this.toast('The floor is shaking! He is almost here - hurry!', 3.5); }
    if (left < 90 && (this.thudT -= dt) < 0) { this.thudT = left < 30 ? 1.1 : left < 60 ? 1.8 : 2.8; Sfx.thud(left < 30 ? 0.9 : 0.6); cam.shake = Math.max(cam.shake, left < 30 ? 0.3 : 0.14); }
    if (left <= 0) { this.lose(); Input.endStep(); return; }
    this.updateHud(near);
    Input.endStep();
  },

  lose() {
    this.setState('lost'); Sfx.lose(); this.release(); this.camera.shake = 0.6;
    $('loseStats').textContent = `Keys found: ${this.L.keys.filter(k => k.got).length}/3   |   Falls & hits: ${this.deaths}`;
  },

  win() {
    this.setState('won'); Sfx.win(); if (document.exitPointerLock) document.exitPointerLock();
    const m = Math.floor(this.time / 60), s = Math.floor(this.time % 60);
    $('winStats').textContent = `Escaped in ${m}:${String(s).padStart(2, "0")}   |   Falls & hits: ${this.deaths}`;
  },

  updateHud(nearNote) {
    const L = this.L, got = L.keys.filter(k => k.got).length;
    L.keys.forEach((k, i) => $('key' + i).classList.toggle('got', k.got));
    $('keyCount').textContent = `${got}/3`;
    const left = Math.max(0, Math.ceil(this.LIMIT - this.time)), m = Math.floor(left / 60), s = left % 60;
    $('timer').textContent = `Giant returns in ${m}:${String(s).padStart(2, '0')}`; $('hudTop').classList.toggle('danger', left <= 60); document.body.classList.toggle('shaking', left <= 30 && this.state === 'playing');
    $('objective').textContent = got === 3 ? 'Escape through the giant door!' :
      !L.keys[0].got ? 'Find the keys: climb the bookshelf, solve the maze, reach the desk' : !L.keys[1].got ? 'Next: the SILVER key hides in the brick maze' : 'Next: cross the pit and reach the desk for the RUBY key';
    $('prompt').textContent = nearNote ? 'E  -  read note' : '';
  },
};
