// Procedural meshes. Vertex layout: position(3) normal(3) uv(2). All fit in a unit box / unit diameter.
function uploadMesh(gl, verts, idx) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  const ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, i === 2 ? 2 : 3, gl.FLOAT, false, 32, [0, 12, 24][i]); }
  gl.bindVertexArray(null);
  return { vao, count: idx.length };
}

function createCube(gl) {
  const faces = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
  const corners = [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]], v = [], idx = [];
  faces.forEach(([n, u, w], f) => {
    for (const [cu, cv, tu, tv] of corners) { for (let i = 0; i < 3; i++) v.push(n[i] * 0.5 + (u[i] * cu + w[i] * cv) * 0.5); v.push(n[0], n[1], n[2], tu, tv); }
    const b = f * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  return uploadMesh(gl, v, idx);
}

function createSphere(gl, stacks = 16, slices = 24) {
  const v = [], idx = [];
  for (let i = 0; i <= stacks; i++) {
    const phi = Math.PI * i / stacks;
    for (let j = 0; j <= slices; j++) {
      const th = 2 * Math.PI * j / slices, n = [Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)];
      v.push(n[0] * 0.5, n[1] * 0.5, n[2] * 0.5, n[0], n[1], n[2], j / slices, i / stacks);
    }
  }
  for (let i = 0; i < stacks; i++) for (let j = 0; j < slices; j++) {
    const a = i * (slices + 1) + j, b = a + slices + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return uploadMesh(gl, v, idx);
}

// Frustum along Y (height 1, bottom radius 0.5, top radius topR; topR=0 -> cone). flat=true -> faceted (pencils).
function createFrustum(gl, sides, topR, flat) {
  const v = [], idx = [], slope = 0.5 - topR, l = Math.hypot(1, slope);
  const P = (a, r, y) => [r * Math.cos(a), y, r * Math.sin(a)];
  const nrm = a => [Math.cos(a) / l, slope / l, Math.sin(a) / l];
  const push = (p, n, u, w) => v.push(p[0], p[1], p[2], n[0], n[1], n[2], u, w);
  for (let i = 0; i < sides; i++) {
    const a0 = i / sides * 2 * Math.PI, a1 = (i + 1) / sides * 2 * Math.PI, am = (a0 + a1) / 2, b = v.length / 8;
    push(P(a0, 0.5, -0.5), nrm(flat ? am : a0), i / sides, 0); push(P(a1, 0.5, -0.5), nrm(flat ? am : a1), (i + 1) / sides, 0);
    push(P(a1, topR, 0.5), nrm(flat ? am : a1), (i + 1) / sides, 1); push(P(a0, topR, 0.5), nrm(flat ? am : a0), i / sides, 1);
    idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  for (const [y, ny, r] of [[0.5, 1, topR], [-0.5, -1, 0.5]]) {
    if (r <= 0) continue;
    const c = v.length / 8; push([0, y, 0], [0, ny, 0], 0.5, 0.5);
    for (let i = 0; i <= sides; i++) { const a = i / sides * 2 * Math.PI; push(P(a, r, y), [0, ny, 0], 0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5); }
    for (let i = 0; i < sides; i++) ny > 0 ? idx.push(c, c + i + 2, c + i + 1) : idx.push(c, c + i + 1, c + i + 2);
  }
  return uploadMesh(gl, v, idx);
}
