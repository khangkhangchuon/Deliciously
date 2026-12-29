// Secrets, who is tied to whom, and what happens when you whisper.
import { GOSSIP as G, FAITH as F } from './tune.js';
import { sound } from './sound.js';
const pick = a => a[Math.floor(Math.random() * a.length)], gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Each scandal grows in the telling.
const SCANDALS = [
  ['waters the ale', 'waters the ale with pond', 'drowned a man in ale', 'IS mostly ale'],
  ['bathes twice a week', 'bathes every day', 'bathes in milk', 'is part fish'],
  ['snores through the sermon', 'sleepwalks to chapel', 'hath been asleep since Easter', 'died in March and nobody noticed'],
  ['eats meat on Fridays', 'eats meat in the church', 'ate the church cat', 'ate a bishop'],
  ['kissed the miller', 'kissed the miller twice', "kissed the miller's horse", 'is wed to a horse'],
  ['counts the collection plate', 'dips into the collection plate', 'eats off the collection plate', 'sold the church roof'],
  ['talks to a goat', 'takes advice from a goat', 'pays rent to a goat', 'IS a goat in a hat'],
  ['hath an odd toe', 'hath eleven toes', 'hath a tail', 'hath a tail, and it can write'],
];
const THIEF = ['hath sticky fingers', 'would steal thy spoons', 'stole the vicar\'s own teeth', 'stole Tuesday'];
const TIES = {
  love: { sign: '♥', learn: '{a} pines for {b}', angry: ['Is it TRUE, {who}?', 'And I LOVED thee, {who}!'], hint: 'sweethearts: expect a scene' },
  rival: { sign: '⚔', learn: '{a} cannot stand {b}', hint: 'rivals: it will spread like fire' },
  debt: { sign: '¢', learn: '{b} owes {a} money', angry: ['Then where is my MONEY, {who}?', 'Pay up, {who}!'], hint: 'money is owed: expect a row' },
};
const CHAT = ['Psst. Come closer.', 'Thou didst not hear it from me...', 'No! She never!', 'And then what happened?', 'With a HERRING?', 'I shall take it to my grave. Listen...'];
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);

export class Gossip {
  constructor(people) { this.P = people; this.secrets = []; this.menu = null; this.ear = 0; this.chatT = 3; this.listening = null; this.deal(); }
  deal() { // a new web of love, spite and money each run
    this.ties = []; const count = new Map(), n = v => count.get(v) ?? 0, all = [...this.P.all].sort(() => Math.random() - 0.5);
    for (const kind of ['love', 'rival', 'debt']) { let left = kind === 'debt' ? 7 : 10; for (const a of all) {
      if (!left || n(a) > 1) continue; const b = all.filter(b => b !== a && n(b) < 2 && gap(a.home, b.home) < 50 && !this.tie(a, b))[0]; if (!b) continue;
      this.ties.push({ kind, a, b, known: false }); count.set(a, n(a) + 1); count.set(b, n(b) + 1); left--;
    } }
  }
  tie(a, b) { return this.ties.find(t => (t.a === a && t.b === b) || (t.a === b && t.b === a)); }
  signs(v) { return this.ties.filter(t => t.known && (t.a === v || t.b === v)).map(t => `${TIES[t.kind].sign} ${(t.a === v ? t.b : t.a).name}`).join('  '); }

  // --- Overhearing ---
  step(dt) {
    const P = this.P, r = P.ram, busy = P.part === 'afternoon' ? 1.5 : P.part === 'dawn' ? 2.5 : P.part === 'day' ? 4 : 9;
    if ((this.chatT -= dt) <= 0) { // two people stop for a word, more often than not somewhere near you
      this.chatT = busy; const free = P.faithful().filter(v => v.idle() && !(v.cool.chat > 0)), by = free.filter(v => gap(v.pos, r.pos) < 45), a = pick(by.length && Math.random() < 0.7 ? by : free);
      const b = a && free.filter(o => o !== a && gap(o.pos, a.pos) < 24).sort((x, y) => gap(x.pos, a.pos) - gap(y.pos, a.pos))[0];
      if (b) { const secret = this.secret(a, b); for (const [v, o] of [[a, b], [b, a]]) { v.go('chat', 22, { who: o, secret, talk: 13, line: 0 }); v.cool.chat = 25 + Math.random() * 15; } }
    }
    const quiet = r.hidden || r.grazing || P.innocent(), pair = quiet && P.all.find(v => (v.state === 'chat' || v.state === 'tryst') && v.goal.close && !v.goal.secret.taken && gap(v.pos, r.pos) < G.earshot);
    if (pair) { this.listening = pair; this.ear += dt / G.listen; if (this.ear >= 1) { this.learn(pair.goal.secret); this.ear = 0; } } else { this.listening = null; this.ear = Math.max(0, this.ear - dt); }
    const m = this.menu; if (m && (m.v.mine || m.v.busy() || m.v.asleep() !== !!m.dream || gap(m.v.pos, r.pos) > F.reach + 1.5 || r.hidden)) this.menu = null;
  }
  secret(a, b) { // about somebody they both know, and preferably somebody with something to lose
    const others = this.P.faithful().filter(v => v !== a && v !== b && gap(v.home, a.home) < 60), tied = others.filter(v => this.ties.some(t => t.a === v || t.b === v)), about = pick(tied.length ? tied : others) ?? this.P.all.find(v => v !== a && v !== b);
    return { about, lines: pick(SCANDALS.filter(l => !this.secrets.some(s => s.lines === l))), tie: pick(this.ties.filter(t => t.a === about || t.b === about)) };
  }
  learn(s) {
    s.taken = true; if (this.secrets.length >= G.carry) this.secrets.shift(); this.secrets.push(s); let extra = '';
    if (s.tie && !s.tie.known) { s.tie.known = true; extra = ` And ${fill(TIES[s.tie.kind].learn, { a: s.tie.a.name, b: s.tie.b.name })}!`; }
    sound.whisper(); this.P.ui.note(`Overheard: ${s.about.title} ${s.lines[0]}.${extra}`);
  }
  chat() { return pick(CHAT); }

  // --- Whispering ---
  open(v) {
    const near = this.P.around(v.pos, 45, o => o !== v), planted = near.find(o => [...this.P.field.things.values()].some(t => t.owner === v && !t.on && gap(t.pos, o.pos) < F.frameRange + 1)), mark = planted ?? near[0];
    const options = this.secrets.filter(s => !s.about.mine && s.about !== v).map(s => ({ s, text: `${s.about.name} ${s.lines[0]}`, hint: this.hint(v, s.about) }));
    if (mark) options.push({ s: { about: mark, lines: THIEF, lie: true }, text: `${mark.name} ${THIEF[0]}`, hint: v.loss ? `a lie, but ${v.name} is looking for a thief` : 'a lie. Points the blame at them' });
    if (options.length) this.menu = { v, options }; else this.P.ui.note('Nobody left to slander.');
  }
  hint(v, c) { const t = this.tie(v, c); return t?.known ? TIES[t.kind].hint : 'no tie thou knowest of'; }
  choose(i) {
    const m = this.menu, o = m?.options[i]; if (!o) return; this.menu = null; if (m.dream) return this.P.night.whisper(m.v, o.k); const P = this.P, { v } = m, { s } = o, c = s.about;
    this.secrets = this.secrets.filter(x => x !== s); v.cool.gossip = F.gossipCooldown; v.told = (v.told ?? 0) + 1; P.ram.nod = 0.8; sound.whisper(); P.ui.whisper(`${c.name} ${s.lines[0]}`);
    if (v.told > G.patience) { P.suspect(8); v.say('backfire'); v.go('snitch', 40, { x: P.ram.pos.x, z: P.ram.pos.z }); return P.ui.note(`${v.name} wonders why a ram knows so much. They run to the priest!`); }
    const k = P.crime(v, s.lie ? 'lie' : 'gossip'), t = this.tie(v, c), rumour = { about: c, lines: s.lines, lie: s.lie, level: 0, power: s.power ?? 1, heard: new Set(), hops: F.hops + (P.part === 'afternoon' ? 2 : 0) };
    if (t) t.known = true;
    if (t?.kind === 'rival') { rumour.hops += 3; rumour.power = 1.35; P.ui.note(`${v.name} hath waited YEARS for this.`); }
    this.hear(v, rumour, F.whisper * k * (s.power ?? 1) * (s.lie ? 0.6 : 1));
    if (t && t.kind !== 'rival' && !s.lie && !c.mine && !v.busy()) {
      const love = t.kind === 'love'; P.ui.note(`${v.name} storms off to find ${c.name}!`); v.go('accuse', 40, { who: c, crime: 'gossip', words: fill(pick(TIES[t.kind].angry), { who: c.name }), hit: (love ? G.heartbreak : G.debt) * k, own: (love ? G.heartbreak : G.debt) * 0.8 * k, note: love ? `${v.name}'s heart is broken, very loudly.` : `${v.name} wants their money from ${c.name}.` });
    } else if (!t) P.ui.note(`${v.name} will surely tell someone.`);
  }
  hear(v, r, amount) { // and then they simply must tell somebody
    v.lose('gossip', amount); r.heard.add(v); v.say('witness'); if (r.lie && v !== r.about) v.belief.set(r.about, (v.belief.get(r.about) ?? 0) + 45);
    if (r.level >= G.tooFar && Math.random() < 0.5) { this.P.suspect(5); v.speak('Who began this? A black ram, they say!'); return this.P.ui.note('Thy rumour hath grown too wild. They say a black ram began it.'); }
    const next = r.hops-- > 0 && this.P.around(v.pos, this.P.part === 'afternoon' ? 40 : 28, o => !r.heard.has(o) && !o.busy() && !o.asleep() && o.state !== 'tell')[0];
    if (next && v.state !== 'accuse') v.go('tell', 16, { to: next, rumour: r });
  }
  told(v, r) { r.level++; r.power *= G.growth; this.hear(v, r, (v === r.about ? F.slandered : F.rumour) * r.power * (r.lie ? 0.6 : 1)); }
  line(r) { return `${pick(['Hast thou heard?', 'Tell no one, but', 'I had it from a friend:'])} ${r.about.name} ${r.lines[Math.min(3, r.level)]}!`; }
}
