let ac;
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
  bite() { if (ac) { noise(1800, 0.07, 0.5); tone('triangle', 420, 200, 0.08, 0.3); } },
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
