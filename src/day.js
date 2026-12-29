// Dawn, day, afternoon and night: how each looks. What people do in each is in people.js.
import * as THREE from 'three';
import { DAY } from './tune.js';
import { LAMP, blob } from './build.js';

export const PARTS = ['dawn', 'day', 'afternoon', 'night'];
export const partOf = clock => PARTS[Math.floor(clock / DAY.part) % 4];
export const NEWS = {
  dawn: 'Dawn. Folk are stirring by their doors.', day: 'Day. Everyone is about, and everyone is watching.',
  afternoon: 'Afternoon. Tongues are loosening: rumours travel further.', night: "Night falls. Folk go home to bed. Whisper at their windows, or butt a door and RUN.",
};
// at: how far through the whole day. Sky, light, strength, fill light, how near the mist is, how bright the windows are.
const LOOKS = [
  [0, '#ffc3b0', '#ffc09a', 1.9, 1.35, 25, 0.75], [0.12, '#ffdcb4', '#ffe0b0', 2.3, 1.6, 70, 0.3], [0.25, '#9fd4ee', '#fff0cf', 2.6, 1.7, 130, 0], [0.5, '#9fd4ee', '#fff0cf', 2.6, 1.7, 130, 0],
  [0.62, '#f8cf8a', '#ffc978', 2.5, 1.5, 120, 0.1], [0.73, '#f0925f', '#ff9a5a', 2, 1.3, 110, 0.7], [0.79, '#31477f', '#a9c2ff', 1.2, 1.05, 90, 1], [0.95, '#31477f', '#a9c2ff', 1.2, 1.05, 90, 1], [1, '#ffc3b0', '#ffc09a', 1.9, 1.35, 25, 0.75],
].map(([at, sky, light, power, fill, mist, lamps]) => ({ at, sky: new THREE.Color(sky), light: new THREE.Color(light), power, fill, mist, lamps }));
const UNLIT = new THREE.Color('#c9b890'), LIT = new THREE.Color('#ffd98a'), BRIGHT = new THREE.Color('#ffffff'), DIM = new THREE.Color('#56679c');

export class Sky {
  constructor(scene, field, sun, hemi) {
    Object.assign(this, { scene, field, sun, hemi, lamps: 0 });
    const orb = (r, color) => { const m = new THREE.Mesh(blob(r, 2), new THREE.MeshBasicMaterial({ color, fog: false })); scene.add(m); return m; };
    this.disc = orb(20, '#fff3c0'); this.moon = orb(15, '#eef2ff');
    const at = []; for (let i = 0; i < 350; i++) { const a = Math.random() * 7, h = 0.12 + Math.random() * 0.85, r = Math.sqrt(1 - h * h); at.push(Math.cos(a) * r * 540, h * 540, Math.sin(a) * r * 540); }
    this.stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)), new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
    this.stars.frustumCulled = false; scene.add(this.stars);
    this.lights = Array.from({ length: 3 }, () => { const l = new THREE.PointLight('#ffb55a', 0, 13, 1.4); scene.add(l); return l; }); // shared by the lanterns nearest the ram
    this.offset = new THREE.Vector3();
  }
  draw(clock, ram, eye) {
    const t = clock / (DAY.part * 4) % 1, i = LOOKS.findIndex(l => l.at > t), a = LOOKS[i - 1], b = LOOKS[i], u = (t - a.at) / (b.at - a.at), mix = k => a[k] + (b[k] - a[k]) * u;
    const { scene, sun, hemi } = this; scene.background.lerpColors(a.sky, b.sky, u); scene.fog.color.copy(scene.background); scene.fog.near = mix('mist'); scene.fog.far = 300 + mix('mist');
    sun.color.lerpColors(a.light, b.light, u); sun.intensity = mix('power'); hemi.intensity = mix('fill'); this.lamps = mix('lamps');
    LAMP.color.lerpColors(UNLIT, LIT, this.lamps); this.field.clouds.material.color.lerpColors(BRIGHT, DIM, THREE.MathUtils.clamp((1.5 - hemi.intensity) / 0.45, 0, 1));
    // The sun crosses over dawn, day and afternoon, then the moon takes its turn.
    const night = t > 0.77, p = night ? (t - 0.77) / 0.23 : t / 0.77, arc = Math.PI * (0.1 + p * 0.8), at = o => o.set(Math.cos(arc), Math.sin(arc), 0.45);
    sun.position.copy(ram).add(at(this.offset).multiplyScalar(66)); sun.target.position.copy(ram);
    const orb = night ? this.moon : this.disc; this.disc.visible = !night; this.moon.visible = night; orb.position.copy(eye).add(at(this.offset).normalize().multiplyScalar(500));
    this.stars.position.copy(eye); this.stars.material.opacity = THREE.MathUtils.clamp((1.25 - hemi.intensity) / 0.2, 0, 1); this.stars.visible = this.stars.material.opacity > 0;
    const near = this.lamps > 0.05 ? this.field.lanterns.map(l => [l, (l.x - ram.x) ** 2 + (l.z - ram.z) ** 2]).sort((x, y) => x[1] - y[1]) : [];
    this.lights.forEach((l, k) => { l.intensity = near[k] ? 14 * this.lamps * THREE.MathUtils.clamp(2 - near[k][1] / 450, 0, 1) : 0; if (near[k]) l.position.copy(near[k][0]); });
  }
}
