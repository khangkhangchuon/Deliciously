// Everything drawn over the game: bars, clock, prompts, speech.
import * as THREE from 'three';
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
      el.innerHTML = '<p class="words"></p><div class="name"></div><div class="bar"><i></i></div><span class="pop"></span>'; $('souls').append(el);
      return { el, words: el.children[0], name: el.children[1], bar: el.children[2], fill: el.children[2].firstChild, pop: el.children[3] };
    });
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
    line('pF', o.steal); line('pG', o.gossip); line('pB', o.offer, o.offer ? ` (${Math.round(o.offer.chance * 100)}%)` : '');
    let near = null, d = Infinity; for (const v of left) { const e = Math.hypot(v.pos.x - ram.x, v.pos.z - ram.z); if (e < d) { d = e; near = v; } }
    $('guide').style.display = near && d > 12 ? '' : 'none';
    if (near) { const a = Math.atan2(near.pos.x - ram.x, near.pos.z - ram.z) - look.yaw - Math.PI; $('arrow').style.transform = `rotate(${-a}rad)`; set($('guidetext'), `${near.title}, ${Math.round(d)} paces`); }

    const shown = people.all.map(v => [v, Math.hypot(v.pos.x - ram.x, v.pos.z - ram.z)]).filter(([v, e]) => e < (v.mine ? 12 : 20) && (!v.mine || v.wordsT > 0)).sort((a, b) => a[1] - b[1]);
    this.labels.forEach((l, i) => {
      const v = shown[i]?.[0]; if (!v) { l.el.style.display = 'none'; return; }
      const p = this.v.copy(v.m.root.position); p.y += 2.25; p.project(camera);
      if (p.z > 1) { l.el.style.display = 'none'; return; }
      l.el.style.display = ''; l.el.style.transform = `translate(${((p.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - p.y) / 2 * innerHeight).toFixed(1)}px)`;
      const talk = v.wordsT > 0; l.words.style.display = talk ? '' : 'none'; if (talk) set(l.words, v.words);
      set(l.name, v.title); l.bar.style.display = v.mine ? 'none' : ''; l.fill.style.width = `${v.faith}%`; l.fill.className = people.chance(v) > 0 ? 'ripe' : '';
      l.pop.style.opacity = v.popT > 0 ? 1 : 0; l.pop.style.transform = `translate(-50%,${-30 + v.popT * 14}px)`; set(l.pop, v.pop);
    });
  }
}
