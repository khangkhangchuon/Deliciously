// The four things the ram can hang on his collar. One at a time, and each works once.
import * as THREE from 'three';
import { GEAR as G } from './tune.js';
import { part, box, cyl, blob, bake, model } from './build.js';
import { sound } from './sound.js';
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), pick = a => a[Math.floor(Math.random() * a.length)];

export const ITEMS = {
  censer: { name: 'smoking censer', use: 'smoke them out', what: 'Leaves a cloud. Whoever chases thee loses thee.', catch: 'Only found in the great church.', count: 1, spots: [[0, -58.5], [-5.4, -47], [5.4, -47], [-5.4, -57], [5.4, -57]], build(g) {
    part(g, blob(0.2), '#f0c040', 0, 0).scale.y = 0.85; part(g, cyl(0.21, 0.21, 0.05, 9), '#a8752a', 0, 0.02); part(g, new THREE.ConeGeometry(0.13, 0.18, 7), '#f0c040', 0, 0.22); part(g, cyl(0.1, 0.14, 0.08, 7), '#a8752a', 0, -0.2);
    for (const s of [-1, 1]) part(g, box(0.02, 0.34, 0.02), '#d9d3c4', s * 0.1, 0.34, 0, 0, 0, s * 0.3); } },
  fleece: { name: 'white fleece', use: 'put on the fleece', what: `Thou art a lamb for ${G.fleece} seconds, even alone.`, catch: 'The Butcher LOVES lamb.', count: 2, spots: [[-98, -20.5], [-84, -5], [-60, 66], [-88, 55], [-70, 90], [66, -9], [-104, 24]], build(g) {
    for (const [x, y, z] of [[0, 0, 0], [0.18, 0.03, 0.08], [-0.18, 0.02, -0.06], [0.05, 0.1, -0.16], [-0.06, 0.09, 0.17]]) part(g, blob(0.17), '#fffdf5', x, y, z); } },
  lid: { name: 'pot lid', use: 'throw away the pot lid', what: 'Sits on thy back and stops one arrow.', catch: 'It clanks, so the priests notice thee sooner.', count: 2, spots: [[27, 14], [-15, -16], [-2, -84], [-100, -84], [-88, -66], [4, 40], [80, 64]], build(g) {
    part(g, cyl(0.34, 0.38, 0.07, 12), '#8f959e'); part(g, cyl(0.2, 0.32, 0.06, 12), '#a9afb8', 0, 0.06); part(g, blob(0.07), '#5b3a22', 0, 0.15); } },
  bell: { name: 'little bell', use: 'throw the little bell', what: 'Throw it, and enemies go to the noise.', catch: 'At night it wakes the sleepers.', count: 2, spots: [[45, 46], [38, 84], [3, 6], [-36, -46], [62, 60], [30, -84], [-50, 30]], build(g) {
    part(g, cyl(0.07, 0.2, 0.26, 9), '#f0c040'); part(g, cyl(0.22, 0.22, 0.05, 9), '#a8752a', 0, -0.13); part(g, blob(0.06, 0), '#5b3a22', 0, -0.18); part(g, new THREE.TorusGeometry(0.07, 0.02, 5, 9), '#a8752a', 0, 0.18); } },
};
const shape = kind => { const g = new THREE.Group(); ITEMS[kind].build(g); return model(bake(g)); };

export class Gear {
  constructor(people) {
    this.P = people; this.lying = []; this.clouds = []; this.thrown = []; this.worn = null;
    const wool = new THREE.Group(); for (let i = 0; i < 22; i++) { const a = i * 2.4, y = -0.9 + i / 21 * 1.8, r = Math.sqrt(Math.max(0, 1 - y * y)); part(wool, blob(0.23), i % 3 ? '#fffdf5' : '#efe9da', Math.cos(a) * r * 0.42, 0.06 + Math.max(-0.1, Math.sin(a) * r * 0.4), y * 0.55); }
    this.wool = model(bake(wool)); people.ram.m.torso.add(this.wool); this.smokeMat = new THREE.MeshLambertMaterial({ color: '#d9d2e2', transparent: true, opacity: 0.6, flatShading: true, depthWrite: false }); this.puff = blob(1.5); this.ringMat = new THREE.MeshBasicMaterial({ color: '#fff1a8', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }); this.ring = new THREE.RingGeometry(0.55, 0.72, 24).rotateX(-Math.PI / 2);
  }
  reset() {
    for (const l of [...this.lying, ...this.clouds, ...this.thrown]) this.P.scene.remove(l.m); this.lying = []; this.clouds = []; this.thrown = []; this.take(null); this.fleece = 0; this.wool.visible = false; this.restock();
  }
  // Used items turn up again somewhere else each time the part of the day changes.
  restock() {
    for (const kind in ITEMS) { let n = ITEMS[kind].count - this.lying.filter(l => l.kind === kind).length - (this.held === kind ? 1 : 0); while (n-- > 0) this.lay(kind); }
  }
  lay(kind) {
    const spots = ITEMS[kind].spots.map(([x, z]) => this.near({ x, z })).filter(p => !this.lying.some(l => gap(l, p) < 3) && gap(p, this.P.ram.pos) > 10); if (spots.length) this.put(kind, pick(spots));
  }
  near(p) { for (let i = 0; i < 80; i++) { const a = i * 2.4, d = i * 0.06, q = { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d }; if (this.P.nav.free(q.x, q.z) && this.P.clear(q)) return q; } return p; }
  put(kind, p, wait = 0) { const m = new THREE.Group(), i = shape(kind), r = new THREE.Mesh(this.ring, this.ringMat); i.scale.setScalar(1.7); m.add(i, r); m.position.set(p.x, 0, p.z); this.P.scene.add(m); this.lying.push({ kind, x: p.x, z: p.z, m, i, wait, known: wait > 0 }); }
  take(kind) {
    this.held = kind; this.worn?.removeFromParent(); this.worn = null; if (!kind) return; const m = this.worn = shape(kind), r = this.P.ram.m;
    if (kind === 'lid') { m.position.set(0, 0.5, -0.1); m.scale.setScalar(1.35); r.torso.add(m); } else { m.position.set(0, -0.2, 0.3); m.scale.setScalar(0.8); r.neck.add(m); }
  }
  here() { const p = this.P.ram.pos; return p.y < 1.9 ? this.lying.find(l => l.wait <= 0 && gap(l, p) < 1.5) : null; }
  grab(l) {
    const old = this.held; this.lying = this.lying.filter(o => o !== l); this.P.scene.remove(l.m); this.take(l.kind); const p = this.P.ram.pos; if (old) this.put(old, { x: p.x, z: p.z }, 3);
    const I = ITEMS[l.kind]; sound.tinkle(); this.P.ui.note(`On thy collar: the ${I.name}. ${I.what}`);
  }
  use(look) {
    const { P, held: kind } = this, r = P.ram; if (!kind || r.hidden || r.flop) return; this.take(null);
    if (kind === 'lid') { this.put('lid', { x: r.pos.x, z: r.pos.z }, 3); return sound.clang(); }
    if (kind === 'fleece') { this.fleece = G.fleece; this.wool.visible = true; sound.rustle(); return P.ui.note('Baa. Thou art a lamb. Do not gallop, and mind the Butcher.'); }
    if (kind === 'censer') {
      const m = new THREE.Group(); for (let i = 0; i < 13; i++) { const s = new THREE.Mesh(this.puff, this.smokeMat), a = i * 2.4, d = i ? 1.1 + i * 0.19 : 0; s.position.set(Math.cos(a) * d, 0.8 + (i % 3) * 0.7, Math.sin(a) * d); m.add(s); }
      m.position.set(r.pos.x, r.pos.y - 0.5, r.pos.z); P.scene.add(m); this.clouds.push({ m, x: r.pos.x, z: r.pos.z, t: G.smoke }); sound.puff();
      let n = 0; for (const f of P.foes) if (gap(f.pos, r.pos) < G.smokeRange) { if (f.hunting()) n++; f.lose(G.dazed); } return P.ui.note(n ? 'They have lost thee in the smoke. GO!' : 'Holy smoke. Nobody can see thee in it.');
    }
    const a = look + Math.PI, m = shape('bell'), from = r.pos.clone(); let d = G.throw; while (d > 2 && !P.nav.free(from.x + Math.sin(a) * d, from.z + Math.cos(a) * d)) d -= 0.5; m.scale.setScalar(1.5); P.scene.add(m); this.thrown.push({ m, from, x: from.x + Math.sin(a) * d, z: from.z + Math.cos(a) * d, t: 0, rung: 0 }); sound.kick();
  }
  smoked(p) { return this.clouds.some(c => gap(c, p) < G.cloud); }
  arrow() { if (this.held !== 'lid') return false; this.take(null); sound.clang(); this.P.ram.shake = 0.5; this.P.ui.note('CLANG! The pot lid took the arrow.'); return true; }
  step(dt) {
    const P = this.P; if (this.fleece > 0 && (this.fleece -= dt) <= 0) { this.wool.visible = false; sound.rustle(); P.ui.note('The fleece falls off. Thou art a black ram again.'); }
    for (const l of this.lying) { l.wait -= dt; if (!l.known && gap(l, P.ram.pos) < G.notice) l.known = true; }
    const l = this.here(); if (l && !this.held && !P.ram.hidden) this.grab(l);
    for (const c of this.clouds) if ((c.t -= dt) <= 0) P.scene.remove(c.m); this.clouds = this.clouds.filter(c => c.t > 0);
    for (const b of this.thrown) {
      b.t += dt; if (b.t >= 0.8 + b.rung * 0.9) { b.rung++; sound.tinkle(); if (b.rung === 1) { let n = 0; for (const f of P.foes) if (gap(f.pos, b) < G.bellRange && f.lure(b)) n++; for (const v of P.around(b, G.wakes, v => v.asleep())) v.wake(); P.ui.note(n ? 'Ding-a-ling! They go to look.' : 'Ding-a-ling! Nobody comes.'); } }
      if (b.rung > 5) P.scene.remove(b.m);
    }
    this.thrown = this.thrown.filter(b => b.rung <= 5);
  }
  draw(time) {
    for (const l of this.lying) { l.i.position.y = 0.95 + Math.sin(time * 2.4 + l.x) * 0.12; l.i.rotation.y = time * 1.5; l.m.children[1].position.y = 0.1; }
    for (const c of this.clouds) { const k = Math.min(1, (G.smoke - c.t) * 4, c.t); c.m.scale.setScalar(Math.max(0.01, k)); c.m.children.forEach((s, i) => { s.rotation.y = time * 0.5 + i; }); }
    for (const b of this.thrown) { const u = Math.min(1, b.t / 0.8); b.m.position.set(b.from.x + (b.x - b.from.x) * u, 0.25 + b.from.y * (1 - u) + Math.sin(u * Math.PI) * 3, b.from.z + (b.z - b.from.z) * u); b.m.rotation.set(u < 1 ? u * 9 : 0, 0, u < 1 ? 0 : Math.sin(time * 30) * 0.4); }
  }
}
