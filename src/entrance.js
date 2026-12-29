// Everybody who wants thee dead gets a proper entrance: once a run, the first time thou comest near.
// The world stops, the camera flies to their face, they do their little act, and thou art told how to live.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { ENTRANCE as E } from './tune.js';
import { INTROS } from './intros.js';
import { sound } from './sound.js';
const $ = id => document.getElementById(id), gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), sin = Math.sin, clamp = THREE.MathUtils.clamp;
const ease = u => u * u * (3 - 2 * u), wrap = a => Math.atan2(sin(a), Math.cos(a)), rise = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));
const headOf = f => f.m?.head ?? (f.key === 'knight' ? f.rider : f.head);
// How each is framed: where the face is on the head, how far off the camera stands, and how high.
const SHOT = {
  father: [0.3, 2.5, 0.1], friar: [0.22, 2.3, 0.1], bishop: [0.42, 3, 0.1], butcher: [0.22, 2.4, 0.05], archer: [0.3, 2.3, -0.1], knight: [0.85, 3.4, 0.35], wolf: [0.02, 1.9, 0.05], hound: [0.02, 1.9, 0.12], goose: [0.55, 1.6, 0.05],
};

// t: seconds since the camera arrived. b(part): how that part normally sits. once(name, at): true a single time.
const ACTS = {
  father(f, t, b, once) { const { head, arms } = f.m; head.rotation.x = 0.75 - rise(t, 0.3, 1.6) * 0.85; head.rotation.z = rise(t, 1.9, 2.3) * -0.16; arms[1].rotation.x = -0.25 - rise(t, 2.2, 2.5) * 1.15; if (once('m', 1.9)) sound.mumble(0.45); },
  friar(f, t, b, once) { const { root, head, arms, legs } = f.m, jog = 1 - rise(t, 2.1, 2.5), s = sin(t * 17), puff = 1 - jog; root.position.y = f.pos.y + Math.abs(s) * 0.13 * jog; legs.forEach((l, i) => { l.rotation.x = s * (i ? 1 : -1) * jog; }); arms.forEach((a, i) => { a.rotation.x = -0.9 * jog + s * (i ? -0.7 : 0.7) * jog - 0.35 * puff; }); head.rotation.x = puff * (0.5 + sin(t * 9) * 0.14); head.position.z = b(head).p.z + puff * 0.14; if (once('p', 2.4)) sound.puff(); },
  bishop(f, t, b, once) { const { head, arms } = f.m, chew = 1 - rise(t, 2.3, 2.6), s = sin(t * 13); head.scale.set(1 + s * 0.04 * chew, 1 - s * 0.05 * chew, 1); head.rotation.z = s * 0.05 * chew; head.rotation.x = -rise(t, 2.6, 2.8) * 0.35 + rise(t, 3, 3.3) * 0.4; arms[0].rotation.x = -2.2 * rise(t, 3, 3.4); if (once('c', 0.4) || once('d', 1.3)) sound.mumble(0.4); if (once('g', 2.7)) sound.gulp(); },
  butcher(f, t, b, once) { const [l, r] = f.arms, whet = 1 - rise(t, 1.7, 2), s = sin(t * 11); r.rotation.set(-1.75 + s * 0.2 * whet, 0, -0.45); l.rotation.set(-1.75 - s * 0.2 * whet, 0, 0.45); f.head.rotation.z = rise(t, 1.9, 2.4) * 0.3; f.head.position.z = b(f.head).p.z + rise(t, 1.9, 2.6) * 0.3; if (once('a', 0.2) || once('b', 1)) sound.sharpen(); if (once('m', 2.4)) sound.mumble(0.5); },
  archer(f, t, b, once) { const aim = rise(t, 0.4, 1.1); f.arms[0].rotation.x = -1.55 * aim; f.arms[1].rotation.x = -1.3 * aim; f.arms[1].position.z = b(f.arms[1]).p.z - aim * 0.16; f.head.rotation.z = aim * -0.24; f.root.position.x += sin(t * 31) * 0.006 * aim; if (once('d', 0.5)) sound.draw(); if (once('t', 1.6)) sound.tick(); if (once('u', 2.2)) sound.tick(); },
  knight(f, t, b, once) { const drop = Math.max(rise(t, 0.9, 1.02) * (1 - rise(t, 1.7, 2.1)), rise(t, 2.7, 2.82)); f.lance.visible = true; f.lance.rotation.x = 0.15 + drop * 1.7; f.rider.rotation.x = drop * 0.32; f.rider.rotation.z = sin(t * 34) * 0.05 * (drop > 0.9 ? 1 : 0); if (once('a', 1) || once('b', 2.8)) sound.clang(); if (once('h', 0.1)) sound.horn(); },
  wolf(f, t, b, once) { const up = rise(t, 0.2, 1.3), ah = rise(t, 2, 2.6) * (1 - rise(t, 2.6, 2.7)), choo = rise(t, 2.6, 2.7) * (1 - rise(t, 2.75, 3.3)); f.head.rotation.x = 0.8 - up * 0.75 - ah * 0.55 + choo * 0.8; f.head.position.z = b(f.head).p.z + choo * 0.12; if (once('g', 0.2)) sound.gas(); if (once('c', 2.62)) sound.puff(); },
  hound(f, t, b, once) { const near = rise(t, 0.3, 1.5), sniff = 1 - rise(t, 2.3, 2.5), lick = rise(t, 2.5, 2.7) * (1 - rise(t, 3.1, 3.3)); f.head.position.z = b(f.head).p.z + near * 0.62; f.head.position.y = b(f.head).p.y + sin(t * 23) * 0.025 * near * sniff; f.head.rotation.x = -0.1 - lick * 0.35 + sin(t * 23) * 0.05 * sniff; f.head.rotation.z = lick * 0.3; f.tail.rotation.z = sin(t * 24) * 0.7; if (once('a', 0.8) || once('b', 1.7)) sound.rustle(); if (once('l', 2.6)) sound.gulp(); if (once('w', 3.4)) sound.bark(); },
  goose(f, t, b, once) { const h = rise(t, 2.7, 2.8) * (1 - rise(t, 3.3, 3.6)); f.head.rotation.x = h * 0.4; f.head.position.z = b(f.head).p.z + h * 0.25; f.wings.forEach((w, i) => { w.rotation.z = THREE.MathUtils.lerp((i ? -1 : 1) * 1.3, (i ? 1 : -1) * (0.6 + sin(t * 26) * 0.5), h); }); if (once('h', 2.75)) sound.honk(); },
};
const gloat = (f, t) => { const h = headOf(f), s = Math.abs(sin(t * 7)); h.rotation.x = -0.12 - s * 0.12; h.rotation.z = sin(t * 2.2) * 0.12; f.root.position.y = f.pos.y + s * 0.05; };

export class Entrance {
  constructor(people, hud, sky) { this.P = people; this.hud = hud; this.sky = sky; this.met = new Set(); this.on = null; this.rest = 0; this.v = new THREE.Vector3(); this.eye = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.look = new THREE.Matrix4(); this.up = new THREE.Vector3(0, 1, 0); }
  reset() { this.stop(); this.met.clear(); this.rest = 1.5; }
  // Only while nobody is after thee: in a chase, a face and a few words under the ram are enough.
  watch(dt) {
    const P = this.P, p = P.ram.pos; if (this.on || P.lesson || P.lost || P.won || P.gossip.menu || (this.rest -= dt) > 0 || P.foes.some(f => f.chasing())) return;
    const f = P.foes.filter(f => !this.met.has(f.key) && f.state !== 'leave' && gap(f.pos, p) < E.near[f.key]).sort((a, b) => gap(a.pos, p) - gap(b.pos, p)).find(f => gap(f.pos, p) < 9 || f.open(p)); if (f) this.start(f);
  }
  start(f, how = 'intro') {
    this.stop(); const I = INTROS[f.key], seen = this.hud.known.has(f.key), root = f.root; this.met.add(f.key); this.hud.meet(f.key);
    f.speed = 0; f.prev.copy(f.pos); const s = this.on = { f, how, t: 0, hold: how === 'gloat' ? Infinity : seen ? E.again : E.first, was: f.yaw, base: new Map(), done: new Set() };
    root.traverse(o => s.base.set(o, { p: o.position.clone(), r: o.rotation.clone(), s: o.scale.clone(), v: o.visible })); this.frame(s);
    if (how === 'gloat') return; document.body.classList.add('cine'); $('cname').textContent = f.name; $('crank').textContent = I.rank; $('cline').textContent = `“${I.line}”`; $('cdoes').textContent = I.does; $('cstop').textContent = I.stop; $('cicon').innerHTML = `<svg viewBox="0 0 64 44">${I.icon}</svg>`; const c = $('cine'); c.className = I.harmless ? 'harmless' : ''; void c.offsetWidth; c.classList.add('go'); sound.bell();
  }
  frame(s) { // find an angle on the face with nothing in the way, starting from the ram's side
    const { f } = s, [up, far, lift] = SHOT[f.key], P = this.P, h = headOf(f), toward = Math.atan2(P.ram.pos.x - f.pos.x, P.ram.pos.z - f.pos.z), k = f.root.scale.y;
    const at = new THREE.Vector3(f.pos.x, f.pos.y + (h.position.y + up) * k, f.pos.z), clear = a => { const e = this.spot(at, a, far, lift, h.position.z, f.priest), d = e.clone().sub(at), n = d.length(); d.divideScalar(n); return !P.field.world.castRay(new RAPIER.Ray(at, d), n + 0.3, true, undefined, undefined, undefined, P.ram.body) && (s.how !== 'gloat' || gap(e, P.ram.pos) > 1.1); };
    const o = (s.how === 'gloat' ? [1, -1, 1.6, -1.6, 2.4, -2.4, 0.5, -0.5, 3.1] : [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.1]).find(o => clear(toward + o)) ?? 0;
    s.yaw = toward + o; s.at = at; s.eye = this.spot(at, s.yaw, far, lift, h.position.z, f.priest); // a priest's staff is on his left, so stand to his right
  }
  spot(at, a, far, lift, z, holy) { const b = a + (holy ? -0.3 : 0.2), d = far + z; return new THREE.Vector3(at.x + sin(b) * d, Math.max(0.3, at.y + lift), at.z + Math.cos(b) * d); }
  skip() { const s = this.on; if (s && s.how !== 'gloat' && s.t > 0.35 && s.t < E.sweep + s.hold) s.t = E.sweep + s.hold; }
  stop() {
    const s = this.on; if (!s) return; this.on = null; document.body.classList.remove('cine'); for (const [o, b] of s.base) { o.position.copy(b.p); o.rotation.copy(b.r); o.scale.copy(b.s); o.visible = b.v; }
    s.f.yaw = s.f.prevYaw = s.was; this.rest = E.rest; if (s.how !== 'gloat') this.P.hush = E.hush;
  }
  // After everybody has been drawn as usual, pose the star of the show and fly the camera there.
  draw(dt, camera) {
    const s = this.on; if (!s) return; s.t += dt; const { f } = s, end = E.sweep + s.hold; if (s.t > end + E.sweep) return this.stop();
    if (s.t > end) document.body.classList.remove('cine'); const k = ease(clamp(Math.min(s.t / E.sweep, (end + E.sweep - s.t) / E.sweep), 0, 1)), t = s.t - E.sweep * 0.8;
    f.yaw = f.prevYaw = s.was + wrap(s.yaw - s.was) * k; f.root.rotation.y = f.yaw;
    const once = (n, at) => t >= at && t < at + 0.5 && !s.done.has(n) && !!s.done.add(n); if (t > 0) s.how === 'gloat' ? gloat(f, t) : ACTS[f.key](f, t, o => s.base.get(o), once);
    this.eye.lerpVectors(s.eye, s.at, Math.min(0.12, Math.max(0, t) * 0.03)); this.v.copy(s.at); if (s.how === 'gloat') this.v.y -= 0.35; else this.v.y -= 0.16;
    this.q.setFromRotationMatrix(this.look.lookAt(this.eye, this.v, this.up)); camera.position.lerp(this.eye, k); camera.quaternion.slerp(this.q, k); this.fov = camera.fov; camera.fov += (E.lens - camera.fov) * k; camera.updateProjectionMatrix();
    const l = this.sky.lights[0]; l.position.copy(this.eye).addScaledVector(this.up, 0.7); l.intensity = E.light * k; // so that nobody is introduced in the dark
  }
  before(camera) { if (this.fov) { camera.fov = this.fov; this.fov = 0; } }
}

// A small round picture of everyone, for the hints in a chase. Drawn once, on the big canvas, before anyone can see it.
export function portraits(renderer, people, kinds) {
  const S = 128, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20), out = {}, have = new Map(people.foes.map(f => [f.key, f])), size = renderer.getSize(new THREE.Vector2()), r = renderer.getPixelRatio();
  scene.background = new THREE.Color('#e9d9ae'); scene.add(new THREE.HemisphereLight('#fff6e0', '#8a7a60', 2.2)); const sun = new THREE.DirectionalLight('#fff0cf', 2); sun.position.set(2, 3, 4); scene.add(sun);
  const shadows = renderer.shadowMap.enabled; renderer.setPixelRatio(1); renderer.setSize(S, S, false);
  for (const [key, make] of Object.entries(kinds)) {
    const mine = !have.has(key), f = have.get(key) ?? make(), root = f.root, home = root.parent, [up, far] = SHOT[key], h = headOf(f), p = root.position.clone(), y = root.rotation.y; scene.add(root); root.position.set(0, 0, 0); root.rotation.y = 0;
    const at = new THREE.Vector3(0, (h.position.y + up) * root.scale.y, h.position.z); cam.position.set(0.35, at.y + 0.1, at.z + far * 0.85); cam.lookAt(at); renderer.render(scene, cam);
    const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').drawImage(renderer.domElement, 0, 0, S, S); out[key] = c.toDataURL(); home?.add(root); root.position.copy(p); root.rotation.y = y; if (mine) f.gone();
  }
  renderer.setPixelRatio(r); renderer.setSize(size.x, size.y); renderer.shadowMap.enabled = shadows; return out;
}
