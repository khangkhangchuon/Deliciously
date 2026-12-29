// The priests: a Father, a Friar and a Bishop. They're the only ones in town who are right about you. One touch ends the run.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { PRIEST, PRIESTS, ORDERS as O, DAY, GEAR as G } from './tune.js';
import { Foe } from './foe.js';
import { part, box, cyl, blob, cross, bake, model } from './build.js';
import { kindModel } from './world.js';
import { inWheat } from './village.js';
import { sound } from './sound.js';

const pick = a => a[Math.floor(Math.random() * a.length)], gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const RANK = { father: 'Father', friar: 'Friar', bishop: 'Bishop' }, TIP = { father: 'A gallop outruns him. Break his line of sight, then hide.', friar: 'He is fast but soon out of breath. Dodge round corners until he pants.', bishop: 'He is slow but sees far. Get up high, or drop him some food.' };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const NAMES = ['Ambrose', 'Crispin', 'Ignatius', 'Barnabas', 'Cuthbert', 'Mordecai', 'Theobald'];
const SAY = {
  preach: ['Repent, and be counted!', 'Kneel, my children!', 'Wickedness walks on four legs!', 'Sing! Louder! SING!'], look: ['What is that ram about?', 'Hm. Those eyes...', 'I know thy face, beast.'],
  spot: ['DEVIL! I SEE THEE!', 'THE BEAST! THE BEAST!', 'BEGONE, SATAN!'], lost: ['Where hath it gone?', 'I smell sulphur...', 'Show thyself!'], rush: ['Trouble! I come!', 'Stand aside!'],
  hat: ['MY HAT!', 'NOT THE HAT!'], stun: ['Pah!', 'My good cassock!'], bees: ['BEES! BEES!'], blind: ['Mine eyes!'], stuck: ['Come down from there!', 'Rams do not climb!'], redeem: ['Welcome back, lost lamb.'], pant: ['*wheeze* One moment...', 'Curse... these... sandals...'], feast: ['Is that... HAM?', 'The Lord provides!'],
};

export class Priest extends Foe {
  constructor(people, rank, name) {
    const c = { ...PRIEST, ...PRIESTS[rank] }; super(people, `${RANK[rank]} ${name}`, ...c.at); this.c = c; this.rank = this.key = rank; this.priest = true; this.tip = TIP[rank]; this.fate = 'laid hands on thee';
    this.go('patrol', 0); this.last = new THREE.Vector3(); this.unseen = 0; this.high = 0; this.hasHat = rank === 'father'; this.puff = c.wind; this.build();
  }
  mood() { return 1 + this.c.anger * (1 - this.P.faithful().length / this.P.all.length); }
  doing() { return this.hunting() ? '. RUN!' : { babble: ' (distracted)', stun: ' (helpless)', flee: ' (helpless)', pant: ' (out of breath)', feast: ' (feasting)', rush: ' (coming to look)' }[this.state] ?? ''; }
  build() {
    const root = this.root, make = (fn, x = 0, y = 0, z = 0, to = root) => { const g = new THREE.Group(); fn(g); const m = model(bake(g)); m.position.set(x, y, z); to.add(m); return m; };
    const friar = this.rank === 'friar', bishop = this.rank === 'bishop', BLACK = friar ? '#7a5636' : bishop ? '#6b2a7d' : '#24212b', trim = friar ? '#e8dcc0' : bishop ? '#f0c040' : '#7a2fa0', skin = '#eec4a0';
    const torso = make(g => {
      part(g, cyl(0.24, 0.36, 0.75, 9), BLACK, 0, 0.98); part(g, cyl(0.36, 0.52, 0.62, 9), BLACK, 0, 0.33); part(g, box(0.5, 0.09, 0.3), '#f7f1e3', 0, 1.36);
      for (const s of [-1, 1]) part(g, friar ? box(0.05, 0.5, 0.05) : box(0.12, 1, 0.05), trim, s * 0.13, 0.86, 0.32, -0.12); cross(g, '#f0c040', 0, 0.78, 0.4, 0.3);
    });
    const head = make(g => {
      part(g, blob(0.27), skin, 0, 0.22).scale.y = 1.2; part(g, box(0.08, 0.2, 0.15), '#e0a888', 0, 0.2, 0.29); part(g, box(0.12, 0.2, 0.06), '#cfcac2', 0, -0.05, 0.22);
      for (const s of [-1, 1]) { part(g, blob(0.06, 0), '#ffffff', s * 0.1, 0.29, 0.23); part(g, box(0.035, 0.05, 0.03), '#1a1518', s * 0.1, 0.28, 0.29); part(g, box(0.14, 0.05, 0.05), '#cfcac2', s * 0.1, 0.39, 0.25, 0, 0, s * 0.4); part(g, blob(0.11, 0), '#cfcac2', s * 0.25, 0.25, -0.03); }
    }, 0, 1.4);
    const arms = [-1, 1].map(s => make(g => { part(g, cyl(0.09, 0.14, 0.5, 6), BLACK, 0, -0.22); part(g, blob(0.09), skin, 0, -0.52); }, s * 0.33, 1.3));
    make(g => { part(g, cyl(0.04, 0.04, 1.6, 6), '#6f4a2d', 0, 0.2); cross(g, '#f0c040', 0, 0.9, 0, 0.7); }, 0, -0.5, 0.08, arms[1]);
    const legs = [-1, 1].map(s => make(g => part(g, box(0.16, 0.16, 0.34), '#15131a', 0, -0.3, 0.05), s * 0.15, 0.38));
    const hat = this.rank === 'father' ? kindModel('hat_priest') : make(g => {
      if (friar) { part(g, blob(0.29), '#5a3a20', 0, -0.16, -0.06).scale.y = 0.7; part(g, blob(0.17), skin, 0, 0.02, -0.02).scale.y = 0.5; }
      else { for (const s of [-1, 1]) part(g, new THREE.ConeGeometry(0.33, 0.75, 4), '#f7f1e3', 0, 0.42, s * 0.05, 0, Math.PI / 4).scale.z = 0.5; part(g, cyl(0.29, 0.29, 0.12, 9), '#f0c040', 0, 0.05); cross(g, '#f0c040', 0, 0.12, 0.2, 0.4); }
    }, 0, 0, 0, head);
    hat.position.y = 0.48; head.add(hat); if (friar) root.scale.set(0.8, 1, 0.8); if (bishop) { torso.scale.set(1.75, 1, 1.75); arms.forEach((a, i) => { a.position.x = i ? 0.55 : -0.55; }); root.scale.setScalar(1.12); } this.m = { root, torso, head, arms, legs, hat };
    // After dark he carries a lantern. The pool of light is exactly how far he can see.
    const lamp = this.lamp = new THREE.PointLight('#ffb040', 0, DAY.lantern + 5, 1.1); lamp.position.set(0, 1.5, 1.4); root.add(lamp);
    const pool = this.pool = new THREE.Mesh(new THREE.CircleGeometry(DAY.lantern, 28, Math.PI / 2 - 1.15, 2.3).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffc860', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })); pool.position.y = 0.09; pool.visible = false; root.add(pool);
  }
  say(key) { this.words = pick(SAY[key]); this.wordsT = 2.6; sound.mumble(0.55); }
  sight() { return this.P.part === 'night' && this.state !== 'chase' && !this.P.lit(this.P.ram.pos) ? DAY.lantern : this.c.sight; } // by lantern light, unless thou art standing under a lamp
  go(state, t, goal = null) { if (this.hatDown && state !== 'preach') this.hatBack(); this.state = state; this.t = t; this.goal = goal; this.way = null; this.wayT = 0; }
  hunting() { return this.state === 'spot' || this.state === 'chase'; }
  helpless() { return this.state === 'stun' || this.state === 'flee' || this.state === 'babble' || this.state === 'pant' || this.state === 'feast'; }
  babble(v) { if (this.helpless()) return; this.meter = 0; this.go('babble', O.babble, v); }

  sees() {
    const ram = this.P.ram, p = ram.pos, d = gap(p, this.pos); if (this.blind > 0 || this.P.gear.smoked(p) || (ram.hidden && !ram.hidden.seen) || d > this.sight() || (inWheat(p) && ram.speed < 6.5)) return false;
    if (d > 3 && Math.abs(wrap(Math.atan2(p.x - this.pos.x, p.z - this.pos.z) - this.yaw)) > (this.state === 'chase' ? 2 : 1.15)) return false;
    const len = Math.hypot(d, p.y - 0.9) || 1, r = this.ray; r.origin.x = this.pos.x; r.origin.z = this.pos.z; r.dir = { x: (p.x - this.pos.x) / len, y: (p.y - 0.9) / len, z: (p.z - this.pos.z) / len };
    return !this.P.field.world.castRay(r, len, true, undefined, undefined, undefined, ram.body, c => !this.P.field.things.has(c.parent()?.handle));
  }
  feast(t) { if (!this.c.feast || this.helpless() || gap(t.pos, this.pos) > 18) return false; this.P.field.remove(t); this.say('feast'); this.meter = 0; this.go('feast', this.c.feast + 4, t.pos.clone()); this.P.ui.note(`${this.name} cannot resist.`); return true; }
  alarm(p) { if (this.hunting() || this.helpless()) return; this.say('rush'); this.go('rush', 40, { x: p.x, z: p.z }); }
  spot(delay = this.c.warning) { if (this.hunting() || this.helpless()) return; this.meter = 1; this.last.copy(this.P.ram.pos); this.say('spot'); sound.alarm(); this.go('spot', delay); }
  lose(t) { if (this.helpless()) return; this.blind = Math.max(this.blind, t); if (this.hunting()) { this.meter = 0.2; this.say('blind'); this.go('search', t + 2); } }
  lure(p) { if (this.helpless() || (this.hunting() && this.sees())) return false; this.meter = Math.min(this.meter, 0.4); this.say('rush'); this.go('rush', 25, { x: p.x, z: p.z }); return true; }
  hit(kind) { // something flung at him
    this.meter = Math.min(this.meter, 0.4);
    if (kind === 'hive') { this.say('bees'); this.go('flee', 6); } else if (kind === 'sack') { this.blind = 6; this.say('blind'); this.go('stun', 5); } else { this.say('stun'); this.go('stun', kind === 'barrel' ? 3.5 : 1.8); }
  }
  hatOff() { // too holy to preach in a hat, so he sets it down beside him
    if (!this.hasHat) return; const a = this.yaw + 2.1, t = this.P.field.spawn('hat_priest', this.pos.x + Math.sin(a) * 2.6, this.pos.z + Math.cos(a) * 2.6); t.priest = this; this.hatDown = t; this.m.hat.visible = false;
  }
  hatBack() {
    const t = this.hatDown; this.hatDown = null; if (!t.gone && gap(t.pos, this.pos) < 6) { this.P.field.remove(t); this.m.hat.visible = true; return; }
    this.hasHat = false; this.missed = true;
  }

  step(dt) {
    this.begin(dt);
    if (this.missed && !this.hunting() && !this.helpless()) { this.missed = false; this.say('hat'); this.P.suspect(12); this.go('search', 7); this.P.ui.note(`${this.name} hath noticed. He is FURIOUS.`); }
    const P = this.P, ram = P.ram, d = gap(ram.pos, this.pos), seen = this.sees(), low = ram.pos.y < 1.9;
    if (seen && !P.innocent() && !this.helpless()) {
      const hat = ram.hat ? (ram.hat === 'hat_priest' ? 0.2 : 0.55) : 1;
      this.meter += dt * (this.c.notice + this.c.noticeSuspicion * P.suspicion / 100) * (1.5 - d / this.sight()) * (ram.speed > 7 ? 1.6 : 1) * hat * (P.held ? 1.5 : 1) * (P.gear.held === 'lid' ? G.clank : 1) * (P.meek() ? 0.4 : 1);
      if (this.meter >= 1) this.spot();
    } else if (!this.hunting()) this.meter = Math.max(0, this.meter - dt * 0.14);
    if (d < 1.3 && low && !ram.hidden && this.blind <= 0 && !this.helpless()) this.spot(0.8); // he'd notice being trodden on
    switch (this.state) {
      case 'patrol':
        if (this.meter > 0.45 && seen) { if (this.cool <= 0) { this.say('look'); this.cool = 8; } this.look(ram.pos, dt); if (d > 7) this.walk(ram.pos, 1.6, dt); break; }
        if (!this.goal) {
          const turf = P.all.filter(v => Math.hypot(v.pos.x - this.c.home[0], v.pos.z - this.c.home[1]) < this.c.turf), mine = turf.filter(v => v.mine), hurt = turf.filter(v => !v.mine && v.start - v.faith > 12);
          this.goal = mine.length && Math.random() < 0.3 ? pick(mine) : hurt.length && Math.random() < 0.6 ? pick(hurt) : pick(turf.length ? turf : P.all); this.t = 60;
        }
        if (this.walk(this.goal.pos, this.c.stroll, dt) < 3.5 || this.t <= 0) { this.say('preach'); this.go('preach', this.c.sermon); this.hatOff(); }
        break;
      case 'preach': {
        const flock = P.all.filter(v => gap(v.pos, this.pos) < this.c.sermonRange);
        for (const v of flock) if (!v.mine) v.faith = Math.min(v.start, v.faith + this.c.sermonFaith * dt);
        if (flock[0]) this.look(flock[0].pos, dt);
        if (this.meter > 0.45 && seen) return this.go('patrol', 1);
        if (this.t <= 0) { const lost = this.c.redeems < 0 || P.tide ? [] : flock.filter(v => v.mine).slice(0, 1 + Math.round(this.c.redeems * (1 - P.faithful().length / P.all.length))); if (lost.length) { lost.forEach(v => P.redeem(v, this)); this.say('redeem'); } this.go('patrol', 0); }
        break;
      }
      case 'rush': if (this.walk(this.goal, this.c.hurry, dt) < 3 || this.t <= 0) this.go('search', 6); break;
      case 'search': if (seen && this.meter > 0.15) this.look(ram.pos, dt); else this.yaw += Math.sin(this.t * 1.7) * 2.2 * dt; // something caught his eye
        if (this.t <= 0) { this.say('preach'); this.go('preach', this.c.sermon); this.hatOff(); } break;
      case 'spot': this.look(ram.pos, dt); if (this.t <= 0) { this.unseen = 0; this.go('chase', 0); } break;
      case 'chase': {
        if (this.c.wind && (this.puff -= dt) <= 0) { this.say('pant'); this.puff = this.c.wind; this.meter = 0; return this.go('pant', this.c.pant); }
        const found = ram.hidden ? ram.hidden.seen : seen || (d < 5 && this.blind <= 0 && !P.gear.smoked(ram.pos));
        if (found) { this.last.copy(ram.pos); this.unseen = 0; } else this.unseen += dt;
        const left = this.walk(this.last, this.c.chase, dt, this.rank !== 'bishop'); // the Bishop doesn't fit through fences
        if (gap(ram.pos, this.pos) < this.c.touch && (ram.hidden || low)) return P.caught(this);
        if (!low && left < 5) { this.high += dt; if (this.high > 1 && this.cool <= 0) { this.say('stuck'); this.cool = 5; } if (this.high > 9) this.unseen = 99; } else this.high = 0;
        if (this.unseen > this.c.giveUp || (this.unseen > 1.2 && left < 1.5)) { this.meter = 0.3; this.high = 0; this.say('lost'); this.go('search', 6); }
        break;
      }
      case 'babble': this.look(this.goal.pos, dt); if (this.t <= 0) { if (this.goal.mine && !P.tide) { P.redeem(this.goal, this); this.say('redeem'); } this.go('search', 3); } break; // the talker pays for it
      case 'pant': case 'stun': if (this.t <= 0) this.go('search', 3); break;
      case 'feast': if (this.walk(this.goal, 5, dt) > 1 && this.t > this.c.feast) break; this.t = Math.min(this.t, this.c.feast); if (this.t <= 0) this.go('search', 3); break;
      case 'flee': this.bolt(6, dt); if (this.t <= 0) this.go('search', 3); break;
    }
  }
  draw(dt, alpha, time) {
    const { root, torso, head, arms, legs } = this.m, run = Math.min(1, this.speed / 7); this.phase += dt * (this.speed ? 4 + this.speed * 1.9 : 3);
    const dark = this.P.part === 'night'; this.lamp.intensity += ((dark ? 26 : 0) - this.lamp.intensity) * Math.min(1, dt * 2); this.pool.visible = dark; this.pool.material.color.set(this.hunting() ? '#ff6a50' : '#ffc860'); this.pool.position.y = 0.09 - root.position.y;
    const s = Math.sin(this.phase), up = this.state === 'preach' || this.state === 'spot', wild = this.state === 'chase' || this.state === 'flee';
    this.place(alpha);
    root.position.y = this.speed ? Math.abs(s) * 0.09 : 0; root.rotation.x = 0; torso.rotation.set(run * 0.15, 0, this.speed ? s * 0.05 : 0); head.position.z = run * 0.2; legs.forEach((l, i) => { l.rotation.x = this.speed ? s * 0.8 * (i ? 1 : -1) : 0; });
    arms[0].rotation.x = up ? -2.6 + Math.sin(time * 5) * 0.3 : wild ? -1.6 + s * 0.4 : s * 0.4 * run; arms[1].rotation.x = this.state === 'spot' ? -1.5 : up ? -0.5 + Math.sin(time * 5) * 0.15 : wild ? -0.8 : -0.25;
    head.rotation.z = this.state === 'stun' ? Math.sin(time * 12) * 0.35 : 0; head.rotation.x = this.state === 'pant' || this.state === 'feast' ? 0.7 + Math.sin(time * 8) * 0.12 : up ? -0.2 + Math.sin(time * 9) * 0.08 : 0;
  }
}
