let ac;
const _ = null, NOTES = [0, _, 3, 5, 7, _, 5, 3, 2, _, 0, 2, 3, _, 0, _, -2, _, 2, 3, 5, _, 3, 2, 0, _, 0, _, 7, _, 7, _, 10, _, 9, 7, 5, _, 7, 9, 7, 5, 3, _, 5, _, 3, 2, 5, _, 3, 2, 0, _, -2, _, 0, _, 0, _, 0, _, _, _], BASS = [0, 0, -2, 0, 5, 3, -2, 0];
export function wakeSound() {
  ac ??= new AudioContext();
  if (ac.state === 'suspended') ac.resume();
}
function envelope(vol, len) {
  const g = ac.createGain(), t = ac.currentTime;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  g.connect(ac.destination);
  return g;
}
function tone(type, from, to, len, vol) {
  const o = ac.createOscillator(), t = ac.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  o.connect(envelope(vol, len)); o.start(); o.stop(t + len);
}
function noise(freq, len, vol) {
  const n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  s.connect(f).connect(envelope(vol, len)); s.start();
}
export const sound = {
  thud() { if (ac) { tone('sine', 150, 45, 0.18, 0.5); noise(300, 0.1, 0.4); } },
  crack() { if (ac) { noise(1400 + Math.random() * 900, 0.16, 0.6); tone('triangle', 260, 70, 0.12, 0.3); } },
  splat() { if (ac) { noise(480, 0.2, 0.7); tone('sine', 220, 50, 0.15, 0.4); } },
  clang() { if (ac) { tone('square', 620, 600, 0.5, 0.06); tone('sine', 1370, 1340, 0.7, 0.12); } },
  alarm() { if (ac) for (const d of [0, 160, 320]) setTimeout(() => tone('sawtooth', 330, 660, 0.16, 0.16), d); },
  exorcise() { if (ac) { noise(4000, 1.6, 0.3); for (const [f, d] of [[523, 0], [494, 180], [440, 360], [330, 540], [165, 760]]) setTimeout(() => tone('triangle', f, f * 0.98, 0.8, 0.25), d); } },
  kick() { if (ac) { tone('sine', 220, 60, 0.12, 0.5); noise(700, 0.08, 0.4); } },
  rustle() { if (ac) { noise(3500, 0.3, 0.3); noise(1900, 0.2, 0.2); } },
  gulp() { if (ac) { tone('sine', 300, 120, 0.12, 0.4); setTimeout(() => tone('sine', 260, 90, 0.14, 0.4), 130); } },
  fire() { if (ac) { noise(600, 0.6, 0.6); noise(1500, 0.4, 0.4); } },
  gas() { if (ac) tone('sawtooth', 120, 55, 0.6, 0.25); },
  cluck() { if (ac) for (const d of [0, 90, 210]) setTimeout(() => tone('square', 900, 520, 0.05, 0.05), d); },
  honk() { if (ac) tone('sawtooth', 420, 330, 0.2, 0.1); },
  oink() { if (ac) for (const d of [0, 140]) setTimeout(() => tone('sawtooth', 150, 90, 0.1, 0.14), d); },
  baa() { if (ac) tone('sawtooth', 340, 270, 0.4, 0.06); },
  flap() { if (ac) for (let i = 0; i < 5; i++) setTimeout(() => noise(1200, 0.05, 0.14), i * 65); },
  mute: false, i: -1, due: 0,
  music(hunted) { // a little lute tune that hurries when he's after you
    if (!ac || ac.state !== 'running' || this.mute || ac.currentTime < this.due) return;
    this.due = ac.currentTime + (hunted ? 0.15 : 0.27); const i = this.i = (this.i + 1) % NOTES.length, n = NOTES[i], hz = s => 146.8 * 2 ** (s / 12);
    if (n !== null) { tone('triangle', hz(n + 12), hz(n + 12) * 0.997, 0.5, 0.055); tone('sine', hz(n + 24), hz(n + 24), 0.18, 0.018); }
    if (i % 8 === 0) tone('triangle', hz(BASS[i / 8]), hz(BASS[i / 8]), 1.3, 0.09); if (hunted && i % 2 === 0) noise(180, 0.07, 0.35);
  },
  bite() { if (ac) { noise(1800, 0.07, 0.5); tone('triangle', 420, 200, 0.08, 0.3); } },
  cock() { if (ac) for (const [f, t, d, l] of [[520, 700, 0, 0.12], [700, 760, 150, 0.12], [780, 1050, 300, 0.2], [1050, 560, 520, 0.6]]) setTimeout(() => tone('sawtooth', f, t, l, 0.07), d); },
  howl() { if (ac) { tone('triangle', 260, 520, 0.7, 0.2); setTimeout(() => tone('triangle', 520, 300, 1.2, 0.2), 650); } },
  bark() { if (ac) for (const d of [0, 190]) setTimeout(() => { tone('sawtooth', 420, 190, 0.1, 0.2); noise(900, 0.07, 0.3); }, d); },
  horn() { if (ac) for (const [f, d] of [[294, 0], [294, 160], [440, 320]]) setTimeout(() => tone('sawtooth', f, f, 0.3, 0.12), d); },
  draw() { if (ac) tone('sawtooth', 90, 210, 0.6, 0.12); },
  tinkle() { if (ac) for (const d of [0, 110, 220]) setTimeout(() => { tone('sine', 1850, 1820, 0.4, 0.12); tone('sine', 2790, 2760, 0.25, 0.06); }, d); },
  knock() { if (ac) for (const d of [0, 170, 340]) setTimeout(() => { tone('sine', 190, 80, 0.1, 0.5); noise(420, 0.06, 0.4); }, d); },
  creak() { if (ac) { tone('sawtooth', 180, 320, 0.5, 0.05); noise(700, 0.3, 0.08); } },
  scream() { if (ac) { tone('sawtooth', 520, 1150, 0.35, 0.16); setTimeout(() => tone('sawtooth', 1150, 420, 0.8, 0.16), 300); } },
  puff() { if (ac) { noise(500, 0.9, 0.7); noise(1400, 0.5, 0.25); } },
  page() { if (ac) noise(2400, 0.16, 0.25); },
  tick(last) { if (ac) tone('square', last ? 1100 : 620, last ? 1300 : 600, last ? 0.22 : 0.08, 0.1); },
  arrow() { if (ac) { noise(4200, 0.2, 0.5); tone('triangle', 900, 180, 0.18, 0.25); } },
  sharpen() { if (ac) for (const d of [0, 170, 340]) setTimeout(() => noise(5200, 0.13, 0.4), d); },
  whisper() { if (ac) { noise(3200, 0.5, 0.12); setTimeout(() => noise(2500, 0.4, 0.12), 180); } },
  mumble(k) { if (ac) for (let i = 0; i < 4; i++) setTimeout(() => tone('triangle', (170 + Math.random() * 90) * k, 150 * k, 0.09, 0.09), i * 95); },
  corrupt() { if (ac) for (const [f, d] of [[110, 0], [139, 90], [165, 180], [220, 270], [277, 360]]) setTimeout(() => tone('sawtooth', f, f * 1.01, 0.8, 0.07), d); },
  clay() { if (ac) { noise(2600, 0.14, 0.6); tone('triangle', 900, 380, 0.1, 0.25); } },
  stone() { if (ac) { noise(900, 0.2, 0.7); tone('sine', 120, 50, 0.2, 0.4); } },
  bell() { // a church bell is a stack of slightly sour partials
    if (ac) for (const [f, v, len] of [[98, 0.2, 4], [196, 0.22, 3.5], [235, 0.16, 2.6], [294, 0.1, 2], [392, 0.12, 1.6], [588, 0.05, 1]]) tone('sine', f, f * 0.997, len, v);
  },
  bleat() {
    if (!ac) return;
    const t = ac.currentTime, len = 0.65 + Math.random() * 0.35, pitch = 250 + Math.random() * 50;
    const o = ac.createOscillator(), warble = ac.createOscillator(), depth = ac.createGain();
    const trem = ac.createGain(), tremDepth = ac.createGain(), out = ac.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(pitch, t);
    o.frequency.linearRampToValueAtTime(pitch * 1.15, t + 0.12);
    o.frequency.linearRampToValueAtTime(pitch * 0.85, t + len);
    warble.frequency.value = 11; depth.gain.value = 16; tremDepth.gain.value = 0.35; trem.gain.value = 0.6;
    warble.connect(depth).connect(o.frequency); warble.connect(tremDepth).connect(trem.gain);
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(0.5, t + 0.05);
    out.gain.setValueAtTime(0.5, t + len * 0.7);
    out.gain.linearRampToValueAtTime(0, t + len);
    for (const [f, q] of [[750, 4], [1700, 6]]) { // two formants make it a "baa"
      const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
      o.connect(b).connect(trem);
    }
    trem.connect(out).connect(ac.destination);
    o.start(); warble.start(); o.stop(t + len); warble.stop(t + len);
  },
};
