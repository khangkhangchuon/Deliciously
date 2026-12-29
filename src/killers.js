// Everyone who isn't a priest but would still like a word with you. Each one spoils a different way of being safe.
import * as THREE from 'three';
import { KILLERS as K } from './tune.js';
import { part, glow, box, cyl, blob, cross } from './build.js';
import { Foe, pick, gap, wrap, rand, make } from './foe.js';
import { TOWN, taken } from './village.js';
import { sound } from './sound.js';

const face = (g, skin, y = 0.2) => { part(g, blob(0.26), skin, 0, y); part(g, box(0.09, 0.11, 0.13), skin, 0, y - 0.03, 0.28); for (const s of [-1, 1]) { part(g, box(0.05, 0.07, 0.03), '#241c18', s * 0.1, y + 0.04, 0.24); part(g, box(0.13, 0.04, 0.04), '#5a3520', s * 0.1, y + 0.13, 0.24, 0, 0, s * 0.35); } };
const legsOf = (root, color, y = 0.5, w = 0.15) => [-1, 1].map(s => make(g => { part(g, cyl(0.1, 0.09, 0.46, 6), color, 0, -0.2); part(g, box(0.16, 0.12, 0.3), '#2b2018', 0, -0.44, 0.05); }, root, s * w, y));
const beast = (root, color, k, h) => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => make(g => part(g, cyl(0.06 * k, 0.045 * k, h, 5), color, 0, -h / 2), root, x * 0.17 * k, h, z * 0.42 * k));

// Thinks you are dinner. Looking like a nice quiet sheep only makes it worse.
export class Butcher extends Foe {
  constructor(P, x, z) {
    super(P, 'Gristle the Butcher', x, z); this.key = 'butcher'; this.tip = 'He cannot strike while a villager is near. Run to a crowd, and never graze alone.'; this.fate = 'hath made thee into chops'; this.go('patrol'); const r = this.root;
    this.body = make(g => { part(g, cyl(0.34, 0.5, 0.9, 9), '#8a4a40', 0, 0.95); part(g, blob(0.47), '#8a4a40', 0, 0.85, 0.08); part(g, box(0.66, 0.95, 0.07), '#f3ead8', 0, 0.8, 0.5, -0.08); for (const [x, y] of [[-0.15, 0.9], [0.12, 0.7], [0.05, 1.05]]) part(g, blob(0.07, 0), '#c0392f', x, y, 0.54); }, r);
    this.head = make(g => { face(g, '#f0b89a'); part(g, box(0.34, 0.09, 0.08), '#5a3520', 0, 0.09, 0.27); part(g, cyl(0.24, 0.27, 0.12, 9), '#f3ead8', 0, 0.43); }, r, 0, 1.42);
    this.arms = [-1, 1].map(s => make(g => { part(g, cyl(0.12, 0.13, 0.5, 7), '#f0b89a', 0, -0.2); part(g, blob(0.12), '#f0b89a', 0, -0.48); if (s > 0) { part(g, cyl(0.035, 0.035, 0.25, 6), '#6f4a2d', 0, -0.52, 0.12, Math.PI / 2); part(g, box(0.04, 0.26, 0.4), '#d5dae0', 0, -0.48, 0.42); } }, r, s * 0.46, 1.32)); this.legs = legsOf(r, '#4a3a30');
  }
  lure(p) { if (this.hunting() || this.helpless()) return false; this.speak(['What was that?', 'Hm? A bell?']); this.cool = 5; this.go('patrol', 14, { x: p.x, z: p.z }); return true; }
  watched() { return !this.P.hue && this.P.all.some(v => !v.asleep() && gap(v.pos, this.P.ram.pos) < K.butcher.witness); }
  hunting() { return this.state === 'warn' || this.state === 'chase'; }
  helpless() { return super.helpless() || this.state === 'leave'; }
  doing() { return this.state === 'stalk' ? ' (thinks thou art mutton)' : this.state === 'act' ? ' (being watched)' : this.state === 'leave' ? ' (off to bed)' : super.doing(); }
  step(dt) {
    this.begin(dt); const P = this.P, ram = P.ram, d = gap(ram.pos, this.pos), tasty = !ram.hidden && (P.innocent() || P.meek()), sees = this.spots(tasty ? K.butcher.smell : K.butcher.sight * (P.hue ? 2 : 1));
    if (P.part === 'night' && this.state !== 'leave') { this.speak(['Bed. I dream of chops.']); this.go('leave', 45, [...P.gates].sort((a, b) => gap(a, this.pos) - gap(b, this.pos))[0]); }
    switch (this.state) {
      case 'patrol': if (sees && this.cool <= 0) { this.speak(tasty ? ['What a lovely little lamb...', 'Hello, Sunday.'] : ['That one hath good legs.', 'Mutton. Walking about!']); return this.go('stalk', 14); } if (!this.goal) this.go('patrol', 50, pick(P.all).pos.clone()); if (this.walk(this.goal, 2.4, dt) < 3 || this.t <= 0) this.go('patrol'); break;
      case 'stalk': if (!sees || this.t <= 0) { this.cool = 6; return this.go('patrol'); } this.walk(ram.pos, tasty ? 4.4 : 3.6, dt); if (d < 9) { if (this.watched()) return this.go('act', 6); this.speak(['Hold still, chops!', 'DINNER!']); sound.sharpen(); this.go('warn', K.butcher.warning); } break;
      case 'leave': if (this.walk(this.goal, 4.4, dt) < 3 || this.t <= 0) P.dismiss(this); break;
      case 'act': this.look(ram.pos, dt); if (this.wordsT <= -1) this.speak(['Lovely weather!', 'Nothing. No cleaver. Good day!', 'I was only... counting it.']); if (!this.watched() && sees) { sound.sharpen(); return this.go('warn', K.butcher.warning); } if (this.t <= 0) { this.cool = 12; this.go('patrol'); } break;
      case 'warn': this.look(ram.pos, dt); if (this.t <= 0) { this.lost = 0; this.go('chase', 12); } break;
      case 'chase': if (this.watched()) return this.go('act', 5); this.lost = this.open(ram.pos) && !ram.hidden ? 0 : this.lost + dt; if (this.lost > 3.5 || this.t <= 0) { this.speak(['Another day, chops.']); this.cool = 8; return this.go('patrol'); }
        this.walk(ram.pos, K.butcher.chase, dt, true); if (gap(ram.pos, this.pos) < 1.2 && this.low() && !ram.hidden) P.caught(this); break;
      case 'flee': this.bolt(6.5, dt); if (this.t <= 0) this.go('patrol'); break;
      case 'stun': if (this.t <= 0) this.go('patrol'); break;
    }
  }
  hit(kind) { if (kind === 'hive' || kind === 'wolf') { if (this.state !== 'flee') this.speak(['AAAH!', 'Not me! I am mostly gristle!']); this.go('flee', 5); } else super.hit(kind); }
  draw(dt, alpha, time) {
    this.place(alpha); this.phase += dt * (this.speed ? 3 + this.speed * 1.6 : 2); const s = Math.sin(this.phase), hunt = this.hunting();
    this.root.position.y = this.speed ? Math.abs(s) * 0.08 : 0; this.body.rotation.z = this.speed ? s * 0.07 : 0; this.legs.forEach((l, i) => { l.rotation.x = this.speed ? s * (i ? 0.7 : -0.7) : 0; });
    this.arms[1].rotation.x = hunt ? -2.5 + Math.sin(time * 13) * 0.45 : this.state === 'act' ? 0.9 : s * 0.3; this.arms[0].rotation.x = this.state === 'act' ? -2.6 + Math.sin(time * 9) * 0.3 : -s * 0.3; this.head.rotation.z = this.state === 'stun' ? Math.sin(time * 12) * 0.3 : 0;
  }
}

// Comes over the wall every night. Hates light, so the lanterns that give you away also keep you alive.
export class Wolf extends Foe {
  constructor(P, x, z) {
    super(P, 'the Wolf', x, z); this.key = 'wolf'; this.tall = 1.5; this.tip = 'It fears light. Stand by a lit doorway, or run past one.'; this.fate = 'hath wolfed thee down'; this.go('prowl', 2); const c = '#6d737c', r = this.root;
    this.body = make(g => { part(g, blob(0.36), c, 0, 0.8, 0.1).scale.set(0.8, 0.9, 1.5); part(g, blob(0.27), '#8a9099', 0, 0.86, 0.42); part(g, cyl(0.03, 0.12, 0.7, 6), c, 0, 0.85, -0.72, -1.1); }, r);
    this.head = make(g => { part(g, blob(0.23), c, 0, 0); part(g, box(0.17, 0.15, 0.32), '#8a9099', 0, -0.05, 0.28); part(g, blob(0.05, 0), '#1a1518', 0, 0, 0.45); for (const s of [-1, 1]) { part(g, new THREE.ConeGeometry(0.08, 0.2, 4), c, s * 0.13, 0.24, -0.04); glow(g, blob(0.045, 0), '#ffe04a', s * 0.1, 0.07, 0.19); part(g, box(0.025, 0.08, 0.025), '#ffffff', s * 0.06, -0.15, 0.4); } }, r, 0, 1.05, 0.72); this.legs = beast(r, '#565c64', 1, 0.62);
  }
  hunting() { return this.state === 'howl' || this.state === 'chase'; }
  helpless() { return this.state === 'flee' || this.state === 'leave'; }
  lose(t) { this.blind = t; if (this.hunting()) this.go('skulk', t + 1); }
  lure(p) { if (this.hunting() || this.helpless()) return false; this.go('heed', 9, { x: p.x, z: p.z }); return true; }
  doing() { return this.state === 'skulk' ? ' (waiting for the dark)' : this.state === 'leave' ? ' (going home)' : super.doing(); }
  step(dt) {
    this.begin(dt); const P = this.P, ram = P.ram, d = gap(ram.pos, this.pos), lit = P.lit(ram.pos);
    if (P.part !== 'night' && this.state !== 'leave') this.go('leave', 14, pick(P.gates));
    if (P.lit(this.pos) && this.state !== 'leave' && this.state !== 'flee') { this.speak(['*whimper*'], 1.4); this.yaw += Math.PI; return this.go('flee', 1.6); }
    for (const c of P.life.herd) if (c.kind === 'lamb' && c.scare <= 0 && gap(c, this.pos) < 6) { c.scare = 1.5; c.yaw = Math.atan2(c.x - this.pos.x, c.z - this.pos.z); }
    for (const f of P.foes) if (f.constructor === Butcher && gap(f.pos, this.pos) < 7 && !f.helpless()) f.hit('wolf');
    switch (this.state) {
      case 'prowl': this.walk(ram.pos, 4.6, dt); if (d < K.wolf.sight * (P.hue ? 2 : 1) && !lit && this.spots(K.wolf.sight * 2)) { sound.howl(); this.speak(['Awoooo!'], 0.4); this.go('howl', K.wolf.warning); } else if (lit && d < 22) this.go('skulk', 3); break;
      case 'heed': if (this.walk(this.goal, 5, dt) < 2 || this.t <= 0) this.go('prowl'); break;
      case 'skulk': this.look(ram.pos, dt); if (d < 13) { this.yaw = Math.atan2(this.pos.x - ram.pos.x, this.pos.z - ram.pos.z); this.bolt(3, dt); } if (!lit || this.t <= 0) this.go('prowl'); break;
      case 'howl': this.look(ram.pos, dt); if (this.t <= 0) this.go('chase', 11); break;
      case 'chase': if (lit || ram.hidden || this.t <= 0 || !this.low()) return this.go('skulk', 5); this.walk(ram.pos, K.wolf.chase, dt); if (gap(ram.pos, this.pos) < 1.2) P.caught(this); break;
      case 'flee': this.bolt(8, dt); if (this.t <= 0) this.go('prowl'); break;
      case 'leave': if (this.walk(this.goal, 9, dt) < 3 || this.t <= 0) P.dismiss(this); break;
    }
  }
  hit() { this.speak(['*yelp*'], 1.4); this.go('flee', 4); }
  draw(dt, alpha) { this.place(alpha); this.phase += dt * (this.speed ? 4 + this.speed * 1.7 : 2); const s = Math.sin(this.phase), k = Math.min(1, this.speed / 5); this.legs.forEach((l, i) => { l.rotation.x = s * 0.8 * k * (i === 0 || i === 3 ? 1 : -1); }); this.root.position.y = k * Math.abs(s) * 0.1; this.head.rotation.x = this.state === 'howl' ? -1 : 0.15; }
}

// Leaps between rooftops. His line of aim is real: anything solid stops it, and it hits whoever is on it.
export class Archer extends Foe {
  constructor(P, x, z) {
    super(P, 'Quill the Archer', x, z); this.key = 'archer'; this.tip = 'When the red line finds thee, get behind something or change direction.'; this.fate = 'hath put an arrow in thy rump'; const r = this.root, G = '#3f6b3a';
    this.perches = P.perches; this.pos.copy(this.perch(P.ram.pos)); this.prev.copy(this.pos); this.go('watch', 3);
    this.body = make(g => { part(g, cyl(0.2, 0.32, 0.7, 8), G, 0, 0.88); part(g, cyl(0.31, 0.32, 0.07, 8), '#5b3a22', 0, 0.68); part(g, cyl(0.08, 0.08, 0.5, 6), '#8a5a2a', -0.16, 1.05, -0.26, 0, 0, 0.3); for (let i = 0; i < 3; i++) part(g, box(0.03, 0.14, 0.08), '#e8e0d0', -0.27 + i * 0.05, 1.36, -0.26); }, r);
    this.head = make(g => { face(g, '#e6b98f'); part(g, new THREE.ConeGeometry(0.3, 0.3, 7), G, 0, 0.47, -0.02, -0.15); part(g, box(0.03, 0.32, 0.09), '#d8302a', 0.18, 0.62, -0.08, -0.6); }, r, 0, 1.24); this.legs = legsOf(r, '#5a4a38');
    this.arms = [-1, 1].map(s => make(g => { part(g, cyl(0.07, 0.09, 0.44, 6), G, 0, -0.18); if (s < 0) for (const k of [-1, 1]) part(g, box(0.05, 0.05, 0.62), '#6f4a2d', 0, -0.44 + 0.08, k * 0.28, k * 0.35); }, r, s * 0.28, 1.14));
    this.line = new THREE.Mesh(box(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, depthWrite: false, fog: false })); this.line.frustumCulled = false; this.line.visible = false; P.scene.add(this.line); this.at = new THREE.Vector3();
  }
  gone() { super.gone(); this.P.scene.remove(this.line); }
  hunting() { return this.state === 'aim'; }
  lose(t) { this.blind = t; if (this.hunting()) this.go('watch', t); }
  count() { return this.state !== 'aim' ? null : this.t > K.archer.commit ? Math.ceil(this.t - K.archer.commit) : 0; } // 3, 2, 1, then 0: dodge now
  doing() { return this.state === 'aim' ? ' TAKES AIM!' : this.state === 'stun' ? ' (helpless)' : ' (on the rooftops)'; }
  perch(p) { const ok = this.perches.filter(q => { const d = gap(q, p); return d > 15 && d < 38 && gap(q, this.pos) > 4; }); return pick(ok.length ? ok : this.perches); }
  low() { return true; }
  step(dt) {
    this.begin(dt); const P = this.P, ram = P.ram, d = gap(ram.pos, this.pos);
    switch (this.state) {
      case 'watch': this.look(ram.pos, dt); if (this.t > 0) break; if (d < K.archer.range && !P.innocent() && this.spots(K.archer.range)) { this.speak(['I have thee...', 'Wait for it...']); sound.draw(); this.at.copy(ram.pos); this.told = null; this.go('aim', K.archer.aim); } else if (this.t < -2.5) { this.from = this.pos.clone(); this.go('leap', 0, this.perch(ram.pos)); this.span = Math.max(0.5, gap(this.goal, this.from) / 14); this.t = this.span; } break;
      case 'leap': { const u = 1 - Math.max(0, this.t) / this.span; this.look(this.goal, dt); this.pos.lerpVectors(this.from, this.goal, u); this.pos.y += Math.sin(u * Math.PI) * 5; this.speed = 8; if (this.t <= 0) { this.pos.copy(this.goal); this.go('watch', 0.8); } break; }
      case 'aim': { // follows you, then commits a moment before he looses
        this.look(ram.pos, dt); if (ram.hidden) return this.go('watch', 1.5);
        const n = this.count(); if (n !== this.told) { this.told = n; sound.tick(n === 0); }
        if (this.t > K.archer.commit) { const v = ram.body.linvel(); this.at.set(ram.pos.x + v.x * K.archer.commit, ram.pos.y, ram.pos.z + v.z * K.archer.commit); } else if (this.t <= 0) this.loose(); break;
      }
      case 'stun': if (this.t <= 0) this.go('watch', 1); break;
    }
  }
  loose() {
    const P = this.P, from = new THREE.Vector3(this.pos.x, this.pos.y + 1.3, this.pos.z), dir = this.at.clone().sub(from).normalize(), r = this.ray; r.origin = from; r.dir = dir; sound.arrow(); this.go('watch', K.archer.rest);
    const wall = P.field.world.castRayAndGetNormal(r, 60, true, undefined, undefined, undefined, P.ram.body, c => c.parent()?.handle !== undefined), reach = wall ? wall.timeOfImpact : 60, near = p => { const v = new THREE.Vector3(p.x, p.y + 0.1, p.z).sub(from), k = v.dot(dir); return k > 0 && k < reach + 0.7 ? v.addScaledVector(dir, -k).length() : 99; };
    if (!P.ram.hidden && near(P.ram.pos) < 0.6 && !P.gear.arrow()) return P.caught(this);
    for (const f of P.foes) if (f !== this && near({ x: f.pos.x, y: f.pos.y + 0.8, z: f.pos.z }) < 0.8) { f.hit('arrow'); P.ui.note(`${this.name} hath shot ${f.name}! "Sorry!"`); }
    const t = wall && P.field.things.get(wall.collider.parent()?.handle); if (t?.k.pieces) P.field.smash(t, dir.multiplyScalar(6));
  }
  draw(dt, alpha) {
    this.place(alpha); this.phase += dt * 12; const aim = this.state === 'aim'; this.arms[0].rotation.x = aim ? -1.55 : 0; this.arms[1].rotation.x = aim ? -1.3 : 0; this.legs.forEach((l, i) => { l.rotation.x = this.state === 'leap' ? (i ? 0.8 : -0.8) : 0; });
    this.line.visible = aim; if (aim) { const from = this.root.position.clone(); from.y += 1.3; const to = this.at.clone(), locked = this.t < K.archer.commit, w = locked ? 0.13 : 0.06; this.line.position.copy(from).lerp(to, 0.5); this.line.lookAt(to); this.line.scale.set(w, w, from.distanceTo(to)); this.line.material.opacity = this.t < K.archer.commit ? 1 : 0.35 + Math.abs(Math.sin(this.phase)) * 0.4; }
  }
}

// Faster than you, but he can't turn, can't stop, and can't see much through that helmet.
export class Knight extends Foe {
  constructor(P, x, z) {
    super(P, 'Sir Reginald', x, z); this.key = 'knight'; this.tall = 3.4; this.tip = 'He only charges in straight lines. Wait for it, then sidestep.'; this.fate = 'hath run thee through'; this.go('patrol'); const r = this.root, H = '#8a5a34', S = '#b9c0c9';
    this.body = make(g => { part(g, blob(0.55), H, 0, 1.15).scale.set(0.75, 0.8, 1.5); part(g, box(0.95, 0.75, 1.25), '#a8353a', 0, 1.02, -0.05); part(g, cyl(0.16, 0.27, 0.8, 7), H, 0, 1.6, 0.75, 0.6); part(g, box(0.24, 0.28, 0.6), H, 0, 1.98, 1.15, 0.3); part(g, box(0.07, 0.75, 0.3), '#3a2416', 0, 1.75, 0.6, 0.6); part(g, cyl(0.03, 0.1, 0.7, 6), '#3a2416', 0, 1.1, -0.95, -0.5); cross(g, '#f0c040', 0.49, 0.7, 0, 0.5); }, r);
    this.rider = make(g => { part(g, cyl(0.27, 0.3, 0.7, 8), S, 0, 0.35); part(g, box(0.4, 0.5, 0.05), '#a8353a', 0, 0.35, 0.29); part(g, cyl(0.2, 0.22, 0.4, 8), S, 0, 0.92); part(g, box(0.3, 0.05, 0.05), '#1a1518', 0, 0.95, 0.2); part(g, cyl(0.02, 0.09, 0.45, 5), '#d8302a', 0, 1.3, -0.08, -0.3); for (const s of [-1, 1]) { part(g, cyl(0.1, 0.1, 0.5, 6), S, s * 0.36, 0.42, 0.1, -0.6); part(g, cyl(0.1, 0.09, 0.55, 6), S, s * 0.4, -0.15, 0.05); } }, r, 0, 1.5, -0.1);
    this.lance = make(g => { part(g, cyl(0.025, 0.08, 3.2, 7), '#f0e6d0', 0, 1.1); part(g, cyl(0.17, 0.08, 0.2, 8), S, 0, -0.2); }, r, 0.5, 1.9, 0.2); this.legs = beast(r, '#6f4526', 1.5, 0.85);
  }
  hunting() { return this.state === 'warn' || this.state === 'charge'; }
  lure(p) { if (this.hunting() || this.helpless()) return false; this.speak(['What was that?', 'Hm? A bell?']); this.cool = 5; this.go('patrol', 14, { x: p.x, z: p.z }); return true; }
  doing() { return this.state === 'warn' ? ' LOWERS HIS LANCE!' : this.state === 'charge' ? ' CHARGES! SIDESTEP!' : this.state === 'stun' ? ' (clanking)' : ''; }
  step(dt) {
    this.begin(dt); const P = this.P, ram = P.ram, d = gap(ram.pos, this.pos);
    switch (this.state) {
      case 'patrol': if (this.cool <= 0 && !P.innocent() && d > 5 && d < K.knight.sight * (P.hue ? 2 : 1) && this.low() && this.spots(K.knight.sight * 2)) { sound.horn(); this.speak(['HAVE AT THEE!', 'FOR THE LORD OF THE HILL!']); return this.go('warn', K.knight.warning); } if (!this.goal) this.go('patrol', 50, (Math.random() < 0.4 ? ram : pick(P.all)).pos.clone()); if (this.walk(this.goal, 4.8, dt, true) < 4 || this.t <= 0) this.go('patrol'); break;
      case 'warn': this.look(ram.pos, dt); if (this.t <= 0) { this.yaw = Math.atan2(ram.pos.x - this.pos.x, ram.pos.z - this.pos.z); this.go('charge', 3.4); } break;
      case 'charge': {
        this.speed = K.knight.charge; this.barge(this.speed); this.yaw += THREE.MathUtils.clamp(wrap(Math.atan2(ram.pos.x - this.pos.x, ram.pos.z - this.pos.z) - this.yaw), -K.knight.steer * dt, K.knight.steer * dt) * (d > 6 ? 1 : 0);
        const f = k => [this.pos.x + Math.sin(this.yaw) * k, this.pos.z + Math.cos(this.yaw) * k]; if (!P.nav.free(...f(1.6))) { sound.clang(); sound.crack(); this.speak(['Ow.', 'Who put that there?', 'Art thou... two rams?']); P.ram.shake = Math.max(P.ram.shake, d < 15 ? 0.5 : 0); this.cool = 7; return this.go('stun', K.knight.down); }
        [this.pos.x, this.pos.z] = f(this.speed * dt); for (const o of P.foes) if (o !== this && o.pos.y < 2 && gap(o.pos, this.pos) < 1.7 && !o.helpless()) { o.hit('knight'); P.ui.note(`${this.name} hath flattened ${o.name}!`); }
        if (gap(ram.pos, this.pos) < 1.5 && ram.pos.y < 2.4 && !ram.hidden) return P.caught(this); if (this.t <= 0) { this.cool = 4; this.go('patrol'); } break;
      }
      case 'stun': if (this.t <= 0) this.go('patrol'); break;
      case 'flee': this.bolt(8, dt); if (this.t <= 0) this.go('patrol'); break;
    }
  }
  hit(kind) { if (kind === 'hive') { this.speak(['BEES! IN THE HELMET!']); this.go('flee', 6); } else if (kind !== 'arrow') super.hit(kind); }
  draw(dt, alpha, time) {
    this.place(alpha); this.phase += dt * (this.speed ? 3 + this.speed * 1.1 : 1.5); const s = Math.sin(this.phase), k = Math.min(1, this.speed / 5), down = this.state === 'stun';
    this.legs.forEach((l, i) => { l.rotation.x = s * 0.8 * k * (i < 2 ? 1 : -1); }); this.root.position.y = k * Math.abs(s) * 0.15; this.lance.rotation.x += ((this.hunting() ? 1.5 : 0.15) - this.lance.rotation.x) * Math.min(1, dt * 6); this.lance.visible = !down;
    this.rider.position.set(down ? 1.3 : 0, down ? 0.3 : 1.5 + Math.abs(s) * 0.05 * k, down ? 0 : -0.1); this.rider.rotation.set(down ? -1.45 : k * 0.12, down ? Math.sin(time * 8) * 0.12 : 0, 0);
  }
}

// Doesn't bite. Just tells everybody where you are.
export class Hound extends Foe {
  constructor(P, x, z) {
    super(P, 'Biscuit the Hound', x, z); this.key = 'hound'; this.tall = 1.5; this.trail = []; this.trailT = 0; this.sniff = 0; this.friend = 0; this.bark = 0; this.go('track'); const c = '#b0763f', r = this.root;
    this.body = make(g => { part(g, blob(0.28), c, 0, 0.55).scale.set(0.8, 0.85, 1.6); part(g, blob(0.2), '#f3e6d0', 0, 0.5, 0.32); }, r); this.tail = make(g => part(g, cyl(0.02, 0.05, 0.42, 5), c, 0, 0.18), r, 0, 0.65, -0.42);
    this.head = make(g => { part(g, blob(0.19), c); part(g, box(0.14, 0.12, 0.24), '#f3e6d0', 0, -0.05, 0.2); part(g, blob(0.05, 0), '#1a1518', 0, 0, 0.33); for (const s of [-1, 1]) { part(g, box(0.05, 0.26, 0.14), '#7a4a24', s * 0.18, -0.05, 0); part(g, box(0.04, 0.05, 0.03), '#1a1518', s * 0.08, 0.07, 0.17); } }, r, 0, 0.82, 0.5); this.legs = beast(r, '#8f5c2e', 0.75, 0.42);
  }
  chasing() { return this.friend <= 0 && this.state === 'track' && gap(this.P.ram.pos, this.pos) < 9; }
  doing() { return this.friend > 0 ? ` (thy friend for ${Math.ceil(this.friend)}s)` : this.sniff > 0 ? ' (sniffing thee out)' : ' (on thy scent)'; }
  lose(t) { this.trail = []; this.go('stun', t); }
  lure(p) { if (this.friend > 0 || this.state !== 'track') return false; this.go('eat', 11, { x: p.x, z: p.z }); return true; }
  feed(t) { if (this.friend > 0 || gap(t.pos, this.pos) > 14) return false; this.go('eat', 12, t.pos.clone()); this.P.field.remove(t); this.friend = K.hound.friend; this.sniff = 0; this.P.ui.note(`${this.name} loves thee now. Briefly.`); return true; }
  step(dt) {
    this.begin(dt); const P = this.P, ram = P.ram, d = gap(ram.pos, this.pos); this.friend -= dt; this.bark -= dt;
    if ((this.trailT -= dt) <= 0) { this.trailT = 0.5; this.trail.push({ x: ram.pos.x, z: ram.pos.z }); if (this.trail.length > K.hound.behind * 2) this.trail.shift(); }
    if (this.state === 'stun' || this.state === 'flee') { if (this.state === 'flee') this.bolt(6, dt); if (this.t <= 0) this.go('track'); return; }
    if (this.state === 'eat') { if (this.walk(this.goal, 5, dt) < 0.8 && this.t < 8) this.go('track'); return; }
    if (this.friend > 0) { if (d > 3) this.walk(ram.pos, 6, dt); else this.look(ram.pos, dt); return; }
    if (d > 3.2) this.walk(d < 9 ? ram.pos : this.trail[0] ?? ram.pos, K.hound.speed, dt); else this.look(ram.pos, dt);
    if (ram.hidden && d < 5) { this.sniff += dt; if (this.sniff > K.hound.sniff && !ram.hidden.seen) { ram.hidden.seen = true; P.ui.note(`${this.name} hath sniffed thee out! GET OUT!`); P.raise(ram.pos, 60); } } else this.sniff = 0;
    if (d < 9 && this.bark <= 0 && (!P.innocent() || ram.hidden?.seen)) { this.bark = K.hound.bark; sound.bark(); this.speak(['WOOF!', 'Woof! WOOF!', 'Arf!'], 1.6); P.raise(ram.pos, 55); for (const v of P.around(this.pos, 10, v => v.asleep())) v.wake(); }
  }
  hit() { this.speak(['*yelp*'], 1.6); this.go('stun', 4); }
  draw(dt, alpha, time) { this.place(alpha); this.phase += dt * (this.speed ? 5 + this.speed * 2 : 2); const s = Math.sin(this.phase), k = Math.min(1, this.speed / 3); this.legs.forEach((l, i) => { l.rotation.x = s * 0.8 * k * (i === 0 || i === 3 ? 1 : -1); }); this.tail.rotation.set(-0.5, 0, Math.sin(time * (this.friend > 0 ? 22 : 8)) * 0.6); this.head.rotation.x = this.speed && this.friend <= 0 ? 0.5 : -0.1; }
}

// Afraid of nothing.
export class Goose extends Foe {
  constructor(P) {
    const [x, z] = pick([[-24, 78], [10, 26], [86, 60], [-60, 6], [58, -28]]); super(P, 'the Goose', x, z); this.key = 'goose'; this.tall = 1.6; this.home = this.pos.clone(); this.honk = 0; this.go('guard'); const r = this.root;
    this.body = make(g => { part(g, blob(0.36), '#ffffff', 0, 0.5).scale.z = 1.35; part(g, box(0.3, 0.1, 0.3), '#e6e6ea', 0, 0.62, -0.42, 0.4); for (const s of [-1, 1]) part(g, box(0.05, 0.28, 0.07), '#f0902a', s * 0.13, 0.13); }, r); this.wings = [-1, 1].map(s => make(g => part(g, box(0.5, 0.07, 0.46), '#f1f1f5', s * 0.24), r, s * 0.24, 0.6));
    this.head = make(g => { part(g, cyl(0.07, 0.11, 0.62, 6), '#ffffff', 0, 0.25); part(g, blob(0.14), '#ffffff', 0, 0.6, 0.03); part(g, box(0.1, 0.07, 0.24), '#f0902a', 0, 0.58, 0.22); for (const s of [-1, 1]) { part(g, blob(0.03, 0), '#1a1518', s * 0.1, 0.64, 0.1); part(g, box(0.09, 0.03, 0.05), '#8a8a90', s * 0.09, 0.7, 0.1, 0, 0, s * 0.5); } }, r, 0, 0.62, 0.32);
  }
  chasing() { return this.state === 'rage'; }
  doing() { return this.state === 'rage' ? ' (FURIOUS)' : ' (guarding)'; }
  step(dt) {
    this.begin(dt); const P = this.P, ram = P.ram, d = gap(ram.pos, this.pos), in_ = gap(ram.pos, this.home) < K.goose.turf && !ram.hidden && this.low(); this.honk -= dt;
    for (const f of P.foes) if (f !== this && !f.helpless() && f.pos.y < 2 && this.state === 'rage' && gap(f.pos, this.pos) < 1.8) { f.hit('goose'); sound.honk(); this.speak(['HONK!'], 1.5); P.ui.note(`The Goose hath bitten ${f.name}!`); this.go('guard', 4); return; }
    if (this.state === 'guard') { if (in_ && this.t <= 0) { sound.honk(); return this.go('rage'); } if (gap(this.pos, this.home) > 5) this.walk(this.home, 2.5, dt); else this.yaw += Math.sin(this.t) * dt; }
    else if (this.state === 'rage') { if (!in_) return this.go('guard', 1); if (d > 1.7) this.walk(ram.pos, K.goose.speed, dt); else this.look(ram.pos, dt); if (d < 6 && this.honk <= 0) { this.honk = K.goose.honk; sound.honk(); this.speak(['HONK!', 'HONK! HONK!'], 1.5); P.raise(ram.pos, 38); } }
    else if (this.t <= 0) this.go('guard');
  }
  lose() { this.go('guard', 4); }
  hit() { /* nothing */ }
  draw(dt, alpha, time) { this.place(alpha); this.phase += dt * 14; const mad = this.state === 'rage'; this.root.rotation.z = this.speed ? Math.sin(this.phase) * 0.12 : 0; this.wings.forEach((w, i) => { w.rotation.z = mad ? (i ? 1 : -1) * (0.7 + Math.sin(time * 24) * 0.5) : (i ? -1 : 1) * 1.3; }); this.head.rotation.x = mad ? 0.75 : 0; }
}

// Roofs worth standing on.
export function findPerches(field, Ray) {
  const out = []; for (const b of taken) { if (b.tag !== 'building' || Math.abs(b.x) > TOWN - 6 || Math.abs(b.z) > TOWN - 6) continue; const hit = field.world.castRay(new Ray({ x: b.x, y: 60, z: b.z }, { x: 0, y: -1, z: 0 }), 60, true), y = hit ? 60 - hit.timeOfImpact : 0; if (y > 4 && y < 17) out.push(new THREE.Vector3(b.x, y, b.z)); } return out;
}
