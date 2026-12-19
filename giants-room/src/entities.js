// Dynamic (animated) renderables: hazards, keys, notes, checkpoints, button, gate, door.
// Each returns [{mesh, m, mat}] - the renderer draws them in both the shadow pass and the main pass.
const R = (mesh, m, mat) => ({ mesh, m, mat });
const E = (color, o = {}) => Object.assign({ color, tex: -1, scale: 0.25, mode: 0, spec: 0.15, shine: 24, em: 0 }, o);

function carParts(h) {
  const base = Mat4.mul(Mat4.translation(h.pos[0], 0, h.pos[2]), Mat4.rotationY(h.dir > 0 ? 0 : Math.PI)), at = m => Mat4.multiply(base, m);
  const body = E(h.c1, { spec: 0.8, shine: 90 }), glass = E([0.55, 0.75, 0.9], { spec: 0.9, shine: 100 }), tyre = E([0.07, 0.07, 0.08]);
  const out = [R('cube', at(Mat4.TS(0, 0.62, 0, 2.6, 0.7, 1.3)), body), R('cube', at(Mat4.TS(-0.25, 1.15, 0, 1.4, 0.5, 1.1)), body),
    R('cube', at(Mat4.TS(-0.25, 1.17, 0, 1.45, 0.34, 1.12)), glass),
    R('cube', at(Mat4.TS(1.31, 0.62, 0.42, 0.06, 0.2, 0.25)), E([1, 0.95, 0.6], { em: 1 })), R('cube', at(Mat4.TS(1.31, 0.62, -0.42, 0.06, 0.2, 0.25)), E([1, 0.95, 0.6], { em: 1 }))];
  for (const x of [-0.85, 0.85]) for (const z of [-0.62, 0.62])
    out.push(R('cyl', at(Mat4.mul(Mat4.translation(x, 0.32, z), Mat4.rotationX(Math.PI / 2), Mat4.scaling(0.64, 0.3, 0.64))), tyre),
      R('cyl', at(Mat4.mul(Mat4.translation(x, 0.32, z * 1.07), Mat4.rotationX(Math.PI / 2), Mat4.scaling(0.3, 0.3, 0.3))), E(h.c2, { spec: 0.9, shine: 80 })));
  return out;
}
function ballParts(h) {
  return [R('sphere', Mat4.mul(Mat4.translation(h.pos[0], h.pos[1], h.pos[2]), Mat4.rotationZ(h.roll), Mat4.scaling(1.8, 1.8, 1.8)),
    E([1, 1, 1], { tex: TEX.BALL, mode: 1, scale: 1, spec: 0.7, shine: 80 }))];
}
function keyParts(k, t) {
  const y = k.pos[1] + Math.sin(t * 2.2 + k.id) * 0.18, b = Mat4.mul(Mat4.translation(k.pos[0], y, k.pos[2]), Mat4.rotationY(t * 1.7));
  const gold = E(k.color, { spec: 1, shine: 100, em: 0.3 }), hole = E([0.1, 0.08, 0.05]);
  return [R('cyl', Mat4.multiply(b, Mat4.mul(Mat4.translation(0, 0.5, 0), Mat4.rotationX(Math.PI / 2), Mat4.scaling(0.6, 0.12, 0.6))), gold),
    R('cyl', Mat4.multiply(b, Mat4.mul(Mat4.translation(0, 0.5, 0), Mat4.rotationX(Math.PI / 2), Mat4.scaling(0.26, 0.15, 0.26))), hole),
    R('cube', Mat4.multiply(b, Mat4.TS(0, -0.05, 0, 0.12, 0.8, 0.1)), gold), R('cube', Mat4.multiply(b, Mat4.TS(0.13, -0.32, 0, 0.22, 0.1, 0.1)), gold),
    R('cube', Mat4.multiply(b, Mat4.TS(0.1, -0.12, 0, 0.16, 0.1, 0.1)), gold)];
}
function noteParts(n, t) {
  const b = Mat4.mul(Mat4.translation(n.pos[0], n.pos[1] + Math.sin(t * 2 + n.pos[0]) * 0.1, n.pos[2]), Mat4.rotationY(t * 0.8), Mat4.rotationX(-0.12));
  const m = E([1, 0.9, 0.3], { em: 0.45, spec: 0.05 }), ink = E([0.25, 0.2, 0.1]);
  return [R('cube', Mat4.multiply(b, Mat4.TS(0, 0, 0, 0.95, 0.95, 0.05)), m), R('cube', Mat4.multiply(b, Mat4.TS(0, 0.12, 0.03, 0.12, 0.4, 0.04)), ink), R('cube', Mat4.multiply(b, Mat4.TS(0, -0.25, 0.03, 0.12, 0.12, 0.04)), ink)];
}
function checkpointParts(c, t) {
  const [x, , z] = c.pos, col = c.active ? [0.25, 0.85, 0.4] : [0.9, 0.25, 0.25];
  return [R('cyl', Mat4.TS(x, 0.08, z, 1.3, 0.16, 1.3), E([0.45, 0.45, 0.5], { spec: 0.5 })), R('cyl', Mat4.TS(x, 1.3, z, 0.12, 2.6, 0.12), E([0.8, 0.8, 0.85], { spec: 0.8, shine: 80 })),
    R('cube', Mat4.mul(Mat4.translation(x, 2.2, z), Mat4.rotationY(Math.sin(t * 2.5) * 0.25), Mat4.TS(0.65, 0, 0, 1.3, 0.8, 0.05)), E(col, { em: c.active ? 0.5 : 0.1 })),
    R('sphere', Mat4.TS(x, 2.65, z, 0.28, 0.28, 0.28), E([1, 0.85, 0.3], { em: 0.6, spec: 1 }))];
}
function buttonParts(b) {
  const [x, y, z] = b.pos, d = 0.3 * (1 - 0.75 * b.anim);
  return [R('cyl', Mat4.TS(x, y + 0.1, z, 1.9, 0.2, 1.9), E([0.35, 0.35, 0.4], { spec: 0.6 })), R('cyl', Mat4.TS(x, y + 0.2 + d / 2, z, 1.3, d, 1.3), E([0.95, 0.15, 0.15], { spec: 0.9, shine: 80, em: b.pressed ? 0.05 : 0.35 }))];
}
function gateParts(g) {
  if (g.open >= 0.99) return [];
  const [x, y, z] = g.pos, s = 1 - g.open;
  return [R('cube', Mat4.TS(x, y - g.open * 3.4, z, g.size[0], g.size[1], g.size[2]), E([0.3, 0.45, 0.85], { tex: TEX.FABRIC, scale: 0.3, spec: 0.1 })),
    R('cube', Mat4.TS(x + 0.52, y - g.open * 3.4, z, 0.05, 0.2, g.size[2]), E([0.9, 0.9, 0.95], { spec: 0.8 })),
    R('sphere', Mat4.TS(x + 0.6, y - g.open * 3.4, z, 0.8 * s, 0.8 * s, 0.8 * s), E([0.95, 0.15, 0.15], { em: 0.6, spec: 1 }))];
}
function doorParts(d, L) {
  const [x, , z] = d.pos, lift = d.open * 9.4, out = [];
  if (d.open > 0) out.push(R('cube', Mat4.TS(x, 4.5, z + 0.27, 4.8, 8.8, 0.04), E([1, 0.95, 0.7], { em: 1 })));          // light beyond the door
  out.push(R('cube', Mat4.TS(x, 4.5 + lift, z + 0.55, 5, 9, 0.3), E([0.62, 0.4, 0.2], { tex: TEX.WOOD, scale: 0.25, spec: 0.4, shine: 50 })));
  L.keys.forEach((k, i) => out.push(R('cyl', Mat4.mul(Mat4.translation(x - 1.3 + i * 1.3, 6.8 + lift, z + 0.75), Mat4.rotationX(Math.PI / 2), Mat4.scaling(0.8, 0.12, 0.8)),
    E(k.got ? k.color : [0.18, 0.15, 0.15], { spec: 1, shine: 90, em: k.got ? 0.7 : 0 }))));
  out.push(R('sphere', Mat4.TS(x + 1.8, 3.8 + lift, z + 0.75, 0.45, 0.45, 0.45), E([0.9, 0.75, 0.3], { spec: 1, shine: 100 })));
  return out;
}
function allDynamic(L, t) {
  const out = [];
  for (const h of L.hazards) out.push(...(h.kind === 'car' ? carParts(h) : ballParts(h)));
  for (const k of L.keys) if (!k.got) out.push(...keyParts(k, t));
  for (const n of L.notes) out.push(...noteParts(n, t));
  for (const c of L.checkpoints) out.push(...checkpointParts(c, t));
  out.push(...buttonParts(L.button), ...gateParts(L.gate), ...doorParts(L.door, L));
  return out;
}
