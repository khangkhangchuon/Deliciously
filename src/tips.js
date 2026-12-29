// Rarer things, taught in one line the first time they come up, and never while somebody is after thee.
const KEY = 'deliciously.tips', $ = id => document.getElementById(id);
const TIPS = [
  ['soul', P => P.all.some(v => v.mine), 'Thy first soul! Keys 1 to 4 give thy souls orders. Each can be sent again after a rest.'],
  ['notch', P => P.floor > 0, 'Suspicion passed a notch. It will never fall below it again this run, and somebody new is in town.'],
  ['item', P => P.gear.held, 'Something hangs on thy collar. Press Z to use it, once.'],
  ['kick', P => P.options().kick?.t, 'Press V or right click to kick that where thou art looking. It hurts priests.'],
  ['hat', P => P.held?.kind.startsWith('hat_'), 'Press X to wear a hat. It fools people of the same sort.'],
  ['dream', P => P.part === 'night' && P.around(P.ram.pos, 7, v => v.state === 'sleep').length, 'Somebody sleeps behind that lit window. Listen for a murmur, then press G and pick the dream that fits.'],
  ['knock', P => P.part === 'night' && P.clock % 600 > 480 && P.around(P.ram.pos, 9, v => v.state === 'sleep').length, 'Butt a door at night and run. Whoever opens it blames a neighbour.'],
];
export class Tips {
  constructor() { this.t = 0; this.wait = 6; try { this.seen = new Set(JSON.parse(localStorage.getItem(KEY)) ?? []); } catch { this.seen = new Set(); } }
  draw(dt, P, quiet) {
    this.t -= dt; this.wait -= dt; $('tipline').style.opacity = this.t > 0 && quiet ? 1 : 0; if (!quiet || this.t > 0 || this.wait > 0 || P.lesson) return; this.wait = 0.5;
    const tip = TIPS.find(([id, when]) => !this.seen.has(id) && when(P)); if (!tip) return; this.seen.add(tip[0]); this.t = 8; this.wait = 14; $('tipline').textContent = tip[2]; try { localStorage.setItem(KEY, JSON.stringify([...this.seen])); } catch { /* private window */ }
  }
}
