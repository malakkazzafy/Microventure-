// Axis-aligned bounding box (AABB) collision. A box is { min:[x,y,z], max:[x,y,z] }.
const EPS = 1e-6;

function boxOverlap(pos, half, b) {
  for (let i = 0; i < 3; i++)
    if (pos[i] - half[i] >= b.max[i] - EPS || pos[i] + half[i] <= b.min[i] + EPS) return false;
  return true;
}

// Move along ONE axis, then push out of any box we penetrate. Returns true if blocked.
// Resolving one axis at a time is what lets the player slide along walls and land on tops.
function moveAxis(pos, half, axis, delta, boxes) {
  if (delta === 0) return false;
  const steps = Math.max(1, Math.ceil(Math.abs(delta) / 0.1)); // substeps prevent tunnelling through thin slabs
  const d = delta / steps;
  for (let s = 0; s < steps; s++) {
    pos[axis] += d;
    let hit = false;
    for (const b of boxes) {
      if (boxOverlap(pos, half, b)) {
        pos[axis] = d > 0 ? b.min[axis] - half[axis] : b.max[axis] + half[axis];
        hit = true;
      }
    }
    if (hit) return true;
  }
  return false;
}

// Ray vs AABB (slab method). Returns distance along the ray, or Infinity if no hit within maxT.
function raycastBoxes(origin, dir, maxT, boxes) {
  let best = Infinity;
  for (const b of boxes) {
    let tN = -Infinity, tF = Infinity, ok = true;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(dir[i]) < 1e-9) { if (origin[i] < b.min[i] || origin[i] > b.max[i]) { ok = false; break; } continue; }
      let t1 = (b.min[i] - origin[i]) / dir[i], t2 = (b.max[i] - origin[i]) / dir[i];
      if (t1 > t2) [t1, t2] = [t2, t1];
      tN = Math.max(tN, t1); tF = Math.min(tF, t2);
    }
    if (!ok || tN > tF || tF < 0) continue;
    const t = Math.max(tN, 0);
    if (t <= maxT && t < best) best = t;
  }
  return best;
}
