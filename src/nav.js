// A grid of where a person can stand, for finding the way across town.
import RAPIER from '@dimforge/rapier3d-compat';
import { TOWN } from './village.js';
const CELL = 1.5, N = Math.ceil(TOWN * 2 / CELL);
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const at = v => Math.max(0, Math.min(N - 1, Math.floor((v + TOWN) / CELL))), mid = i => (i + 0.5) * CELL - TOWN;

export class Nav {
  constructor(field, ram) {
    this.field = field; this.wall = new Uint8Array(N * N); this.soft = new Uint8Array(N * N);
    this.dist = new Int32Array(N * N); this.queue = new Int32Array(N * N);
    const ball = new RAPIER.Ball(0.5), rot = { x: 0, y: 0, z: 0, w: 1 };
    field.world.step(); // so that queries can see the scenery
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) field.world.intersectionsWithShape({ x: mid(i), y: 0.95, z: mid(j) }, rot, ball,
      () => { this.wall[j * N + i] = 1; return false; }, undefined, undefined, undefined, ram.body, c => !field.things.has(c.parent()?.handle));
  }
  free(x, z) { return Math.abs(x) < TOWN && Math.abs(z) < TOWN && !this.wall[at(z) * N + at(x)]; }
  shut(c, soft) { return this.wall[c] || (soft && this.soft[c]); }
  // Obstacles that can move or break. Carts always count; fences and stalls only when he isn't in a hurry.
  mark(hurry) {
    this.soft.fill(0);
    for (const t of this.field.things.values()) {
      const heavy = t.k.mass >= 30; if (!heavy && (hurry || !t.k.fixed)) continue;
      const r = heavy ? 1.5 : t.k.spread ?? 0.6, c = Math.ceil(r / CELL), i0 = at(t.pos.x), j0 = at(t.pos.z);
      for (let j = Math.max(0, j0 - c); j <= Math.min(N - 1, j0 + c); j++) for (let i = Math.max(0, i0 - c); i <= Math.min(N - 1, i0 + c); i++) if (Math.hypot(mid(i) - t.pos.x, mid(j) - t.pos.z) < r) this.soft[j * N + i] = 1;
    }
  }
  nearest(p, soft) {
    const i0 = at(p.x), j0 = at(p.z); let best = -1, d = Infinity;
    for (let r = 0; r < 6 && best < 0; r++) for (let j = Math.max(0, j0 - r); j <= Math.min(N - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(N - 1, i0 + r); i++) {
      const c = j * N + i, e = Math.hypot(mid(i) - p.x, mid(j) - p.z); if (!this.shut(c, soft) && e < d) { d = e; best = c; }
    }
    return best;
  }
  clearLine(a, b, soft) {
    const x0 = mid(a % N), z0 = mid(a / N | 0), dx = mid(b % N) - x0, dz = mid(b / N | 0) - z0, n = Math.ceil(Math.hypot(dx, dz) / 0.4);
    for (let i = 1; i <= n; i++) if (this.shut(at(z0 + dz * i / n) * N + at(x0 + dx * i / n), soft)) return false;
    return true;
  }
  steps(c, soft, visit) { // neighbours, without cutting corners
    const i = c % N, j = c / N | 0;
    for (const [di, dj] of STEPS) {
      const x = i + di, y = j + dj; if (x < 0 || y < 0 || x >= N || y >= N || this.shut(y * N + x, soft)) continue;
      if (di && dj && (this.shut(j * N + x, soft) || this.shut(y * N + i, soft))) continue;
      visit(y * N + x);
    }
  }
  // The next point to walk towards on the way from a to b. Null if there's no way through.
  next(a, b, soft = false) {
    const goal = this.nearest(b, soft), start = this.nearest(a, soft); if (goal < 0 || start < 0) return null;
    if (goal === start) return { x: b.x, z: b.z };
    const { dist, queue } = this; let tail = 1; dist.fill(-1); dist[goal] = 0; queue[0] = goal;
    for (let h = 0; h < tail && dist[start] < 0; h++) { const c = queue[h]; this.steps(c, soft, m => { if (dist[m] < 0) { dist[m] = dist[c] + 1; queue[tail++] = m; } }); }
    if (dist[start] < 0) return null;
    let c = start, best = start;
    for (let k = 0; k < 9 && c !== goal; k++) {
      let to = c; this.steps(c, soft, m => { if (dist[m] >= 0 && dist[m] < dist[to]) to = m; });
      if (to === c || (k && !this.clearLine(start, to, soft))) break; c = best = to;
    }
    return { x: mid(best % N), z: mid(best / N | 0) };
  }
}
