// After dark: who sleeps where, what they dream of, who comes to the door, and who is still up and shouldn't be.
import * as THREE from 'three';
import { NIGHT as N } from './tune.js';
import { part, glow, box, cyl, blob, bake, model } from './build.js';
import { sound } from './sound.js';
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), pick = a => a[Math.floor(Math.random() * a.length)], rand = (a, b) => a + Math.random() * (b - a);

export const DREAMS = {
  riches: { offer: 'a dream of gold', murmur: ['...so many coins...', '...mine, all mine...', '...a bigger hat than hers...'], done: 'rolls over, smiling, on a heap of gold' },
  love: { offer: 'a dream of love', murmur: ['...kiss me, thou fool...', '...such lovely elbows...', '...dance with me again...'], done: 'sighs, and hugs the pillow in a most unholy way' },
  fear: { offer: 'a dream of dread', murmur: ['...not the eels...', '...it hath no face...', '...it is under the bed...'], done: 'whimpers. No prayer will help them now' },
};
const DRUNK = ['Another! Another...', 'I love thee, sheep.', 'The ground is very rude tonight.', '*hic*'], PRAYING = ['Lord, art thou there?', 'And bless the turnips...', 'Forgive me. Thou knowest for what.'];
const HIDEAWAYS = [[-27, 84], [-60, 82], [104, -86], [18, -52], [34, 62], [-62, 34]];

let gown, cap, candle;
export function nightclothes(m) { // one set of shapes, shared by everybody
  if (!gown) {
    const make = f => { const g = new THREE.Group(); f(g); return bake(g); };
    gown = make(g => { part(g, cyl(0.25, 0.47, 1.05, 9), '#f7f1e3', 0, 0.68); part(g, cyl(0.24, 0.27, 0.1, 9), '#ffffff', 0, 1.18); });
    cap = make(g => { part(g, new THREE.ConeGeometry(0.29, 0.55, 8), '#dfe8f5', 0.06, 0.56, -0.06, -0.25, 0, -0.35); part(g, cyl(0.285, 0.3, 0.09, 9), '#ffffff', 0, 0.34); part(g, blob(0.08), '#ffffff', 0.2, 0.8, -0.13); });
    candle = make(g => { part(g, cyl(0.12, 0.1, 0.04, 8), '#f0c040', 0, -0.48, 0.12); part(g, cyl(0.04, 0.04, 0.24, 6), '#fffaf0', 0, -0.36, 0.12); glow(g, blob(0.09), '#ffc94a', 0, -0.18, 0.12); });
  }
  const o = { gown: model(gown), cap: model(cap), candle: model(candle) }; m.torso.add(o.gown); m.head.add(o.cap); m.arms[1].add(o.candle); for (const k in o) o[k].visible = false; return o;
}

export class Night {
  constructor(people) {
    this.P = people; const { nav, field } = people, near = p => { for (let i = 0; i < 40; i++) { const a = i * 2.4, d = i * 0.05, q = { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d }; if (people.clear(q)) return q; } return null; };
    const from = { x: 0, z: 88 }; this.doors = field.doors.map(d => ({ ...d, door: near(d.door), sill: near(d.sill) })).filter(d => d.door && d.sill && Math.abs(d.door.x) < 117 && Math.abs(d.door.z) < 117 && nav.next(from, d.door) && nav.next(from, d.sill)); this.spots = HIDEAWAYS.map(([x, z]) => near({ x, z }) ?? { x, z });
    this.panes = new THREE.InstancedMesh(box(0.86, 0.86, 0.05), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 40); this.flames = new THREE.InstancedMesh(blob(0.1), new THREE.MeshBasicMaterial({ color: '#fff0a0' }), 40);
    for (const m of [this.panes, this.flames]) { m.frustumCulled = false; people.scene.add(m); } this.o = new THREE.Object3D(); this.c = new THREE.Color();
    for (let i = 0; i < 40; i++) this.panes.setColorAt(i, this.c);
  }
  // Everyone gets the nearest door that isn't somebody else's.
  house() { const left = [...this.doors]; for (const v of this.P.all) { left.sort((a, b) => gap(a.door, v.home) - gap(b.door, v.home)); v.abode = left.shift(); v.dream = pick(Object.keys(DREAMS)); } }

  fall() { // nightfall: a few have better things to do than sleep
    const P = this.P, free = P.faithful().filter(v => v.kind !== 'soldier'), take = ok => { const c = free.filter(v => !v.role && ok(v)); return c.length ? pick(c) : null; };
    for (const v of P.all) { v.role = null; v.dreamt = v.murmured = false; v.heard = 0; }
    const t = pick(P.gossip.ties.filter(t => t.kind === 'love' && free.includes(t.a) && free.includes(t.b)));
    if (t) { const spot = [...this.spots].sort((a, b) => gap(a, t.a.home) + gap(a, t.b.home) - gap(b, t.a.home) - gap(b, t.b.home))[0], secret = { about: t.b, tie: t, power: N.scandal, lines: [`meets ${t.a.name} in the dark`, `is secretly wed to ${t.a.name}`, `hath nine secret children with ${t.a.name}`, `was seen with ${t.a.name} AND a horse`] }; [t.a, t.b].forEach((v, i) => { v.role = 'tryst'; v.tryst = { who: i ? t.a : t.b, secret, x: spot.x + (i ? 0.6 : -0.6), z: spot.z, close: false }; }); }
    const d = take(v => ['town', 'craft', 'farmer'].includes(v.kind)); if (d) d.role = 'drunk'; const p = take(v => v.kind === 'pious') ?? take(() => true); if (p) p.role = 'pray'; const w = take(() => true); if (w) { w.role = 'sleepwalk'; w.gowned = true; }
  }
  rise() { // the morning after: everything taken in the night is missed at once
    const P = this.P; let n = 0; for (const v of P.all) { v.role = null; if (v.inside()) v.t = rand(0.5, 7); if (v.loss?.night) { v.loss.night = false; v.loss.t = rand(1, 5); if (!v.mine) n++; } }
    if (n > 1) { for (const v of P.faithful()) v.lose('morning', Math.min(N.morningMost, N.morning * n)); P.ui.note(`THE MORNING AFTER: ${n} folk wake to find themselves robbed! The whole town is shaken.`); }
  }

  // One step of a night-time state. Returns false if the state isn't one of these.
  step(v, dt, near) {
    const P = this.P, g = v.goal, dark = P.part === 'night';
    switch (v.state) {
      case 'bed': if (!dark) return v.go('wander', 1), true; if (v.walk(g, 2.7, dt) < 1.2 || v.t <= 0) { v.go('sleep', 0); v.heard = 0; } return true;
      case 'sleep':
        if (!dark) { if (v.t <= 0) v.go('wander', rand(0, 3)); return true; }
        if (near < N.listen) { v.heard += dt; if (v.heard > N.murmur && !(v.cool.snore > 0) && !v.dreamt) { v.cool.snore = 6; v.murmured = true; v.speak(pick(DREAMS[v.dream].murmur)); } }
        if (near < 14 && !(v.cool.snore > 0)) { v.cool.snore = near < N.listen ? 1.2 : rand(6, 11); v.words = 'Zzz...'; v.wordsT = 3; } return true;
      case 'stir': if (v.t <= 0) this.open(v, g); return true;
      case 'door': v.yaw += Math.sin(v.t * 2.2) * 1.3 * dt; if (near < 5 && v.t < N.look - 1.5) v.faceTo(P.ram.pos, dt); if (v.t <= 0) dark ? v.go('bed', 20, v.abode.door) : v.go('wander', 1); return true;
      case 'drunk': if (!dark) return v.go('wander', 1), true; if (!g || v.walk(g, 1.1, dt) < 0.6 || v.t <= 0) v.go('drunk', 12, { x: -12.2 + rand(-1, 2), z: 98 + rand(-6, 5) }); if (near < 14 && !(v.cool.mutter > 0)) { v.cool.mutter = rand(5, 9); v.speak(pick(DRUNK)); } return true;
      case 'pray': if (!dark) return v.go('wander', 1), true; v.kneel = v.walk(g ?? (v.goal = { x: 0, z: -56.5 }), 2.4, dt) < 0.9; if (v.kneel) { v.face(Math.PI, dt); v.speed = 0; if (near < 12 && !(v.cool.mutter > 0)) { v.cool.mutter = rand(6, 10); v.speak(pick(PRAYING)); } } return true;
      case 'sleepwalk':
        if (!dark) { v.say('wake'); return v.go('wander', 1), true; }
        if (!g || v.walk(g, 1.15, dt) < 1.4 || v.t <= 0) v.go('sleepwalk', 45, { ...pick(this.doors.filter(d => gap(d.door, v.pos) < 45 && gap(d.door, v.pos) > 6).concat(v.abode)).door });
        if (near < 7) { v.heard += dt; if (v.heard > N.murmur && !(v.cool.snore > 0) && !v.dreamt) { v.cool.snore = 6; v.murmured = true; v.speak(pick(DREAMS[v.dream].murmur)); } } return true;
      case 'tryst': {
        const o = g.who; if (!dark || o.mine || o.role !== 'tryst') { v.role = null; return v.go('wander', 1), true; }
        const here = v.walk(g, 2.4, dt) < 0.8; g.close = here && o.state === 'tryst' && gap(o.pos, v.pos) < 2; if (g.close) { v.faceTo(o.pos, dt); if (near < 14 && !(v.cool.mutter > 0)) { v.cool.mutter = rand(5, 11); v.speak(pick(['Did anyone see thee?', 'Thou smellest of onions. I adore it.', 'If they knew...', 'One more. Then I must go.'])); } } return true;
      }
    } return false;
  }
  bedtime(v) { // what somebody idle does once it is dark. Returns true if they have gone
    if (this.P.part !== 'night' || v.kind === 'soldier' || v.cool.awake > 0) return false;
    if (v.role) v.go(v.role, 60, v.role === 'tryst' ? v.tryst : null); else v.go('bed', 60, v.abode.door); return true;
  }

  // --- Knocking ---
  knock(p) { // the ram has butted a wall: was it by somebody's door?
    if (this.P.part !== 'night') return false; const v = this.P.faithful().filter(v => v.abode && gap(v.abode.door, p) < 2.3).sort((a, b) => gap(a.abode.door, p) - gap(b.abode.door, p))[0]; if (!v) return false;
    sound.knock(); if (v.state !== 'sleep') return true; if (v.cool.knock > 0) { v.speak('Go AWAY!'); return true; }
    v.cool.knock = N.again; v.go('stir', N.open, { knock: true }); v.speak('Who knocks at this hour?'); this.P.ui.note(`${v.name} is coming to the door. RUN, or stay and tempt them!`); return true;
  }
  open(v, g) {
    const P = this.P; v.go('door', N.look); v.cool.awake = 0; v.yaw = v.prevYaw = v.abode.out; sound.creak(); if (!g?.knock) return v.say(g?.called ? 'denied' : 'wake');
    if (!P.ram.hidden && gap(P.ram.pos, v.pos) < N.sight && P.canSee(v)) { v.speak('Shoo! It is only that ram.'); P.suspect(N.seen); return P.ui.note(`${v.name} sees thee on the step. Tempt them while the door is open!`); }
    const w = P.around(v.pos, N.neighbours, o => o !== v && o.state === 'sleep')[0]; if (!w) return v.speak('Nobody! Children, I expect.');
    const k = P.crime(v, 'knock'), hit = v.lose('knock', N.knock * k) + w.lose('framing', N.blamed * k); v.speak(`I know that was THEE, ${w.name}!`); w.go('stir', 1.4, { called: true }); P.ui.note(`Knock and run! ${v.name} blames ${w.name}. Faith -${Math.round(hit)}`);
  }
  rouse(v) { if (v.cool.awake > 0) return; v.cool.awake = N.look + 6; if (v.state === 'sleep') return v.go('stir', rand(0.4, 1.4), {}); v.say('wake'); v.role = null; v.go('door', 4); }

  // --- Dreams ---
  menu(v) { this.P.gossip.menu = { v, dream: true, title: `${v.name} is dreaming. Whisper...`, options: Object.entries(DREAMS).map(([k, d]) => ({ k, text: d.offer, hint: '' })) }; if (!v.murmured) this.P.gossip.menu.options[0].hint = 'thou hast not heard them murmur yet. This is a guess'; }
  whisper(v, k) {
    const P = this.P; v.dreamt = true; P.ram.nod = 0.8; sound.whisper(); P.ui.whisper(DREAMS[k].offer.replace('a dream', 'Dream'));
    if (k === v.dream) { const hit = v.lose('dream', N.dream * P.crime(v, `dream ${v.name}`)); v.cool.snore = 5; v.speak('...mmm...'); return P.ui.note(`${v.name} ${DREAMS[k].done}. Faith -${Math.round(hit)}`); }
    sound.scream(); v.speak('AAAAAAAH!'); P.suspect(N.scream); P.ui.note(`WRONG DREAM! ${v.name} wakes screaming, and so doth the street!`); P.raise(v.pos, 60);
    for (const o of P.around(v.pos, N.wakes, o => o.asleep())) this.rouse(o);
  }

  draw(time) { // a candle in every window with somebody behind it
    const dark = this.P.part === 'night', { o, c } = this; this.P.all.forEach((v, i) => {
      const on = dark && v.abode && v.inside(), s = v.abode; o.scale.setScalar(on ? 1 : 0.0001); if (s) { o.position.set(s.pane.x, s.pane.y, s.pane.z); o.rotation.set(0, s.out, 0); } o.updateMatrix(); this.panes.setMatrixAt(i, o.matrix);
      const f = 0.85 + Math.sin(time * 9 + i * 3) * 0.1; this.panes.setColorAt(i, v.state === 'stir' ? c.set('#fff6c8') : c.set('#f09a2e').multiplyScalar(f));
      if (s) { o.position.x += Math.sin(s.out) * 0.12; o.position.z += Math.cos(s.out) * 0.12; o.position.y -= 0.24; } if (on) o.scale.set(f, f * 1.5, f); o.updateMatrix(); this.flames.setMatrixAt(i, o.matrix);
    });
    for (const m of [this.panes, this.flames]) { m.count = this.P.all.length; m.instanceMatrix.needsUpdate = true; } this.panes.instanceColor.needsUpdate = true;
  }
}
