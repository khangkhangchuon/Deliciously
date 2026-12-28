// The priest. He's the only one in town who is right about you. One touch ends the run.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { PRIEST as C, ORDERS as O, DAY } from './tune.js';
import { part, box, cyl, blob, cross, bake, model } from './build.js';
import { kindModel } from './world.js';
import { inWheat } from './village.js';
import { sound } from './sound.js';

const pick = a => a[Math.floor(Math.random() * a.length)], gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const NAMES = ['Ambrose', 'Crispin', 'Ignatius', 'Barnabas', 'Cuthbert', 'Mordecai', 'Theobald'];
const SAY = {
  preach: ['Repent, and be counted!', 'Kneel, my children!', 'Wickedness walks on four legs!', 'Sing! Louder! SING!'], look: ['What is that ram about?', 'Hm. Those eyes...', 'I know thy face, beast.'],
  spot: ['DEVIL! I SEE THEE!', 'THE BEAST! THE BEAST!', 'BEGONE, SATAN!'], lost: ['Where hath it gone?', 'I smell sulphur...', 'Show thyself!'], rush: ['Trouble! I come!', 'Stand aside!'],
  hat: ['MY HAT!', 'NOT THE HAT!'], stun: ['Pah!', 'My good cassock!'], bees: ['BEES! BEES!'], blind: ['Mine eyes!'], stuck: ['Come down from there!', 'Rams do not climb!'], redeem: ['Welcome back, lost lamb.'],
};

export class Priest {
  constructor(people) {
    this.P = people; this.priest = true; this.title = this.name = `Father ${pick(NAMES)}`;
    this.pos = new THREE.Vector3(0, 0, -30); this.prev = this.pos.clone(); this.yaw = this.prevYaw = 0; this.speed = 0; this.phase = 0;
    this.go('patrol', 0); this.meter = 0; this.last = new THREE.Vector3(); this.unseen = 0; this.high = 0; this.blind = 0; this.hasHat = true;
    this.words = ''; this.wordsT = 0; this.pop = ''; this.popT = 0; this.cool = 0; this.faith = 100;
    this.ray = new RAPIER.Ray({ x: 0, y: 1.3, z: 0 }, { x: 0, y: 0, z: 1 }); this.build();
  }
  build() {
    const root = new THREE.Group(), make = (fn, x = 0, y = 0, z = 0, to = root) => { const g = new THREE.Group(); fn(g); const m = model(bake(g)); m.position.set(x, y, z); to.add(m); return m; };
    const BLACK = '#24212b', skin = '#eec4a0';
    const torso = make(g => {
      part(g, cyl(0.24, 0.36, 0.75, 9), BLACK, 0, 0.98); part(g, cyl(0.36, 0.52, 0.62, 9), BLACK, 0, 0.33); part(g, box(0.5, 0.09, 0.3), '#f7f1e3', 0, 1.36);
      for (const s of [-1, 1]) part(g, box(0.12, 1, 0.05), '#7a2fa0', s * 0.13, 0.86, 0.32, -0.12); cross(g, '#f0c040', 0, 0.78, 0.4, 0.3);
    });
    const head = make(g => {
      part(g, blob(0.27), skin, 0, 0.22).scale.y = 1.2; part(g, box(0.08, 0.2, 0.15), '#e0a888', 0, 0.2, 0.29); part(g, box(0.12, 0.2, 0.06), '#cfcac2', 0, -0.05, 0.22);
      for (const s of [-1, 1]) { part(g, blob(0.06, 0), '#ffffff', s * 0.1, 0.29, 0.23); part(g, box(0.035, 0.05, 0.03), '#1a1518', s * 0.1, 0.28, 0.29); part(g, box(0.14, 0.05, 0.05), '#cfcac2', s * 0.1, 0.39, 0.25, 0, 0, s * 0.4); part(g, blob(0.11, 0), '#cfcac2', s * 0.25, 0.25, -0.03); }
    }, 0, 1.4);
    const arms = [-1, 1].map(s => make(g => { part(g, cyl(0.09, 0.14, 0.5, 6), BLACK, 0, -0.22); part(g, blob(0.09), skin, 0, -0.52); }, s * 0.33, 1.3));
    make(g => { part(g, cyl(0.04, 0.04, 1.6, 6), '#6f4a2d', 0, 0.2); cross(g, '#f0c040', 0, 0.9, 0, 0.7); }, 0, -0.5, 0.08, arms[1]);
    const legs = [-1, 1].map(s => make(g => part(g, box(0.16, 0.16, 0.34), '#15131a', 0, -0.3, 0.05), s * 0.15, 0.38));
    const hat = kindModel('hat_priest'); hat.position.y = 0.48; head.add(hat); this.m = { root, torso, head, arms, legs, hat };
    // After dark he carries a lantern. The pool of light is exactly how far he can see.
    const lamp = this.lamp = new THREE.PointLight('#ffb040', 0, DAY.lantern + 5, 1.1); lamp.position.set(0, 1.5, 1.4); root.add(lamp);
    const pool = this.pool = new THREE.Mesh(new THREE.CircleGeometry(DAY.lantern, 28, Math.PI / 2 - 1.15, 2.3).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffc860', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })); pool.position.y = 0.09; pool.visible = false; root.add(pool);
    this.P.scene.add(root);
  }
  say(key) { this.words = pick(SAY[key]); this.wordsT = 2.6; sound.mumble(0.55); }
  sight() { return this.P.part === 'night' && this.state !== 'chase' ? DAY.lantern : C.sight; }
  go(state, t, goal = null) { if (this.hatDown && state !== 'preach') this.hatBack(); this.state = state; this.t = t; this.goal = goal; this.way = null; this.wayT = 0; }
  hunting() { return this.state === 'spot' || this.state === 'chase'; }
  helpless() { return this.state === 'stun' || this.state === 'flee' || this.state === 'babble'; }
  babble(v) { if (this.helpless()) return; this.meter = 0; this.go('babble', O.babble, v); }

  sees() {
    const ram = this.P.ram, p = ram.pos, d = gap(p, this.pos); if (this.blind > 0 || ram.hidden || d > this.sight() || (inWheat(p) && ram.speed < 6.5)) return false;
    if (d > 3 && Math.abs(wrap(Math.atan2(p.x - this.pos.x, p.z - this.pos.z) - this.yaw)) > (this.state === 'chase' ? 2 : 1.15)) return false;
    const len = Math.hypot(d, p.y - 0.9) || 1, r = this.ray; r.origin.x = this.pos.x; r.origin.z = this.pos.z; r.dir = { x: (p.x - this.pos.x) / len, y: (p.y - 0.9) / len, z: (p.z - this.pos.z) / len };
    return !this.P.field.world.castRay(r, len, true, undefined, undefined, undefined, ram.body, c => !this.P.field.things.has(c.parent()?.handle));
  }
  walk(to, speed, dt, hurry = false) {
    const P = this.P, { nav, field } = P; this.wayT -= dt;
    if (this.wayT <= 0 || !this.way || gap(this.way, this.pos) < 0.5) {
      this.wayT = 0.35; nav.mark(hurry); this.way = nav.next(this.pos, to, true); this.climbing = !this.way; this.way ??= nav.next(this.pos, to) ?? to; // no way round? clamber over
    }
    if (hurry) for (const t of [...field.things.values()]) if (t.k.fixed && t.k.pieces && gap(t.pos, this.pos) < 1 + (t.k.spread ?? 0) * 0.5) field.smash(t, new THREE.Vector3(Math.sin(this.yaw) * speed, 0, Math.cos(this.yaw) * speed)); // straight through
    const dx = this.way.x - this.pos.x, dz = this.way.z - this.pos.z, d = Math.hypot(dx, dz), left = gap(to, this.pos); if (d < 0.02) return left;
    speed *= 1 + C.anger * (1 - P.faithful().length / P.all.length); this.speed = this.climbing ? Math.min(speed, 1.6) : speed; const s = Math.min(d, this.speed * dt);
    this.pos.x += dx / d * s; this.pos.z += dz / d * s; this.turn(Math.atan2(dx, dz), dt); return left;
  }
  turn(a, dt) { this.yaw += wrap(a - this.yaw) * Math.min(1, 7 * dt); }
  look(p, dt) { this.turn(Math.atan2(p.x - this.pos.x, p.z - this.pos.z), dt); }

  alarm(p) { if (this.hunting() || this.helpless()) return; this.say('rush'); this.go('rush', 40, { x: p.x, z: p.z }); }
  spot(delay = C.warning) { if (this.hunting() || this.helpless()) return; this.meter = 1; this.last.copy(this.P.ram.pos); this.say('spot'); sound.alarm(); this.go('spot', delay); }
  hit(kind) { // something flung at him
    this.meter = Math.min(this.meter, 0.4);
    if (kind === 'hive') { this.say('bees'); this.go('flee', 6); } else if (kind === 'sack') { this.blind = 6; this.say('blind'); this.go('stun', 5); } else { this.say('stun'); this.go('stun', kind === 'barrel' ? 3.5 : 1.8); }
  }
  hatOff() { // too holy to preach in a hat, so he sets it down beside him
    if (!this.hasHat) return; const a = this.yaw + 2.1, t = this.P.field.spawn('hat_priest', this.pos.x + Math.sin(a) * 2.6, this.pos.z + Math.cos(a) * 2.6); t.priest = true; this.hatDown = t; this.m.hat.visible = false;
  }
  hatBack() {
    const t = this.hatDown; this.hatDown = null; if (!t.gone && gap(t.pos, this.pos) < 6) { this.P.field.remove(t); this.m.hat.visible = true; return; }
    this.hasHat = false; this.missed = true;
  }

  step(dt) {
    this.prev.copy(this.pos); this.prevYaw = this.yaw; this.speed = 0; this.t -= dt; this.wordsT -= dt; this.blind -= dt; this.cool -= dt;
    if (this.missed && !this.hunting() && !this.helpless()) { this.missed = false; this.say('hat'); this.P.suspect(20); this.go('search', 7); this.P.ui.note(`${this.name} hath noticed. He is FURIOUS.`); }
    const P = this.P, ram = P.ram, d = gap(ram.pos, this.pos), seen = this.sees(), low = ram.pos.y < 1.9;
    if (seen && !P.innocent() && !this.helpless()) {
      const hat = ram.hat ? (ram.hat === 'hat_priest' ? 0.2 : 0.55) : 1;
      this.meter += dt * (C.notice + C.noticeSuspicion * P.suspicion / 100) * (1.5 - d / this.sight()) * (ram.speed > 7 ? 1.6 : 1) * hat * (P.held ? 1.5 : 1) * (P.meek() ? 0.4 : 1);
      if (this.meter >= 1) this.spot();
    } else if (!this.hunting()) this.meter = Math.max(0, this.meter - dt * 0.14);
    if (d < 1.3 && low && !ram.hidden && !this.helpless()) this.spot(0.8); // he'd notice being trodden on
    switch (this.state) {
      case 'patrol':
        if (this.meter > 0.45 && seen) { if (this.cool <= 0) { this.say('look'); this.cool = 8; } this.look(ram.pos, dt); if (d > 7) this.walk(ram.pos, 1.6, dt); break; }
        if (!this.goal) {
          const mine = P.all.filter(v => v.mine), hurt = P.faithful().filter(v => v.start - v.faith > 12);
          this.goal = mine.length && Math.random() < 0.6 ? pick(mine) : hurt.length && Math.random() < 0.6 ? pick(hurt) : pick(P.all); this.t = 60;
        }
        if (this.walk(this.goal.pos, C.stroll, dt) < 3.5 || this.t <= 0) { this.say('preach'); this.go('preach', C.sermon); this.hatOff(); }
        break;
      case 'preach': {
        const flock = P.all.filter(v => gap(v.pos, this.pos) < C.sermonRange);
        for (const v of flock) if (!v.mine) v.faith = Math.min(v.start, v.faith + C.sermonFaith * dt);
        if (flock[0]) this.look(flock[0].pos, dt);
        if (this.meter > 0.45 && seen) return this.go('patrol', 1);
        if (this.t <= 0) { const lost = flock.filter(v => v.mine).slice(0, 1 + Math.round(C.redeems * (1 - P.faithful().length / P.all.length))); if (lost.length) { lost.forEach(v => P.redeem(v)); this.say('redeem'); } this.go('patrol', 0); }
        break;
      }
      case 'rush': if (this.walk(this.goal, C.hurry, dt) < 3 || this.t <= 0) this.go('search', 6); break;
      case 'search': if (seen && this.meter > 0.15) this.look(ram.pos, dt); else this.yaw += Math.sin(this.t * 1.7) * 2.2 * dt; // something caught his eye
        if (this.t <= 0) { this.say('preach'); this.go('preach', C.sermon); this.hatOff(); } break;
      case 'spot': this.look(ram.pos, dt); if (this.t <= 0) { this.unseen = 0; this.go('chase', 0); } break;
      case 'chase': {
        const found = ram.hidden ? ram.hidden.seen : seen || d < 5;
        if (found) { this.last.copy(ram.pos); this.unseen = 0; } else this.unseen += dt;
        const left = this.walk(this.last, C.chase, dt, true);
        if (gap(ram.pos, this.pos) < C.touch && (ram.hidden || low)) { P.lost = true; sound.exorcise(); return; }
        if (!low && left < 5) { this.high += dt; if (this.high > 1 && this.cool <= 0) { this.say('stuck'); this.cool = 5; } if (this.high > 9) this.unseen = 99; } else this.high = 0;
        if (this.unseen > C.giveUp || (this.unseen > 1.2 && left < 1.5)) { this.meter = 0.3; this.high = 0; this.say('lost'); this.go('search', 6); }
        break;
      }
      case 'babble': this.look(this.goal.pos, dt); if (this.t <= 0) { if (this.goal.mine) { P.redeem(this.goal); this.say('redeem'); } this.go('search', 3); } break; // the talker pays for it
      case 'stun': if (this.t <= 0) this.go('search', 3); break;
      case 'flee': {
        const x = this.pos.x + Math.sin(this.yaw) * 6 * dt, z = this.pos.z + Math.cos(this.yaw) * 6 * dt; this.speed = 6;
        if (P.nav.free(x + Math.sin(this.yaw), z + Math.cos(this.yaw))) { this.pos.x = x; this.pos.z = z; this.yaw += Math.sin(this.t * 3) * 2 * dt; } else this.yaw += 5 * dt;
        if (this.t <= 0) this.go('search', 3); break;
      }
    }
  }
  draw(dt, alpha, time) {
    const { root, torso, head, arms, legs } = this.m, run = Math.min(1, this.speed / 7); this.phase += dt * (this.speed ? 4 + this.speed * 1.9 : 3);
    const dark = this.P.part === 'night'; this.lamp.intensity += ((dark ? 26 : 0) - this.lamp.intensity) * Math.min(1, dt * 2); this.pool.visible = dark; this.pool.material.color.set(this.hunting() ? '#ff6a50' : '#ffc860'); this.pool.position.y = 0.09 - root.position.y;
    const s = Math.sin(this.phase), up = this.state === 'preach' || this.state === 'spot', wild = this.state === 'chase' || this.state === 'flee';
    root.position.lerpVectors(this.prev, this.pos, alpha); root.rotation.y = this.prevYaw + (this.yaw - this.prevYaw) * alpha;
    root.position.y = this.speed ? Math.abs(s) * 0.09 : 0; root.rotation.x = 0; torso.rotation.set(run * 0.15, 0, this.speed ? s * 0.05 : 0); head.position.z = run * 0.2; legs.forEach((l, i) => { l.rotation.x = this.speed ? s * 0.8 * (i ? 1 : -1) : 0; });
    arms[0].rotation.x = up ? -2.6 + Math.sin(time * 5) * 0.3 : wild ? -1.6 + s * 0.4 : s * 0.4 * run; arms[1].rotation.x = this.state === 'spot' ? -1.5 : up ? -0.5 + Math.sin(time * 5) * 0.15 : wild ? -0.8 : -0.25;
    head.rotation.z = this.state === 'stun' ? Math.sin(time * 12) * 0.35 : 0; head.rotation.x = up ? -0.2 + Math.sin(time * 9) * 0.08 : 0;
  }
}
