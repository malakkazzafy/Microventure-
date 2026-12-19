// The Giant's bedroom. Units ~ metres (player 1.0 tall). Everything is built from boxes/cylinders/spheres.
// Escape chain:  GOLD key (bookshelf, climb) + red BUTTON up there  ->  opens the pencil-case GATE on the desk
//                SILVER key (brick maze, deepest corner)             ->  cross the pit on pencil/ruler, avoid the ball
//                RUBY key (desk, behind the gate)                    ->  3 keys unlock the giant door.   Toy cars patrol the road.
function makeBox(cx, cy, cz, w, h, d) { return { min: [cx - w / 2, cy - h / 2, cz - d / 2], max: [cx + w / 2, cy + h / 2, cz + d / 2] }; }
function M(color, o = {}) { return Object.assign({ color, tex: -1, scale: 0.25, mode: 0, spec: 0.12, shine: 24, em: 0 }, o); }

const MAZE = [   // '#' toy-brick wall, '.' corridor, 'K' key cell. Entrance: row 0, col 1.
  '#.#########', '#.........#', '#########.#', '#.......#.#', '#.#####.#.#', '#.#...#.#.#',
  '#.#.#.#...#', '#.#.#.#####', '#...#.....#', '#.#######.#', '#########K#', '###########'];
const MAZE_CELL = 1.6, MAZE_X0 = 2.0, MAZE_Z0 = 5.5, MAZE_H = 2.6;
const mazeCenter = (r, c) => [MAZE_X0 + (c + 0.5) * MAZE_CELL, MAZE_Z0 - (r + 0.5) * MAZE_CELL];

function buildLevel() {
  const L = { solids: [], statics: [], hazards: [], keys: [], notes: [], checkpoints: [], jumps: [], spawn: [0, 0.5, 12], killY: -5,
    light: { dir: normalize3([0.55, 0.78, 0.3]), color: [2.3, 1.95, 1.5], sky: [0.5, 0.55, 0.68], ground: [0.34, 0.25, 0.2], fog: [0.86, 0.66, 0.5], fogDensity: 0.009,
      lampPos: [-3, 7.4, -32.4], lampColor: [1.0, 0.7, 0.38] } };
  const add = (mesh, m, mat, cast = true) => L.statics.push({ mesh, m, mat, cast });
  function box(cx, cy, cz, w, h, d, mat, o = {}) {
    if (o.solid !== false) L.solids.push(makeBox(cx, cy, cz, w, h, d));
    add('cube', Mat4.TS(cx, cy, cz, w, h, d), mat, o.cast !== false);
  }
  const block = (cx, cz, w, d, top, mat, o) => box(cx, top / 2, cz, w, top, d, mat, o);
  const jump = (gap, rise, what) => L.jumps.push({ gap, rise, what });

  const WOODF = M([1, 1, 1], { tex: TEX.WOOD_FLOOR, scale: 0.25, spec: 0.3, shine: 50 });
  const WALL = M([1, 1, 1], { tex: TEX.WALLPAPER, scale: 0.125, spec: 0.02 });
  const WOOD = M([1, 1, 1], { tex: TEX.WOOD, scale: 0.2, spec: 0.35, shine: 40 });
  const DARK = M([0.12, 0.1, 0.12]);
  const book = c => M(c, { tex: TEX.BOOK, scale: 0.3, spec: 0.1 });
  const brick = c => M(c, { tex: TEX.BRICK, scale: 0.5, spec: 0.55, shine: 70 });

  // ---- room shell: floor in 4 pieces (pit between), walls, baseboards, window ----
  const flo = (x0, x1, z0, z1) => box((x0 + x1) / 2, -4.5, (z0 + z1) / 2, x1 - x0, 9, z1 - z0, WOODF, { cast: false });
  flo(-20, 20, -18, 14); flo(-20, 20, -34, -24); flo(-20, -6, -24, -18); flo(6, 20, -24, -18);
  box(0, -9.5, -21, 12, 1, 6, DARK, { cast: false });
  const PITW = M([0.1, 0.07, 0.05]);                                                                  // dark pit walls so the drop reads as danger
  box(-5.97, -4.5, -21, 0.04, 9, 6, PITW, { solid: false, cast: false }); box(5.97, -4.5, -21, 0.04, 9, 6, PITW, { solid: false, cast: false });
  box(0, -4.5, -18.03, 12, 9, 0.04, PITW, { solid: false, cast: false }); box(0, -4.5, -23.97, 12, 9, 0.04, PITW, { solid: false, cast: false });
  box(-20.5, 9, -10, 1, 18, 48, WALL, { cast: false }); box(20.5, 9, -10, 1, 18, 48, WALL, { cast: false });
  box(0, 9, -34.5, 42, 18, 1, WALL, { cast: false }); box(0, 9, 14.5, 42, 18, 1, WALL, { cast: false });
  const base = M([0.95, 0.9, 0.82], { tex: TEX.WOOD, scale: 0.2 });
  box(-19.85, 0.35, -10, 0.3, 0.7, 48, base, { solid: false, cast: false }); box(19.85, 0.35, -10, 0.3, 0.7, 48, base, { solid: false, cast: false });
  box(0, 0.35, -33.85, 40, 0.7, 0.3, base, { solid: false, cast: false }); box(0, 0.35, 13.85, 40, 0.7, 0.3, base, { solid: false, cast: false });
  box(19.9, 10, -6, 0.2, 6, 8, M([1, 0.96, 0.82], { em: 1 }), { solid: false, cast: false });                 // glowing window
  for (const [y, h, z, d] of [[7, 0.4, -6, 8.6], [13, 0.4, -6, 8.6], [10, 0.25, -6, 8.6]]) box(19.8, y, z, 0.4, h, d, WOOD, { solid: false, cast: false });
  box(19.8, 10, -10, 0.4, 6.2, 0.4, WOOD, { solid: false, cast: false }); box(19.8, 10, -2, 0.4, 6.2, 0.4, WOOD, { solid: false, cast: false });
  box(19.8, 10, -6, 0.3, 6, 0.3, WOOD, { solid: false, cast: false });

  // ---- toy road (cars) and rug ----
  box(0, 0.02, 8.5, 40, 0.04, 3.2, M([0.22, 0.22, 0.26]), { solid: false, cast: false });
  for (let x = -18; x <= 18; x += 3) box(x, 0.045, 8.5, 1.5, 0.02, 0.18, M([1, 0.95, 0.6]), { solid: false, cast: false });
  box(-4, 0.025, -6, 8, 0.05, 11, M([1, 1, 1], { tex: TEX.RUG, scale: 0.2, spec: 0.02 }), { solid: false, cast: false });

  // ---- GOLD key: bookshelf (stack of books to climb) ----
  const stack = (cx, cz, w, d, top, i) => {
    L.solids.push(makeBox(cx, top / 2, cz, w, top, d));
    const cols = [[0.85, 0.25, 0.25], [0.25, 0.5, 0.85], [0.3, 0.7, 0.4], [0.9, 0.65, 0.2], [0.6, 0.35, 0.75]];
    const n = Math.ceil(top / 1.0), th = top / n;
    for (let k = 0; k < n; k++) add('cube', Mat4.TS(cx + (((i + k) % 3) - 1) * 0.12, th * (k + 0.5), cz, w, th, d), book(cols[(i + k) % 5]));
  };
  stack(-9, 6, 3, 2.2, 1.0, 0); stack(-13, 6, 3, 2.2, 2.0, 1); stack(-13, 2.4, 3, 2.2, 3.0, 2); stack(-13, -1.3, 3, 2.2, 4.0, 3);
  jump(0, 1.0, 'floor -> book 1'); jump(1.0, 1.0, 'book 1 -> 2'); jump(1.4, 1.0, 'book 2 -> 3'); jump(1.5, 1.0, 'book 3 -> 4'); jump(1.0, 1.0, 'book 4 -> shelf');
  block(-16.7, -6.2, 6.4, 5.6, 5.0, WOOD);                                                         // bookshelf top
  for (let row = 0; row < 3; row++) for (let k = 0; k < 9; k++)                                      // book spines on the shelf front
    box(-13.42, 0.6 + row * 1.6, -8.5 + k * 0.56, 0.12, 1.0 - ((k * 7 + row) % 3) * 0.12, 0.5,
      book([[0.8, 0.3, 0.3], [0.3, 0.5, 0.8], [0.3, 0.7, 0.45], [0.9, 0.7, 0.25]][(k + row) % 4]), { solid: false });
  L.keys.push({ id: 0, name: 'GOLD', pos: [-17.8, 5.9, -7.8], color: [1, 0.8, 0.2], got: false });
  L.button = { pos: [-15.2, 5.0, -4.6], pressed: false, anim: 0 };

  // ---- SILVER key: brick maze ----
  const mcols = [[0.9, 0.3, 0.3], [0.95, 0.65, 0.2], [0.3, 0.7, 0.4], [0.3, 0.55, 0.9], [0.65, 0.4, 0.8]];
  MAZE.forEach((row, r) => {
    let c = 0;
    while (c < row.length) {
      if (row[c] !== '#') { c++; continue; }
      let e = c; while (e < row.length && row[e] === '#') e++;
      box(MAZE_X0 + (c + e) / 2 * MAZE_CELL, MAZE_H / 2, MAZE_Z0 - (r + 0.5) * MAZE_CELL, (e - c) * MAZE_CELL, MAZE_H, MAZE_CELL, brick(mcols[r % 5]));
      c = e;
    }
  });
  const kc = mazeCenter(10, 9); L.keys.push({ id: 1, name: 'SILVER', pos: [kc[0], 1.0, kc[1]], color: [0.75, 0.85, 1], got: false });

  // ---- pit crossing: hexagonal pencil + ruler, flush with the floor ----
  const pencil = (x, c, z0, z1) => {
    const len = Math.abs(z1 - z0), cz = (z0 + z1) / 2, d = 1.2;
    L.solids.push(makeBox(x, -0.52, cz, 0.9, 1.04, len));
    add('hex', Mat4.mul(Mat4.translation(x, -0.52, cz), Mat4.rotationX(Math.PI / 2), Mat4.scaling(d, len, d)), M(c, { spec: 0.4, shine: 50 }));
    add('cone', Mat4.mul(Mat4.translation(x, -0.52, Math.min(z0, z1) - 0.45), Mat4.rotationX(-Math.PI / 2), Mat4.scaling(d, 0.9, d)), M([0.93, 0.78, 0.55]));
    add('cone', Mat4.mul(Mat4.translation(x, -0.52, Math.min(z0, z1) - 0.88), Mat4.rotationX(-Math.PI / 2), Mat4.scaling(0.32, 0.12, 0.32)), M([0.1, 0.1, 0.12]));
    add('cyl', Mat4.mul(Mat4.translation(x, -0.52, Math.max(z0, z1) + 0.12), Mat4.rotationX(Math.PI / 2), Mat4.scaling(d * 0.95, 0.24, d * 0.95)), M([0.75, 0.78, 0.85], { spec: 0.9, shine: 90 }));
    add('cyl', Mat4.mul(Mat4.translation(x, -0.52, Math.max(z0, z1) + 0.38), Mat4.rotationX(Math.PI / 2), Mat4.scaling(d * 0.9, 0.3, d * 0.9)), M([0.95, 0.5, 0.6]));
  };
  pencil(-2, [0.96, 0.76, 0.1], -17.6, -24.4);
  box(3.6, -0.15, -21, 2.2, 0.3, 6.8, M([1, 1, 1], { tex: TEX.RULER, scale: 0.25, spec: 0.5, shine: 60 }));

  // ---- RUBY key: desk (behind the pencil-case gate), toy-block stairs ----
  block(-7.75, -29.75, 12.5, 8.5, 3.6, M([0.9, 0.7, 0.45], { tex: TEX.WOOD, scale: 0.2, spec: 0.4, shine: 45 }));   // desk
  block(6, -28, 3, 3, 1.2, brick([0.9, 0.3, 0.3])); block(1.5, -28, 3, 3, 2.4, brick([0.3, 0.55, 0.9]));
  jump(0, 1.2, 'floor -> brick 1'); jump(1.5, 1.2, 'brick 1 -> 2'); jump(1.5, 1.2, 'brick 2 -> desk');
  box(-11, 3.64, -30, 4, 0.08, 3, book([0.3, 0.45, 0.8]), { solid: false });                       // notebook on desk
  L.keys.push({ id: 2, name: 'RUBY', pos: [-11, 4.6, -30], color: [1, 0.25, 0.3], got: false });
  L.gate = { pos: [-7, 5.1, -29.75], size: [1, 3, 8.5], open: 0, isOpen: false, collider: makeBox(-7, 5.1, -29.75, 1, 3, 8.5) };
  L.solids.push(L.gate.collider);
  box(-3, 3.75, -33, 1.6, 0.3, 1.6, M([0.3, 0.3, 0.35], { spec: 0.6, shine: 60 }), { solid: false });  // lamp
  add('cyl', Mat4.TS(-3, 5.5, -33, 0.25, 3.6, 0.25), M([0.3, 0.3, 0.35], { spec: 0.6 }));
  add('cone', Mat4.mul(Mat4.translation(-3, 7.3, -32.6), Mat4.rotationX(0.3), Mat4.scaling(2.4, 1.6, 2.4)), M([1, 0.8, 0.45], { em: 0.8 }), false);
  L.solids.push(makeBox(-3, 5.5, -33, 0.7, 4, 0.7));

  // ---- bed (set dressing + extra platforming) ----
  block(8.2, -22, 2.4, 2.4, 1.2, brick([0.95, 0.65, 0.2])); jump(0, 1.2, 'floor -> brick 3'); jump(0.6, 1.0, 'brick 3 -> mattress');
  block(15, -23, 9.8, 8, 2.2, M([0.45, 0.65, 0.95], { tex: TEX.FABRIC, scale: 0.3, spec: 0.05 }));
  block(15, -27.3, 9.8, 0.6, 6, WOOD);
  add('sphere', Mat4.TS(15, 3.0, -25.9, 4.0, 1.7, 2.6), M([0.97, 0.97, 1], { spec: 0.05 })); L.solids.push(makeBox(15, 2.75, -25.9, 3.2, 1.1, 2.0));

  // ---- door (dynamic parts drawn by entities) ----
  L.door = { pos: [12, 0, -33.7], size: [5, 9], open: 0, isOpen: false, trigger: makeBox(12, 2, -32.5, 5.4, 4, 3) };
  box(12, 4.7, -33.7, 6.4, 9.4, 0.5, M([0.35, 0.22, 0.12], { tex: TEX.WOOD, scale: 0.2 }), { solid: false, cast: false });

  // ---- checkpoints and notes ----
  L.checkpoints.push({ pos: [-4, 0, -9], active: false, id: 1 }, { pos: [1, 0, -25.3], active: false, id: 2 });
  L.notes.push(
    { pos: [-3, 1.2, 11], title: 'Note 1 - Trapped!', text: 'The Giant shrank me and locked his bedroom door with THREE locks: GOLD, SILVER and RUBY.\n\nHe hid the keys where he reads, where he builds, and where he studies.\n\nWatch the toy road ahead: the cars never stop.' },
    { pos: [-6.5, 1.2, 3], title: 'Note 2 - Where he reads', text: 'GOLD key: on top of the bookshelf. Hop up the stack of books.\n\nThere is a big RED BUTTON up there too. I wonder what it opens...' },
    { pos: [0.5, 1.2, 4.5], title: 'Note 3 - Where he builds', text: 'SILVER key: the deepest corner of the toy-brick maze.\n\nThe entrance is the gap in the top wall. Follow the long way round. Dead ends everywhere!' },
    { pos: [4.5, 1.2, -25.2], title: 'Note 4 - Where he studies', text: 'RUBY key: on the desk, behind his locked PENCIL CASE.\n\nSomething high up on the bookshelf unlocks it. Climb the brick steps to reach the desk, then run to the door!' });

  // ---- hazards ----
  const car = (x0, x1, z, speed, phase, c1, c2) => ({ kind: 'car', x0, x1, z, speed, phase, c1, c2, pos: [x0, 0.7, z], dir: 1,
    update(t) { const len = x1 - x0, s = (t * speed + phase) % (2 * len); this.dir = s < len ? 1 : -1; this.pos[0] = x0 + (s < len ? s : 2 * len - s); },
    aabb() { const [x, y, zz] = this.pos; return makeBox(x, y, zz, 2.4, 1.3, 1.2); } });
  const ball = (x0, x1, z, speed, phase) => ({ kind: 'ball', x0, x1, z, speed, phase, pos: [x0, 0.9, z], roll: 0,
    update(t) { const len = x1 - x0, s = (t * speed + phase) % (2 * len); this.pos[0] = x0 + (s < len ? s : 2 * len - s); this.roll = -this.pos[0] / 0.9; },
    aabb() { const [x, y, zz] = this.pos; return makeBox(x, y, zz, 1.6, 1.6, 1.6); } });
  L.hazards.push(car(-17, 17, 8.5, 7.5, 0, [0.9, 0.2, 0.2], [0.95, 0.85, 0.85]), car(-17, 17, 8.5, 5.5, 40, [0.2, 0.5, 0.9], [0.85, 0.9, 0.95]), ball(-13, 16, -15, 6, 5));
  return L;
}
