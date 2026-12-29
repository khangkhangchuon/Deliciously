// The tutorial: eight little tasks round the starting pen, each finished by doing it. The clock is stopped and nothing can kill thee.
import * as THREE from 'three';
import { DAY, FAITH as F } from './tune.js';
import { START } from './village.js';
import { Priest } from './priest.js';
import { sound } from './sound.js';
const $ = id => document.getElementById(id), gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const LAMBS = { x: 14, z: 108 }, HAY = { x: 15, z: 88 }, SHOWN = 8;
export const learnt = (done) => { try { if (done) localStorage.setItem('deliciously.learnt', '1'); return !!localStorage.getItem('deliciously.learnt'); } catch { return false; } };

// key and text: what to do. why: what it is for. hint: shown after 15 seconds. target: where the arrow points.
// begin runs once; done is asked every tick.
const TASKS = [
  { why: 'Get used to thy hooves. Nothing can hurt thee here, and the clock is stopped.', hint: 'Hold W to trot forwards. Hold Shift as well to gallop. The mouse turns the camera.',
    begin(L) { L.did = { look: 0, trot: 0, gallop: 0, jump: 0 }; L.yaw = L.look.yaw; },
    say: L => [['Mouse', 'look about', L.did.look > 0.8], ['W A S D', 'trot', L.did.trot > 1], ['Shift', 'gallop', L.did.gallop > 0.5], ['Space', 'jump', L.did.jump > 0]],
    done(L, dt) { const d = L.did, r = L.P.ram; d.look += Math.abs(L.look.yaw - L.yaw); L.yaw = L.look.yaw; if (r.speed > 1.5) d.trot += dt; if (r.speed > 7) d.gallop += dt; if (r.air > 0.2) d.jump = 1; return this.say(L).every(p => p[2]); } },
  { why: 'Nearly everything in this town breaks. People do not: they only hop aside.', hint: 'Face the fence and click. A gallop goes straight through it too.',
    begin(L) { L.was = L.P.field.smashed; }, say: () => [['Click', 'butt the fence down']], target: () => ({ x: START.x, z: START.z - 6, name: 'The fence' }),
    done: L => L.P.field.smashed > L.was },
  { why: "The bar above is the village's Faith. Bring it to nothing and thou hast won. Every crime wears it down.", hint: 'Go up to the small table with the fish on it, until its name shows, and press F.',
    begin(L) { L.fish(); }, say: () => [['F', "steal Marta's fish"]], target: L => { const t = L.fish(); return t && { x: t.pos.x, z: t.pos.z, name: "Marta's table" }; },
    done: L => L.P.held?.owner === L.marta },
  { why: 'Let others take the blame. Being seen fills Suspicion, the thin bar. Each notch stays for good and brings a new enemy.', hint: "Carry the fish to Tom, stand close to him, and press F again to drop it. If thou hast lost the fish, take it again.",
    begin(L) { L.row = 0; }, say: L => L.row ? [['', 'watch...']] : [['F', L.P.held ? "leave it at Tom's feet" : 'pick up the fish']], target: L => { if (L.P.held) return { x: L.tom.pos.x, z: L.tom.pos.z, name: 'Tom' }; const t = L.fish(); return t && { x: t.pos.x, z: t.pos.z, name: 'The fish' }; },
    done(L, dt) {
      const { P, marta, tom } = L; if (marta.loss) { marta.loss.t = 1e9; marta.loss.noticed = false; }
      if (!L.row) { const t = P.lying(marta); if (t && gap(t.pos, tom.pos) < F.frameRange + 1) { L.row = 1; P.field.remove(t); marta.loss = null; } else if (!P.held && !t) L.fish(); }
      if (L.row && !L.rowed) { if (marta.state !== 'accuse' && marta.state !== 'argue') marta.go('accuse', 40, { who: tom, crime: 'framing', hit: 30, own: 28, words: 'So THOU hadst my fish, Tom!', note: 'Marta blames Tom for the fish.' }); if (marta.state === 'argue') L.rowed = true; }
      return L.rowed && (L.row += dt) > 4;
    } },
  { why: 'Folk tell each other secrets. Overhear one, then whisper it to somebody who will take it badly.', hint: 'Go near the two people with the ear above their heads, stand still and hold C. Then go to Marta, press G, and press 1.',
    begin(L) { L.told = L.marta.told ?? 0; L.talk(); }, say: L => [['Hold C', 'beside the two gossips', L.P.gossip.secrets.length > 0], ['G', 'then 1: whisper it to Marta']],
    target: L => { const v = L.P.gossip.secrets.length ? L.marta : L.gossips[0]; return { x: v.pos.x, z: v.pos.z, name: v === L.marta ? 'Marta' : 'The gossips' }; },
    done(L) { const P = L.P; if (!P.gossip.secrets.length && !L.anyTold()) L.talk(); if (P.gossip.secrets.length) L.stay(L.marta); return L.anyTold(); } },
  { why: 'Crimes alone never finish the job. When Faith is low, make thine offer, and that soul is thine for good.', hint: 'Stand next to Marta and press B. Her Faith is so low that she cannot say no.',
    begin(L) { L.P.gossip.menu = null; }, say: () => [['B', 'tempt Marta']], target: L => ({ x: L.marta.pos.x, z: L.marta.pos.z, name: 'Marta' }),
    done(L, dt) { const m = L.marta; if (!m.mine) { m.faith = Math.min(m.faith, F.certain - 6); L.stay(m); return false; } return (L.wait = (L.wait ?? 0) + dt) > 2.5; } },
  { why: 'Priests end thy run with one touch. A black ram among white lambs looks innocent. Hay hides thee completely.', hint: 'By the lambs, hold C and keep still until the priest is satisfied. Then hold Shift, gallop to the hay by the gate and press C.',
    begin(L) { L.P.dropMesh(); L.P.held = null; L.calm = 0; L.stage = 0; }, say: L => L.stage < 2 ? [['Hold C', 'graze among the lambs'], ['', L.stage ? 'he is looking...' : '']] : [['Shift', 'he hath seen thee! Gallop to the hay'], ['C', 'dive in']],
    target: L => L.stage < 2 ? { ...L.herd(), name: 'The lambs' } : { ...HAY, name: 'The hay' }, done(L, dt) { return L.practise(dt); } },
  { why: 'The book holds the map, what thou carriest, thine enemies and all the keys. The world stops while it is open.', hint: 'Press Tab once to open the book, and again to close it.',
    begin(L) { L.read = false; if (L.P.ram.hidden) L.P.climbOut(); L.P.foes.forEach(f => f.gone()); L.P.foes = []; }, say: L => [['Tab', L.book.open ? 'find thyself, then close it' : 'open the book']], done: L => L.read && !L.book.open },
];

export class Lesson {
  constructor(people, look, book, finish) {
    Object.assign(this, { P: people, look, book, finish, i: -1, t: 0, over: 0, pop: 0 }); const P = people; P.lesson = this; P.clock = DAY.part * 1.3; P.part = 'day';
    for (const f of P.foes) f.gone(); P.priests = [this.priest = new Priest(P, 'father', 'Practice')]; P.foes = []; this.priest.root.visible = false;
    const who = t => P.all.find(v => v.trade === t), at = (v, x, z) => { v.home.set(x, 0, z); v.pos.set(x, 0, z); v.prev.copy(v.pos); v.roam = 1.2; };
    this.marta = who('the fishmonger'); this.tom = who('the bookseller'); this.gossips = [who('the tailor'), who('the candlemaker')]; const name = (v, n) => { const o = P.all.find(o => o.name === n); if (o && o !== v) { o.name = v.name; o.title = `${o.name} ${o.trade}`; } v.name = n; v.title = `${n} ${v.trade}`; }; name(this.marta, 'Marta'); name(this.tom, 'Tom');
    this.tom.roam = 1; at(this.gossips[0], -1, 80); at(this.gossips[1], 1, 80);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd447', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })), tip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffd447' }));
    this.mark = new THREE.Group(); this.mark.add(ring, tip); P.scene.add(this.mark); this.tip = tip; document.body.classList.add('lesson'); $('dots').replaceChildren(...TASKS.map(() => document.createElement('i'))); this.next();
  }
  get target() { return this.over ? null : TASKS[this.i].target?.(this) ?? null; }
  next() { this.i++; this.t = 0; this.shown = ''; for (let k = 0; k <= SHOWN; k++) document.body.classList.toggle(`s${k}`, k <= this.i + 1); [...$('dots').children].forEach((d, k) => { d.className = k < this.i ? 'done' : k === this.i ? 'now' : ''; }); if (this.i < TASKS.length) TASKS[this.i].begin(this); else this.end(); }
  end() { this.over = 0.01; learnt(true); sound.corrupt(); }
  tick(dt) {
    if (this.over) { if ((this.over += dt) > 4) this.finish(); return; }
    this.t += dt; if (this.marta.state === 'snitch') this.marta.go('wander', 1); if (TASKS[this.i].done(this, dt)) { this.P.ram.bleatT = 0; this.P.ram.bleat(); this.pop = 1; this.next(); }
  }
  // --- Stage management ---
  fish() { const { P, marta } = this; for (const t of P.field.things.values()) if (t.owner === marta && t.kind === marta.item) return t; if (P.held?.owner === marta) return null; let st = P.stands.get(marta); if (st.gone) { const p = P.spots[P.all.indexOf(marta)]; P.stands.set(marta, st = P.field.spawn('stand', p.x, p.z, { ry: p.ry })); } P.keep(marta, marta.item); return null; }
  talk() { const [a, b] = this.gossips; if (a.state === 'chat' && b.state === 'chat') { a.t = b.t = 20; a.goal.talk = b.goal.talk = 20; return; } const secret = { about: this.tom, lines: ['hath an odd toe', 'hath eleven toes', 'hath a tail', 'hath a tail, and it can write'], tie: null }; for (const [v, o] of [[a, b], [b, a]]) v.go('chat', 20, { who: o, secret, talk: 20, line: 0 }); }
  anyTold() { return (this.marta.told ?? 0) > this.told || this.gossips.concat(this.tom).some(v => v.told > 0); }
  stay(v) { if (gap(v.pos, v.home) > 6 && v.state !== 'wander') v.go('wander', 9, v.home.clone()); if (['tell', 'snitch', 'chat'].includes(v.state)) v.go('wander', 3); }
  herd() { const l = this.P.life.herd.filter(c => c.kind === 'lamb' && c.home.x === LAMBS.x && c.home.z === LAMBS.z); return { x: l.reduce((s, c) => s + c.x, 0) / l.length, z: l.reduce((s, c) => s + c.z, 0) / l.length }; }
  practise(dt) { // a priest who is still learning. His touch only stings
    const { P, priest: p } = this, ram = P.ram; if (!P.foes.length) { if (gap(ram.pos, this.herd()) > 9) return false; p.pos.set(3, 0, 88); p.prev.copy(p.pos); p.root.visible = true; p.speak(['Good day. I am new.']); p.go('patrol'); P.foes = [p]; }
    p.step = d => {
      p.begin(d); const near = gap(ram.pos, p.pos);
      if (this.stage < 2) { if (near > 8) p.walk(ram.pos, 4, d); else { this.stage = 1; p.look(ram.pos, d); if (P.innocent()) { this.calm += d; if (p.wordsT < -1) p.speak(['Hm. Is that lamb... black?', 'One, two, three lambs...']); } else if (p.wordsT < -2) p.speak(['Is that a RAM?']); } if (this.calm > 3.5) { this.stage = 2; p.say('spot'); sound.alarm(); p.go('spot', 1.6); } return; }
      if (p.state === 'spot') { p.look(ram.pos, d); if (p.t <= 0) p.go('chase'); } else if (p.state === 'chase') { p.walk(ram.pos, 4.8, d); if (near < 1.2) { p.speak(['Got thee! Oh, I am not allowed. Run!']); P.ui.note('In a real run, that touch would have ended it.'); p.go('stun', 3.5); } } else if (p.t <= 0) p.go('chase');
    };
    return this.stage === 2 && !!ram.hidden;
  }
  // --- What it looks like ---
  draw(time, dt) {
    if (this.book.open) this.read = true; // ticks stop while it is open, so notice it here
    const t = this.target, on = t && gap(t, this.P.ram.pos) > 0.5; this.mark.visible = !!on; if (on) { this.mark.position.set(t.x, 0.12, t.z); this.mark.children[0].scale.setScalar(1 + Math.sin(time * 5) * 0.12); this.tip.position.y = 2.9 + Math.sin(time * 4) * 0.2; this.tip.rotation.y = time * 2; }
    this.pop = Math.max(0, this.pop - dt); $('lesson').classList.toggle('tick', this.pop > 0.4);
    const parts = this.over ? [['', 'That was only practice. Thirty-six souls await. Go!']] : TASKS[this.i].say(this), why = this.over ? 'The real clock starts now. Three priests are already in town.' : this.t > 15 ? TASKS[this.i].hint : TASKS[this.i].why, key = JSON.stringify([parts, why]); if (key === this.shown) return; this.shown = key;
    $('task').replaceChildren(...parts.filter(p => p[1]).map(([k, text, ok]) => { const s = document.createElement('span'); if (k) { const b = document.createElement('kbd'); b.textContent = k; s.append(b); } s.append(text); if (ok) s.className = 'ok'; return s; })); $('why').textContent = why; $('why').className = this.t > 15 && !this.over ? 'hint' : '';
  }
  close() { this.P.scene.remove(this.mark); this.P.lesson = null; document.body.classList.remove('lesson', ...Array.from({ length: SHOWN + 1 }, (_, k) => `s${k}`)); }
}
