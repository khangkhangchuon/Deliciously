// Three woodcuts that say who thou art and what thou art here to do. Shown before the very first game.
const $ = id => document.getElementById(id), KEY = 'deliciously.story', I = '#1d140e', R = '#b3261a', G = '#c9962e';
const hatch = (x, y, w, h, n, tilt = 6) => Array.from({ length: n }, (_, i) => `M${x + i * w / n} ${y}l${-tilt} ${h}`).join('');
const rays = (x, y, r1, r2, n) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, k = i % 2 ? 0.82 : 1; return `M${(x + Math.cos(a) * r1).toFixed(1)} ${(y + Math.sin(a) * r1).toFixed(1)}L${(x + Math.cos(a) * r2 * k).toFixed(1)} ${(y + Math.sin(a) * r2 * k).toFixed(1)}`; }).join('');
const wool = [[96, 128, 20], [116, 118, 22], [140, 116, 23], [163, 121, 21], [172, 138, 19], [150, 146, 22], [124, 148, 22], [102, 144, 19]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
const curl = (x, s) => `<path d="M${x} 92c${s * 22}-16 ${s * 40} 4 ${s * 30} 22s${s * -26} 8 ${s * -20}-6" fill="none" stroke="${G}" stroke-width="9" stroke-linecap="round"/><path d="M${x} 92c${s * 22}-16 ${s * 40} 4 ${s * 30} 22" fill="none" stroke="${I}" stroke-width="1.5" stroke-dasharray="2 5"/>`;
const frame = body => `<svg viewBox="0 0 300 220"><rect x="4" y="4" width="292" height="212" fill="#f1e4c3" stroke="${I}" stroke-width="5"/><rect x="11" y="11" width="278" height="198" fill="none" stroke="${I}" stroke-width="1.5"/>${body}</svg>`;
const house = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="0" y="0" width="34" height="26" fill="#f7efd8" stroke="${I}" stroke-width="3"/><path d="M-6 0L17-22 40 0z" fill="${I}"/><path d="M7 0v26M27 0v26M0 13h34" stroke="${I}" stroke-width="2"/><rect x="13" y="10" width="8" height="16" fill="${I}"/></g>`;
const CARDS = [
  { text: 'Thou art the Devil.', more: 'Today, thou art also a ram.', art: frame(`
    <g stroke="${G}" stroke-width="3">${`<path d="${rays(200, 74, 40, 60, 24)}"/>`}</g><circle cx="200" cy="74" r="34" fill="${G}" stroke="${I}" stroke-width="3"/>
    <path d="M12 176q140-26 276 0v33H12z" fill="#d9c793" stroke="${I}" stroke-width="3"/><path d="${hatch(22, 184, 264, 20, 44)}" stroke="${I}" stroke-width="1.5"/>
    <path d="M176 172c14-34 18-58 16-84l-14-26q20 2 26 18 8-3 16 0 6-16 26-18l-14 26c-2 26 6 50 22 84z" fill="${I}" opacity=".88"/><circle cx="205" cy="96" r="3" fill="${R}"/><circle cx="219" cy="96" r="3" fill="${R}"/>
    <g fill="${I}">${wool}<path d="M100 150h9v32h-9zM116 154h9v28h-9zM150 154h9v28h-9zM164 150h9v32h-9z"/><path d="M66 92h30l6 26-14 26H76l-14-24z"/><path d="M60 108l-16 6 14 8zM102 108l14 6-12 8z"/></g>${curl(70, -1)}${curl(92, 1)}
    <circle cx="74" cy="112" r="4.5" fill="#fff3c4"/><circle cx="89" cy="112" r="4.5" fill="#fff3c4"/><path d="M72 112h5M86 112h5" stroke="${I}" stroke-width="2"/><path d="M76 134q6 5 12 0" stroke="#f1e4c3" stroke-width="2" fill="none"/>`) },
  { text: 'This village hath too much Faith.', more: 'Bring it to nothing: steal, gossip and tempt until every soul is thine.', art: frame(`
    <path d="M12 150q140-20 276 0v59H12z" fill="#d9c793" stroke="${I}" stroke-width="3"/><path d="${hatch(22, 188, 264, 16, 44)}" stroke="${I}" stroke-width="1.5"/>
    ${house(30, 136, 1.15)}${house(82, 144)}${house(206, 142, 1.05)}${house(246, 150, 0.9)}
    <path d="M132 168V92h42v76z" fill="#f7efd8" stroke="${I}" stroke-width="3"/><path d="M127 92L153 42l26 50z" fill="${I}"/><path d="M153 42V22M146 29h14" stroke="${G}" stroke-width="4"/><path d="M146 168v-20q7-12 14 0v20z" fill="${I}"/><circle cx="153" cy="110" r="7" fill="${G}" stroke="${I}" stroke-width="2"/>
    <rect x="30" y="178" width="240" height="20" rx="9" fill="#3a1518" stroke="${I}" stroke-width="3"/><rect class="drain" x="32" y="180" width="236" height="16" rx="7" fill="#f0b429"/>`) },
  { text: 'One touch from a priest, and it is over.', more: 'Thou canst only do mischief. Run, hide, and never be caught.', art: frame(`
    <path d="${hatch(30, 16, 260, 188, 38, 0)}" stroke="${I}" stroke-width="1" opacity=".35"/><path d="M12 180q140-14 276 0v29H12z" fill="#d9c793" stroke="${I}" stroke-width="3"/>
    <g fill="${I}"><path d="M196 208l12-104q14-18 34-18t30 18l16 60v44z"/><ellipse cx="240" cy="44" rx="42" ry="7"/><rect x="220" y="22" width="40" height="22"/></g><path d="M222 48h36v22q-18 26-36 0z" fill="#eec4a0" stroke="${I}" stroke-width="3"/><path d="M226 56l10 4M254 56l-10 4" stroke="${I}" stroke-width="3"/><path d="M233 76q7-6 14 0" stroke="${I}" stroke-width="2.5" fill="none"/><path d="M234 100v44M222 114h24" stroke="${G}" stroke-width="5"/>
    <path d="M214 112L136 116l0 20 82 6z" fill="${I}"/><path d="M138 116l-18-8q-6-1-4 4l10 6-22-3q-7 1-2 6l20 4-18 2q-6 3 0 6l20 1-10 5q-1 5 5 4l20-6z" fill="#eec4a0" stroke="${I}" stroke-width="2.5"/>
    <g transform="translate(8 92) scale(.62)"><g fill="${I}">${wool}<path d="M96 150l-16 30h9l20-28zM118 154l-8 30h9l10-30zM150 154l12 28h9l-10-30zM166 146l20 26h10l-18-32z"/><path d="M66 92h30l6 26-14 26H76l-14-24z"/></g>${curl(70, -1)}${curl(92, 1)}<circle cx="74" cy="112" r="6" fill="#fff"/><circle cx="89" cy="112" r="6" fill="#fff"/><circle cx="76" cy="112" r="2" fill="${I}"/><circle cx="91" cy="112" r="2" fill="${I}"/></g>`) },
];
export const told = () => { try { return !!localStorage.getItem(KEY); } catch { return true; } };
export class Story {
  constructor(page) { this.i = -1; this.page = page; this.open = false; $('story').addEventListener('click', () => this.next()); }
  begin() { this.i = -1; this.open = true; $('story').style.display = ''; this.next(); }
  next() {
    if (!this.open) return; this.page(); if (++this.i >= CARDS.length) { this.open = false; $('story').style.display = 'none'; try { localStorage.setItem(KEY, '1'); } catch { /* private window */ } return; }
    const c = CARDS[this.i]; $('art').innerHTML = c.art; $('tale').textContent = c.text; $('more').textContent = c.more; $('turn').textContent = `${this.i + 1} of ${CARDS.length} · click to turn the page`;
  }
}
