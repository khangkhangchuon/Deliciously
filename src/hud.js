// Everything drawn over the game: bars, clock, prompts, speech.
import * as THREE from 'three';
import { MISCHIEF, DAY, GOSSIP } from './tune.js';
import { lootName } from './loot.js';
const $ = id => document.getElementById(id);
const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
export const clockText = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const KEY = 'deliciously.best';
export const best = () => { try { return parseFloat(localStorage.getItem(KEY)) || null; } catch { return null; } };
export const saveBest = t => { try { localStorage.setItem(KEY, t); } catch { /* private window */ } };

export class Hud {
  constructor() {
    this.labels = Array.from({ length: 10 }, () => {
      const el = document.createElement('div'); el.className = 'soul';
      el.innerHTML = '<p class="words"></p><div class="name"></div><div class="bar"><i></i></div><span class="pop"></span><div class="hunch"></div>'; $('souls').append(el);
      return { el, words: el.children[0], name: el.children[1], bar: el.children[2], fill: el.children[2].firstChild, pop: el.children[3], hunch: el.children[4] };
    });
    this.tags = Array.from({ length: 6 }, () => { const el = document.createElement('div'); el.className = 'soul tag'; el.append(document.createElement('div')); $('souls').append(el); return el; });
    this.v = new THREE.Vector3(); this.noteT = 0; this.whisperT = 0;
  }
  quiet() { this.noteT = this.whisperT = 0; }
  note(text) { set($('note'), text); this.noteT = 4.5; }
  whisper(text) { set($('whisper'), `“${text}”`); this.whisperT = 2.6; }
  draw(dt, people, camera, look, field) {
    this.noteT -= dt; this.whisperT -= dt; $('note').style.opacity = this.noteT > 0 ? 1 : 0; $('whisper').style.opacity = this.whisperT > 0 ? 1 : 0;
    const f = people.faith(), left = people.faithful(), ram = people.ram.pos;
    $('faithfill').style.width = `${f}%`; set($('faithnum'), `${Math.ceil(f)}%`); set($('clock'), clockText(people.clock)); set($('count'), `Smashed ${field.smashed} / ${field.total}`);
    set($('thine'), `Thine: ${people.all.length - left.length} / ${people.all.length}`);
    const o = people.options(), line = (id, a, extra = '') => { const el = $(id); el.style.display = a ? '' : 'none'; if (a) set(el.lastChild, ` ${a.label}${extra}`); };
    line('pF', o.steal); line('pG', o.gossip); line('pX', o.use); line('pV', o.kick); line('pC', o.hide);
    const pr = people.priest, r = people.ram, eye = Math.min(1, pr.meter), pd = Math.hypot(pr.pos.x - ram.x, pr.pos.z - ram.z), hunted = pr.hunting();
    $('susfill').style.width = `${people.suspicion}%`; $('breathfill').style.width = `${r.breath / MISCHIEF.breath * 100}%`; $('breath').style.opacity = r.breath < MISCHIEF.breath - 0.1 ? 1 : 0; $('breathfill').className = r.winded ? 'winded' : '';
    $('eyefill').style.width = `${eye * 100}%`; $('priest').className = hunted ? 'hunted' : eye > 0.45 ? 'wary' : ''; $('danger').style.opacity = hunted ? 0.55 + Math.sin(performance.now() / 110) * 0.25 : eye * 0.35;
    $('parrow').style.transform = `rotate(${-(Math.atan2(pr.pos.x - ram.x, pr.pos.z - ram.z) - look.yaw - Math.PI)}rad)`;
    const own = people.all.length - left.length, idle = people.ready().length; $('orders').style.display = own ? '' : 'none'; $('orders').className = idle ? '' : 'spent'; set($('idle'), `${idle} of ${own} souls ready`);
    set($('ptext'), `${pr.name}, ${Math.round(pd)} paces${hunted ? '. RUN!' : pr.state === 'babble' ? ' (distracted)' : pr.helpless() ? ' (helpless)' : pr.state === 'rush' ? ' (coming to look)' : ''}`);
    set($('state'), [people.innocent() ? (r.hidden ? 'Hidden' : 'One of the flock') : people.meek() ? 'Grazing alone: find some lambs!' : '', r.hat ? `Hat ${Math.ceil(r.hatT)}s` : '', r.jumpy > 0 ? `Springy ${Math.ceil(r.jumpy)}s` : '', r.fire > 0 ? `Fiery ${Math.ceil(r.fire)}s` : '', r.gas > 0 ? 'CABBAGE' : ''].filter(Boolean).join('  ·  '));
    const G = people.gossip, menu = G.menu, day = people.clock / (DAY.part * 4) % 1;
    $('hand').style.transform = `rotate(${day * 360 + 45}deg)`; set($('part'), people.part);
    $('menu').style.display = menu ? '' : 'none'; if (menu) { const key = menu.v.name + menu.options.map(m => m.text).join(); if (key !== this.menuKey) { this.menuKey = key; $('menu').replaceChildren(...[`Whisper to ${menu.v.name}:`, ...menu.options].map((m, i) => { const p = document.createElement('p'); if (!i) p.textContent = m; else { const b = document.createElement('b'), h = document.createElement('i'); b.textContent = `${i} `; h.textContent = ` ${m.hint}`; p.append(b, m.text, h); } return p; })); } }
    $('prompts').style.visibility = menu ? 'hidden' : ''; $('orders').style.visibility = menu ? 'hidden' : '';
    $('secrets').style.display = G.secrets.length ? '' : 'none'; set($('secrets'), `Secrets ${G.secrets.length}/${GOSSIP.carry}\n${G.secrets.map(s => `${s.about.name} ${s.lines[0]}`).join('\n')}`);
    $('ear').style.display = G.listening ? '' : 'none'; $('earfill').style.width = `${G.ear * 100}%`;
    const things = [...field.things.values()].filter(t => t.on && !t.owner.mine).map(t => [t, Math.hypot(t.pos.x - ram.x, t.pos.z - ram.z)]).filter(t => t[1] < 9).sort((a, b) => a[1] - b[1]);
    this.tags.forEach((el, i) => { const t = things[i]?.[0], p = t && this.v.copy(t.pos).add({ x: 0, y: 0.45, z: 0 }).project(camera); if (!t || p.z > 1) { el.style.display = 'none'; return; } el.style.display = ''; el.style.transform = `translate(${((p.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - p.y) / 2 * innerHeight).toFixed(1)}px)`; set(el.firstChild, `${t.owner.name}'s ${lootName(t.kind)}`); });
    line('pB', o.offer, o.offer ? ` (${Math.round(o.offer.chance * 100)}%)` : '');
    let near = null, d = Infinity; for (const v of left) { const e = Math.hypot(v.pos.x - ram.x, v.pos.z - ram.z); if (e < d) { d = e; near = v; } }
    $('guide').style.display = near && d > 12 ? '' : 'none';
    if (near) { const a = Math.atan2(near.pos.x - ram.x, near.pos.z - ram.z) - look.yaw - Math.PI; $('arrow').style.transform = `rotate(${-a}rad)`; set($('guidetext'), `${near.title}, ${Math.round(d)} paces`); }

    const shown = [...people.all, people.priest].map(v => [v, Math.hypot(v.pos.x - ram.x, v.pos.z - ram.z)]).filter(([v, e]) => e < (v.priest ? 45 : v.mine ? 12 : 20) && (!v.mine || v.wordsT > 0)).sort((a, b) => a[1] - b[1]);
    this.labels.forEach((l, i) => {
      const v = shown[i]?.[0]; if (!v) { l.el.style.display = 'none'; return; }
      const p = this.v.copy(v.m.root.position); p.y += v.asleep?.() ? 1 : 2.25; p.project(camera);
      if (p.z > 1) { l.el.style.display = 'none'; return; }
      l.el.style.display = ''; l.el.style.transform = `translate(${((p.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - p.y) / 2 * innerHeight).toFixed(1)}px)`;
      const talk = v.wordsT > 0; l.words.style.display = talk ? '' : 'none'; if (talk) set(l.words, v.words);
      set(l.name, v.title + (v.loss?.noticed ? ' ❓' : v.state === 'chat' && v.goal.close && !v.goal.secret.taken ? ' 👂' : ''));
      let hunch = ''; if (v.loss?.noticed) { const w = v.suspect(); hunch = w.who ? `suspects ${w.who === 'ram' ? 'THEE' : w.who.name} ${Math.min(100, Math.round(w.n))}%` : 'suspects nobody'; } else if (!v.priest && !v.mine) hunch = people.gossip.signs(v); set(l.hunch, hunch); l.el.classList.toggle('father', !!v.priest); l.bar.style.display = v.mine || v.priest ? 'none' : ''; l.fill.style.width = `${v.faith}%`; l.fill.className = !v.priest && people.chance(v) > 0 ? 'ripe' : '';
      l.pop.style.opacity = v.popT > 0 ? 1 : 0; l.pop.style.transform = `translate(-50%,${-30 + v.popT * 14}px)`; set(l.pop, v.pop);
    });
  }
}
