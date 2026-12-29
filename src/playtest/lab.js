// The playtest version only: everything the tester's panel can do to the game. The panel itself is in panel.js.
import * as THREE from 'three';
import * as T from '../tune.js';
import { Butcher, Wolf, Archer, Knight, Hound } from '../killers.js';
import { INTROS } from '../intros.js';
import { ITEMS } from '../gear.js';
import { placeName } from '../village.js';
import { PARTS } from '../day.js';
import { sound } from '../sound.js';
import { Panel } from './panel.js';
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), KINDS = { butcher: Butcher, wolf: Wolf, archer: Archer, knight: Knight, hound: Hound }, FULL = T.DAY.part * 4;
export const KEYS = Object.keys(INTROS), NAMES = Object.fromEntries(KEYS.map(k => [k, INTROS[k].name]));
export const DISTRICTS = [['The pen', 0, 98], ['Market Square', 0, 5], ['Great Church', 0, -30], ['Gate Street', 0, 70], ['Fairground', 38, 88], ['Goldcrop', 70, -56], ['The Dregs', 91, 46], ['Abbey', -40, -40], ['Muster Yard', -95, -76], ["Tanners' End", -92, 4], ["Bishop's Close", 4, -92], ['Southfields', -70, 66], ['Old Town', -33, 24]];
// Label, where it lives, its name there, least, most, step.
export const SLIDERS = [
  ['Ram: trot speed', 'TUNE', 'trot', 3, 12, 0.5], ['Ram: gallop speed', 'TUNE', 'gallop', 6, 22, 0.5], ['Ram: seconds of gallop', 'MISCHIEF', 'breath', 2, 20, 0.5],
  ['Father: chase speed', 'PRIEST', 'chase', 4, 14, 0.2], ['Father: how far he sees', 'PRIEST', 'sight', 8, 45, 1], ['Priests: how fast they notice', 'PRIEST', 'notice', 0.05, 1, 0.01],
  ['Friar: chase speed', 'PRIESTS.friar', 'chase', 4, 14, 0.2], ['Friar: seconds of sprint', 'PRIESTS.friar', 'wind', 1, 15, 0.5], ['Bishop: chase speed', 'PRIESTS.bishop', 'chase', 3, 12, 0.2], ['Bishop: how far he sees', 'PRIESTS.bishop', 'sight', 8, 50, 1],
  ['Butcher: chase speed', 'KILLERS.butcher', 'chase', 4, 14, 0.2], ['Butcher: how near a witness must be', 'KILLERS.butcher', 'witness', 2, 20, 1], ['Wolf: chase speed', 'KILLERS.wolf', 'chase', 4, 14, 0.2], ['Wolf: how far light reaches', 'KILLERS.wolf', 'light', 2, 15, 0.5],
  ['Archer: seconds of countdown', 'KILLERS.archer', 'aim', 1.5, 7, 0.1], ['Archer: seconds between shots', 'KILLERS.archer', 'rest', 1, 15, 0.5], ['Knight: charge speed', 'KILLERS.knight', 'charge', 8, 25, 0.5], ['Knight: how well he turns', 'KILLERS.knight', 'steer', 0, 2, 0.05],
  ['All crimes: Faith lost', 'crimes', 'k', 0.2, 3, 0.1], ['Suspicion for each witness', 'MISCHIEF', 'seen', 0, 12, 0.5], ['How low Faith must be to tempt', 'FAITH', 'temptable', 10, 100, 5], ['Suspicion that fades each second', 'MISCHIEF', 'calm', 0, 3, 0.05], ['Seconds of Hue and Cry', 'SUSPICION', 'hue', 10, 90, 5],
  ['Entrance: seconds, first time ever', 'ENTRANCE', 'first', 2, 12, 0.5], ['Entrance: seconds, later runs', 'ENTRANCE', 'again', 1, 12, 0.2],
];
const CRIMES = ['theft', 'framed', 'accuser', 'quarrel', 'whisper', 'rumour', 'slandered', 'food', 'wreckage'], crimes = { k: 1 }, plain = Object.fromEntries(CRIMES.map(k => [k, T.FAITH[k]]));
const home = path => path === 'crimes' ? crimes : path.split('.').reduce((o, k) => o[k], T);
const read = (k, or) => { try { return JSON.parse(localStorage.getItem(`deliciously.lab.${k}`)) ?? or; } catch { return or; } }, write = (k, v) => { try { localStorage.setItem(`deliciously.lab.${k}`, JSON.stringify(v)); } catch { /* private window */ } };

export class Lab {
  constructor(game) {
    this.g = game; this.P = game.people; this.open = false; this.rate = 1; this.caughtBy = []; this.notes = read('notes', []); this.wrapped = new WeakSet();
    this.on = { god: false, unseen: false, speed: false, hold: false, sight: false, quietly: false }; this.flags = Object.fromEntries(KEYS.map(k => [k, { still: false, blind: false }]));
    this.was = new Map(SLIDERS.map(s => [s, home(s[1])[s[2]]])); for (const [s, v] of read('tuned', []).map(([i, v]) => [SLIDERS.find(s => s[0] === i), v])) if (s) this.tune(s, v, false);
    this.hook(); this.sights(); this.panel = new Panel(this);
  }
  get frozen() { return this.open; }
  // --- Getting between the game and its rules ---
  hook() {
    const { P, on } = this, { caught, step, arrive, canSee, innocent, reset } = Object.getPrototypeOf(P);
    P.caught = by => { if (!on.god) return caught.call(P, by); if (P.lost || P.lesson || by.spared > P.clock2) return; by.spared = P.clock2 + 3; this.caughtBy.push(by.key); this.panel.flash(`Caught by ${by.name}`); sound.exorcise(); by.lose(2); }; P.clock2 = 0;
    P.step = dt => { P.clock2 += dt; this.tend(); const c = P.clock, part = P.part; step.call(P, dt); if (on.hold && P.part === part && !P.lost && !P.won) { P.clock = c; P.wreckT = 0; } if (on.speed) { P.ram.breath = T.MISCHIEF.breath; P.ram.winded = false; } };
    P.arrive = (Kind, text) => this.barred || P.foes.some(f => f instanceof Kind) ? null : arrive.call(P, Kind, text);
    P.canSee = v => !on.unseen && canSee.call(P, v); P.innocent = () => on.unseen || innocent.call(P); P.reset = () => { this.barred = false; reset.call(P); this.caughtBy = []; };
  }
  tend() { // looks after everybody's switches, whoever happens to be in town
    for (const f of this.P.foes) if (!this.wrapped.has(f) && !this.P.lesson) {
      this.wrapped.add(f); const step = f.step.bind(f); f.step = dt => {
        const w = this.flags[f.key], blind = w.blind || this.on.unseen; if (w.still) { f.prev.copy(f.pos); f.prevYaw = f.yaw; f.speed = 0; return; }
        if (blind) { if (f.chasing() && !(f.eased > this.P.clock2)) { f.eased = this.P.clock2 + 1; f.lose(0.5); } f.blind = Math.max(f.blind, 0.3); if (f.key === 'hound') { f.bark = 1; f.sniff = 0; } if (f.key === 'goose' && f.state === 'guard') f.t = Math.max(f.t, 0.3); } step(dt);
      };
    }
  }
  // --- Enemies ---
  foe(key) { return this.P.foes.find(f => f.key === key); }
  spot(near, from = this.P.ram.pos) { const r = this.P.ram; for (const d of [near, near * 0.8, near * 1.2, near * 0.6, near * 1.5]) for (let i = 0; i < 16; i++) { const a = r.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.4, p = { x: from.x + Math.sin(a) * d, z: from.z + Math.cos(a) * d }; if (Math.abs(p.x) < 117 && Math.abs(p.z) < 117 && this.P.nav.free(p.x, p.z) && this.P.clear(p)) return p; } return { x: from.x, z: from.z + 3 }; }
  summon(key, where = 'near', at = null) {
    const { P } = this; if (key === 'wolf' && P.part !== 'night') this.time('night'); if (key === 'butcher' && P.part === 'night') this.time('day'); let f = this.foe(key);
    if (!f) { f = P.priests.find(p => p.key === key) ?? (key === 'goose' ? this.goose : new KINDS[key](P, 0, 0)); if (!f.root.parent) P.scene.add(f.root); P.foes.push(f); }
    const p = at ?? (where === 'gate' ? [...P.gates].sort((a, b) => gap(a, P.ram.pos) - gap(b, P.ram.pos))[0] : this.spot(where === 'far' ? 42 : 9));
    if (key === 'archer') f.pos.copy([...f.perches].sort((a, b) => where === 'far' ? gap(b, P.ram.pos) - gap(a, P.ram.pos) : Math.abs(gap(a, P.ram.pos) - 20) - Math.abs(gap(b, P.ram.pos) - 20))[0]); else f.pos.set(p.x, 0, p.z);
    f.prev.copy(f.pos); f.cool = 0; f.meter = 0; f.go({ archer: 'watch', wolf: 'prowl', hound: 'track', goose: 'guard' }[key] ?? 'patrol', key === 'archer' ? 1 : 0); if (key === 'goose') f.home.copy(f.pos); return f;
  }
  remove(key) { const f = this.foe(key); if (!f) return; if (key === 'goose') this.goose = f; this.P.dismiss(f); if (f.priest) { f.pos.set(0, 0, -900); f.prev.copy(f.pos); f.go('patrol', 0); } }
  only(key) { for (const k of KEYS) if (k !== key) this.remove(k); return key && (this.foe(key) ?? this.summon(key)); }
  chase(key) {
    const f = this.foe(key) ?? this.summon(key), P = this.P; Object.assign(this.flags[key], { still: false, blind: false }); if (gap(f.pos, P.ram.pos) > 40) this.summon(key, 'near'); f.cool = 0; f.blind = 0;
    if (f.priest) { f.go('patrol', 0); f.spot(); } else if (key === 'butcher') f.go('warn', T.KILLERS.butcher.warning); else if (key === 'wolf') { sound.howl(); f.go('howl', T.KILLERS.wolf.warning); } else if (key === 'knight') { sound.horn(); f.go('warn', T.KILLERS.knight.warning); } else if (key === 'archer') { f.at.copy(P.ram.pos); f.told = null; f.go('aim', T.KILLERS.archer.aim); } else if (key === 'goose') { if (gap(f.pos, P.ram.pos) > 12) this.summon('goose', 'near'); f.go('rage'); } else { f.friend = 0; f.go('track'); }
  }
  meet(key) { this.panel.toggle(false); this.g.entrance.start(this.foe(key) ?? this.summon(key)); }
  // --- You ---
  set(name, v) { this.on[name] = v; if (name === 'speed') { const s = SLIDERS.slice(0, 2); for (const [, p, k] of s) home(p)[k] *= v ? 1.8 : 1 / 1.8; } if (name === 'quietly') for (const k of KEYS) this.g.entrance.met[v ? 'add' : 'delete'](k); this.panel.label(); }
  jump(x, z) { const { ram } = this.P; if (ram.hidden) this.P.climbOut(); const p = this.P.gear.near({ x, z }); ram.body.setTranslation({ x: p.x, y: 0.7, z: p.z }, true); ram.body.setLinvel({ x: 0, y: 0, z: 0 }, true); ram.sync(); ram.sync(); }
  collar(kind) { this.P.gear.take(kind || null); }
  mouth(kind) { const P = this.P; P.dropMesh(); P.held = null; if (kind === 'priest') return P.hold('hat_priest'); if (kind === 'food') return P.hold('meat'); if (kind !== 'theirs') return; const v = P.faithful().sort((a, b) => gap(a.pos, P.ram.pos) - gap(b.pos, P.ram.pos))[0], t = v && [...P.field.things.values()].find(t => t.owner === v && t.on); if (t) { P.rob(t); P.field.remove(t); P.hold(t.kind, v); } }
  // --- The town ---
  time(part) { const P = this.P, to = PARTS.indexOf(part) * T.DAY.part, hold = this.on.hold, day = Math.floor(P.clock / FULL) * FULL; if (P.part === part) return; let c = day + to + 0.02; if (c <= P.clock) c += FULL; P.clock = c; if (part === 'dawn') this.on.hold = false; P.step(1 / 60); this.on.hold = hold; }
  suspicion(n) { const P = this.P; if (n >= P.suspicion) return P.suspect(n - P.suspicion); P.hue = 0; P.suspicion = n; P.floor = Math.max(0, ...T.SUSPICION.notches.filter(k => k <= n)); }
  notches() { const P = this.P; P.hue = 0; P.suspicion = P.floor = 0; for (const k of ['butcher', 'archer', 'hound', 'knight']) this.remove(k); }
  hue() { this.P.suspect(100); }
  faith(n) { for (const v of this.P.faithful()) { v.faith = n; v.start = Math.max(v.start, n); v.calm = 0; } }
  turn(n) { const P = this.P; for (const v of P.faithful().sort((a, b) => gap(b.pos, P.ram.pos) - gap(a.pos, P.ram.pos)).slice(0, n)) { v.faith = 0; v.mine = true; v.loss = null; v.role = null; if (v.inside()) v.go('door', 0); v.gowned = false; v.m.horns.visible = true; v.go('revel', 1); v.cool.order = 0; } }
  last(n = 3) { this.turn(Math.max(0, this.P.faithful().length - n)); }
  secrets() { const G = this.P.gossip; for (const t of G.ties) t.known = true; while (G.secrets.length < T.GOSSIP.carry) { const [a, b] = this.P.faithful().sort(() => Math.random() - 0.5); if (!b) return; G.learn(G.secret(a, b)); } }
  nearest(what) {
    const P = this.P, near = P.faithful().sort((a, b) => gap(a.pos, P.ram.pos) - gap(b.pos, P.ram.pos)), v = near[0]; if (!v) return;
    if (what === 'love') { const o = near[1], G = P.gossip; if (!o) return; G.ties = G.ties.filter(t => t !== G.tie(v, o)); G.ties.push({ kind: 'love', a: v, b: o, known: true }); return `${v.name} now pines for ${o.name}`; }
    if (P.part !== 'night') this.time('night'); v.cool.awake = 0; v.dreamt = v.murmured = false; v.heard = 0; v.role = what === 'walk' ? 'sleepwalk' : null; v.gowned = true; if (what === 'walk') v.go('sleepwalk', 0); else { v.go('sleep', 0); this.jump(v.abode.door.x, v.abode.door.z); } return `${v.name} is ${what === 'walk' ? 'sleepwalking' : 'asleep'}`;
  }
  // --- Speed and sight ---
  tick(n = 1) { for (let i = 0; i < n; i++) this.g.tick(); }
  sights() {
    const ring = new THREE.RingGeometry(0.985, 1, 72).rotateX(-Math.PI / 2); this.marks = Object.fromEntries(KEYS.map(k => {
      const c = INTROS[k].harmless ? '#ffd447' : '#ff4a34', m = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthTest: false })), g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: c, depthTest: false }));
      m.visible = l.visible = false; m.renderOrder = l.renderOrder = 5; l.frustumCulled = false; this.P.scene.add(m, l); return [k, { m, l }];
    }));
  }
  reach(f) { const K = T.KILLERS; return f.priest ? f.sight() : { butcher: K.butcher.sight, wolf: K.wolf.sight, archer: K.archer.range, knight: K.knight.sight, hound: 9, goose: K.goose.turf }[f.key]; }
  draw() {
    for (const k of KEYS) {
      const f = this.foe(k), { m, l } = this.marks[k], on = this.on.sight && !!f; m.visible = l.visible = on; if (!f) continue;
      f.title = on ? `${f.name} [${f.state}${f.t > 0 && f.t < 100 ? ` ${f.t.toFixed(1)}s` : ''}${f.meter > 0.02 ? `, noticed ${Math.round(Math.min(1, f.meter) * 100)}%` : ''}]` : f.name; if (!on) continue;
      const at = k === 'goose' ? f.home : f.root.position; m.position.set(at.x, 0.15, at.z); m.scale.setScalar(this.reach(f)); const g = f.hunting() ? this.P.ram.pos : f.goal?.pos ?? f.goal ?? f.pos, a = l.geometry.attributes.position; a.setXYZ(0, f.root.position.x, 0.4, f.root.position.z); a.setXYZ(1, g.x, 0.4, g.z); a.needsUpdate = true;
    }
    this.panel.draw();
  }
  // --- Feel ---
  tune(s, v, save = true) {
    const o = home(s[1]); o[s[2]] = v * (this.on.speed && s[1] === 'TUNE' ? 1.8 : 1); if (s[1] === 'crimes') for (const k of CRIMES) T.FAITH[k] = plain[k] * v;
    for (const p of this.P.priests) Object.assign(p.c, T.PRIEST, T.PRIESTS[p.rank]); if (save) write('tuned', this.changes().map(([s, v]) => [s[0], v]));
  }
  value(s) { return +(home(s[1])[s[2]] / (this.on.speed && s[1] === 'TUNE' ? 1.8 : 1)).toFixed(3); }
  changes() { return SLIDERS.map(s => [s, this.value(s)]).filter(([s, v]) => Math.abs(v - this.was.get(s)) > 1e-6); }
  changed() { return this.changes().map(([s, v]) => `${s[0]}: ${this.was.get(s)} -> ${v}   (${s[1]}.${s[2]})`).join('\n'); }
  untune() { for (const s of SLIDERS) this.tune(s, this.was.get(s)); }
  // --- Notes ---
  note(text) { const P = this.P, c = P.clock, foes = P.foes.filter(f => gap(f.pos, P.ram.pos) < 40).map(f => `${NAMES[f.key]} (${f.state}, ${Math.round(gap(f.pos, P.ram.pos))} paces)`).join(', '), on = Object.keys(this.on).filter(k => this.on[k]).join(', '); this.notes.push({ text, at: `${Math.floor(c / 60)}:${String(Math.floor(c % 60)).padStart(2, '0')} ${P.part}, ${placeName(P.ram.pos.x, P.ram.pos.z) || 'outside the districts'}`, about: `Faith ${Math.round(P.faith())}%, Suspicion ${Math.round(P.suspicion)}, souls ${P.all.length - P.faithful().length}. Near: ${foes || 'nobody'}. Cheats: ${on || 'none'}. Sliders changed: ${this.changes().length}` }); write('notes', this.notes); }
  noted() { return this.notes.map((n, i) => `${i + 1}. ${n.text}\n   [${n.at}] ${n.about}`).join('\n'); }
  forget() { this.notes = []; write('notes', []); }
  // --- Ready-made tests ---
  fresh(quiet = true) { this.g.restart(); for (const k of KEYS) Object.assign(this.flags[k], { still: false, blind: false }); this.rate = 1; if (quiet) for (const k of KEYS) this.g.entrance.met.add(k); }
  lonely() { let best = DISTRICTS[0], far = -1; for (let x = -110; x <= 110; x += 10) for (let z = -110; z <= 110; z += 10) if (this.P.nav.free(x, z)) { const d = Math.min(...this.P.all.map(v => gap(v.home, { x, z }))); if (d > far) { far = d; best = ['', x, z]; } } return best; }
  test(name) {
    const P = this.P; if (name.startsWith('lesson')) return this.lesson(+name.slice(6)); this.fresh(name !== 'all');
    if (name === 'archer') { this.jump(0, 5); this.only(null); this.barred = true; this.summon('archer'); }
    if (name === 'butcher') { const [, x, z] = this.lonely(); this.jump(x, z); this.only(null); this.barred = true; this.summon('butcher', 'near', this.spot(14)); }
    if (name === 'knight') { this.jump(0, 26); this.only(null); this.barred = true; this.summon('knight', '', { x: 0, z: 52 }); this.chase('knight'); }
    if (name === 'wolf') { this.time('night'); const [, x, z] = this.lonely(); this.jump(x, z); this.only(null); this.barred = true; this.summon('wolf', 'near', this.spot(24)); }
    if (name === 'all') { this.jump(0, 5); this.time('night'); for (const k of KEYS) { if (k === 'butcher') continue; this.summon(k, '', this.spot(16 + KEYS.indexOf(k) * 2)); } P.foes.push(new Butcher(P, 0, 30)); }
    if (name === 'night') { P.clock = T.DAY.part * 3 - 4; P.part = 'afternoon'; this.jump(0, 60); }
    if (name === 'morning') { P.clock = T.DAY.part * 3 - 0.01; P.part = 'afternoon'; P.step(1 / 60); const v = P.faithful().filter(v => v.kind !== 'soldier' && !v.role).slice(0, 3); for (const p of v) { p.go('sleep', 0); const t = [...P.field.things.values()].find(t => t.owner === p && t.on); if (t) { P.rob(t); P.field.remove(t); } } P.clock = FULL - 4; this.jump(v[0].home.x, v[0].home.z); }
    if (name === 'last') this.last(3);
  }
  lesson(n) { this.g.learn(); const L = this.g.lesson(), P = this.P; if (n > 1) P.ram.body.setTranslation({ x: 0, y: 0.7, z: n === 2 ? 95 : 89 }, true); while (L.i < n - 1) { if (L.i === 2) P.hold(L.marta.item, L.marta); if (L.i === 3) { P.dropMesh(); P.held = null; } if (L.i === 4) P.gossip.secrets = []; if (L.i === 5) { L.marta.mine = true; L.marta.faith = 0; L.marta.m.horns.visible = true; L.marta.go('revel', 2); } L.next(); } }
}
export { ITEMS, PARTS };
