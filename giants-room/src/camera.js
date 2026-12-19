// Third-person orbit camera: smooth follow, yaw/pitch, ray-cast collision, speed FOV-kick, impact shake.
class Camera {
  constructor() {
    this.yaw = 0; this.pitch = 0.38; this.dist = 7.5; this.lookHeight = 0.7;
    this.baseFov = 58 * Math.PI / 180; this.fov = this.baseFov; this.near = 0.1; this.far = 300;
    this.target = null; this.curDist = this.dist; this.eye = [0, 0, 0]; this.shake = 0;
    this.view = Mat4.identity(); this.proj = Mat4.identity();
  }
  rotate(dYaw, dPitch) { this.yaw += dYaw; this.pitch = clamp(this.pitch + dPitch, -0.1, 1.35); }
  snap() { this.target = null; }

  update(dt, playerPos, boxes, aspect, speed01 = 0) {
    const want = [playerPos[0], playerPos[1] + this.lookHeight, playerPos[2]];
    if (!this.target) this.target = want.slice();
    const k = 1 - Math.exp(-14 * dt);
    for (let i = 0; i < 3; i++) this.target[i] = lerp(this.target[i], want[i], k);

    const cp = Math.cos(this.pitch), dir = [Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp];
    const hit = raycastBoxes(this.target, dir, this.dist + 0.3, boxes), goal = clamp(Math.min(this.dist, hit - 0.3), 1.0, this.dist);
    this.curDist = goal < this.curDist ? goal : lerp(this.curDist, goal, 1 - Math.exp(-5 * dt));
    this.eye = [0, 1, 2].map(i => this.target[i] + dir[i] * this.curDist);
    if (this.shake > 0.001) { for (let i = 0; i < 3; i++) this.eye[i] += (Math.random() - 0.5) * this.shake; this.shake *= Math.exp(-9 * dt); }

    this.fov = lerp(this.fov, this.baseFov * (1 + 0.1 * speed01), 1 - Math.exp(-6 * dt));
    this.view = Mat4.lookAt(this.eye, this.target, [0, 1, 0]);
    this.proj = Mat4.perspective(this.fov, aspect, this.near, this.far);
  }
}
