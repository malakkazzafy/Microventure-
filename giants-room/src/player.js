// Player: custom kinematic controller (AABB + hand-written gravity) and a procedurally animated character.
const PLAYER = {
  half: [0.3, 0.5, 0.3],          // collision box -> 1.0 unit tall
  walk: 4.5, run: 7.5,
  accelGround: 60, accelAir: 28,
  gravity: 25, fallGravity: 36,   // heavier on the way down = snappier, more "game-like" jumps
  jumpSpeed: 9, terminal: 32,
  coyote: 0.12, jumpBuffer: 0.12, turnRate: 16,
};

class Player {
  constructor(spawn) { this.spawn = spawn; this.reset(spawn); }

  reset(pos) {
    this.pos = pos.slice(); this.prev = pos.slice(); this.vel = [0, 0, 0]; this.facing = Math.PI;
    this.grounded = false; this.coyote = 0; this.jumpBuf = 0; this.walkPhase = 0; this.speedH = 0;
    this.justJumped = false; this.justLanded = false; this.landImpact = 0; this.landSquash = 0; this.animT = 0;
  }

  // cmd: { moveX, moveZ, run, jumpPressed, jumpReleased }. camYaw makes movement camera-relative.
  update(dt, cmd, camYaw, boxes) {
    const P = PLAYER;
    this.prev = this.pos.slice(); this.justJumped = false; this.justLanded = false; this.animT += dt;

    let mx = cmd.moveX, mz = cmd.moveZ; const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    const dirX = fx * mz + rx * mx, dirZ = fz * mz + rz * mx;

    const top = cmd.run ? P.run : P.walk, tx = dirX * top, tz = dirZ * top;
    const dvx = tx - this.vel[0], dvz = tz - this.vel[2], dl = Math.hypot(dvx, dvz), step = (this.grounded ? P.accelGround : P.accelAir) * dt;
    if (dl <= step) { this.vel[0] = tx; this.vel[2] = tz; } else { this.vel[0] += dvx / dl * step; this.vel[2] += dvz / dl * step; }

    if (len > 0.01) { const target = Math.atan2(dirX, dirZ); this.facing = wrapAngle(this.facing + wrapAngle(target - this.facing) * (1 - Math.exp(-P.turnRate * dt))); }

    this.coyote = this.grounded ? P.coyote : this.coyote - dt;
    this.jumpBuf = cmd.jumpPressed ? P.jumpBuffer : this.jumpBuf - dt;
    if (this.jumpBuf > 0 && this.coyote > 0) { this.vel[1] = P.jumpSpeed; this.jumpBuf = 0; this.coyote = 0; this.justJumped = true; }
    if (cmd.jumpReleased && this.vel[1] > P.jumpSpeed * 0.4) this.vel[1] *= 0.5;

    const wasGrounded = this.grounded, vyBefore = this.vel[1];
    this.vel[1] = Math.max(this.vel[1] - (this.vel[1] > 0 ? P.gravity : P.fallGravity) * dt, -P.terminal);

    moveAxis(this.pos, P.half, 0, this.vel[0] * dt, boxes) && (this.vel[0] = 0);
    moveAxis(this.pos, P.half, 2, this.vel[2] * dt, boxes) && (this.vel[2] = 0);
    const dy = this.vel[1] * dt, hitY = moveAxis(this.pos, P.half, 1, dy, boxes);
    this.grounded = hitY && dy < 0;
    if (hitY) {
      if (this.grounded && !wasGrounded) {
        this.landImpact = Math.abs(vyBefore);
        if (this.landImpact > 5) { this.justLanded = true; this.landSquash = clamp(this.landImpact / 55, 0.05, 0.32); }
      }
      this.vel[1] = 0;
    }
    this.landSquash *= Math.exp(-14 * dt);

    this.speedH = Math.hypot(this.vel[0], this.vel[2]);
    if (this.grounded) this.walkPhase += this.speedH * dt * 2.6;
  }

  renderPos(alpha) { return [0, 1, 2].map(i => lerp(this.prev[i], this.pos[i], alpha)); }

  // Hierarchy: root(T*Ry*S squash/stretch) -> torso(lean) -> head/arms/pack ; root -> legs. Every part = parent * local.
  parts(alpha) {
    const M = Mat4, c = this.renderPos(alpha), t = this.animT, v = this.vel[1];
    const stretch = clamp(v * 0.018, -0.18, 0.22) - this.landSquash, sy = 1 + stretch, sxz = 1 / Math.sqrt(sy);
    const root = M.mul(M.translation(c[0], c[1] - 0.5, c[2]), M.rotationY(this.facing), M.scaling(sxz, sy, sxz));
    const run = clamp(this.speedH / PLAYER.run, 0, 1), air = !this.grounded;
    const idle = this.grounded && this.speedH < 0.3, breathe = idle ? Math.sin(t * 3) * 0.015 : 0;
    const lean = run * 0.28 + (air ? clamp(v * 0.02, -0.1, 0.1) : 0), bob = this.grounded ? Math.abs(Math.sin(this.walkPhase)) * 0.045 * run : 0;
    const torso = M.mul(root, M.translation(0, 0.3 + bob, 0), M.rotationX(lean), M.translation(0, -0.3, 0));
    const sw = this.grounded ? Math.sin(this.walkPhase) * (0.35 + run * 0.75) * Math.min(1, this.speedH / 2) : 0;
    const legA = air ? 0.55 : sw, armA = air ? -2.4 : -sw * 1.1;
    const blink = (Math.sin(t * 0.9) > 0.985) ? 0.12 : 1;
    const skin = [1, 0.8, 0.65], shirt = [0.2, 0.55, 0.95], pants = [0.25, 0.28, 0.5], red = [0.9, 0.2, 0.25], dark = [0.06, 0.06, 0.08];
    const P = (mesh, parent, m, color, spec = 0.15, shine = 24, em = 0) => ({ mesh, m: M.multiply(parent, m), mat: { color, tex: -1, scale: 1, mode: 0, spec, shine, em } });
    const T = M.translation, S = M.scaling, Rx = M.rotationX;
    const leg = (x, a) => [
      P('cyl', root, M.mul(T(x, 0.3, 0), Rx(a), T(0, -0.13, 0), S(0.13, 0.28, 0.13)), pants),
      P('sphere', root, M.mul(T(x, 0.3, 0), Rx(a), T(0, -0.3, 0.04), S(0.17, 0.12, 0.27)), dark, 0.5, 60)];
    const arm = (x, a) => [
      P('cyl', torso, M.mul(T(x, 0.55, 0), Rx(a), T(0, -0.12, 0), S(0.11, 0.26, 0.11)), shirt),
      P('sphere', torso, M.mul(T(x, 0.55, 0), Rx(a), T(0, -0.27, 0), S(0.13, 0.13, 0.13)), skin)];
    return [
      ...leg(-0.1, legA), ...leg(0.1, -legA), ...arm(-0.29, armA), ...arm(0.29, -armA),
      P('sphere', torso, M.mul(T(0, 0.45, 0), S(0.46, 0.42 + breathe, 0.38)), shirt, 0.2, 30),
      P('cyl', torso, M.mul(T(0, 0.62, 0), S(0.36, 0.09, 0.32)), [1, 0.82, 0.2]),                      // scarf
      P('cube', torso, M.mul(T(0, 0.46, -0.26), S(0.3, 0.34, 0.14)), [0.55, 0.35, 0.18]),            // backpack
      P('sphere', torso, M.mul(T(0, 0.8, 0), S(0.54, 0.5, 0.5)), skin, 0.2, 30),                     // head
      P('sphere', torso, M.mul(T(0, 0.93, -0.01), S(0.56, 0.3, 0.52)), red, 0.25, 30),               // beanie
      P('sphere', torso, M.mul(T(0, 1.11, -0.01), S(0.13, 0.13, 0.13)), [1, 1, 1]),                  // pom-pom
      P('sphere', torso, M.mul(T(-0.1, 0.79, 0.215), S(0.13, 0.15 * blink, 0.07)), [1, 1, 1], 0.6, 80),
      P('sphere', torso, M.mul(T(0.1, 0.79, 0.215), S(0.13, 0.15 * blink, 0.07)), [1, 1, 1], 0.6, 80),
      P('sphere', torso, M.mul(T(-0.1, 0.79, 0.245), S(0.065, 0.085 * blink, 0.04)), dark, 0.9, 90),
      P('sphere', torso, M.mul(T(0.1, 0.79, 0.245), S(0.065, 0.085 * blink, 0.04)), dark, 0.9, 90),
      P('sphere', torso, M.mul(T(-0.17, 0.71, 0.2), S(0.08, 0.05, 0.04)), [1, 0.55, 0.6]),
      P('sphere', torso, M.mul(T(0.17, 0.71, 0.2), S(0.08, 0.05, 0.04)), [1, 0.55, 0.6]),
    ];
  }
}
