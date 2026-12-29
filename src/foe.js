// What every enemy shares: getting about, looking, talking, being knocked silly.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { bake, model } from './build.js';
import { sound } from './sound.js';
export const pick = a => a[Math.floor(Math.random() * a.length)], gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rand = (a, b) => a + Math.random() * (b - a);
export const make = (fn, to, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); fn(g); const m = model(bake(g)); m.position.set(x, y, z); to.add(m); return m; };

export class Foe {
  constructor(people, name, x, z) {
    this.P = people; this.foe = true; this.title = this.name = name; this.faith = 100;
    this.pos = new THREE.Vector3(x, 0, z); this.prev = this.pos.clone(); this.yaw = this.prevYaw = 0; this.speed = 0; this.phase = 0; this.meter = 0; this.cool = 0; this.blind = 0;
    this.words = ''; this.wordsT = 0; this.pop = ''; this.popT = 0; this.root = new THREE.Group(); people.scene.add(this.root);
    this.ray = new RAPIER.Ray({ x: 0, y: 1.3, z: 0 }, { x: 0, y: 0, z: 1 });
  }
  gone() { this.P.scene.remove(this.root); }
  speak(lines, k = 0.55) { this.words = pick(lines); this.wordsT = 2.6; sound.mumble(k); }
  go(state, t = 0, goal = null) { this.state = state; this.t = t; this.goal = goal; this.way = null; this.wayT = 0; }
  begin(dt) { this.prev.copy(this.pos); this.prevYaw = this.yaw; this.speed = 0; this.t -= dt; this.wordsT -= dt; this.cool -= dt; this.blind -= dt; }
  hunting() { return false; }
  chasing() { return this.hunting(); } // worth telling the player about, deadly or not
  lose(t) { this.blind = Math.max(this.blind, t); if (this.hunting()) { this.speak(['Where did it go?', '*cough* Smoke!']); this.cool = t; this.go('patrol'); } } // smoked out
  lure() { return false; } // a bell rings: true if they go to look
  helpless() { return this.state === 'stun' || this.state === 'flee'; }
  hit() { if (!this.helpless()) { this.speak(['Oof!', 'Who threw that?', 'My good boots!']); this.go('stun', 3); } }
  doing() { return this.hunting() ? '. RUN!' : this.helpless() ? ' (helpless)' : ''; }
  low() { return this.P.ram.pos.y < 1.9; }
  // Is there anything solid between him and a point?
  open(p, eye = 1.3) {
    const y = p.y ?? 0.9, d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z), len = Math.hypot(d, y - eye - this.pos.y) || 1, r = this.ray;
    r.origin = { x: this.pos.x, y: this.pos.y + eye, z: this.pos.z }; r.dir = { x: (p.x - this.pos.x) / len, y: (y - eye - this.pos.y) / len, z: (p.z - this.pos.z) / len };
    return !this.P.field.world.castRay(r, len, true, undefined, undefined, undefined, this.P.ram.body, c => !this.P.field.things.has(c.parent()?.handle));
  }
  spots(range) { const r = this.P.ram; return !r.hidden && this.blind <= 0 && !this.P.gear.smoked(r.pos) && gap(r.pos, this.pos) < range && this.open(r.pos); }
  mood() { return 1; }
  walk(to, speed, dt, hurry = false) {
    const { nav, field } = this.P; this.wayT -= dt;
    if (this.wayT <= 0 || !this.way || gap(this.way, this.pos) < 0.5) {
      this.wayT = 0.35; nav.mark(hurry); this.way = nav.next(this.pos, to, true); this.climbing = !this.way; this.way ??= nav.next(this.pos, to) ?? to; // no way round? clamber over
    }
    if (hurry) this.barge(speed);
    const dx = this.way.x - this.pos.x, dz = this.way.z - this.pos.z, d = Math.hypot(dx, dz), left = gap(to, this.pos); if (d < 0.02) return left;
    speed *= this.mood(); this.speed = this.climbing ? Math.min(speed, 1.6) : speed; const s = Math.min(d, this.speed * dt);
    this.pos.x += dx / d * s; this.pos.z += dz / d * s; this.turn(Math.atan2(dx, dz), dt); return left;
  }
  barge(speed) { for (const t of [...this.P.field.things.values()]) if (t.k.pieces && gap(t.pos, this.pos) < 1 + (t.k.spread ?? 0) * 0.5 && t.pos.y < 2) this.P.field.smash(t, new THREE.Vector3(Math.sin(this.yaw) * speed, 0, Math.cos(this.yaw) * speed)); }
  bolt(speed, dt) { // run blindly, turning at walls
    const f = d => [this.pos.x + Math.sin(this.yaw) * d, this.pos.z + Math.cos(this.yaw) * d]; this.speed = speed;
    if (this.P.nav.free(...f(speed * dt + 1))) { [this.pos.x, this.pos.z] = f(speed * dt); this.yaw += Math.sin(this.t * 3) * 2 * dt; } else this.yaw += 5 * dt;
  }
  turn(a, dt, k = 7) { this.yaw += wrap(a - this.yaw) * Math.min(1, k * dt); }
  look(p, dt) { this.turn(Math.atan2(p.x - this.pos.x, p.z - this.pos.z), dt); }
  place(alpha) { this.root.position.lerpVectors(this.prev, this.pos, alpha); this.root.rotation.y = this.prevYaw + (this.yaw - this.prevYaw) * alpha; }
}
