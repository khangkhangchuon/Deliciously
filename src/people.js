// The villagers: who they are, what they do all day, and how they lose their Faith.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { FAITH as F } from './tune.js';
import { part, box, cyl, blob, bake, model } from './build.js';
import { SOLID, kindModel } from './world.js';
import { lootName, FOOD } from './loot.js';
import { sound } from './sound.js';

const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const NAMES = 'Agnes,Hob,Maud,Wat,Cecily,Osbert,Joan,Piers,Isolde,Godric,Matilda,Alard,Edith,Tibb,Rohese,Hugh,Amice,Ranulf,Sybil,Walter,Beatrix,Gilbert,Emma,Odo,Avice,Roger,Mabel,Simon,Hilda,Fulk,Lettice,Drogo,Muriel,Perkin,Wymarc,Aldous'.split(',');

// weak: the crime that hits this kind of person hardest.
const FOLK = {
  town:    { faith: 75, weak: 'gossip', cloth: ['#5b78a8', '#7a9a55', '#a8623f', '#8a5a8a'], hats: ['hood', 'cap', 'coif'] },
  shop:    { faith: 65, weak: 'theft',  cloth: ['#b8503f', '#3f7a78', '#c08a30', '#6b5a9a'], hats: ['cap', 'coif'], apron: true },
  rich:    { faith: 80, weak: 'gossip', cloth: ['#7c2f6a', '#8e2f3a', '#2f4f8a', '#2f6a4a'], hats: ['hennin', 'plume'], trim: '#f0c040' },
  poor:    { faith: 85, weak: 'food',   cloth: ['#8a7556', '#75664f', '#94805f', '#6b6250'], hats: ['hood', 'coif', 'none'] },
  craft:   { faith: 65, weak: 'theft',  cloth: ['#8a5a3a', '#5f6f55', '#9a7040'], hats: ['cap', 'none'], apron: true },
  soldier: { faith: 70, weak: 'framing', cloth: ['#a8353a', '#3f6fb0'], hats: ['helm'] },
  farmer:  { faith: 75, weak: 'wreckage', cloth: ['#7a8a4a', '#a88a50'], hats: ['straw'] },
  pious:   { faith: 98, weak: 'framing', cloth: ['#5a4634', '#4a4a50'], hats: ['tonsure', 'wimple'] },
};
const WHO = [ // kind, trade, possession, x, z, how far they roam
  ['town', 'the gossip', 'purse', 5, 5, 8], ['town', 'the midwife', 'ladle', -6, -4, 8], ['town', 'the minstrel', 'lute', 3, -7, 8], ['town', 'the town crier', 'goblet', -4, 8, 8],
  ['shop', 'the baker', 'bread', -5.4, 55, 3], ['shop', 'the cobbler', 'boot', 5.4, 55, 3], ['shop', 'the butcher', 'meat', -5.4, 64.5, 3], ['shop', 'the apothecary', 'potion', 5.4, 64.5, 3],
  ['shop', 'the tailor', 'shears', -5.4, 74, 3], ['shop', 'the candlemaker', 'candle', 5.4, 74, 3], ['shop', 'the fishmonger', 'fish', -5.4, 83.5, 3], ['shop', 'the bookseller', 'book', 5.4, 83.5, 3],
  ['rich', 'the wool merchant', 'purse', 69, -30, 8], ['rich', 'the magistrate', 'goblet', 72, -45, 8], ['rich', 'the widow', 'beads', 66, -56, 6], ['rich', 'the heir', 'lute', 75, -72, 7], ['rich', 'the moneylender', 'purse', 70, -90, 9],
  ['poor', 'the ratcatcher', 'ladle', 80, 28, 7], ['poor', 'the washer', 'doll', 91, 38, 6], ['poor', 'the beggar', 'boot', 80, 48, 7], ['poor', 'the orphan', 'doll', 102, 45, 7], ['poor', 'the ragpicker', 'purse', 80, 82, 8], ['poor', 'the swineherd', 'rake', 102, 88, 8],
  ['craft', 'the potter', 'hammer', -84, 2, 6], ['craft', 'the tanner', 'shears', -94, 1, 6], ['craft', 'the dyer', 'ladle', -105, 1, 6],
  ['soldier', 'the sergeant', 'sword', -94, -65, 7], ['soldier', 'the archer', 'sword', -90, -84, 7], ['soldier', 'the recruit', 'goblet', -101, -80, 7],
  ['town', 'the juggler', 'goblet', 38, 84, 6], ['town', 'the fortune teller', 'candle', 32, 92, 6],
  ['farmer', 'the reaper', 'rake', -88, 73, 7], ['farmer', 'the orchard keeper', 'rake', -48, 72, 7],
  ['pious', 'the abbey cook', 'ladle', -36, -52, 5], ['pious', 'the pilgrim', 'beads', 0, -74, 8], ['pious', 'the bell ringer', 'beads', 0, -45, 4],
];
const SAY = {
  robbed: ['My {item}! Thief!', 'Come back with my {item}!', 'That beast hath my {item}!'],
  witness: ['Saints preserve us!', 'Did a ram do that?', 'What next, a plague?', 'Lord, why us?'],
  gossip: ['Hast thou heard? {about} {scandal}!', 'Tell no one, but {about} {scandal}!'],
  accuse: ['So THOU hadst my {item}!', 'Thief! Give back my {item}!'],
  denied: ['I never touched it!', 'It was the ram, I swear!', 'Slander!'],
  eat: ['Oh, that is good...', 'Fasting can wait!', 'Butter! Real butter!'],
  refuse: ['Nay! Get thee gone!', 'I... I must pray.', 'Tempt me not, sheep!'],
  accept: ['Aye. Aye, I would.', 'Where do I sign?', 'I thought thou wouldst never ask.'],
  found: ['My {item}! Thank heaven.'], bell: ['The bell!', 'What is it now?'], bump: ['Oi!', 'Mind thyself, sheep!'],
};
const SCANDALS = ['bathes twice a week', 'snores through the sermon', 'eats meat on Fridays', 'waters the ale', 'kissed the miller', 'hath a tail', 'counts the collection plate', 'talks to a goat'];
const OFFERS = ['Wouldst thou like butter on both sides?', 'Wouldst thou like shoes that fit?', 'Wouldst thou never kneel again?', 'Wouldst thou sleep till noon?', 'Wouldst thou dance on a Sunday?'];
const fill = (key, o) => pick(SAY[key]).replace(/\{(\w+)\}/g, (_, k) => o[k]);

function buildPerson(folk) {
  const root = new THREE.Group(), cloth = pick(folk.cloth), skin = pick(['#f0c8a0', '#e0b088', '#c98f66', '#f5d5b5', '#a87048']), hair = pick(['#4a3020', '#8a5a2a', '#c9a050', '#2b2320', '#9a9088']);
  const hat = pick(folk.hats), gown = hat === 'hennin' || hat === 'wimple' || hat === 'tonsure' || Math.random() < 0.4, k = rand(0.92, 1.1);
  const make = (fn, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); fn(g); const m = model(bake(g)); m.position.set(x, y, z); root.add(m); return m; };
  const torso = make(g => {
    part(g, cyl(0.21, 0.33, 0.62, 8), cloth, 0, 0.88); part(g, cyl(0.33, gown ? 0.42 : 0.36, gown ? 0.5 : 0.18, 8), cloth, 0, gown ? 0.34 : 0.5);
    part(g, cyl(0.325, 0.335, 0.07, 8), folk.trim ?? '#5b3a22', 0, 0.62); if (folk.trim) part(g, cyl(0.43, 0.44, 0.07, 8), folk.trim, 0, 0.13);
    if (folk.apron) part(g, box(0.36, 0.72, 0.06), '#efe7d4', 0, 0.72, 0.3, -0.12);
  });
  const head = make(g => {
    part(g, blob(0.25), skin, 0, 0.2); part(g, box(0.07, 0.09, 0.1), skin, 0, 0.16, 0.26);
    for (const s of [-1, 1]) { part(g, box(0.045, 0.07, 0.03), '#241c18', s * 0.09, 0.23, 0.235); part(g, box(0.09, 0.025, 0.03), hair, s * 0.09, 0.31, 0.23, 0, 0, s * -0.15); }
    if (hat !== 'helm' && hat !== 'wimple') part(g, blob(0.255), hair, 0, 0.24, -0.05).scale.y = hat === 'tonsure' ? 0.6 : 0.95;
    if (hat === 'hood') { part(g, new THREE.ConeGeometry(0.31, 0.5, 7), cloth, 0, 0.42, -0.06, -0.25); part(g, cyl(0.2, 0.32, 0.16, 8), cloth, 0, 0); }
    if (hat === 'cap') part(g, cyl(0.2, 0.28, 0.16, 8), cloth, 0, 0.42);
    if (hat === 'coif') part(g, blob(0.28), '#efe7d4', 0, 0.27, -0.05).scale.y = 0.85;
    if (hat === 'straw') { part(g, cyl(0.46, 0.48, 0.05, 10), '#e0ba55', 0, 0.38); part(g, cyl(0.17, 0.25, 0.2, 8), '#e0ba55', 0, 0.48); }
    if (hat === 'helm') { part(g, cyl(0.1, 0.28, 0.24, 8), '#8f959e', 0, 0.42); part(g, cyl(0.38, 0.4, 0.04, 10), '#8f959e', 0, 0.32); }
    if (hat === 'plume') { part(g, cyl(0.32, 0.26, 0.14, 9), cloth, 0, 0.42); part(g, box(0.06, 0.5, 0.16), '#f6eed8', 0.2, 0.68, -0.08, -0.5); }
    if (hat === 'hennin') { part(g, new THREE.ConeGeometry(0.22, 0.95, 8), cloth, 0, 0.78, -0.2, -0.4); part(g, box(0.3, 0.8, 0.03), '#f6eed8', 0, 0.75, -0.46, 0.15); }
    if (hat === 'wimple') { part(g, blob(0.3), '#f6eed8', 0, 0.2, -0.06); part(g, blob(0.32), cloth, 0, 0.29, -0.11); }
  }, 0, 1.2);
  const arm = s => make(g => { part(g, cyl(0.075, 0.1, 0.42, 6), cloth, 0, -0.18); part(g, blob(0.085), skin, 0, -0.44); }, s * 0.29, 1.12);
  const leg = s => make(g => { part(g, cyl(0.09, 0.08, 0.42, 6), '#6b5a48', 0, -0.2); part(g, box(0.14, 0.11, 0.26), '#3a2a1c', 0, -0.42, 0.05); }, s * 0.13, 0.47);
  const horns = make(g => { for (const s of [-1, 1]) part(g, new THREE.ConeGeometry(0.06, 0.24, 6), '#d8302a', s * 0.17, 0.5, 0.1, 0, 0, s * -0.35); });
  root.remove(horns); head.add(horns); horns.visible = false;
  root.scale.setScalar(k);
  return { root, torso, head, arms: [arm(-1), arm(1)], legs: [leg(-1), leg(1)], horns };
}

class Villager {
  constructor(people, [kind, trade, item, x, z, roam], name) {
    Object.assign(this, { people, folk: FOLK[kind], kind, trade, item, name, home: new THREE.Vector3(x, 0, z), roam });
    this.title = `${name} ${trade}`;
    this.m = buildPerson(this.folk); people.scene.add(this.m.root);
    this.pos = this.home.clone();
    for (let i = 0; i < 40 && !people.clear(this.pos); i++) this.pos.set(x + rand(-roam, roam) * 0.7, 0, z + rand(-roam, roam) * 0.7);
    this.prev = this.pos.clone(); this.yaw = this.prevYaw = rand(0, 6); this.phase = rand(0, 6); this.speed = 0;
    this.faith = this.start = Math.min(100, this.folk.faith + rand(-8, 8));
    this.mine = false; this.state = 'wander'; this.t = rand(0, 3); this.goal = null; this.calm = 99; this.voice = rand(0.75, 1.5);
    this.cool = {}; this.times = {}; this.words = ''; this.wordsT = 0; this.pop = ''; this.popT = 0;
    this.giveItem();
  }
  giveItem() { this.hasItem = true; this.prop?.removeFromParent(); this.prop = kindModel(this.item); this.prop.position.set(0, -0.46, 0.12); this.prop.scale.setScalar(0.85); this.m.arms[1].add(this.prop); }
  loseItem() { this.hasItem = false; this.prop.removeFromParent(); }
  say(key, o = {}) { this.speak(fill(key, { item: lootName(this.item), ...o })); }
  speak(text) { this.words = text; this.wordsT = 3; if (flatDist(this.pos, this.people.ram.pos) < 18) sound.mumble(this.voice); }
  busy() { return this.state === 'accuse' || this.state === 'argue' || this.state === 'accused'; }

  // Every crime comes through here. Repeating one on the same person works less well each time.
  lose(crime, amount) {
    if (this.mine) return 0;
    const weak = this.folk.weak === crime, n = this.times[crime] = (this.times[crime] ?? 0) + 1;
    const hit = Math.min(this.faith - F.floor, amount * (weak ? F.weakness : 1) * F.repeat ** (n - 1));
    if (hit <= 0.5) return 0;
    this.faith -= hit; this.calm = 0; this.pop = `-${Math.round(hit)}${weak ? '!' : ''}`; this.popT = 1.4;
    return hit;
  }
  go(state, t, goal = null) { this.state = state; this.t = t; this.goal = goal; }

  // Head for a point, feeling for a way round anything solid. Returns the distance left.
  walk(to, speed, dt, ghost = false) {
    const dx = to.x - this.pos.x, dz = to.z - this.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.05) { this.speed = 0; return d; }
    let a = Math.atan2(dx, dz);
    if (!ghost) {
      const probe = o => this.people.blocked(this.pos, a + o, Math.min(1.1, d));
      if (this.detour > 0) this.detour -= dt; else this.side = 0;
      let turn = null;
      for (const o of this.side ? [this.side * 1.1, this.side * 1.6, this.side * 0.6, 0, -this.side * 1.1, this.side * 2.4] : [0, 0.6, -0.6, 1.1, -1.1, 1.6, -1.6, 2.4, -2.4]) if (!probe(o)) { turn = o; break; }
      if (turn === null) { this.speed = 0; return d; }
      if (turn && !this.side) { this.side = Math.sign(turn); this.detour = 0.9; }
      a += turn;
    }
    const step = Math.min(d, speed * dt); this.pos.x += Math.sin(a) * step; this.pos.z += Math.cos(a) * step;
    this.face(a, dt); this.speed = speed; return d;
  }
  face(a, dt) { const d = Math.atan2(Math.sin(a - this.yaw), Math.cos(a - this.yaw)); this.yaw += d * Math.min(1, 10 * dt); }
  faceTo(p, dt) { this.face(Math.atan2(p.x - this.pos.x, p.z - this.pos.z), dt); this.speed = 0; }

  step(dt) {
    this.prev.copy(this.pos); this.prevYaw = this.yaw; this.speed = 0;
    this.t -= dt; this.wordsT -= dt; this.popT -= dt; this.calm += dt;
    for (const k in this.cool) this.cool[k] -= dt;
    const P = this.people, ram = P.ram, near = flatDist(this.pos, ram.pos), g = this.goal;
    if (this.mine) return this.revel(dt);
    if (this.calm > F.calmAfter) this.faith = Math.min(this.start, this.faith + F.recover * dt);
    if (near < 0.95 && ram.pos.y < 1.3) { // people are never knocked about, they just hop aside
      // Anyone with somewhere to be slips round him instead of backing off.
      const a = Math.atan2(this.pos.x - ram.pos.x, this.pos.z - ram.pos.z) + (this.state === 'accuse' || this.state === 'tell' ? 1.4 : 0);
      if (!P.blocked(this.pos, a, 0.5)) { this.pos.x += Math.sin(a) * 6 * dt; this.pos.z += Math.cos(a) * 6 * dt; }
      if (!(this.cool.bump > 0)) { this.cool.bump = 5; this.say('bump'); }
    }
    switch (this.state) {
      case 'wander':
        if (!this.hasItem) { const it = P.lying(this); if (it && flatDist(this.pos, it.pos) < 9) return this.go('fetch', 8, it); }
        if (g) { if (this.walk(g, 1.5, dt) < 0.4 || this.t <= 0) this.go('wander', rand(1.5, 5)); }
        else if (near < 4) { this.faceTo(ram.pos, dt); if (this.t <= -4) this.t = 0.5; } // what is that ram doing?
        else if (this.t <= 0) this.go('wander', 9, new THREE.Vector3(this.home.x + rand(-1, 1) * this.roam, 0, this.home.z + rand(-1, 1) * this.roam));
        break;
      case 'chase':
        if (P.held?.owner !== this) { const it = P.lying(this); return it && flatDist(this.pos, it.pos) < 14 ? this.go('fetch', 8, it) : this.go('wander', 1); }
        if (this.t <= 0) return this.go('wander', 2);
        if (near > 1.6) this.walk(ram.pos, 4.6, dt); else this.faceTo(ram.pos, dt);
        break;
      case 'fetch':
        if (g.gone || this.t <= 0) return this.go('wander', 1);
        if (this.walk(g.pos, 3, dt) < 0.9) { P.field.remove(g); this.giveItem(); this.say('found'); this.go('wander', 2); }
        break;
      case 'accuse': { // g = { who, thing }
        if (g.thing.gone || g.who.mine || this.t <= 0) { if (g.who.state === 'accused') g.who.go('wander', 1); return this.go('wander', 1); }
        if (this.walk(g.who.pos, 5, dt) < 1.6) {
          P.field.remove(g.thing); this.giveItem(); this.say('accuse'); g.who.say('denied');
          const hit = g.who.lose('framing', F.framed) + this.lose('framing', F.accuser);
          for (const v of P.around(this.pos, F.witnessRange, v => v !== this && v !== g.who)) { v.lose('witness', F.quarrel); v.say('witness'); }
          this.go('argue', 4, g.who); g.who.go('argue', 4, this); P.ui.note(`${this.name} blames ${g.who.name} for thy theft. Faith -${Math.round(hit)}`);
        }
        break;
      }
      case 'accused': if (this.t <= 0) return this.go('wander', 1); this.faceTo(g.pos, dt); break;
      case 'argue': this.faceTo(g.pos, dt); if (this.t <= 0) this.go('wander', 1); break;
      case 'tell': // g = { to, rumour }
        if (g.to.mine || this.t <= 0) return this.go('wander', 1);
        if (this.walk(g.to.pos, 3.2, dt) < 1.6) {
          this.speak(g.rumour.text); this.go('argue', 2.2, g.to);
          if (!g.to.busy()) { g.to.go('argue', 2.2, this); P.hear(g.to, g.rumour, g.to === g.rumour.about ? F.slandered : F.rumour); }
        }
        break;
      case 'gather': if (this.t <= 0) return this.go('wander', 1); if (this.walk(g, 4, dt) < 0.6) this.speed = 0; break;
      case 'eat': this.faceTo(g, dt); if (this.t <= 0) this.go('wander', 1); break;
    }
  }

  revel(dt) { // yours now: they follow in a line, or dance where they stand
    const spot = this.people.lineSpot(this);
    if (spot) { const d = flatDist(this.pos, spot); if (d > 0.3) this.walk(spot, Math.min(12.5, 1 + d * 3.5), dt, true); else this.face(this.people.ram.yaw, dt); }
    else this.yaw += dt * 1.5;
  }

  draw(dt, alpha, time) {
    const { root, torso, head, arms, legs } = this.m;
    const far = root.position.distanceToSquared(this.people.ram.pos) > 110 * 110;
    root.position.lerpVectors(this.prev, this.pos, alpha); root.rotation.y = this.prevYaw + (this.yaw - this.prevYaw) * alpha;
    if (far) return;
    const walking = this.speed > 0.1, dance = this.mine, run = Math.min(1, this.speed / 5);
    this.phase += dt * (walking ? 4 + this.speed * 2.2 : dance ? 9 : 2);
    const s = Math.sin(this.phase), angry = this.state === 'argue' || this.state === 'chase' || this.state === 'accuse';
    root.position.y = walking ? Math.abs(s) * 0.06 : dance ? Math.abs(s) * 0.22 : 0;
    legs.forEach((l, i) => { l.rotation.x = (walking ? s * (0.45 + run * 0.5) : dance ? Math.max(0, s * (i ? 1 : -1)) * -0.9 : 0) * (i ? 1 : -1); });
    arms.forEach((a, i) => {
      const k = i ? -1 : 1; a.rotation.z = -k * (dance ? 2.5 + s * 0.3 : 0.12);
      a.rotation.x = dance ? 0 : angry ? -2 + Math.sin(time * 14 + i * 2) * 0.5 : walking ? s * 0.6 * k : i && this.hasItem ? -0.7 : Math.sin(this.phase * 0.5) * 0.06;
    });
    torso.rotation.z = dance ? s * 0.14 : 0; head.rotation.z = dance ? -s * 0.25 : 0; head.rotation.x = walking ? run * 0.12 : this.state === 'eat' ? 0.3 + s * 0.15 : 0;
  }
}

export class People {
  constructor(scene, field, ram, ui) {
    Object.assign(this, { scene, field, ram, ui, all: [], held: null });
    this.ray = new RAPIER.Ray({ x: 0, y: 0.75, z: 0 }, { x: 0, y: 0, z: 1 }); this.body = new RAPIER.Ball(0.45);
    field.onSmash = p => this.wreckage(p); field.onRing = p => this.gather(p);
    this.reset();
  }
  reset() {
    for (const v of this.all) this.scene.remove(v.m.root);
    this.dropMesh(); this.held = null; this.trail = []; this.line = []; this.clock = 0; this.won = false; this.ui.quiet();
    const names = [...NAMES].sort(() => Math.random() - 0.5);
    this.all = WHO.map((w, i) => new Villager(this, w, names[i]));
  }
  // --- Finding things out ---
  blocked(p, a, d) {
    this.ray.origin.x = p.x; this.ray.origin.z = p.z; this.ray.dir.x = Math.sin(a); this.ray.dir.z = Math.cos(a);
    return !!this.field.world.castRay(this.ray, d + 0.3, true, undefined, SOLID, undefined, this.ram.body);
  }
  clear(p) { let hit = false; this.field.world.intersectionsWithShape({ x: p.x, y: 0.9, z: p.z }, { x: 0, y: 0, z: 0, w: 1 }, this.body, () => { hit = true; return false; }); return !hit; }
  around(p, r, ok = () => true) { return this.all.filter(v => !v.mine && ok(v) && flatDist(v.pos, p) < r).sort((a, b) => flatDist(a.pos, p) - flatDist(b.pos, p)); }
  lying(owner) { for (const t of this.field.things.values()) if (t.owner === owner) return t; }
  faith() { return this.all.reduce((s, v) => s + v.faith, 0) / this.all.length; }
  faithful() { return this.all.filter(v => !v.mine); }
  chance(v) { return THREE.MathUtils.clamp((F.temptable - v.faith) / (F.temptable - F.certain), 0, 1); }

  // --- What you can do right now, for the prompts and the keys ---
  options() {
    const p = this.ram.pos, near = this.ram.pos.y > 1.6 ? [] : this.around(p, F.reach), o = {};
    if (this.held) {
      const mark = this.held.owner && !this.held.owner.mine && this.around(p, F.frameRange, v => v !== this.held.owner && !v.busy())[0];
      o.steal = mark ? { label: `frame ${mark.name}` } : { label: `drop the ${lootName(this.held.kind)}` };
    } else {
      const v = near.find(v => v.hasItem && !v.busy()); if (v) o.steal = { v, label: `steal ${v.name}'s ${lootName(v.item)}` };
      else { const t = this.loose(); if (t) o.steal = { t, label: `take the ${lootName(t.kind)}` }; }
    }
    const g = near.find(v => !(v.cool.gossip > 0) && !v.busy() && v.state !== 'tell'); if (g) o.gossip = { v: g, label: `gossip to ${g.name}` };
    const b = near.filter(v => !(v.cool.offer > 0)).sort((x, y) => x.faith - y.faith)[0]; if (b) o.offer = { v: b, chance: this.chance(b), label: `tempt ${b.name}` };
    return o;
  }
  loose() {
    const f = this.ram.forward(), p = { x: this.ram.pos.x + f.x * 0.9, z: this.ram.pos.z + f.z * 0.9 }; let best = null, d = 1.3;
    for (const t of this.field.things.values()) if (t.k.mass <= 14 && Math.abs(t.pos.y - this.ram.pos.y) < 1.2) { const e = flatDist(t.pos, p); if (e < d) { d = e; best = t; } }
    return best;
  }

  // --- The crimes ---
  steal() {
    if (this.held) return this.drop();
    const o = this.options().steal; if (!o) return;
    if (o.v) {
      const v = o.v; v.loseItem(); this.hold(v.item, v); v.say('robbed'); v.go('chase', 7);
      this.ui.note(`Stolen: ${v.name}'s ${lootName(v.item)}. Drop it by someone else to frame them. Faith -${Math.round(v.lose('theft', F.theft))}`);
    } else {
      const { t } = o; if (t.k.pieces) this.field.total--;
      this.field.remove(t); this.hold(t.kind, t.owner);
      if (!t.k.loot) for (const v of this.around(this.ram.pos, F.witnessRange).slice(0, 3)) { v.lose('theft', F.pilfer); v.say('witness'); }
    }
    sound.bite();
  }
  hold(kind, owner) { this.held = { kind, owner }; this.dropMesh(); const m = this.mouth = kindModel(kind), big = this.field.kind(kind).loot ? 1 : 0.75; m.scale.setScalar(big); m.position.set(0, -0.2, 0.55); this.ram.m.head.add(m); }
  dropMesh() { this.mouth?.removeFromParent(); this.mouth = null; }
  drop() {
    if (!this.held) return;
    const { kind, owner } = this.held, f = this.ram.forward(), p = this.ram.pos; this.held = null; this.dropMesh();
    const t = this.field.spawn(kind, p.x + f.x * 1.1, p.z + f.z * 1.1, { y: Math.max(0, p.y - 0.4) }); t.owner = owner;
    if (FOOD.has(kind)) { // the hungry can't resist
      const v = this.around(t.pos, 5, v => v.folk.weak === 'food' && !v.busy())[0];
      if (v) { this.field.remove(t); if (t.k.pieces) this.field.total--; const hit = v.lose('food', F.food); v.say('eat'); v.go('eat', 3, t.pos.clone()); if (owner && !owner.hasItem) owner.giveItem(); this.ui.note(`${v.name} breaks their fast. Faith -${Math.round(hit)}`); return; }
    }
    if (!owner || owner.mine) return;
    const mark = this.around(t.pos, F.frameRange, v => v !== owner && !v.busy())[0];
    if (mark && !owner.busy()) {
      if (flatDist(owner.pos, mark.pos) > F.ownerRange) return this.ui.note(`${owner.name} is too far away to see ${mark.name} with it.`);
      owner.go('accuse', 16, { who: mark, thing: t }); mark.go('accused', 16, owner);
    }
  }
  gossip() {
    const o = this.options().gossip; if (!o) return;
    const about = pick(this.faithful().filter(v => v !== o.v && flatDist(v.pos, o.v.pos) < 45)) ?? this.all.find(v => v !== o.v), about2 = { about: about.name, scandal: pick(SCANDALS) };
    const rumour = { about, text: fill('gossip', about2), heard: new Set(), hops: F.hops }; o.v.cool.gossip = F.gossipCooldown;
    this.ui.note(`Thou whisperest to ${o.v.name}: "${about.name} ${about2.scandal}."`); this.ram.nod = 0.8; sound.whisper(); this.hear(o.v, rumour, F.whisper);
  }
  hear(v, rumour, amount) { // and then they simply must tell somebody
    v.lose('gossip', amount); rumour.heard.add(v); v.say('witness');
    const next = rumour.hops-- > 0 && this.around(v.pos, 28, o => !rumour.heard.has(o) && !o.busy() && o.state !== 'tell')[0];
    if (next) v.go('tell', 14, { to: next, rumour });
  }
  offer() {
    this.ram.bleat(); const o = this.options().offer; if (!o) return;
    const { v, chance } = o; v.cool.offer = 3;
    this.ui.whisper(pick(OFFERS));
    if (chance > 0 && Math.random() < chance) {
      v.faith = 0; v.mine = true; v.m.horns.visible = true; v.say('accept'); v.go('revel', 0); this.line.push(v); sound.corrupt();
      this.ui.note(`${v.title} is thine.`); if (this.held?.owner === v) this.held.owner = null;
    } else { v.say('refuse'); v.faith = Math.min(v.start, v.faith + F.refusal); }
  }
  wreckage(p) { for (const v of this.around(p, F.witnessRange)) if (!(v.cool.wreck > 0)) { v.cool.wreck = 1.5; v.lose('wreckage', F.wreckage); if (Math.random() < 0.5) v.say('witness'); } }
  gather(p) { for (const v of this.around(p, F.bellRange, v => !v.busy() && v.state !== 'chase')) { const a = rand(0, 7); v.go('gather', 20, new THREE.Vector3(p.x + Math.cos(a) * rand(3, 6), 0, p.z + Math.sin(a) * rand(3, 6))); if (Math.random() < 0.4) v.say('bell'); } }
  lineSpot(v) { const i = this.line.indexOf(v); if (i < 0 || i >= F.lineLength) return null; const s = this.trail[Math.min(this.trail.length - 1, (i + 1) * 3)]; return s && flatDist(s, v.pos) < 45 ? s : null; }

  step(dt) {
    if (this.won) return;
    this.clock += dt;
    const p = this.ram.pos; // crumbs for the dancing line to follow
    if (p.y < 1.2 && (!this.trail.length || flatDist(this.trail[0], p) > 0.55)) { this.trail.unshift({ x: p.x, z: p.z }); this.trail.length = Math.min(this.trail.length, F.lineLength * 3 + 3); }
    for (const v of this.all) v.step(dt);
    const mine = this.all.filter(v => v.mine); // sin is catching
    for (const v of this.all) if (!v.mine && mine.some(m => flatDist(m.pos, v.pos) < F.auraRange)) { v.faith = Math.max(F.floor, v.faith - F.aura * dt); v.calm = 0; }
    if (mine.length === this.all.length) this.won = true;
  }
  draw(dt, alpha, time) { for (const v of this.all) v.draw(dt, alpha, time); }
}
