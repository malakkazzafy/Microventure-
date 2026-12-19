// Hand-written 4x4 matrix helpers. Matrices are column-major Float32Array(16), as WebGL expects.
// Convention: point' = M * point, so T * R * S applies scale first, then rotation, then translation.
const Mat4 = {
  identity() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },

  multiply(a, b) { // returns a * b
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
        o[c * 4 + r] = s;
      }
    return o;
  },

  translation(x, y, z) { const m = Mat4.identity(); m[12] = x; m[13] = y; m[14] = z; return m; },
  scaling(x, y, z) { const m = Mat4.identity(); m[0] = x; m[5] = y; m[10] = z; return m; },

  rotationX(a) { const c = Math.cos(a), s = Math.sin(a), m = Mat4.identity(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; },
  rotationY(a) { const c = Math.cos(a), s = Math.sin(a), m = Mat4.identity(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; },

  // Perspective projection (OpenGL clip space, z in [-1, 1]). fovY in radians.
  perspective(fovY, aspect, near, far) {
    const f = 1 / Math.tan(fovY / 2), m = new Float32Array(16);
    m[0] = f / aspect; m[5] = f;
    m[10] = (far + near) / (near - far); m[11] = -1;
    m[14] = (2 * far * near) / (near - far);
    return m;
  },

  // View matrix: moves the world so the eye sits at the origin looking down -Z.
  lookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    const m = Mat4.identity();
    m[0] = xx; m[1] = yx; m[2] = zx;
    m[4] = xy; m[5] = yy; m[6] = zy;
    m[8] = xz; m[9] = yz; m[10] = zz;
    m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    return m;
  },

  // Transform a point (x,y,z,1); returns [x,y,z,w].
  transformPoint(m, p) {
    return [0, 1, 2, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
  },
};

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function wrapAngle(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

Mat4.rotationZ = function (a) { const c = Math.cos(a), s = Math.sin(a), m = Mat4.identity(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
Mat4.ortho = function (l, r, b, t, n, f) {
  const m = new Float32Array(16);
  m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -2 / (f - n);
  m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[14] = -(f + n) / (f - n); m[15] = 1; return m;
};
Mat4.mul = (...ms) => ms.reduce((a, b) => Mat4.multiply(a, b));
Mat4.TS = (x, y, z, sx, sy, sz) => Mat4.multiply(Mat4.translation(x, y, z), Mat4.scaling(sx, sy, sz));
function normalize3(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
