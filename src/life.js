// Things that make the town feel lived in: animals and chimney smoke.
import * as THREE from 'three';
import { part, box, cyl, blob, bake, model } from './build.js';
import { sound } from './sound.js';
const rand = (a, b) => a + Math.random() * (b - a), gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const legs = (g, c, w, l, h) => { for (const x of [-w, w]) for (const z of [-l, l]) part(g, cyl(0.05, 0.05, h, 5), c, x, h / 2, z); };
const KIND = {
  chicken: { speed: 1.2, flee: 5.5, near: 3.2, noise: 'cluck', build(g) {
    const c = Math.random() < 0.5 ? '#f6eed8' : '#a8623f'; part(g, blob(0.19), c, 0, 0.28); part(g, box(0.05, 0.22, 0.16), c, 0, 0.42, -0.2, 0.5); part(g, blob(0.1), c, 0, 0.5, 0.16);
    part(g, box(0.03, 0.1, 0.12), '#d8302a', 0, 0.62, 0.15); part(g, new THREE.ConeGeometry(0.035, 0.1, 4), '#f0a020', 0, 0.49, 0.29, Math.PI / 2); for (const x of [-0.07, 0.07]) part(g, box(0.02, 0.16, 0.02), '#f0a020', x, 0.08);
  } },
  goose: { speed: 1, flee: 3.5, near: 2.6, noise: 'honk', build(g) {
    part(g, blob(0.27), '#ffffff', 0, 0.36).scale.z = 1.3; part(g, cyl(0.05, 0.08, 0.5, 6), '#ffffff', 0, 0.68, 0.26, 0.2); part(g, blob(0.1), '#ffffff', 0, 0.94, 0.33); part(g, box(0.07, 0.05, 0.16), '#f0902a', 0, 0.92, 0.46); for (const x of [-0.1, 0.1]) part(g, box(0.03, 0.2, 0.05), '#f0902a', x, 0.1);
  } },
  pig: { speed: 0.8, flee: 4.5, near: 2.6, noise: 'oink', build(g) {
    const c = '#eba6a0', d = '#d9837d'; part(g, blob(0.42), c, 0, 0.5).scale.set(0.85, 0.8, 1.25); part(g, blob(0.24), c, 0, 0.56, 0.52); part(g, cyl(0.11, 0.11, 0.1, 8), d, 0, 0.52, 0.76, Math.PI / 2);
    for (const x of [-0.14, 0.14]) { part(g, box(0.12, 0.12, 0.04), d, x, 0.78, 0.5); part(g, box(0.04, 0.05, 0.03), '#241c18', x * 0.7, 0.64, 0.73); } legs(g, d, 0.2, 0.28, 0.25);
  } },
  lamb: { speed: 0.7, flee: 5, near: 2.4, shy: 7, noise: 'baa', build(g) {
    const c = '#3c3438'; part(g, blob(0.45), '#f3eee2', 0, 0.78).scale.z = 1.35; part(g, blob(0.3), '#ffffff', 0, 1, -0.1); part(g, box(0.22, 0.26, 0.32), c, 0, 0.95, 0.68); part(g, blob(0.17), '#ffffff', 0, 1.1, 0.58);
    for (const x of [-0.17, 0.17]) { part(g, box(0.14, 0.05, 0.08), c, x, 1, 0.58); part(g, box(0.03, 0.05, 0.05), '#ffffff', x * 0.68, 1, 0.8); } legs(g, c, 0.2, 0.33, 0.45);
  } },
  dove: { speed: 0.7, flee: 6, near: 5, flies: true, noise: 'flap', build(g) { part(g, blob(0.14), '#e9edf2', 0, 0.2).scale.z = 1.4; part(g, blob(0.075), '#cfd6de', 0, 0.35, 0.15); part(g, box(0.4, 0.03, 0.16), '#ffffff', 0, 0.25); part(g, box(0.1, 0.03, 0.2), '#cfd6de', 0, 0.2, -0.24); } },
};
const HERDS = [['lamb', -56, 63, 7, 7], ['lamb', -9, 8, 5, 5], ['lamb', 18, -44, 6, 5], ['lamb', 66, -14, 5, 5], ['lamb', 64, 30, 6, 5], ['lamb', -66, -38, 6, 5], ['lamb', 14, 108, 6, 5], ['chicken', 91, 45, 9, 7], ['chicken', -82, 45, 7, 6], ['chicken', -4, 30, 5, 4], ['pig', 110.5, 112, 2.5, 3], ['pig', 80, 72, 7, 2], ['goose', -27, 82, 6, 6], ['dove', 0, -9, 6, 8], ['dove', 0, -31, 4, 6], ['dove', 70, -50, 5, 6]];

export class Life {
  constructor(scene, field, nav, ram) {
    Object.assign(this, { nav, ram, field, herd: [], quiet: 0 });
    for (const [kind, x, z, r, n] of HERDS) for (let i = 0; i < n; i++) {
      const g = new THREE.Group(); KIND[kind].build(g); const m = model(bake(g)); m.scale.setScalar(rand(0.85, 1.15) * (kind === 'lamb' ? 0.72 : 1)); scene.add(m);
      this.herd.push({ kind, k: KIND[kind], m, x: x + rand(-r, r) * 0.7, z: z + rand(-r, r) * 0.7, y: 0, home: { x, z }, r, yaw: rand(0, 6), t: rand(0, 4), go: false, scare: 0, phase: rand(0, 6) });
    }
    this.puffs = new THREE.InstancedMesh(blob(0.55), new THREE.MeshLambertMaterial({ color: '#e8e4dc', transparent: true, opacity: 0.4, flatShading: true }), field.chimneys.length * 5);
    this.puffs.frustumCulled = false; scene.add(this.puffs); this.o = new THREE.Object3D();
  }
  flock(p) { let n = 0; for (const c of this.herd) if (c.kind === 'lamb' && gap(c, p) < 5) n++; return n >= 2; } // black among the white, but one of the flock
  step(dt) {
    const p = this.ram.pos; this.quiet -= dt;
    for (const c of this.herd) {
      c.t -= dt; c.scare -= dt;
      if (this.ram.speed > (c.k.shy ?? 3) && !this.ram.hidden && gap(c, p) < c.k.near * (this.ram.speed > 7 ? 1.5 : 1)) {
        if (c.scare <= 0 && this.quiet <= 0) { sound[c.k.noise](); this.quiet = 0.25; } c.scare = c.k.flies ? 3.5 : 1.3; c.yaw = Math.atan2(c.x - p.x, c.z - p.z) + rand(-0.15, 0.15);
      }
      const scared = c.scare > 0; if (!scared && c.t <= 0) { c.go = !c.go; c.t = c.go ? rand(1, 3) : rand(1, 5); if (c.go) c.yaw = gap(c, c.home) > c.r ? Math.atan2(c.home.x - c.x, c.home.z - c.z) : rand(0, 6.3); }
      const d = c.kind === 'lamb' && this.ram.grazing && !scared ? gap(c, p) : 0; // lambs drift over to a grazing ram, and hide him
      if (d && d < 16) { c.go = d > 2.2; c.t = 0.5; c.yaw = Math.atan2(p.x - c.x, p.z - c.z); }
      c.moving = scared || c.go; if (c.k.flies) c.y += ((scared ? 5 : 0) - c.y) * Math.min(1, dt * 1.5);
      if (c.moving) { const s = (scared ? c.k.flee : d ? 2.2 : c.k.speed) * dt, x = c.x + Math.sin(c.yaw) * s, z = c.z + Math.cos(c.yaw) * s; if (this.nav.free(x, z)) { c.x = x; c.z = z; } else c.yaw += 2.2; c.phase += dt * (scared ? 22 : 9); }
    }
  }
  draw(time) {
    for (const c of this.herd) { c.m.position.set(c.x, c.y + (c.moving ? Math.abs(Math.sin(c.phase)) * 0.09 : 0), c.z); c.m.rotation.set(!c.moving && !c.k.flies && Math.sin(time * 1.3 + c.phase) > 0.2 ? 0.22 : 0, c.yaw, c.y > 0.4 ? Math.sin(time * 30) * 0.4 : 0); }
    this.field.chimneys.forEach((p, i) => { for (let j = 0; j < 5; j++) {
      const u = (time * 0.13 + j / 5 + i * 0.37) % 1; this.o.position.set(p.x + u * 1.8 + Math.sin(u * 7 + i) * 0.25, p.y + u * 5.5, p.z);
      this.o.scale.setScalar(Math.max(0.01, Math.sin(u * Math.PI) * 0.85)); this.o.updateMatrix(); this.puffs.setMatrixAt(i * 5 + j, this.o.matrix);
    } }); this.puffs.instanceMatrix.needsUpdate = true;
  }
}
