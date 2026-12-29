// The villagers: who they are, what they do all day, and how they lose their Faith.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { FAITH as F, MISCHIEF as M, ORDERS as O, THEFT as T, SUSPICION as S, KILLERS } from './tune.js';
import { part, box, cyl, blob, bake, model } from './build.js';
import { SOLID, kindModel } from './world.js';
import { lootName, FOOD, FOOLS, hatShape } from './loot.js';
import { Nav } from './nav.js';
import { Priest, NAMES as PRIESTLY } from './priest.js';
import { Butcher, Wolf, Archer, Knight, Hound, Goose, findPerches } from './killers.js';
import { Life } from './life.js';
import { Gossip } from './gossip.js';
import { Gear, ITEMS } from './gear.js';
import { Night, nightclothes } from './night.js';
import { partOf, NEWS } from './day.js';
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
  ['shop', 'the baker', 'bread', -5.4, 55, 3], ['shop', 'the cobbler', 'boot', 5.4, 55, 3], ['shop', 'the pie-maker', 'meat', -5.4, 64.5, 3], ['shop', 'the apothecary', 'potion', 5.4, 64.5, 3],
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
  missing: ['Where is my {item}?', 'My {item}! It was HERE!', 'Who hath had my {item}?'], ask: ['Hast thou seen my {item}?', 'Where wert thou when my {item} went?'],
  saw: ['A ram had it. A black one.', 'I saw that ram sniffing about!'], hint: ['They do say {who} hath sticky fingers...'], shrug: ['Not I.', 'Hast thou tried looking?', 'I see nothing. Ever.'],
  shrugOff: ['Bah. I shall nail down the rest.', 'It is a mystery. Or the Devil.'], blameRam: ['THAT RAM! Father!', 'It was the ram! I KNEW it!'], wake: ['Wha- who goes there?', 'I was only resting mine eyes!'], dream: ['Mmf... what a strange dream...', 'Not now, mother...'],
  backfire: ['Why doth a RAM know this?'],
  accuse: ['So THOU hadst my {item}, {who}!', 'Thief! {who} is a THIEF!'],
  denied: ['I never touched it!', 'It was the ram, I swear!', 'Slander!'],
  eat: ['Oh, that is good...', 'Fasting can wait!', 'Butter! Real butter!'],
  refuse: ['Nay! I shall tell the priest!', 'Father! FATHER!', 'Tempt me not, sheep!'],
  hat: ['My hat!', 'My head is cold!', 'That was my good hat!'], shout: ['Father! The ram! Here!', 'It is that ram again!'], told: ['Father, the ram SPOKE to me!'],
  mess: ['That was thee, {who}!', 'I am ruined! {who}!'], bees: ['BEES!', 'Not the bees!'], redeemed: ['What... what was I doing?'],
  babble: ['Father! A question about sin. Several.', 'Father, is it a sin if I enjoyed it?', 'Bless me, Father, this may take a while.'], tempt: ['Come, friend. It is lovely over here.', 'Thou shouldst try it. Just once.'], confess: ['IT WAS ME! ALL OF IT!', 'I confess! I did the lot!'], riot: ['SMASH IT ALL!', 'Down with tidiness!'], obey: ['As thou wilt.', 'With pleasure.'],
  accept: ['Aye. Aye, I would.', 'Where do I sign?', 'I thought thou wouldst never ask.'],
  found: ['My {item}! Thank heaven.'], bell: ['The bell!', 'What is it now?'], bump: ['Oi!', 'Mind thyself, sheep!'],
};
const LINES = { // what they mutter when nothing is wrong
  'the gossip': 'I never repeat a thing. Unless asked.', 'the midwife': 'Four babes this week. All ugly.', 'the minstrel': 'I know two songs. This is the other one.', 'the town crier': 'Hear ye! I forget the rest!',
  'the baker': 'It is mostly flour. Mostly.', 'the cobbler': 'Left shoes, half price!', 'the pie-maker': 'Do not ask what is in it.', 'the apothecary': 'Leeches for that. Leeches for everything.', 'the tailor': 'Nobody hath two arms the same.', 'the candlemaker': 'I am paid by the wick.', 'the fishmonger': 'Fresh as Tuesday!', 'the bookseller': 'Nobody here can read.',
  'the wool merchant': 'Fine fleece, that ram...', 'the magistrate': 'Guilty. Next!', 'the widow': 'My third husband was the quiet one.', 'the heir': 'Father cannot live for ever.', 'the moneylender': 'I count, therefore I am.',
  'the ratcatcher': 'I let a few go. Good for trade.', 'the washer': 'I know what everyone did, by the stains.', 'the beggar': 'Spare a turnip?', 'the orphan': 'I am not crying. It is the smoke.', 'the ragpicker': "One man's rags are my Sunday best.", 'the swineherd': 'The pig is cleverer than the priest.',
  'the potter': 'Please. Not the pots.', 'the tanner': 'One stops smelling it after a year.', 'the dyer': 'My hands were not always blue.', 'the sergeant': 'Stand up straight, dummy!', 'the archer': 'I meant to hit the barn.', 'the recruit': 'Which end is the sharp one?',
  'the juggler': 'We do not speak of the fourth ball.', 'the fortune teller': 'I see... horns. How odd.', 'the reaper': 'Not THAT reaper.', 'the orchard keeper': 'Do not eat the apples. You know why.', 'the abbey cook': 'Gruel again. Praise be.', 'the pilgrim': 'Six hundred miles, and it is shut.', 'the bell ringer': 'WHAT?',
};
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
  }, 0, 1.2);
  const cap = make(g => hatShape(g, hat, cloth)); root.remove(cap); head.add(cap);
  const arm = s => make(g => { part(g, cyl(0.075, 0.1, 0.42, 6), cloth, 0, -0.18); part(g, blob(0.085), skin, 0, -0.44); }, s * 0.29, 1.12);
  const leg = s => make(g => { part(g, cyl(0.09, 0.08, 0.42, 6), '#6b5a48', 0, -0.2); part(g, box(0.14, 0.11, 0.26), '#3a2a1c', 0, -0.42, 0.05); }, s * 0.13, 0.47);
  const horns = make(g => { for (const s of [-1, 1]) part(g, new THREE.ConeGeometry(0.06, 0.24, 6), '#d8302a', s * 0.17, 0.5, 0.1, 0, 0, s * -0.35); });
  root.remove(horns); head.add(horns); horns.visible = false;
  root.scale.setScalar(k);
  return { hat: hat === 'none' || hat === 'tonsure' ? null : hat, cap, root, torso, head, arms: [arm(-1), arm(1)], legs: [leg(-1), leg(1)], horns };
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
    this.hat = this.m.hat; this.chatter = rand(4, 30);
    this.loss = null; this.belief = new Map(); this.m.night = nightclothes(this.m); this.role = null; this.heard = 0;
  }
  say(key, o = {}) { this.speak(fill(key, { item: lootName(this.item), ...o })); }
  speak(text) { this.words = text; this.wordsT = 3; if (flatDist(this.pos, this.people.ram.pos) < 18) sound.mumble(this.voice); }
  asleep() { return this.state === 'sleep' || this.state === 'sleepwalk'; }
  inside() { return this.state === 'sleep' || this.state === 'stir'; }
  idle() { return this.state === 'wander' && !this.loss?.noticed; }
  wake() { if (this.asleep()) this.people.night.rouse(this); }
  busy() { return this.state === 'accuse' || this.state === 'argue' || this.state === 'accused'; }

  // Every crime comes through here. Repeating one on the same person works less well each time.
  lose(crime, amount) {
    if (this.mine) return 0;
    const weak = this.folk.weak === crime, n = this.times[crime] = (this.times[crime] ?? 0) + 1;
    const hit = Math.min(this.faith - F.floor, amount * (1 + F.panic * (1 - this.people.faithful().length / this.people.all.length)) * (weak ? F.weakness : 1) * F.repeat ** (n - 1));
    if (hit <= 0.5) return 0;
    this.faith -= hit; this.calm = 0; this.pop = `-${Math.round(hit)}${weak ? '!' : ''}`; this.popT = 1.4;
    return hit;
  }
  go(state, t, goal = null) {
    const was = this.inside(), now = state === 'sleep' || state === 'stir'; if (was !== now && this.abode) { const p = now ? this.abode.sill : this.abode.door; this.pos.set(p.x, 0, p.z); this.prev.copy(this.pos); this.gowned = was || now; }
    this.kneel = false; this.state = state; this.t = t; this.goal = goal; this.way = null; this.wayT = 0; }

  // Head for a point, feeling for a way round anything solid. Returns the distance left.
  walk(to, speed, dt, ghost = false) {
    const whole = flatDist(to, this.pos);
    if (whole > 5 && ['accuse', 'snitch', 'babble', 'tempt', 'seek', 'ask', 'fetch', 'bed', 'tell', 'drunk', 'pray', 'sleepwalk', 'tryst'].includes(this.state)) { // a long way: use the map
      if ((this.wayT -= dt) <= 0 || !this.way || flatDist(this.way, this.pos) < 0.6) { this.wayT = 0.6; this.way = this.people.nav.next(this.pos, to) ?? to; }
      this.walkTo(this.way, speed, dt, ghost); return whole;
    }
    return this.walkTo(to, speed, dt, ghost);
  }
  walkTo(to, speed, dt, ghost) {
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
    const P = this.people, ram = P.ram, near = flatDist(this.pos, ram.pos);
    if (this.mine) return this.revel(dt);
    if (P.part !== 'night') this.gowned = false;
    if (this.loss && !this.asleep() && !this.loss.night) this.missing(dt); // may send them somewhere new
    const g = this.goal;
    if (this.calm > F.calmAfter) this.faith = Math.min(this.start, this.faith + F.recover * dt);
    if (near < 14 && this.state === 'wander' && (this.chatter -= dt) <= 0) { this.chatter = rand(18, 45); this.speak(LINES[this.trade]); }
    if (near < 0.95 && ram.pos.y < 1.3 && !ram.hidden && !this.asleep() && !this.inside()) { // people are never knocked about, they just hop aside
      // Anyone with somewhere to be slips round him instead of backing off.
      const a = Math.atan2(this.pos.x - ram.pos.x, this.pos.z - ram.pos.z) + (this.state === 'accuse' || this.state === 'tell' || this.state === 'snitch' || this.state === 'ask' || this.state === 'seek' || this.state === 'fetch' ? 1.4 : 0);
      if (!P.blocked(this.pos, a, 0.5)) { this.pos.x += Math.sin(a) * 6 * dt; this.pos.z += Math.cos(a) * 6 * dt; }
      if (!(this.cool.bump > 0)) { this.cool.bump = 5; this.say('bump'); }
    }
    if (P.night.step(this, dt, near)) return;
    switch (this.state) {
      case 'wander':
        if (this.loss?.noticed) return this.investigate();
        if (P.night.bedtime(this)) return;
        if (g) { if (this.walk(g, 1.5, dt) < 0.4 || this.t <= 0) this.go('wander', rand(1.5, 5)); }
        else if (near < 4) { this.faceTo(ram.pos, dt); if (this.t <= -4) this.t = 0.5; } // what is that ram doing?
        else if (this.t <= 0) this.go('wander', 9, new THREE.Vector3(this.home.x + rand(-1, 1) * this.roam * P.range(), 0, this.home.z + rand(-1, 1) * this.roam * P.range()));
        break;
      case 'sleep': if (P.part !== 'night') { this.go('wander', rand(0, 3)); } else if (near < 14 && !(this.cool.snore > 0)) { this.cool.snore = rand(6, 11); this.words = 'Zzz...'; this.wordsT = 3; } break;
      case 'chat': { // g = { who, secret, talk, line, close }
        const o = g.who; if (o.state !== 'chat' || o.goal.who !== this || this.t <= 0 || g.talk <= 0) { this.cool.chat = Math.max(this.cool.chat ?? 0, 12); return this.go('wander', 1); }
        g.close = this.walk(o.pos, 1.8, dt) < 1.7 || flatDist(o.pos, this.pos) < 1.9; if (!g.close) break;
        this.faceTo(o.pos, dt); g.talk -= dt; if ((g.line -= dt) <= 0) { g.line = 5.2; if (Math.floor(g.talk / 2.6) % 2 === (P.all.indexOf(this) > P.all.indexOf(o) ? 0 : 1)) this.speak(P.gossip.chat()); }
        break;
      }
      case 'seek': if (this.walk(g, 3.2, dt) < 1.3 || this.t <= 0) { this.yaw += Math.sin(this.t * 4) * 2.5 * dt; if (!g.looked) { g.looked = true; this.t = Math.min(this.t, 2.5); } if (this.t <= 0) this.go('wander', 0); } break;
      case 'ask': // g = a neighbour who might know something
        if (g.mine || g.busy() || g.asleep() || this.t <= 0 || !this.loss) return this.go('wander', 0);
        if (this.walk(g.pos, 3.4, dt) < 1.7) { this.say('ask'); this.question(g); this.go('talk', 2.2, g); if (!g.busy()) g.go('talk', 2.2, this); }
        break;
      case 'talk': this.faceTo(g.pos, dt); if (this.t <= 0) this.go('wander', 0.5); break;
      case 'fetch': // they've spotted it: g is where it lies
        if (g.gone || !this.loss || this.t <= 0) return this.go('wander', 0);
        if (this.walk(g.pos, 3.6, dt) < 1.1) this.found(g);
        break;
      case 'accuse': { // g = { who, crime, hit, own, words, note }: a public row
        if (g.who.mine || this.t <= 0) return this.go('wander', 1);
        if (this.walk(g.who.pos, 5, dt) < 1.7) {
          g.who.wake(); this.speak(g.words); const hit = g.who.lose(g.crime, g.hit) + this.lose(g.crime, g.own); if (!g.who.busy()) g.who.go('argue', 4, this); g.who.say('denied'); this.words = g.words;
          for (const v of P.around(this.pos, F.witnessRange, v => v !== this && v !== g.who && !v.asleep())) { v.lose('witness', F.quarrel); v.say('witness'); }
          if (g.crime === 'framing') P.soothe(S.convicted);
          P.ui.note(`${g.note} Faith -${Math.round(hit)}`); this.go('argue', 4, g.who);
        }
        break;
      }
      case 'accused': if (this.t <= 0) return this.go('wander', 1); this.faceTo(g.pos, dt); break;
      case 'argue': this.faceTo(g.pos, dt); if (this.t <= 0) this.go('wander', 1); break;
      case 'tell': // g = { to, rumour }
        if (g.to.mine || this.t <= 0) return this.go('wander', 1);
        if (this.walk(g.to.pos, 3.2, dt) < 1.6) {
          this.speak(P.gossip.line(g.rumour)); this.go('argue', 2.2, g.to);
          if (!g.to.busy()) { g.to.go('argue', 2.2, this); P.gossip.told(g.to, g.rumour); }
        }
        break;
      case 'gather': if (this.t <= 0) return this.go('wander', 1); if (this.walk(g, 4, dt) < 0.6) this.speed = 0; break;
      case 'flee': this.walk({ x: this.pos.x * 2 - g.x + 0.1, z: this.pos.z * 2 - g.z }, 5.5, dt); if (this.t <= 0) this.go('wander', 1); break;
      case 'snitch': // off to tell the priest where they saw you
        const pr = this.to ??= P.nearest(this.pos); if (this.t <= 0 || pr.hunting()) { this.to = null; return this.go('wander', 1); }
        if (this.walk(pr.pos, 4.4, dt) < 2.6) { this.to = null; this.say('told'); P.suspect(6); pr.alarm(g); this.go('wander', 3); }
        break;
      case 'eat': this.faceTo(g, dt); if (this.t <= 0) this.go('wander', 1); break;
    }
  }

  // --- Whodunnit: something of theirs has gone ---
  missing(dt) {
    const L = this.loss, P = this.people; L.t -= dt;
    if (!L.noticed) { if (L.t <= 0 && !this.busy()) { L.noticed = true; L.t = L.ram >= T.caught ? 6 : T.search; L.age = 0; for (const [who, n] of this.belief) this.blame(who, n, 'rumour'); this.say('missing'); this.lose('theft', F.theft * L.k); const at = P.stands.get(this)?.pos ?? this.home; this.go('seek', 12, { x: at.x, z: at.z }); } return; }
    L.age += dt; if (P.held?.owner === this && flatDist(P.ram.pos, this.pos) < 14 && !P.fooled(this) && P.canSee(this)) { if (L.ram < T.caught) { L.ram = T.caught; L.t = Math.min(L.t, 1.5); this.say('robbed'); } }
    if (L.t <= 0 && !this.busy() && this.state !== 'fetch') this.verdict();
  }
  investigate() {
    const P = this.people, L = this.loss, it = P.lying(this); if (it && L.age > T.lookFor && flatDist(it.pos, this.home) < F.ownerRange && !L.gaveUp) { L.gaveUp = true; return this.go('fetch', 25, it); }
    const next = P.around(this.pos, 35, o => o !== this && !L.asked.has(o) && !o.busy() && !o.asleep())[0];
    if (next) { L.asked.add(next); this.go('ask', 14, next); } else this.go('seek', 6, { x: this.home.x + rand(-6, 6), z: this.home.z + rand(-6, 6) });
  }
  blame(who, n, why) { const b = this.loss.blame.get(who) ?? { n: 0 }; b.n += n; b[why] = true; this.loss.blame.set(who, b); }
  question(o) {
    if (o.cool.saw > 0) { o.say('saw'); this.loss.ram += T.sawRam; return; }
    const b = [...o.belief].find(([w]) => w !== this); if (b) { o.say('hint', { who: b[0].name }); if (b[0] !== o) this.blame(b[0], 35, 'rumour'); } else o.say('shrug');
  }
  suspect() { // who it looks like right now: a villager, 'ram' or nobody
    const L = this.loss; let who = null, n = 0, b = {}; for (const [w, x] of L.blame) if (!w.mine && x.n > n) { who = w; n = x.n; b = x; }
    return L.ram >= n && L.ram > 0 ? { who: 'ram', n: L.ram } : { who, n, b };
  }
  found(t) {
    const P = this.people, near = v => Math.min(flatDist(v.pos, t.pos), P.stands.get(v) && !P.stands.get(v).gone ? flatDist(P.stands.get(v).pos, t.pos) : 99), mark = P.faithful().filter(v => v !== this && near(v) < F.frameRange + 1).sort((a, b) => near(a) - near(b))[0];
    P.field.remove(t); this.loss.back = t.kind; if (mark) this.blame(mark, T.thing, 'thing');
    if (mark || this.suspect().n >= T.enough) return this.verdict();
    this.say('found'); P.keep(this, t.kind); this.loss = null; this.go('wander', 2); P.ui.note(`${this.name} finds their ${lootName(t.kind)} lying about. Nobody is blamed.`);
  }
  verdict() {
    const P = this.people, L = this.loss, { who, n, b } = this.suspect(), what = lootName(L.kind); this.loss = null; if (L.back) P.keep(this, L.back);
    if (n < T.enough) { const hit = this.lose('mystery', T.mystery); this.say('shrugOff'); this.go('wander', 2); return P.ui.note(`${this.name} never learns who took their ${what}. Faith -${Math.round(hit)}`); }
    if (who === 'ram') { this.say('blameRam'); this.go('snitch', 40, { x: P.ram.pos.x, z: P.ram.pos.z }); return P.ui.note(`${this.name} blames THEE for their ${what}, and runs to the priest!`); }
    const proof = b.thing && b.rumour, k = proof ? T.proof : 1;
    this.go('accuse', 40, { who, crime: 'framing', hit: F.framed * k, own: F.accuser * k, words: fill('accuse', { item: what, who: who.name }), note: `${proof ? 'Proof AND rumour! ' : ''}${this.name} blames ${who.name} for the ${what}.` });
  }

  revel(dt) { // yours now: they dance about their own patch until sent on an errand
    this.loss = null; const P = this.people, g = this.goal, done = () => this.go('revel', rand(2, 5));
    switch (this.state) {
      case 'babble':
        if (this.t <= 0) return done();
        if (g.near) { if (g.who.state === 'babble') return this.faceTo(g.who.pos, dt); return this.t < O.babble && done(); }
        if (this.walk(g.who.pos, 6.5, dt) < 1.8) { this.say('babble'); g.near = true; this.t = O.babble + 1; g.who.babble(this); }
        break;
      case 'tempt':
        if (g.mine || this.t <= 0) return done();
        if (this.walk(g.pos, 4.5, dt) < 1.6) { this.say('tempt'); const hit = g.lose('tempted', O.tempt); if (!g.busy() && !g.inside()) g.go('argue', 2.5, this); P.ui.note(`${this.name} works on ${g.name}. Faith -${Math.round(hit)}`); done(); }
        break;
      case 'riot': {
        if (this.t <= 0) return done();
        if (!g || g.gone) { this.goal = P.breakable(this.pos, 14); if (!this.goal) done(); return; }
        if (this.walk(g.pos, 4.5, dt) < 1.9) { g.riot = true; P.field.smash(g, new THREE.Vector3(Math.sin(this.yaw) * 6, 0, Math.cos(this.yaw) * 6)); }
        break;
      }
      default:
        if (g) { if (this.walk(g, 1.6, dt) < 0.4 || this.t <= 0) this.go('revel', rand(3, 8)); }
        else if (this.t <= 0) this.go('revel', 8, new THREE.Vector3(this.home.x + rand(-1, 1) * this.roam, 0, this.home.z + rand(-1, 1) * this.roam));
        else this.yaw += dt * 1.5;
    }
  }

  draw(dt, alpha, time) {
    const { root, torso, head, arms, legs } = this.m;
    root.visible = !this.inside(); const N = this.m.night; if (N.gown.visible !== !!this.gowned) { N.gown.visible = N.cap.visible = N.candle.visible = !!this.gowned; this.m.cap.visible = !this.gowned; }
    const far = root.position.distanceToSquared(this.people.ram.pos) > 110 * 110;
    root.position.lerpVectors(this.prev, this.pos, alpha); root.rotation.y = this.prevYaw + (this.yaw - this.prevYaw) * alpha;
    if (far) return;
    const walking = this.speed > 0.1, dance = this.mine && this.state === 'revel' && !this.goal, run = Math.min(1, this.speed / 5);
    this.phase += dt * (walking ? 4 + this.speed * 2.2 : dance ? 9 : 2);
    const s = Math.sin(this.phase), walker = this.state === 'sleepwalk', angry = this.state === 'argue' || this.state === 'flee' || this.state === 'snitch' || this.state === 'accuse';
    root.rotation.x = 0; root.position.y = this.kneel ? -0.28 : walking ? Math.abs(s) * 0.06 : dance ? Math.abs(s) * 0.22 : 0;
    legs.forEach((l, i) => { l.rotation.x = (walking ? s * (0.45 + run * 0.5) : dance ? Math.max(0, s * (i ? 1 : -1)) * -0.9 : 0) * (i ? 1 : -1); });
    arms.forEach((a, i) => {
      const k = i ? -1 : 1; a.rotation.z = -k * (dance ? 2.5 + s * 0.3 : 0.12);
      a.rotation.x = dance ? 0 : walker ? -1.5 + s * 0.05 : this.kneel ? -2 : this.gowned && i && !angry ? -1.1 : angry ? -2 + Math.sin(time * 14 + i * 2) * 0.5 : walking ? s * 0.6 * k : (this.state === 'chat' || this.state === 'talk') && i ? -0.9 + Math.sin(time * 6 + this.phase) * 0.35 : Math.sin(this.phase * 0.5) * 0.06;
    });
    torso.rotation.z = dance ? s * 0.14 : this.state === 'drunk' ? Math.sin(time * 1.7) * 0.22 : 0; head.rotation.z = dance ? -s * 0.25 : 0; head.rotation.x = walking ? run * 0.12 : this.state === 'eat' ? 0.3 + s * 0.15 : 0;
  }
}

export class People {
  constructor(scene, field, ram, ui) {
    Object.assign(this, { scene, field, ram, ui, all: [], held: null });
    this.ray = new RAPIER.Ray({ x: 0, y: 0.75, z: 0 }, { x: 0, y: 0, z: 1 }); this.body = new RAPIER.Ball(0.45);
    field.onSmash = (p, t) => this.wreckage(p, t); field.onRing = p => this.gather(p);
    this.nav = new Nav(field, ram); this.life = new Life(scene, field, this.nav, ram);
    const line = new THREE.BufferGeometry(); line.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    this.rope = new THREE.Line(line, new THREE.LineBasicMaterial({ color: '#5b3a22' })); this.rope.frustumCulled = false; scene.add(this.rope);
    this.gear = new Gear(this); this.night = new Night(this); field.onKnock = p => this.night.knock(p); this.spots = this.findSpots(); this.perches = findPerches(field, RAPIER.Ray); this.gates = [[0, 108], [-108, 0], [108, 0], [0, -108]].map(([x, z]) => ({ x, z })); this.reset();
  }
  reset() {
    for (const f of this.foes ?? []) f.gone(); const holy = [...PRIESTLY].sort(() => Math.random() - 0.5);
    this.priests = ['father', 'friar', 'bishop'].map((rank, i) => new Priest(this, rank, holy[i])); this.foes = [...this.priests, new Goose(this)]; this.floor = 0; this.hue = 0; this.killer = null; this.tide = false; this.hush = 0; this.lastCrime = ''; this.suspicion = 0; this.lost = false; this.thrown = []; this.wreckT = 0;
    for (const v of this.all) this.scene.remove(v.m.root);
    this.dropMesh(); this.held = null; this.clock = 0; this.won = false; this.ui.quiet();
    const names = [...NAMES].sort(() => Math.random() - 0.5);
    this.all = WHO.map((w, i) => new Villager(this, w, names[i])); this.night.house(); this.gossip = new Gossip(this); this.part = 'dawn';
    for (const st of this.stands?.values() ?? []) if (!st.gone) { this.field.remove(st); this.field.total--; }
    for (const t of [...this.field.things.values()]) if (t.owner || t.on) this.field.remove(t);
    this.stands = new Map(); this.all.forEach((v, i) => { const p = this.spots[i]; this.stands.set(v, this.field.spawn('stand', p.x, p.z, { ry: p.ry })); this.keep(v, v.item); if (v.hat) this.keep(v, `hat_${v.hat}`); }); this.gear.reset();
  }
  // --- Belongings: everyone keeps theirs on a little table by their door ---
  findSpots() {
    const spots = []; for (const [, , , x, z] of WHO) {
      let best = null, score = -Infinity;
      for (let i = 0; i < 90; i++) {
        const a = i * 2.4, d = 1.5 + i * 0.075, p = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d }; if (!this.nav.free(p.x, p.z) || !this.clear(p) || spots.some(o => flatDist(o, p) < 2.5)) continue;
        let bx = 0, bz = 0, walls = 0; for (let k = 0; k < 8; k++) { const b = k * Math.PI / 4; if (!this.nav.free(p.x + Math.cos(b) * 1.5, p.z + Math.sin(b) * 1.5)) { walls++; bx += Math.cos(b); bz += Math.sin(b); } }
        const n = (walls > 0 && walls < 5 ? 5 : 0) - d; if (n > score) { score = n; best = { ...p, ry: walls ? Math.atan2(-bx, -bz) : 0 }; } // backed against a wall if there is one
      }
      spots.push(best ?? { x: x + 1.5, z, ry: 0 });
    } return spots;
  }
  keep(v, kind) { // put it (back) in its place
    const st = this.stands.get(v); if (!st || st.gone || v.mine) return; const hat = kind.startsWith('hat_'), f = new THREE.Vector3(0, 0, hat ? -0.3 : 0.05).applyQuaternion(st.rot);
    const t = this.field.spawn(kind, st.pos.x + f.x, st.pos.z + f.z, { y: hat ? 1.2 : 0.64 }); t.owner = v; t.on = st; t.body.setBodyType(RAPIER.RigidBodyType.Fixed, false);
  }
  loosen(t) { t.on = null; t.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); }
  rob(t) { // it's gone. How long until they notice, and what will they conclude?
    const v = t.owner; t.on = null; if (v.mine) return; const d = flatDist(v.pos, this.ram.pos), caught = d < 14 && !v.asleep() && !this.fooled(v) && this.canSee(v), k = this.crime(v, 'theft'); if (v.loss) return;
    v.loss = { kind: t.kind, k, t: caught ? 1.5 : T.unnoticed + (d > 14 ? T.away : 0), noticed: false, night: v.inside(), ram: caught ? T.caught : 0, blame: new Map(), asked: new Set(), age: 0 };
    this.ui.note(caught ? `${v.name} SAW thee take their ${lootName(t.kind)}!` : `Taken: ${v.name}'s ${lootName(t.kind)}. ${k > 1 ? 'Nobody saw.' : 'Somebody saw!'} ${v.inside() ? 'They will not notice until dawn.' : 'Leave it by someone before they notice.'}`);
  }
  range() { return this.part === 'dawn' ? 0.45 : this.part === 'day' ? 1.2 : 1; }

  // --- Finding things out ---
  blocked(p, a, d) {
    this.ray.origin.x = p.x; this.ray.origin.z = p.z; this.ray.dir.x = Math.sin(a); this.ray.dir.z = Math.cos(a);
    return !!this.field.world.castRay(this.ray, d + 0.3, true, undefined, SOLID, undefined, this.ram.body);
  }
  clear(p) { let hit = false; this.field.world.intersectionsWithShape({ x: p.x, y: 0.9, z: p.z }, { x: 0, y: 0, z: 0, w: 1 }, this.body, () => { hit = true; return false; }); return !hit; }
  around(p, r, ok = () => true) { return this.all.filter(v => !v.mine && ok(v) && flatDist(v.pos, p) < r).sort((a, b) => flatDist(a.pos, p) - flatDist(b.pos, p)); }
  lying(owner) { for (const t of this.field.things.values()) if (t.owner === owner && !t.on) return t; }
  faith() { return this.all.reduce((s, v) => s + v.faith, 0) / this.all.length; }
  faithful() { return this.all.filter(v => !v.mine); }
  chance(v) { const soft = v.state === 'drunk' ? 20 : v.kneel ? 12 : 0; return THREE.MathUtils.clamp((F.temptable + soft - v.faith) / (F.temptable - F.certain), 0, 1); } // ale helps, and so doth being mistaken for an angel

  // --- Being watched ---
  innocent() { // just a sheep, doing sheep things
    const r = this.ram; if (this.hue > 0) return false; return (!!r.hidden && !r.hidden.seen) || (!this.held && !r.tow && (this.gear.fleece > 0 ? r.speed < 7 : r.speed < 4 && this.life.flock(r.pos)));
  }
  meek() { const r = this.ram; return r.grazing && !this.held && !r.tow; } // grazing alone: a black ram with no flock is still a bit odd
  fooled(v) { return !!this.ram.hat && FOOLS[this.ram.hat.slice(4)].includes(v.kind); }
  canSee(v) {
    if (v.asleep() || v.inside() || v.state === 'drunk' || v.state === 'tryst' || v.kneel) return false; // eyes shut, or only for each other
    const p = this.ram.pos, a = Math.atan2(p.x - v.pos.x, p.z - v.pos.z); if (Math.abs(Math.atan2(Math.sin(a - v.yaw), Math.cos(a - v.yaw))) > 1.7) return false;
    this.ray.origin.x = v.pos.x; this.ray.origin.z = v.pos.z; this.ray.dir.x = Math.sin(a); this.ray.dir.z = Math.cos(a);
    return !this.field.world.castRay(this.ray, flatDist(p, v.pos), true, undefined, undefined, undefined, this.ram.body, c => !this.field.things.has(c.parent()?.handle));
  }
  // --- Enemies ---
  nearest(p) { return this.priests.reduce((a, b) => flatDist(b.pos, p) < flatDist(a.pos, p) ? b : a); }
  get priest() { const p = this.ram.pos; return [...this.priests].sort((a, b) => b.hunting() - a.hunting() || flatDist(a.pos, p) - flatDist(b.pos, p))[0]; } // the one to worry about
  hunted() { return this.foes.some(f => f.hunting()); }
  raise(p, range) { for (const f of this.priests) if (flatDist(f.pos, p) < range) f.alarm(p); }
  caught(by) { if (this.lost || this.lesson) return; this.lost = true; this.killer = by; sound.exorcise(); }
  dismiss(f) { f.gone(); this.foes = this.foes.filter(o => o !== f); }
  lit(p) { return this.part !== 'night' || this.field.lanterns.some(l => flatDist(l, p) < KILLERS.wolf.light) || this.priests.some(f => flatDist(f.pos, p) < 8); }
  arrive(Kind, text) { // through whichever gate is furthest from you
    const g = [...this.gates].sort((a, b) => flatDist(b, this.ram.pos) - flatDist(a, this.ram.pos))[0], f = new Kind(this, g.x, g.z); this.foes.push(f); this.ui.note(text); sound.bell(); return f;
  }
  // Suspicion only ever ratchets: every notch crossed is there for good, and brings somebody with it.
  suspect(n) {
    if (this.hue > 0 || this.lesson) return; this.suspicion = Math.min(100, this.suspicion + n);
    for (const notch of S.notches) if (this.suspicion >= notch && this.floor < notch) {
      this.floor = notch;
      if (notch === 25 && this.part === 'night') this.ui.note('Suspicion hath a notch! Gristle the Butcher will be here at dawn.'); else if (notch === 25) this.arrive(Butcher, 'Suspicion hath a notch! Gristle the Butcher is in town. He likes his sheep QUIET.');
      if (notch === 50) { this.arrive(Archer, 'Another notch! Quill the Archer is on the rooftops, and Biscuit the Hound hath thy scent.'); this.arrive(Hound, 'Another notch! Quill the Archer is on the rooftops, and Biscuit the Hound hath thy scent.'); }
      if (notch === 75) this.arrive(Knight, 'The last notch! Sir Reginald rides in. Sidestep his charge!');
    }
    if (this.suspicion >= 100) { this.hue = S.hue; this.hueT = 0; if (this.ram.hidden) this.ram.hidden.seen = true; this.ui.note('HUE AND CRY! The whole town is after thee! Survive!'); }
  }
  soothe(n) { if (this.hue <= 0) this.suspicion = Math.max(this.floor, this.suspicion - n); }
  // Call for every crime. Returns how much harder it hits: more if nobody else saw.
  crime(victim, what = 'mischief') {
    const k = what === this.lastCrime ? S.again : 1; this.lastCrime = what;
    const seers = this.around(this.ram.pos, F.witnessRange * (this.part === 'night' ? 0.6 : 1), v => v !== victim && !this.fooled(v) && this.canSee(v)), saw = seers.length; for (const v of seers) v.cool.saw = 60;
    for (const f of this.priests) if (f.sees()) f.spot();
    this.suspect(Math.min(3, saw) * M.seen * k); return saw ? 1 : M.unseen;
  }
  redeem(v, by = this.nearest(v.pos)) { v.mine = false; v.faith = Math.min(v.start, 32); v.times = {}; v.calm = 0; v.m.horns.visible = false; v.loss = null; v.say('redeemed'); v.go('wander', 2); if (![...this.field.things.values()].some(t => t.owner === v)) this.keep(v, v.item); this.ui.note(`${by.name} hath won back ${v.name}!`); }

  // --- What you can do right now, for the prompts and the keys ---
  options() {
    if (this.ram.hidden) return { hide: { label: 'climb out' } };
    const p = this.ram.pos, near = this.ram.pos.y > 1.6 ? [] : this.around(p, F.reach), o = {};
    if (this.held) {
      const mark = this.held.owner && !this.held.owner.mine && this.doorOf(p, this.held.owner);
      o.steal = { label: mark ? `leave it at ${mark.name}'s feet` : `drop the ${lootName(this.held.kind)}` };
      o.use = { label: this.held.kind.startsWith('hat_') ? 'wear it' : `eat the ${lootName(this.held.kind)}` }; o.kick = { label: `fling the ${lootName(this.held.kind)}` };
    } else if (this.ram.tow) { o.steal = { label: 'let go' };
    } else {
      const swap = this.gear.held && this.gear.here(), t = this.loose(); if (swap) o.steal = { swap, label: `swap for the ${ITEMS[swap.kind].name}` }; else if (t) o.steal = { t, label: `take ${t.owner && !t.owner.mine ? `${t.owner.name}'s` : t.priest ? `${t.priest.name}'s` : 'the'} ${t.priest ? 'HAT' : lootName(t.kind)}` };
      else { const w = this.nearThing(2.6, t => t.k.mass > 14); if (w) o.steal = { tow: w, label: `drag the ${lootName(w.kind)}` }; }
      const k = this.nearThing(2, t => t.k.mass <= 20 && !t.priest); if (k) o.kick = { t: k, label: `kick the ${lootName(k.kind)}` };
      const h = this.nearThing(2.7, t => t.kind === 'stack' || t.kind === 'cart'); o.hide = h ? { h, label: `hide in the ${h.kind === 'cart' ? 'cart' : 'hay'}` } : { label: 'play innocent' };
    }
    if (this.gear.held) o.gear = { label: ITEMS[this.gear.held].use };
    const g = near.find(v => !(v.cool.gossip > 0) && !v.busy() && !v.asleep() && !v.inside() && v.state !== 'tell'), z = near.find(v => v.asleep() && !v.dreamt); if (z) o.gossip = { v: z, dream: true, label: `whisper ${z.name} a dream` }; else if (g) o.gossip = { v: g, label: `whisper to ${g.name}` };
    const b = near.filter(v => !(v.cool.offer > 0) && v.state !== 'stir').sort((x, y) => x.faith - y.faith)[0]; if (b) o.offer = { v: b, chance: this.chance(b), label: `${b.asleep() ? 'tempt the dreams of' : 'tempt'} ${b.name}` };
    return o;
  }
  doorOf(p, owner) { const d = v => Math.min(flatDist(v.pos, p), this.stands.get(v)?.gone === undefined ? flatDist(this.stands.get(v).pos, p) : 99); return this.faithful().filter(v => v !== owner && d(v) < F.frameRange).sort((a, b) => d(a) - d(b))[0]; }
  nearThing(r, ok) { let best = null; for (const t of this.field.things.values()) if (ok(t) && Math.abs(t.pos.y - this.ram.pos.y) < 1.3) { const d = flatDist(t.pos, this.ram.pos); if (d < r) { r = d; best = t; } } return best; }
  loose() {
    const f = this.ram.forward(), p = { x: this.ram.pos.x + f.x * 0.9, z: this.ram.pos.z + f.z * 0.9 }; let best = null, d = 1.3;
    for (const t of this.field.things.values()) if (t.k.mass <= 14 && Math.abs(t.pos.y - this.ram.pos.y) < 1.2) { const e = flatDist(t.pos, p); if (e < d) { d = e; best = t; } }
    return best;
  }

  // --- The crimes ---
  steal() {
    if (this.held) return this.drop();
    if (this.ram.tow) { this.ram.tow = null; return; }
    const o = this.options().steal; if (!o) return; if (o.swap) return this.gear.grab(o.swap);
    if (o.tow) { this.ram.tow = o.tow; return sound.bite(); }
    const { t } = o; if (t.priest) { this.field.remove(t); this.hold('hat_priest'); this.crime(null, 'hat'); for (const v of this.around(t.priest.pos, 14)) v.lose('hat', 12); this.ui.note(`Thou hast ${t.priest.name}'s hat, and he hath not noticed. Yet.`); return sound.bite(); }
    const owned = t.on; if (owned) this.rob(t); if (t.k.pieces) this.field.total--;
    this.field.remove(t); this.hold(t.kind, t.owner);
    if (!t.k.loot) { this.crime(null, 'pilfer'); for (const v of this.around(this.ram.pos, F.witnessRange, v => this.canSee(v)).slice(0, 3)) { v.lose('pilfer', F.pilfer); v.say('witness'); } }
    sound.bite();
  }
  hold(kind, owner) { this.held = { kind, owner }; this.dropMesh(); const m = this.mouth = kindModel(kind), big = this.field.kind(kind).loot ? 1 : 0.75; m.scale.setScalar(big); m.position.set(0, -0.2, 0.55); this.ram.m.head.add(m); }
  dropMesh() { this.mouth?.removeFromParent(); this.mouth = null; }
  drop() {
    if (!this.held) return;
    const { kind, owner } = this.held, f = this.ram.forward(), p = this.ram.pos; this.held = null; this.dropMesh();
    const t = this.field.spawn(kind, p.x + f.x * 1.1, p.z + f.z * 1.1, { y: Math.max(0, p.y - 0.4) }); t.owner = owner; if (p.y > 2.2) this.fling(t); // dropped from a rooftop
    this.settle(t);
  }
  settle(t) { // something has landed by someone: supper, or evidence
    const { kind, owner } = t;
    if (FOOD.has(kind) && this.foes.some(f => f.feed?.(t) || f.feast?.(t))) { if (t.k.pieces) this.field.total--; return; } // hounds and bishops first
    if (FOOD.has(kind)) { // the hungry can't resist
      const v = this.around(t.pos, 5, v => v.folk.weak === 'food' && !v.busy() && !v.asleep() && !v.inside())[0];
      if (v) { this.field.remove(t); if (t.k.pieces) this.field.total--; const hit = v.lose('food', F.food); v.say('eat'); v.go('eat', 3, t.pos.clone()); this.ui.note(`${v.name} breaks their fast. Faith -${Math.round(hit)}`); return; }
    }
    if (!owner || owner.mine) return; const mark = this.doorOf(t.pos, owner);
    if (mark) this.ui.note(flatDist(t.pos, owner.home) > F.ownerRange ? `${owner.name} will never look this far away.` : `${owner.name}'s ${lootName(kind)}, found by ${mark.name}? How dreadful.${owner.belief.has(mark) ? ' And after all those rumours...' : ''}`);
  }
  whisper() { if (this.gossip.menu) { this.gossip.menu = null; return; } const o = this.options().gossip; if (o?.dream) this.night.menu(o.v); else if (o) this.gossip.open(o.v); }
  offer() {
    this.ram.bleat(); const o = this.options().offer; if (!o) return;
    const { v, chance } = o, dreaming = v.asleep(); v.cool.offer = dreaming ? 12 : 3;
    this.ui.whisper(pick(OFFERS));
    if (chance > 0 && Math.random() < chance) {
      v.faith = 0; v.mine = true; v.m.horns.visible = true; v.say('accept'); v.go('revel', 4); v.cool.order = 4; sound.corrupt();
      this.ui.note(`${v.title} is thine.`); if (this.held?.owner === v) this.held.owner = null;
    } else if (dreaming) { v.say('dream'); this.ui.note(`${v.name} takes thee for a dream, and rolls over.`); } else if (v.state === 'drunk') { v.speak('Who said that? Was it thee, moon?'); this.ui.note(`${v.name} will not remember this.`); } else if (v.kneel) { v.speak('An angel! With a cold!'); this.ui.note(`${v.name} takes thee for a voice from Heaven. A hoarse one.`); } else { v.say('refuse'); v.faith = Math.min(v.start, v.faith + F.refusal); v.go('snitch', 40, { x: this.ram.pos.x, z: this.ram.pos.z }); this.ui.note(`${v.name} runs to tell the priest!`); }
  }
  // --- What the ram can do with things ---
  use() {
    if (!this.held) return; const { kind, owner } = this.held, r = this.ram; this.held = null; this.dropMesh();
    if (kind.startsWith('hat_')) {
      const who = { poor: 'the poor', rich: 'the rich', shop: 'shopkeepers', craft: 'craftsmen', soldier: 'soldiers', farmer: 'farmers', pious: 'the pious', town: 'townsfolk' };
      r.wear(kind, kindModel(kind)); this.ui.note(kind === 'hat_priest' ? 'Bless thee, Father. Nearly everyone is fooled.' : `Very fetching. It fools ${FOOLS[kind.slice(4)].map(k => who[k]).join(' and ')}.`); return;
    }
    sound.gulp(); r.breath = M.breath; r.winded = false; if (owner?.loss) { this.soothe(S.evidence); this.ui.note('The evidence was delicious. Suspicion falls a little.'); }
    if (kind === 'potion') { r.jumpy = M.jumpTime; this.ui.note('Thy legs tingle. Jump!'); }
    if (kind === 'candle') { r.fire = M.fireTime; this.ui.note('Thy belly burns. Headbutt to breathe fire!'); }
    if (kind === 'cabbage') { r.gas = M.gasTime; sound.gas(); this.ui.note('Oh dear. Cabbage. GO!'); }
  }
  breathe() { // on a headbutt, if there's a candle in him
    const r = this.ram; if (r.fire <= 0 || r.cool > 0) return; const f = r.forward(); sound.fire(); this.crime();
    this.field.scatter({ x: r.pos.x + f.x * 1.5, y: 1, z: r.pos.z + f.z * 1.5 }, r.rot, 0.4, 0.3, { pieces: 22, round: true, colors: ['#ff7a2a', '#ffc14a', '#ff4326'] }, f.clone().multiplyScalar(20), true);
    for (const t of [...this.field.things.values()]) { const dx = t.pos.x - r.pos.x, dz = t.pos.z - r.pos.z, d = Math.hypot(dx, dz); if (t.k.pieces && d < 6 && (dx * f.x + dz * f.z) / (d || 1) > 0.75) this.field.smash(t, f.clone().multiplyScalar(9)); }
  }
  kick(look) { // sends things where the camera is looking
    const o = this.options().kick, r = this.ram; if (!o || r.flop) return; const a = look + Math.PI, f = { x: Math.sin(a), z: Math.cos(a) }; let t = o.t;
    if (t?.on) { this.rob(t); this.loosen(t); }
    if (t) { r.yaw = look; r.kickT = 0.32; t.body.setTranslation({ x: r.pos.x + f.x * 1.3, y: Math.max(t.pos.y, r.pos.y + 0.2), z: r.pos.z + f.z * 1.3 }, true); }
    else { const { kind, owner } = this.held; this.held = null; this.dropMesh(); t = this.field.spawn(kind, r.pos.x + f.x * 1.3, r.pos.z + f.z * 1.3, { y: r.pos.y }); t.owner = owner; r.nod = 0.3; r.yaw = a; }
    const from = t.body.translation(); let mark = null, best = 0.35;
    for (const v of [...this.faithful(), ...this.foes.filter(f => f.pos.y < 2)]) {
      const dx = v.pos.x - from.x, dz = v.pos.z - from.z, d = Math.hypot(dx, dz), b = Math.atan2(dx, dz) - a, off = Math.abs(Math.atan2(Math.sin(b), Math.cos(b)));
      if (d < 24 && d > 0.8 && off < best) { best = off; mark = v; }
    }
    const to = mark ? mark.pos : { x: from.x + f.x * 13, z: from.z + f.z * 13 }, T = Math.max(0.35, flatDist(to, from) / 16);
    const vel = { x: (to.x - from.x) / T, y: (1.1 - from.y) / T + 10 * T, z: (to.z - from.z) / T }; t.body.setLinvel(vel, true); t.vel.copy(vel); t.body.setAngvel({ x: rand(-6, 6), y: 3, z: rand(-6, 6) }, true); this.fling(t); sound.kick();
  }
  fling(t) { t.flying = 3; this.thrown.push(t); }
  land(t) { // a direct hit
    t.vel.multiplyScalar(0.3); if (t.k.pieces) this.field.smash(t, new THREE.Vector3(t.vel.x, 0, t.vel.z)); else { t.body.setLinvel({ x: 0, y: 0, z: 0 }, true); t.flying = 0; for (const f of this.foes) if (flatDist(t.pos, f.pos) < 1.2 && !FOOD.has(t.kind)) f.hit(t.kind); this.settle(t); }
  }
  splat(p, t) { // a flung thing has burst over somebody
    for (const pr of this.foes) if (flatDist(p, pr.pos) < 2.4 && pr.pos.y < 2) { pr.hit(t.kind); this.ui.note(`${pr.name} is ${{ hive: 'busy with bees', sack: 'blinded with flour', barrel: 'soaked in ale' }[t.kind] ?? 'splattered'}!`); }
    const hit = this.around(p, 2.4, v => !v.inside()); if (!hit.length) return; const k = this.crime(hit[0], 'mess');
    for (const v of hit) {
      v.lose('mess', M.mess * k); if (t.kind === 'hive') { v.say('bees'); v.go('flee', 5, { x: p.x, z: p.z }); continue; }
      const n = this.around(v.pos, 9, o => !hit.includes(o) && !o.busy())[0]; // somebody must be to blame
      if (n) { v.say('mess', { who: n.name }); n.say('denied'); n.lose('framing', M.mess); v.go('argue', 3, n); n.go('argue', 3, v); } else v.say('witness');
    }
  }
  hide() { // into the hay, or out of it. Returns true if that's what happened.
    const r = this.ram; if (r.hidden) { this.climbOut(); return true; }
    const h = this.options().hide?.h; if (!h || r.flop) return false; const seen = this.hue > 0 || this.priests.some(f => f.hunting() && f.sees());
    r.hide(h, kindModel('stack'), seen); sound.rustle(); if (seen) this.ui.note('He saw thee climb in! GET OUT!'); return true;
  }
  climbOut(a = this.ram.yaw) {
    const p = this.ram.pos; for (let i = 0; i < 12; i++) { const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.55; if (this.nav.free(p.x + Math.sin(b) * 2, p.z + Math.cos(b) * 2)) { a = b; break; } }
    this.ram.burst(a); sound.rustle(); this.field.scatter({ x: p.x, y: 1, z: p.z }, this.ram.rot, 0.8, 0.4, { pieces: 16, colors: ['#e0ba55', '#eccb6a'] }, new THREE.Vector3(Math.sin(a) * 5, 0, Math.cos(a) * 5));
    for (const v of this.around(p, 5)) v.lose('fright', 9);
  }
  wreckage(p, t) {
    if (t?.kind === 'stand') for (const o of this.field.things.values()) if (o.on === t) this.loosen(o);
    for (const v of this.around(p, 7, v => v.asleep())) v.wake();
    if (t?.riot) { for (const v of this.around(p, F.witnessRange)) { v.lose('wreckage', F.wreckage); if (Math.random() < 0.4) v.say('witness'); } const near = this.nearest(p); if (flatDist(p, near.pos) < 80 && near.state !== 'rush') near.alarm(p); return; }
    if (t?.flying > 0) this.splat(p, t); if (flatDist(p, this.ram.pos) > 12) return;
    if (this.wreckT <= this.clock) { this.wreckT = this.clock + 1.5; this.crime(); }
    for (const v of this.around(p, F.witnessRange)) if (!(v.cool.wreck > 0)) { v.cool.wreck = 1.5; v.lose('wreckage', F.wreckage); if (Math.random() < 0.5) v.say('witness'); }
  }
  gather(p) { for (const v of this.around(p, F.bellRange, v => !v.busy())) { const a = rand(0, 7); v.cool.awake = 30; v.go('gather', 20, new THREE.Vector3(p.x + Math.cos(a) * rand(3, 6), 0, p.z + Math.sin(a) * rand(3, 6))); if (Math.random() < 0.4) v.say('bell'); } }
  breakable(p, r) { let best = null; for (const t of this.field.things.values()) if (t.k.pieces && t.pos.y < 1.6) { const d = flatDist(t.pos, p); if (d < r) { r = d; best = t; } } return best; }

  // --- Orders for the souls you own ---
  ready() { return this.all.filter(v => v.mine && v.state === 'revel' && !(v.cool.order > 0)); }
  order(what) {
    const free = this.ready(), pr = this.priest, ram = this.ram.pos; if (!free.length) return this.ui.note(this.all.some(v => v.mine) ? 'Thy souls are all busy or resting.' : 'Thou hast no souls to command yet.');
    const by = f => free.reduce((a, b) => f(b) < f(a) ? b : a); let v, text;
    if (what === 'babble') { v = by(v => flatDist(v.pos, pr.pos)); v.go('babble', 25, { who: pr }); text = `${v.name} goes to keep ${pr.name} talking.`; }
    if (what === 'tempt') {
      let best = Infinity, mark; for (const a of free) for (const b of this.faithful()) { const d = flatDist(a.pos, b.pos); if (d < best && !(b.cool.tempted > 0)) { best = d; v = a; mark = b; } }
      if (!mark) return; mark.cool.tempted = 15; v.go('tempt', 30, mark); text = `${v.name} goes to work on ${mark.name}.`;
    }
    if (what === 'confess') { v = by(v => -flatDist(v.pos, ram)); this.soothe(O.confess); this.nearest(v.pos).alarm(v.pos); this.redeem(v); v.say('confess'); v.cool.order = 0; this.ui.note(`${v.name} takes the blame, and is lost to thee. Suspicion falls.`); return sound.whisper(); }
    if (what === 'riot') {
      const can = free.filter(v => this.breakable(v.pos, 14)); if (!can.length) return this.ui.note('Nobody has anything left to smash.');
      const far = can.filter(v => flatDist(v.pos, ram) > 20); v = (far.length ? far : can).reduce((a, b) => flatDist(b.pos, ram) < flatDist(a.pos, ram) ? b : a); v.go('riot', O.riot); text = `${v.name} starts a riot.`;
    }
    v.cool.order = O.rest; v.say(what === 'babble' ? 'obey' : what); this.ui.note(text); sound.whisper();
  }

  step(dt) {
    if (this.won || this.lost) return;
    if (!this.lesson) this.clock += dt; const part = partOf(this.clock); if (part !== this.part) { this.part = part; sound.bell(); this.gear.restock(); this.ui.note(NEWS[part]); if (part === 'dawn') { sound.cock(); this.night.rise(); if (this.floor >= 25 && !this.foes.some(f => f.key === 'butcher')) this.foes.push(new Butcher(this, ...pick(this.gates.map(g => [g.x, g.z])))); } if (part === 'night') { this.night.fall(); this.arrive(Wolf, `${NEWS.night} A wolf is about, and it fears the light.`); sound.howl(); } }
    this.gossip.step(dt); this.life.step(dt); this.gear.step(dt); this.hush -= dt; for (const f of [...this.foes]) if (this.hush > 0) { f.prev.copy(f.pos); f.prevYaw = f.yaw; f.speed = 0; } else f.step(dt); const r = this.ram; // hush: a moment's grace after an entrance
    if (!this.foes.some(f => f.hunting() || (f.constructor !== Goose && flatDist(f.pos, r.pos) < S.near))) this.soothe(dt * (this.innocent() ? M.calmInnocent : this.meek() ? M.calm * 3 : M.calm));
    if (this.hue > 0) {
      this.hue -= dt; if ((this.hueT -= dt) <= 0) { this.hueT = 2.4; sound.bell(); this.raise(r.pos, 400); for (const v of this.around(r.pos, 16, v => !v.asleep()).slice(0, 2)) v.say('shout'); }
      if (this.hue <= 0) { this.hue = 0; this.suspicion = this.floor; this.ui.note('The Hue and Cry is over. Thou LIVEST.'); }
    }
    if (this.suspicion > M.alarmed && !this.innocent()) for (const v of this.around(r.pos, 7, v => !(v.cool.shout > 0) && !v.asleep() && !this.fooled(v) && !v.busy())) if (this.canSee(v)) { v.cool.shout = 15; v.say('shout'); this.nearest(r.pos).alarm(r.pos); }
    for (const t of this.thrown) {
      t.flying -= dt; if (t.gone || t.flying > 2.95) continue; const v = t.body.linvel();
      if (t.pos.y < 2.3 && [...this.faithful(), ...this.foes].some(o => o.pos.y < 2 && flatDist(o.pos, t.pos) < 1)) this.land(t); else if (t.flying < 2.5 && Math.hypot(v.x, v.y, v.z) < 1) t.flying = 0;
    }
    this.thrown = this.thrown.filter(t => !t.gone && t.flying > 0);
    if (r.tow) { // a rope's length behind
      const t = r.tow, d = flatDist(t.pos, r.pos); if (t.gone || d > 7 || r.flop) r.tow = null;
      else if (d > 2.3) {
        const v = t.body.linvel(), k = Math.min(6, (d - 2.3) * 9) / d, dx = r.pos.x - t.pos.x, dz = r.pos.z - t.pos.z, f = new THREE.Vector3(0, 0, 1).applyQuaternion(t.rot), turn = Math.atan2(dx, dz) - Math.atan2(f.x, f.z);
        t.body.setLinvel({ x: dx * k, y: v.y, z: dz * k }, true); t.body.setAngvel({ x: 0, y: Math.atan2(Math.sin(turn), Math.cos(turn)) * 3, z: 0 }, true);
      }
    }
    for (const v of this.all) v.step(dt);
    if (!this.tide && this.faithful().length <= F.tide) { this.tide = true; sound.bell(); this.ui.note('THE TIDE HATH TURNED! The priests can win back no more souls. Finish it!'); }
    if (this.all.every(v => v.mine)) this.won = true;
  }
  draw(dt, alpha, time) {
    for (const v of this.all) v.draw(dt, alpha, time); for (const f of this.foes) f.draw(dt, alpha, time); this.life.draw(time); this.gear.draw(time); this.night.draw(time);
    const t = this.ram.tow; this.rope.visible = !!t; if (!t) return;
    const f = this.ram.forward(), p = this.ram.pos, a = this.rope.geometry.attributes.position; a.setXYZ(0, p.x + f.x * 0.9, p.y + 0.5, p.z + f.z * 0.9); a.setXYZ(1, t.pos.x, t.pos.y + 0.1, t.pos.z); a.needsUpdate = true;
  }
}
