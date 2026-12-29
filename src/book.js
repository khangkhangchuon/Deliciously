// The book: press Tab and the world stops. A map, what thou carriest, and everyone who wants thee dead.
import { taken, TOWN, WHEAT, STACKS } from './village.js';
import { INTROS } from './intros.js';
import { ITEMS } from './gear.js';
import { lootName } from './loot.js';
import { GOSSIP } from './tune.js';
const $ = id => document.getElementById(id), SIZE = 520, K = SIZE / (TOWN * 2 + 8), at = v => (v + TOWN + 4) * K;
const LABELS = [['Market Square', 0, 0], ['Great Church', 0, -44], ['Gate Street', 0, 72], ['Fairground', 40, 92], ['Goldcrop', 82, -76], ['The Dregs', 91, 52], ['Abbey', -48, -52], ['Muster Yard', -95, -84], ["Tanners' End", -96, 0], ["Bishop's Close", 4, -104], ['Southfields', -70, 78], ['Old Town', -33, 24]];
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };

export class Book {
  constructor(people, hud) { this.P = people; this.hud = hud; this.open = false; }
  toggle(on = !this.open) { this.open = on; $('book').style.display = on ? '' : 'none'; if (on) this.fill(); }
  pick(n) { const k = Object.keys(INTROS)[n - 1]; return this.hud.known.has(k) && this.P.foes.find(f => f.key === k); } // somebody in town, to be introduced again
  ground() { // the parts that never move, drawn once
    const c = this.base = document.createElement('canvas'), r = 2; c.width = c.height = SIZE * r; const g = c.getContext('2d'); g.scale(r, r);
    g.fillStyle = '#d8c79a'; g.fillRect(0, 0, SIZE, SIZE); g.fillStyle = '#c4cf94'; g.fillRect(at(-TOWN), at(-TOWN), TOWN * 2 * K, TOWN * 2 * K);
    const rect = (t, grow = 0) => g.fillRect(at(t.x - t.w - grow), at(t.z - t.d - grow), (t.w + grow) * 2 * K, (t.d + grow) * 2 * K);
    g.fillStyle = '#e0b84e'; rect({ x: WHEAT.x, z: WHEAT.z, w: WHEAT.w / 2, d: WHEAT.d / 2 }); g.fillStyle = '#5f9fc0'; g.beginPath(); g.arc(at(-34), at(92), 8 * K, 0, 7); g.fill();
    g.fillStyle = '#efe0b8'; for (const t of taken) if (t.tag === 'road') rect(t); g.beginPath(); g.arc(at(0), at(0), 14.5 * K, 0, 7); g.fill();
    for (const t of taken) if (t.tag === 'building' && Math.abs(t.x) < TOWN && Math.abs(t.z) < TOWN && !(t.x === 0 && t.z === 0)) { g.fillStyle = '#9b7b52'; rect(t, -0.7); } else if (t.tag === 'tree') { g.fillStyle = '#7fa055'; g.beginPath(); g.arc(at(t.x), at(t.z), 2.4, 0, 7); g.fill(); }
    g.strokeStyle = '#6f5c44'; g.lineWidth = 4; g.strokeRect(at(-TOWN), at(-TOWN), TOWN * 2 * K, TOWN * 2 * K);
  }
  map() {
    if (!this.base) this.ground(); const c = $('map'), g = c.getContext('2d'), P = this.P, ram = P.ram; c.width = c.height = SIZE * 2; g.scale(2, 2); g.drawImage(this.base, 0, 0, SIZE, SIZE);
    const dot = (p, r, fill, line = '#2b2018') => { g.beginPath(); g.arc(at(p.x), at(p.z), r, 0, 7); g.fillStyle = fill; g.fill(); g.lineWidth = 1.2; g.strokeStyle = line; g.stroke(); };
    const text = (s, x, y, size, fill = '#2b2018', font = 'Georgia, serif') => { g.font = `900 ${size}px ${font}`; g.textAlign = 'center'; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = '#f7ecd0'; g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y); };
    g.fillStyle = '#b8860b'; for (const [x, z] of STACKS) g.fillRect(at(x) - 3, at(z) - 3, 6, 6);
    for (const [s, x, z] of LABELS) text(s, at(x), at(z), 12, '#5b3a22');
    for (const v of P.all) dot(v.pos, 3.6, v.mine ? '#d8302a' : v.inside() ? '#7f97cc' : P.chance(v) > 0 ? '#ff9a3c' : '#fff6d8');
    for (const l of P.gear.lying) { dot(l, 7, '#8fe0ff'); text(l.known ? { censer: 'C', fleece: 'F', lid: 'L', bell: 'B' }[l.kind] : '?', at(l.x), at(l.z) + 4, 11); }
    for (const f of P.foes) { dot(f.pos, 5.5, f.hunting() ? '#ff2a1a' : '#7a2fa0', '#ffffff'); text(f.name.replace(/^the /, '').replace(/^(Gristle|Quill|Biscuit) the /, '').replace(/^(Father|Friar|Bishop) .*/, '$1'), Math.min(SIZE - 26, Math.max(26, at(f.pos.x))), at(f.pos.z) - 8, 11, '#7a2fa0', 'Trebuchet MS, sans-serif'); }
    g.save(); g.translate(at(ram.pos.x), at(ram.pos.z)); g.rotate(-ram.yaw + Math.PI); g.beginPath(); g.moveTo(0, -11); g.lineTo(7.5, 8); g.lineTo(0, 4); g.lineTo(-7.5, 8); g.closePath(); g.fillStyle = '#17141c'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.stroke(); g.restore();
  }
  fill() {
    this.map(); const P = this.P, I = ITEMS[P.gear.held], slot = (title, name, text) => { const d = el('div'); d.append(el('b', title), el('strong', name), el('span', text)); return d; };
    const mouth = P.held && `${P.held.owner && !P.held.owner.mine ? `${P.held.owner.name}'s ` : ''}${lootName(P.held.kind)}`, S = P.gossip.secrets;
    $('slots').replaceChildren(slot('On thy collar', I ? I.name : 'Nothing', I ? `${I.what} ${I.catch}` : 'Look for the blue marks on the map.'), slot('In thy mouth', mouth || 'Nothing', mouth ? 'F leave it · X eat or wear it · V fling it' : 'Take something with F.'), slot(`Secrets ${S.length}/${GOSSIP.carry}`, S.length ? '' : 'None', S.length ? S.map(s => `${s.about.name} ${s.lines[0]}`).join('. ') : 'Hold C near two people chatting.'));
    const here = new Set(P.foes.map(f => f.key));
    $('beasts').replaceChildren(...Object.entries(INTROS).map(([k, i], n) => { const known = this.hud.known.has(k), d = el('div', '', known ? here.has(k) ? 'here' : '' : 'unknown'); d.append(el('strong', known ? `${here.has(k) ? `${n + 1}. ` : ''}${i.name}` : '???'), el('em', known ? i.rank : 'Not met yet'), el('span', known ? i.stop : '')); return d; }));
  }
}
