// The walled village: what stands where. North is -z; doors face +z before rotation.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { part, glow, lamp, box, cyl, blob, arch, prism, cross, bake, model } from './build.js';

export const TOWN = 120;                       // half the width of the village
export const START = { x: 0, z: 98, yaw: Math.PI }; // in the pen, looking up the road to the church
const { PI } = Math;
const TIMBER = '#5f4029', WOOD = '#a8713f', STONE = '#b7b2a6', STONE_DARK = '#918c82', STRAW = '#d9b050', GOLD = '#f0c040';
const PLASTER = ['#f3e6c8', '#efdcb4', '#e9dcc6', '#e6cfa4', '#f2dfc9'], ROOFS = ['#d2a748', '#c79a42', '#b5573c', '#a34d39', '#6f7785'];
const GLASS = ['#e8483f', '#3f7fe0', '#ffc93c', '#48b06a', '#9a58d0'];
const { cuboid, cylinder, convexHull } = RAPIER.ColliderDesc;

// Seeded, so the village is the same every time you visit.
let state = 1349;
function rnd() { state = (state + 0x6D2B79F5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const rand = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];

let field;
export const WHEAT = { x: -92, z: 92, w: 34, d: 28 };
export const inWheat = p => p.y < 1.2 && Math.abs(p.x - WHEAT.x) < WHEAT.w / 2 && Math.abs(p.z - WHEAT.z) < WHEAT.d / 2;
export const taken = []; // footprints, so grass and trees keep out of buildings and roads
function claim(x, z, w, d, ry = 0, tag = 'building') {
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
  taken.push({ tag, x, z, w: (w * c + d * s) / 2, d: (w * s + d * c) / 2 });
}
const free = (x, z, pad) => !taken.some(t => Math.abs(x - t.x) < t.w + pad && Math.abs(z - t.z) < t.d + pad);

// A model being built at the origin, then baked and set down with matching colliders.
function site(x, z, ry = 0, y = 0) {
  const g = new THREE.Group(), c = Math.cos(ry), s = Math.sin(ry);
  return {
    g,
    solid(desc, lx, ly, lz, { hard = true, rx = 0, turn = 0 } = {}) { field.fixed(desc, x + lx * c + lz * s, y + ly, z - lx * s + lz * c, ry + turn, rx, hard); },
    done() { const m = model(bake(g)); m.position.set(x, y, z); m.rotation.y = ry; field.scene.add(m); return m; },
  };
}
// A front door and a bedroom window: lx along the wall, lz out to it, y how high the window is.
function abode(x, z, ry, lz, doorX, winX, y, lift = 0.16) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (px, pz) => ({ x: x + px * c + pz * s, z: z - px * s + pz * c }); field.doors.push({ out: ry, door: at(doorX, lz + 1.1), sill: at(winX, lz + 1), pane: { ...at(winX, lz + lift), y } });
}
const roofHull = (len, depth, h) => convexHull(new Float32Array([-1, 1].flatMap(s => [s * len / 2, 0, -depth / 2, s * len / 2, 0, depth / 2, s * len / 2, h, 0])));
const spireHull = (r, h) => convexHull(new Float32Array([-r, 0, -r, r, 0, -r, -r, 0, r, r, 0, r, 0, h, 0]));

function house(x, z, ry, { w = rand(5.8, 7.2), d = 5, floors = rnd() < 0.5 ? 2 : 1, roof = pick(ROOFS), sign, shop } = {}) {
  const { g, solid, done } = site(x, z, ry), wall = pick(PLASTER);
  claim(x, z, w + 1.5, d + 1.5, ry);
  part(g, box(w + 0.15, 0.4, d + 0.15), STONE_DARK, 0, 0.2);
  let y = 0, fw = w, fd = d;
  for (let f = 0; f < floors; f++) {
    const h = f ? 2.3 : 2.6;
    if (f) { fw += 0.7; fd += 0.7; part(g, box(fw + 0.1, 0.18, fd + 0.1), TIMBER, 0, y); } // upper floors lean out over the street
    part(g, box(fw, h, fd), wall, 0, y + h / 2); solid(cuboid(fw / 2, h / 2, fd / 2), 0, y + h / 2, 0);
    const n = 4;
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) part(g, box(0.18, h, 0.1), TIMBER, -fw / 2 + 0.09 + i * (fw - 0.18) / n, y + h / 2, s * (fd / 2 + 0.02));
    for (const s of [-1, 1]) {
      part(g, box(fw, 0.16, 0.12), TIMBER, 0, y + h - 0.1, s * (fd / 2 + 0.02));
      for (const k of [-1, 1]) part(g, box(0.14, h * 0.95, 0.08), TIMBER, k * fw * 0.375, y + h / 2, -s * (fd / 2 + 0.02), 0, 0, k * s * 0.5);
      for (const zz of [-1, 0, 1]) part(g, box(0.1, h, 0.18), TIMBER, s * (fw / 2 + 0.02), y + h / 2, zz * (fd / 2 - 0.09));
    }
    for (const k of f ? [-1, 0, 1] : shop ? [-1] : [-1, 1]) {
      part(g, box(0.95, 0.95, 0.16), TIMBER, k * fw * 0.3, y + 1.45, fd / 2 + 0.03); lamp(g, box(0.75, 0.75, 0.2), '#ffffff', k * fw * 0.3, y + 1.45, fd / 2 + 0.03);
      part(g, box(0.06, 0.75, 0.24), TIMBER, k * fw * 0.3, y + 1.45, fd / 2 + 0.03);
    }
    y += h;
  }
  part(g, arch(1.15, 2.1, 0.2), '#7a4630', 0, 0, d / 2 + 0.03); cross(g, '#f3e6c8', 0, 1.1, d / 2 + 0.14, 0.4);
  part(g, box(0.34, 0.08, 0.34), TIMBER, 0.95, 2.32, d / 2 + 0.24); lamp(g, box(0.22, 0.3, 0.22), '#ffffff', 0.95, 2.13, d / 2 + 0.24); // a lantern by the door
  { const c = Math.cos(ry), s = Math.sin(ry), lz = d / 2 + 0.7; field.lanterns.push(new THREE.Vector3(x + 0.95 * c + lz * s, 2.1, z - 0.95 * s + lz * c)); }
  if (!sign || shop) abode(x, z, ry, d / 2, 0, -w * 0.3, 1.45);
  const rh = 3.1; part(g, prism(fw + 0.9, fd + 1.3, rh), roof, 0, y - 0.05); solid(roofHull(fw + 0.9, fd + 1.3, rh), 0, y - 0.05, 0, { hard: false });
  part(g, box(0.75, 2.2, 0.75), STONE_DARK, fw * 0.28, y + 2.4, -0.9);
  if (rnd() < 0.4) field.chimneys.push({ x: x + fw * 0.28 * Math.cos(ry) - 0.9 * Math.sin(ry), y: y + 3.6, z: z - fw * 0.28 * Math.sin(ry) - 0.9 * Math.cos(ry) });
  if (!shop) for (const k of [-1, 1]) { // window boxes
    const by = floors > 1 ? 3.45 : 0.9, bz = fd / 2 + 0.22; part(g, box(1, 0.2, 0.28), WOOD, k * fw * 0.3, by, bz);
    for (let i = 0; i < 4; i++) part(g, blob(0.12, 0), pick(['#e8486a', '#ffd84a', '#ffffff', '#5aa347']), k * fw * 0.3 - 0.36 + i * 0.24, by + 0.17, bz);
  }
  if (sign) { part(g, box(0.1, 0.1, 1.3), TIMBER, 1.1, 2.75, d / 2 + 0.6); part(g, box(0.1, 0.8, 0.9), sign, 1.1, 2.2, d / 2 + 0.8); part(g, blob(0.22), GOLD, 1.1, 2.2, d / 2 + 0.8); }
  if (shop) shopFront(g, w, d, shop);
  done();
}

function church(x, z, ry, { w, l, h, tw, th, spire, open = false, roof = '#5f6b7d' }) {
  const { g, solid, done } = site(x, z, ry), t = 0.8;
  claim(x, z, w + 3, l + 3, ry);
  const wall = (sx, sy, sz, px, py, pz) => { part(g, box(sx, sy, sz), STONE, px, py, pz); solid(cuboid(sx / 2, sy / 2, sz / 2), px, py, pz); };
  if (open) { // hollow, with a doorway wide enough for a ram and his camera
    const side = (w - 4.4) / 2;
    for (const s of [-1, 1]) { wall(t, h, l, s * (w - t) / 2, h / 2, 0); wall(side, h, t, s * (w - side) / 2, h / 2, (l - t) / 2); }
    wall(w, h, t, 0, h / 2, -(l - t) / 2); wall(4.4, h - 5, t, 0, (h + 5) / 2, (l - t) / 2);
    part(g, box(w - 1, 0.06, l - 0.6), '#cfc8b8', 0, 0.04); part(g, box(2.2, 0.06, l - 5), '#a5333a', 0, 0.07, 1.5);
    part(g, box(w - 1.6, 0.35, 4.5), STONE_DARK, 0, 0.17, -l / 2 + 3); solid(cuboid((w - 1.6) / 2, 0.175, 2.25), 0, 0.17, -l / 2 + 3, { hard: false });
    part(g, box(3.4, 1.2, 1.3), '#f7f0de', 0, 0.95, -l / 2 + 2.6); part(g, box(3.5, 0.12, 1.4), '#a5333a', 0, 1.56, -l / 2 + 2.6);
    solid(cuboid(1.7, 0.65, 0.65), 0, 0.95, -l / 2 + 2.6); cross(g, GOLD, 0, 1.6, -l / 2 + 2.4, 1.5);
    glow(g, arch(2.6, 5.2, 1), '#ffd873', 0, 2.8, -(l - t) / 2); cross(g, GLASS[1], 0, 3.6, -l / 2 + 0.88, 1.9);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { // pillars down the nave
      const pz = l / 2 - 5 - i * (l - 11) / 3; part(g, cyl(0.38, 0.45, h, 8), '#cdc7b9', s * (w / 2 - 1.5), h / 2, pz); solid(cylinder(h / 2, 0.4), s * (w / 2 - 1.5), h / 2, pz);
    }
    for (const s of [-1, 1]) part(g, box(0.18, 4.7, 2.1), '#7a4630', s * 2.3, 2.35, l / 2 + 1);
  } else {
    part(g, box(w, h, l), STONE, 0, h / 2); solid(cuboid(w / 2, h / 2, l / 2), 0, h / 2, 0);
    part(g, arch(w * 0.32, h * 0.62, 0.3), '#7a4630', 0, 0, l / 2);
  }
  const rh = w * 0.62; part(g, prism(l + 0.8, w + 1.2, rh), roof, 0, h - 0.05, 0, 0, PI / 2); solid(roofHull(l + 0.8, w + 1.2, rh), 0, h - 0.05, 0, { hard: false, turn: PI / 2 });
  cross(g, GOLD, 0, h + rh - 0.1, l / 2, 1.4);
  part(g, cyl(w * 0.15, w * 0.15, 0.3, 12), STONE_DARK, 0, h + rh * 0.36, l / 2 + 0.4, PI / 2);  // rose window
  for (let i = 0; i < 8; i++) glow(g, cyl(w * 0.034, w * 0.034, 0.4, 6), GLASS[i % 5], Math.cos(i * PI / 4) * w * 0.095, h + rh * 0.36 + Math.sin(i * PI / 4) * w * 0.095, l / 2 + 0.42, PI / 2);
  const bays = Math.round(l / 5);
  for (let i = 0; i < bays; i++) for (const s of [-1, 1]) {
    const bz = -l / 2 + (i + 0.5) * l / bays, px = s * (w / 2 - t / 2);
    part(g, arch(1.6, h * 0.62, t + 0.12), STONE_DARK, px, h * 0.24, bz, 0, PI / 2); glow(g, arch(1.15, h * 0.52, t + 0.26), GLASS[(i + (s > 0 ? 2 : 0)) % 5], px, h * 0.28, bz, 0, PI / 2);
    part(g, box(t + 0.34, h * 0.52, 0.09), STONE_DARK, px, h * 0.53, bz); part(g, box(t + 0.34, 0.09, 1.15), STONE_DARK, px, h * 0.5, bz);
    if (i) { const zz = bz - l / bays / 2; part(g, box(1, h * 0.8, 0.8), STONE_DARK, s * (w / 2 + 0.45), h * 0.4, zz); solid(cuboid(0.5, h * 0.4, 0.4), s * (w / 2 + 0.45), h * 0.4, zz); }
  }
  const tx = -(w + tw) / 2 + 0.3, tz = l / 2 - tw / 2 - 1; // bell tower on the front corner
  claim(x + tx * Math.cos(ry), z + tz, tw + 2, tw + 2);
  part(g, box(tw, th, tw), STONE, tx, th / 2, tz); solid(cuboid(tw / 2, th / 2, tw / 2), tx, th / 2, tz);
  for (const y of [th * 0.35, th * 0.68, th]) part(g, box(tw + 0.5, 0.4, tw + 0.5), STONE_DARK, tx, y, tz);
  for (const [dx, dz, r] of [[0, 1, 0], [0, -1, 0], [1, 0, PI / 2], [-1, 0, PI / 2]]) {
    part(g, arch(tw * 0.42, th * 0.22, 0.2), '#3a3530', tx + dx * tw / 2, th * 0.73, tz + dz * tw / 2, 0, r);
    for (const k of [-1, 1]) part(g, new THREE.ConeGeometry(0.45, 1.8, 4), STONE_DARK, tx + (dx || k) * tw / 2, th + 1, tz + (dz || k * dx) * tw / 2, 0, PI / 4);
  }
  part(g, new THREE.ConeGeometry(tw * 0.68, spire, 4), roof, tx, th + spire / 2, tz, 0, PI / 4); solid(spireHull(tw * 0.48, spire), tx, th, tz, { hard: false });
  cross(g, GOLD, tx, th + spire - 0.3, tz, 1.8);
  done();
}

function tree(x, z, solid, fruit) {
  const s = site(x, z, rand(0, 6)), k = rand(0.9, 1.5), c = pick(['#4f9e45', '#62b04b', '#3f8c40', '#7ab548']);
  part(s.g, cyl(0.2 * k, 0.32 * k, 2.4 * k, 6), TIMBER, 0, 1.2 * k);
  part(s.g, blob(1.5 * k), c, 0, 3.2 * k); part(s.g, blob(1.05 * k), c, 0.8 * k, 2.7 * k, 0.5 * k); part(s.g, blob(k), c, -0.6 * k, 3.9 * k, -0.3 * k);
  if (fruit) for (let i = 0; i < 9; i++) part(s.g, blob(0.16, 0), '#d8402f', Math.cos(i * 2.4) * 1.35 * k, (2.5 + (i % 4) * 0.4) * k, Math.sin(i * 2.4) * 1.35 * k);
  if (solid) { s.solid(cylinder(2, 0.32 * k), 0, 2, 0); claim(x, z, 1, 1, 0, 'tree'); }
  const m = s.done();
  if (solid) field.leafy(m.children[0], x, 3.1 * k, z, 2.1 * k); // these fade when they block the view
}

function haystackRamp(x, z, ry) {
  const { g, solid, done } = site(x, z, ry), len = 4.6, tilt = Math.asin(1.7 / len), run = Math.cos(tilt) * len / 2 + 1.5;
  claim(x, z, 3.5, 12, ry);
  part(g, box(3, 1.7, 3), STRAW, 0, 0.85); solid(cuboid(1.5, 0.85, 1.5), 0, 0.85, 0, { hard: false });
  part(g, box(1.8, 0.12, len), WOOD, 0, 0.8, run, tilt); solid(cuboid(0.9, 0.06, len / 2), 0, 0.8, run, { hard: false, rx: tilt });
  done();
}

function wayCross(x, z) { // roadside crosses: nobody here is ever far from a prayer
  const { g, solid, done } = site(x, z); claim(x, z, 2, 2);
  part(g, box(1.6, 0.3, 1.6), STONE_DARK, 0, 0.15); part(g, box(1.1, 0.3, 1.1), STONE, 0, 0.45); cross(g, STONE, 0, 0.6, 0, 1.7);
  solid(cuboid(0.8, 0.15, 0.8), 0, 0.15, 0, { hard: false }); solid(cuboid(0.3, 1.4, 0.3), 0, 1.4, 0); done();
}

function townWall() {
  for (const [x, z, ry] of [[0, -TOWN, 0], [TOWN, 0, -PI / 2], [0, TOWN, PI], [-TOWN, 0, PI / 2]]) {
    const { g, solid, done } = site(x, z, ry);
    part(g, box(TOWN * 2, 5, 1.6), STONE, 0, 2.5, -0.8); part(g, box(TOWN * 2, 0.35, 2), STONE_DARK, 0, 4.4, -0.8);
    for (let i = -TOWN + 1.5; i < TOWN; i += 2.5) part(g, box(1.3, 1, 1.6), STONE, i, 5.4, -0.8);
    for (let i = 0; i < 100; i++) part(g, box(rand(0.6, 1.1), 0.35, 0.1), STONE_DARK, rand(-115, 115), rand(0.4, 3.8), 0.02);
    solid(cuboid(TOWN + 1, 20, 1), 0, 20, -1); done();
  }
  const tower = (x, z, r, h) => {
    const { g, solid, done } = site(x, z); claim(x, z, r * 2 + 1, r * 2 + 1);
    part(g, cyl(r, r * 1.08, h, 12), STONE, 0, h / 2); part(g, cyl(r * 1.15, r * 1.15, 1, 12), STONE_DARK, 0, h);
    part(g, new THREE.ConeGeometry(r * 1.35, r * 1.7, 12), '#a34d39', 0, h + 0.5 + r * 0.85); solid(cylinder(h / 2, r * 1.05), 0, h / 2, 0); done();
  };
  for (const x of [-1, 1]) for (const p of [-TOWN / 3, TOWN / 3]) { tower(x * TOWN, p, 2.8, 7.5); tower(p, x * TOWN, 2.8, 7.5); }
  for (const x of [-1, 1]) { for (const z of [-1, 1]) tower(x * TOWN, z * TOWN, 3.6, 9); tower(x * 5, TOWN - 0.5, 2.4, 8.5); }
  const { g, done } = site(0, TOWN - 0.8, PI); // the gate, firmly shut
  part(g, box(8, 7.5, 1.5), STONE, 0, 3.75, -0.5); part(g, arch(4.4, 5.4, 0.3), '#33291f', 0, 0, 0.3);
  for (let i = -3; i <= 3; i++) part(g, box(0.13, 4.6, 0.14), '#575962', i * 0.58, 2.2, 0.5);
  for (let i = 0; i < 5; i++) part(g, box(4, 0.13, 0.14), '#575962', 0, 0.6 + i * 0.85, 0.52);
  cross(g, GOLD, 0, 5.7, 0.35, 1.1); done();
}

function square() {
  const c = site(0, 0); claim(0, 0, 28, 28); // market cross
  [2.4, 1.8, 1.2].forEach((r, i) => { part(c.g, cyl(r, r, 0.3, 8), i % 2 ? STONE : STONE_DARK, 0, 0.15 + i * 0.3); c.solid(cylinder(0.15, r), 0, 0.15 + i * 0.3, 0, { hard: false }); });
  part(c.g, cyl(0.3, 0.42, 3.4, 8), STONE, 0, 2.5); c.solid(cylinder(1.7, 0.36), 0, 2.5, 0); part(c.g, blob(0.5), STONE_DARK, 0, 4.2); cross(c.g, GOLD, 0, 4.4, 0, 1.7); c.done();

  const w = site(-8, 6, 0.4); // well
  part(w.g, cyl(1.1, 1.15, 1, 10), STONE, 0, 0.5); part(w.g, cyl(0.85, 0.85, 0.05, 10), '#2f5f7c', 0, 1); w.solid(cylinder(0.5, 1.1), 0, 0.5, 0);
  for (const s of [-1, 1]) part(w.g, box(0.15, 2, 0.15), TIMBER, s, 1.9); part(w.g, cyl(0.1, 0.1, 2, 6), WOOD, 0, 2.3, 0, 0, 0, PI / 2);
  part(w.g, prism(2.7, 2.2, 0.9), '#b5573c', 0, 2.8); part(w.g, cyl(0.2, 0.16, 0.35, 8), WOOD, 0, 1.7); w.done();

  const p = site(8, 6, -0.6); // pillory
  part(p.g, box(2.6, 0.5, 2), WOOD, 0, 0.25); p.solid(cuboid(1.3, 0.25, 1), 0, 0.25, 0, { hard: false });
  part(p.g, box(0.25, 2, 0.25), TIMBER, 0, 1.4); part(p.g, box(1.9, 0.6, 0.16), WOOD, 0, 2);
  for (const [x, r] of [[0, 0.17], [-0.6, 0.09], [0.6, 0.09]]) part(p.g, cyl(r, r, 0.2, 8), '#2b2018', x, 2, 0, PI / 2);
  p.solid(cuboid(0.5, 1, 0.12), 0, 1.4, 0); p.done();

  const b = site(7.5, -6.5, -0.7); // frame for the bell
  for (const s of [-1, 1]) { part(b.g, box(0.2, 2.2, 0.2), TIMBER, s * 0.95, 1.1); part(b.g, box(0.2, 0.15, 1.3), TIMBER, s * 0.95, 0.08); b.solid(cuboid(0.1, 1.1, 0.1), s * 0.95, 1.1, 0); }
  part(b.g, box(2.2, 0.2, 0.22), TIMBER, 0, 2.05); part(b.g, prism(2.6, 1.3, 0.6), '#b5573c', 0, 2.2); b.done();
}

function windmill(x, z) {
  const { g, solid, done } = site(x, z, 0.7); claim(x, z, 9, 9);
  part(g, cyl(2.1, 3.1, 8, 8), '#efe3cb', 0, 4); part(g, cyl(3.2, 3.3, 0.8, 8), STONE_DARK, 0, 0.4); solid(cylinder(4, 2.8), 0, 4, 0);
  part(g, new THREE.ConeGeometry(2.7, 2.2, 8), '#a34d39', 0, 9.1); part(g, arch(1.3, 2.3, 0.3), '#7a4630', 0, 0, 2.95); part(g, cyl(0.2, 0.2, 1.8, 6), TIMBER, 0, 7.4, 2.5, PI / 2);
  const mill = done(), sails = new THREE.Group();
  for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.z = i * PI / 2; part(arm, box(0.18, 5.6, 0.14), TIMBER, 0, 2.8); part(arm, box(1.1, 4.4, 0.07), '#f6eed8', 0.55, 3.2); sails.add(arm); }
  const spin = model(bake(sails)); spin.position.set(0, 7.4, 3.4); mill.add(spin); field.spinners.push(spin);
}

function smithy(x, z, ry) {
  const { g, solid, done } = site(x, z, ry); claim(x, z, 8, 7, ry);
  for (const sx of [-2.8, 2.8]) for (const sz of [-2, 2]) { part(g, box(0.25, 2.8, 0.25), TIMBER, sx, 1.4, sz); solid(cuboid(0.13, 1.4, 0.13), sx, 1.4, sz); }
  part(g, prism(7, 5.6, 2), '#6f7785', 0, 2.8); solid(roofHull(7, 5.6, 2), 0, 2.8, 0, { hard: false });
  part(g, box(2.4, 1.1, 1.4), STONE_DARK, -1.2, 0.55, -1.4); solid(cuboid(1.2, 0.55, 0.7), -1.2, 0.55, -1.4); part(g, box(1, 4, 1), STONE_DARK, -1.2, 3, -1.7);
  glow(g, box(1.3, 0.2, 0.7), '#ff7a2a', -1.2, 1.12, -1.05); part(g, cyl(0.35, 0.4, 0.6, 8), TIMBER, 1.2, 0.3, 0.3);
  part(g, box(1, 0.35, 0.4), '#4c4d54', 1.2, 0.78, 0.3); part(g, new THREE.ConeGeometry(0.17, 0.5, 6), '#4c4d54', 1.9, 0.82, 0.3, 0, 0, -PI / 2); solid(cuboid(0.5, 0.48, 0.3), 1.2, 0.48, 0.3); done();
}

function cloister(x, z) { // the abbey's covered walk
  const { g, solid, done } = site(x, z), r = 8; claim(x, z, 20, 20);
  for (const [ry, dx, dz] of [[0, 0, r], [PI / 2, r, 0], [PI / 2, -r, 0]]) {
    part(g, prism(r * 2 + 2.6, 3.2, 1.1), '#a34d39', dx, 3, dz, 0, ry); solid(cuboid(ry ? 1.3 : r + 1, 0.1, ry ? r + 1 : 1.3), dx, 3, dz, { hard: false });
    for (let i = -4; i <= 4; i++) { if (!dx && Math.abs(i) < 1) continue; const px = dx || i * 2, pz = dz || i * 2; part(g, cyl(0.2, 0.24, 3, 7), STONE, px, 1.5, pz); solid(cylinder(1.5, 0.22), px, 1.5, pz); }
  }
  part(g, cyl(1.4, 1.5, 0.6, 10), STONE_DARK, 0, 0.3); part(g, cyl(1.15, 1.15, 0.05, 10), '#4f9fc4', 0, 0.61); part(g, cyl(0.2, 0.3, 1.4, 8), STONE, 0, 0.9); solid(cylinder(0.3, 1.45), 0, 0.3, 0); done();
}

function flat(geo, color, x, y, z) { // paint on the ground
  const g = new THREE.Group(); part(g, geo, color, 0, 0, 0, -PI / 2);
  const m = model(bake(g)); m.position.set(x, y, z); m.children[0].castShadow = false; field.scene.add(m);
  // Nudge higher layers towards the camera, or paths flicker against the grass far away.
  if (y) m.children[0].material = Object.assign(m.children[0].material.clone(), { polygonOffset: true, polygonOffsetFactor: -y * 40, polygonOffsetUnits: -y * 1500 });
}

function countryside() {
  const { scene } = field, far = site(0, 0);
  for (let i = 0; i < 30; i++) {
    const a = i / 30 * PI * 2, d = rand(225, 275), r = rand(42, 66);
    part(far.g, blob(r, 2), pick(['#6fb54a', '#82c65a', '#65a845']), Math.cos(a) * d, -r * 0.35, Math.sin(a) * d).scale.y = rand(0.6, 0.85);
  }
  const cx = 95, cz = -215, cy = 28; // the lord's castle, watching from its hill
  part(far.g, blob(50, 2), '#6fb54a', cx, -6, cz).scale.y = 0.72; part(far.g, box(26, 10, 20), STONE_DARK, cx, cy + 4, cz); part(far.g, box(9, 22, 9), STONE_DARK, cx, cy + 11, cz - 3);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { part(far.g, cyl(3, 3.2, 17, 9), STONE_DARK, cx + s * 13, cy + 7, cz + t * 10); part(far.g, new THREE.ConeGeometry(4, 6, 9), '#a34d39', cx + s * 13, cy + 18.5, cz + t * 10); }
  part(far.g, new THREE.ConeGeometry(7.5, 8, 4), '#a34d39', cx, cy + 26, cz - 3, 0, PI / 4);
  const hills = far.done(); hills.children[0].castShadow = false;
  const sky = new THREE.Group();
  for (let i = 0; i < 18; i++) { const a = rand(0, 7), d = rand(80, 260), y = rand(70, 105); for (let j = 0; j < 4; j++) glow(sky, blob(rand(4, 8)), j % 2 ? '#ffffff' : '#f1f8fb', Math.cos(a) * d + j * 6, y + rand(-1, 1), Math.sin(a) * d + rand(-3, 3)).scale.y = 0.55; }
  field.clouds = model(bake(sky)).children[0]; field.clouds.material = field.clouds.material.clone(); scene.add(field.clouds);

  flat(new THREE.CircleGeometry(400, 48), '#7cc04f', 0, 0, 0);
  const road = (x, z, w, d, color = '#c9a873', y = 0.04) => { flat(new THREE.PlaneGeometry(w, d), color, x, y, z); claim(x, z, w, d, 0, 'road'); };
  const ground = (x, z, w, d, color) => { flat(new THREE.PlaneGeometry(w, d), color, x, 0.02, z); claim(x, z, w, d, 0, 'zone'); };
  road(0, 66, 5, 106); road(0, -25, 5, 24); road(-62.5, 0, 103, 4.4); road(62.5, 0, 103, 4.4); road(-50, -16, 4, 28); road(50, 17, 4, 30); road(-50, 22, 4, 40);
  road(30, 38.5, 34, 3.4); road(21, -68, 82, 4); road(-74, -40, 4, 76);
  ground(91, 61, 46, 92, '#97794f'); road(80, 54, 4.4, 104, '#7d6040'); road(102, 61, 3.2, 86, '#7d6040', 0.045); road(74, 60, 56, 3.6, '#7d6040', 0.05); // the poor quarter's mud
  road(70, -56, 5, 108, '#bdb8ac'); road(86, -62, 24, 4.4, '#bdb8ac', 0.045); flat(new THREE.CircleGeometry(10, 24), '#cbc6ba', 70, 0.06, -62); // the rich quarter's paving
  ground(-94, -74, 34, 44, '#c2a06c'); ground(38, 88, 42, 38, '#a3c25e'); ground(-94, 0, 46, 48, '#b59a6c');
  flat(new THREE.CircleGeometry(14.5, 24), '#b9ae9a', 0, 0.06, 0); flat(new THREE.RingGeometry(9.5, 10, 24), '#a0957f', 0, 0.08, 0);
  flat(new THREE.PlaneGeometry(14, 14), '#8a6240', -28, 0.02, 58); claim(-28, 58, 15, 15, 0, 'zone');
}

function plants() {
  for (let i = 0, n = 0; i < 2500 && n < 95; i++) { const x = rand(-115, 115), z = rand(-115, 115); if (free(x, z, 2.6)) { tree(x, z, true); n++; } }
  for (let i = 0; i < 60; i++) { const a = rand(0, 7), d = rand(178, 205); tree(Math.cos(a) * d, Math.sin(a) * d); }
  const o = new THREE.Object3D();
  const scatter = (geo, color, n, y) => {
    const mats = []; for (let i = 0; i < n * 3 && mats.length < n; i++) {
      const x = rand(-119, 119), z = rand(-119, 119); if (!free(x, z, 0.1)) continue;
      o.position.set(x, y, z); o.rotation.y = rand(0, 6); o.scale.setScalar(rand(0.7, 1.5)); o.updateMatrix(); mats.push(o.matrix.clone());
    }
    const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color, flatShading: true }), mats.length);
    mats.forEach((v, i) => m.setMatrixAt(i, v)); m.receiveShadow = true; field.scene.add(m);
  };
  scatter(new THREE.ConeGeometry(0.07, 0.3, 3, 1, true), '#5da83f', 11000, 0.13); scatter(new THREE.ConeGeometry(0.09, 0.22, 3, 1, true), '#93d566', 6000, 0.1);
  for (const c of ['#ffffff', '#ffd84a', '#ec6f8e', '#9d7be0']) scatter(blob(0.09, 0), c, 500, 0.2);
}

// ---- Shops ----
export function icon(g, kind, x, y, z) { // the picture on a hanging sign, for people who can't read
  const p = (geo, c, dy = 0, dz = 0, rx = 0, sy = 1) => { part(g, geo, c, x, y + dy, z + dz, rx).scale.y = sy; };
  if (kind === 'bread') { p(blob(0.3), '#c98a3f', 0, 0, 0, 0.65); p(box(0.62, 0.05, 0.08), '#f0cf94', 0.05); }
  if (kind === 'boot') { p(box(0.2, 0.5, 0.2), '#5b3a22', 0.05, -0.1); p(box(0.2, 0.18, 0.48), '#5b3a22', -0.18, 0.06); }
  if (kind === 'meat') { p(blob(0.25), '#c9574c', 0, -0.08); p(box(0.12, 0.1, 0.4), '#f6eed8', 0, 0.25); }
  if (kind === 'potion') { p(blob(0.24), '#48b06a', -0.1); p(cyl(0.08, 0.08, 0.3, 6), '#48b06a', 0.18); p(cyl(0.1, 0.1, 0.08, 6), '#a8713f', 0.34); }
  if (kind === 'shears') { for (const s of [-1, 1]) p(box(0.18, 0.65, 0.1), '#70747d', 0, 0, s * 0.45); }
  if (kind === 'candle') { p(cyl(0.1, 0.1, 0.5, 6), '#f6eed8', -0.08); p(blob(0.12, 0), '#ff9a2e', 0.28, 0, 0, 1.4); }
  if (kind === 'fish') { p(blob(0.24), '#5f93b8', 0, 0.08, 0, 0.7); p(new THREE.ConeGeometry(0.2, 0.3, 4), '#5f93b8', 0, -0.25, PI / 2); }
  if (kind === 'book') { p(box(0.2, 0.55, 0.42), '#8e2f3a'); p(box(0.24, 0.45, 0.06), GOLD, 0, 0.12); }
}
const SHOPS = {
  bread: ['#dfa833', '#c98a3f'], boot: ['#7d5230', '#5b3a22'], meat: ['#c8433b', '#c9574c'], potion: ['#48b06a', '#7fd09a'],
  shears: ['#9a58d0', '#d24f86'], candle: ['#f0c040', '#f6eed8'], fish: ['#3f6fb0', '#8fb8d0'], book: ['#8e2f3a', '#e8dcc0'],
};
function shopFront(g, w, d, kind) {
  const [cloth, goods] = SHOPS[kind], x = w * 0.3, z = d / 2;
  part(g, box(2, 1.15, 0.12), '#3a2a1c', x, 1.55, z + 0.02); part(g, box(2.2, 0.12, 0.9), WOOD, x, 0.95, z + 0.45); part(g, box(2.1, 0.8, 0.1), TIMBER, x, 0.5, z + 0.8);
  for (let i = 0; i < 5; i++) part(g, box(0.46, 0.07, 1.4), i % 2 ? '#f6eed8' : cloth, x - 0.92 + i * 0.46, 2.32, z + 0.6, 0.35);
  for (let i = 0; i < 7; i++) part(g, blob(0.15, 0), goods, x - 0.8 + (i % 4) * 0.52, 1.13, z + (i < 4 ? 0.6 : 0.3));
  part(g, box(0.09, 0.09, 1.5), TIMBER, -w * 0.12 - 0.5, 3, z + 0.9); part(g, box(0.1, 1.05, 1.05), '#ead9b0', -w * 0.12 - 0.5, 2.4, z + 1.05); icon(g, kind, -w * 0.12 - 0.5, 2.4, z + 1.05);
}

// ---- Rich ----
function mansion(x, z, ry, { w = 10.5, d = 8, wall = '#e8dfca', roof = '#46617d', cloth = '#8e2f3a' } = {}) {
  const { g, solid, done } = site(x, z, ry), H = 8.8; claim(x, z, w + 1, d + 1, ry);
  part(g, box(w, 3, d), STONE, 0, 1.5); part(g, box(w - 0.1, H - 3, d - 0.1), wall, 0, 3 + (H - 3) / 2); solid(cuboid(w / 2, H / 2, d / 2), 0, H / 2, 0);
  for (const y of [3, 5.9, H]) part(g, box(w + 0.4, 0.28, d + 0.4), '#f7f1e3', 0, y);
  for (const f of [0, 1, 2]) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const px = (i - 1.5) * w * 0.235; if (!f && s > 0 && (i === 1 || i === 2)) continue;
    part(g, arch(1.25, 2, 0.16), '#f7f1e3', px, 0.65 + f * 2.9, s * d / 2); part(g, arch(0.95, 1.65, 0.24), '#7fb4d6', px, 0.8 + f * 2.9, s * d / 2); part(g, box(0.07, 1.6, 0.3), '#f7f1e3', px, 1.6 + f * 2.9, s * d / 2);
  }
  part(g, arch(2.2, 2.75, 0.3), GOLD, 0, 0.1, d / 2); part(g, arch(1.8, 2.45, 0.4), '#4a2f63', 0, 0.1, d / 2); abode(x, z, ry, d / 2, 0, -w * 0.3525, 1.7); part(g, box(3.2, 0.2, 1.4), '#f7f1e3', 0, 0.1, d / 2 + 0.7); // front door
  part(g, box(3.6, 0.2, 1.2), '#f7f1e3', 0, 3.2, d / 2 + 0.6); for (let i = -4; i <= 4; i++) part(g, box(0.1, 0.8, 0.1), GOLD, i * 0.42, 3.7, d / 2 + 1.1); part(g, box(3.6, 0.1, 0.16), GOLD, 0, 4.1, d / 2 + 1.1);
  for (const s of [-1, 1]) { part(g, box(0.9, 2.9, 0.08), cloth, s * w * 0.12, 7.2, d / 2 + 0.25); part(g, blob(0.25, 0), GOLD, s * w * 0.12, 7.4, d / 2 + 0.3); }
  const rh = w * 0.48; part(g, prism(d, w + 0.4, rh), roof, 0, H + 0.1, 0, 0, PI / 2); solid(roofHull(d, w + 0.4, rh), 0, H + 0.1, 0, { hard: false, turn: PI / 2 });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) part(g, box(w * (1 - i / 6.3) + 0.3, rh / 5.6, 0.5), i % 2 ? '#f7f1e3' : wall, 0, H + 0.25 + (i + 0.5) * rh / 5.6, s * d / 2); // stepped gables
  part(g, box(1, 3.4, 1), STONE_DARK, w * 0.3, H + 3, -1); part(g, blob(0.3), GOLD, 0, H + rh + 0.9, d / 2); done();
}
function manor(x, z, ry) {
  const { g, solid, done } = site(x, z, ry); claim(x, z, 26, 13, ry);
  part(g, box(20, 9, 10), '#e8dfca', 0, 4.5); solid(cuboid(10, 4.5, 5), 0, 4.5, 0); part(g, box(20.5, 0.4, 10.5), '#f7f1e3', 0, 4.6); part(g, box(20.6, 0.5, 10.6), '#f7f1e3', 0, 9);
  part(g, prism(20.6, 11, 5), '#7c2f3c', 0, 9.2); solid(roofHull(20.6, 11, 5), 0, 9.2, 0, { hard: false });
  for (const s of [-1, 1]) { part(g, cyl(2.5, 2.7, 13, 12), STONE, s * 10, 6.5, 4); solid(cylinder(6.5, 2.6), s * 10, 6.5, 4); part(g, new THREE.ConeGeometry(3.2, 6, 12), '#7c2f3c', s * 10, 16, 4); part(g, blob(0.4), GOLD, s * 10, 19.1, 4); part(g, box(0.1, 1.4, 2), GOLD, s * 10, 20, 4.8); }
  for (const y of [0.9, 5.4]) for (const px of [-6.4, -3.9, 3.9, 6.4, ...(y > 1 ? [-1.3, 1.3] : [])]) { part(g, arch(1.6, 2.8, 0.2), '#f7f1e3', px, y, 5); part(g, arch(1.25, 2.4, 0.3), '#7fb4d6', px, y + 0.15, 5); part(g, box(0.08, 2.3, 0.36), '#f7f1e3', px, y + 1.2, 5); }
  part(g, arch(3.2, 4.2, 0.5), GOLD, 0, 0, 5); part(g, arch(2.7, 3.8, 0.65), '#4a2f63', 0, 0, 5); done();
}
function fountain(x, z) {
  const { g, solid, done } = site(x, z); claim(x, z, 7, 7);
  part(g, cyl(3.2, 3.4, 0.8, 12), '#e4dfd3', 0, 0.4); part(g, cyl(2.8, 2.8, 0.05, 12), '#4fa8d6', 0, 0.81); part(g, cyl(0.45, 0.6, 2.4, 8), '#e4dfd3', 0, 1.4); part(g, cyl(1.5, 0.5, 0.5, 12), '#e4dfd3', 0, 2.5); part(g, cyl(1.3, 1.3, 0.05, 12), '#4fa8d6', 0, 2.76);
  part(g, cyl(0.2, 0.3, 1, 8), '#e4dfd3', 0, 3.1); part(g, blob(0.4), GOLD, 0, 3.8); solid(cylinder(0.4, 3.3), 0, 0.4, 0); solid(cylinder(1.4, 0.7), 0, 1.4, 0); done();
}
function garden(x, z) { // clipped hedges you can hop over
  const { g, solid, done } = site(x, z); claim(x, z, 18, 18, 0, 'zone');
  for (const s of [-1, 1]) for (const t of [-1, 1]) for (const [sx, sz, px, pz] of [[6.5, 0.9, 4.75, 8], [0.9, 6.5, 8, 4.75], [4, 0.8, 4.5, 2.4], [0.8, 4, 2.4, 4.5]]) { part(g, box(sx, 0.9, sz), '#3f8a3c', s * px, 0.45, t * pz); solid(cuboid(sx / 2, 0.45, sz / 2), s * px, 0.45, t * pz, { hard: false }); }
  for (let i = 0; i < 40; i++) part(g, blob(0.2, 0), pick(['#e8486a', '#ffffff', '#9a58d0', '#ffd84a']), pick([-1, 1]) * rand(3.6, 7), 0.15, pick([-1, 1]) * rand(3.6, 7)); done();
}

// ---- Poor ----
function hovel(x, z, ry) {
  const s = site(x, z, ry), w = rand(3.4, 4.7), d = rand(3.1, 3.7), h = rand(1.8, 2.15), wall = pick(['#a58a63', '#8f7653', '#9c8560', '#7f6a4c']), thatch = pick(['#9a8347', '#857343', '#a3904f']);
  claim(x, z, w + 0.8, d + 0.8, ry); const g = new THREE.Group(); s.g.add(g); g.rotation.z = rand(-0.06, 0.06); // nothing here stands straight
  part(g, box(w, h + 0.3, d), wall, 0, h / 2 - 0.1); s.solid(cuboid(w / 2, h / 2, d / 2), 0, h / 2, 0);
  for (let i = 0; i < 6; i++) part(g, box(rand(0.4, 1), rand(0.3, 0.6), 0.06), pick(['#6f5b3f', '#b59c74', '#8a6f4a']), rand(-w * 0.38, w * 0.38), rand(0.3, h - 0.4), pick([-1, 1]) * d / 2, 0, 0, rand(-0.2, 0.2));
  for (const k of [-1, 1]) part(g, box(0.14, h + 0.2, 0.14), TIMBER, k * w / 2, h / 2, d / 2, 0, 0, rand(-0.05, 0.05));
  part(g, box(0.85, 1.5, 0.1), '#4a3524', -w * 0.18, 0.75, d / 2 + 0.03, 0, 0, rand(-0.06, 0.06)); part(g, box(0.5, 0.45, 0.1), '#2b2018', w * 0.28, 1.2, d / 2 + 0.03); abode(x, z, ry, d / 2, -w * 0.18, w * 0.28, 1.2, 0.1); part(g, box(0.62, 0.09, 0.14), TIMBER, w * 0.28, 1.2, d / 2 + 0.05, 0, 0, 0.6);
  part(g, prism(w + 0.7, d + 1, 1.8), thatch, 0, h - 0.12); s.solid(roofHull(w + 0.7, d + 1, 1.8), 0, h - 0.12, 0, { hard: false });
  for (let i = 0; i < 4; i++) part(g, blob(rand(0.3, 0.5), 0), thatch, rand(-w / 2, w / 2), h + 0.25, pick([-1, 1]) * (d / 2 + 0.05)).scale.y = 0.5;
  part(g, box(1, 0.07, 0.8), WOOD, rand(-1, 1), h + 0.75, d * 0.34, 0.8, rand(-0.3, 0.3)); s.done();
}

// ---- Halls, crafts and curiosities ----
function hall(x, z, ry, { w, d, h, wall = STONE, roof = '#6f7785', rh = d * 0.5, door = 2, stilts = 0, crossed = false }) {
  const { g, solid, done } = site(x, z, ry); claim(x, z, w + 1, d + 1, ry);
  if (stilts) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { part(g, cyl(0.2, 0.35, stilts, 6), STONE_DARK, sx * w * 0.4, stilts / 2, sz * d * 0.35); part(g, cyl(0.5, 0.4, 0.2, 8), STONE_DARK, sx * w * 0.4, stilts, sz * d * 0.35); }
  part(g, box(w, h, d), wall, 0, stilts + h / 2); solid(cuboid(w / 2, (h + stilts) / 2, d / 2), 0, (h + stilts) / 2, 0);
  const n = Math.max(2, Math.round(w / 2.6)); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) part(g, box(0.3, h, 0.24), wall === STONE ? STONE_DARK : TIMBER, -w / 2 + 0.15 + i * (w - 0.3) / n, stilts + h / 2, s * d / 2);
  if (h > 3.4) for (let i = 0; i < n; i++) { const px = -w / 2 + (i + 0.5) * w / n; if (Math.abs(px) < door * 0.8) continue; part(g, arch(0.9, 1.7, 0.2), '#33404d', px, h * 0.4, d / 2); }
  part(g, arch(door, Math.min(h * 0.85, door * 1.5), 0.3), '#7a4630', 0, stilts, d / 2);
  part(g, prism(w + 0.9, d + 1.2, rh), roof, 0, stilts + h - 0.05); solid(roofHull(w + 0.9, d + 1.2, rh), 0, stilts + h - 0.05, 0, { hard: false });
  if (!stilts && w < 23) abode(x, z, ry, d / 2, 0, -Math.max(door * 1.05, w * 0.32), 1.5);
  if (crossed) for (const s of [-1, 1]) cross(g, GOLD, s * (w / 2 + 0.2), stilts + h + rh - 0.1, 0, 1.2); done();
}
function round(x, z, r, h, { wall = STONE, roof = '#a34d39', holes = false } = {}) { // dovecote or gaol
  const { g, solid, done } = site(x, z); claim(x, z, r * 2 + 1, r * 2 + 1);
  part(g, cyl(r, r * 1.08, h, 12), wall, 0, h / 2); part(g, new THREE.ConeGeometry(r * 1.3, r * 1.3, 12), roof, 0, h + r * 0.65); solid(cylinder(h / 2, r * 1.04), 0, h / 2, 0); part(g, arch(1.1, 2, 0.3), '#4a3524', 0, 0, r * 1.03);
  for (let j = 0; j < (holes ? 3 : 1); j++) for (let i = 0; i < 8; i++) { const a = i * PI / 4 + j * 0.4; part(g, box(holes ? 0.35 : 0.7, holes ? 0.35 : 0.9, 0.2), '#2b2018', Math.sin(a) * r * 1.01, h * 0.6 + j * 0.8, Math.cos(a) * r * 1.01, 0, a); }
  done();
}
function stables(x, z, ry) {
  const { g, solid, done } = site(x, z, ry); claim(x, z, 15, 6, ry); part(g, box(14, 2.8, 0.2), WOOD, 0, 1.4, -2.3); solid(cuboid(7, 1.4, 0.1), 0, 1.4, -2.3);
  for (let i = 0; i <= 4; i++) { const px = -7 + i * 3.5; part(g, box(0.25, 2.8, 0.25), TIMBER, px, 1.4, 2.2); solid(cuboid(0.12, 1.4, 0.12), px, 1.4, 2.2); part(g, box(0.12, 1.4, 4.4), WOOD, px, 0.7); solid(cuboid(0.06, 0.7, 2.2), px, 0.7, 0); if (i < 4) part(g, box(2.8, 0.25, 1.6), STRAW, px + 1.75, 0.12, -1.3); }
  part(g, prism(15, 6, 2), STRAW, 0, 2.8); solid(roofHull(15, 6, 2), 0, 2.8, 0, { hard: false }); done();
}
function vats(x, z, colors) {
  const { g, solid, done } = site(x, z); claim(x, z, colors.length * 2.6 + 1, 3, 0);
  colors.forEach((c, i) => { const px = (i - (colors.length - 1) / 2) * 2.6; part(g, cyl(1.1, 1, 0.9, 10), WOOD, px, 0.45); part(g, cyl(1.14, 1.12, 0.1, 10), '#4c4d54', px, 0.7); part(g, cyl(0.95, 0.95, 0.05, 10), c, px, 0.91); solid(cylinder(0.45, 1.1), px, 0.45, 0); }); done();
}
function kiln(x, z) {
  const { g, solid, done } = site(x, z, PI); claim(x, z, 5, 5); part(g, blob(2.2), '#a65a3f', 0, 0.9); part(g, cyl(0.45, 0.6, 2.4, 8), '#8a4a35', 0, 3.4); glow(g, arch(1.1, 1.1, 0.3), '#ff8a30', 0, 0.1, 2.05); solid(cylinder(1.4, 1.95), 0, 1.4, 0); done();
}
function tent(x, z, r, a, b) {
  const { g, solid, done } = site(x, z); claim(x, z, r * 2 + 0.6, r * 2 + 0.6); const n = 12, t = PI * 2 / n;
  for (let i = 0; i < n; i++) { const c = i % 2 ? b : a; part(g, new THREE.CylinderGeometry(r, r * 1.05, 2.3, 1, 1, true, i * t, t), c, 0, 1.15); part(g, new THREE.CylinderGeometry(0.02, r * 1.15, 2.6, 1, 1, true, i * t, t), c, 0, 3.55); }
  part(g, arch(1.2, 2, 0.2), '#3a2a1c', 0, 0, r); part(g, box(0.08, 1.2, 0.08), TIMBER, 0, 5.2); part(g, box(0.9, 0.45, 0.05), a, 0.45, 5.5); solid(cylinder(1.15, r), 0, 1.15, 0); done();
}
function maypole(x, z) {
  const { g, solid, done } = site(x, z); claim(x, z, 2, 2); part(g, cyl(0.12, 0.18, 8, 8), '#f6eed8', 0, 4); solid(cylinder(4, 0.18), 0, 4, 0); part(g, new THREE.TorusGeometry(0.8, 0.12, 5, 12), '#5aa347', 0, 7.4, 0, PI / 2);
  for (let i = 0; i < 10; i++) { const a = i * PI / 5; part(g, box(0.14, 8, 0.03), GLASS[i % 5], Math.sin(a) * 1.7, 4.2, Math.cos(a) * 1.7, -Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42); } done();
}
function pond(x, z, r) {
  claim(x, z, r * 2 + 1, r * 2 + 1, 0, 'zone'); flat(new THREE.CircleGeometry(r, 18), '#4a9cc9', x, 0.05, z); const { g, done } = site(x, z);
  for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2; part(g, blob(rand(0.3, 0.55), 0), i % 2 ? STONE : STONE_DARK, Math.cos(a) * r, 0.08, Math.sin(a) * r).scale.y = 0.4; }
  for (let i = 0; i < 9; i++) { const a = rand(0, 6), d = rand(1, r - 1.5); part(g, cyl(0.4, 0.4, 0.03, 7), '#4f9440', Math.cos(a) * d, 0.08, Math.sin(a) * d); part(g, blob(0.12, 0), '#f3b6cc', Math.cos(a) * d, 0.17, Math.sin(a) * d); } done();
}
function wheat(x, z, w, d) {
  claim(x, z, w, d, 0, 'zone'); flat(new THREE.PlaneGeometry(w, d), '#b8923f', x, 0.03, z); const { g, done } = site(x, z);
  for (let i = -w / 2 + 0.6; i < w / 2; i += 0.9) for (let j = -d / 2 + 0.6; j < d / 2; j += 0.75) part(g, new THREE.ConeGeometry(0.2, 1, 4, 1, true), pick(['#e3bb4a', '#d6ab3c', '#eecb62']), i + rand(-0.15, 0.15), 0.5, j + rand(-0.15, 0.15), rand(-0.12, 0.12), 0, rand(-0.12, 0.12)); done();
}

function bunting(x1, z1, x2, z2, y) {
  const { g, done } = site(0, 0), n = 14, a = Math.atan2(x2 - x1, z2 - z1), flag = new THREE.ConeGeometry(0.24, 0.5, 3);
  for (let i = 0; i <= n; i++) { const u = i / n; part(g, flag, GLASS[i % 5], x1 + (x2 - x1) * u, y - Math.sin(u * PI) * 1.1, z1 + (z2 - z1) * u, PI, a).scale.z = 0.15; }
  done();
}
function rooftops() { // ways up, and ways across
  haystackRamp(-14.4, 83.5, -PI / 2); haystackRamp(31, 50.4, 0); haystackRamp(91, 104, 0);
  const { g, solid, done } = site(0, 0);
  part(g, box(1.8, 0.2, 1.4), WOOD, -9, 6.6, 78.2); solid(cuboid(0.9, 0.1, 0.7), -9, 6.6, 78.2, { hard: false }); // a ledge between two shops
  part(g, box(18, 0.16, 1.3), WOOD, 0, 8, 74); solid(cuboid(9, 0.08, 0.65), 0, 8, 74, { hard: false }); // a plank over Gate Street
  for (let i = 0; i < 9; i++) part(g, box(0.1, 0.05, 1.5), TIMBER, -8 + i * 2, 8.1, 74); done();
}

const ROWS = [-30, -45, -80, -95];
function districts() {
  // Gate Street: the shops
  Object.keys(SHOPS).forEach((shop, i) => house(i % 2 ? 9 : -9, 55 + Math.floor(i / 2) * 9.5, i % 2 ? -PI / 2 : PI / 2, { shop, floors: i % 3 ? 2 : 1, w: 7 }));
  house(-19, 98, PI / 2, { w: 12, d: 8, floors: 3, sign: '#8e2f3a', roof: '#a34d39' }); // the inn
  for (const [x, z, r] of [[21, 32, 0], [31, 32, 0], [21, 45, PI], [31, 45, PI], [-22, 31, 0], [-33, 31, 0]]) house(x, z, r, x === 31 && r ? { floors: 1 } : {});
  for (const x of [94, 106]) { house(x, -8, 0); house(x, 8, PI); }
  rooftops(); for (const z of [59.5, 69, 79, 89]) bunting(-6.2, z, 6.2, z, 5.6);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; bunting(0, 0, Math.sin(a) * 13, Math.cos(a) * 13, 4.9); }
  // Goldcrop: the rich
  const looks = [['#e8dfca', '#46617d', '#8e2f3a'], ['#c9705a', '#4c5a52', '#3f6fb0'], ['#b9cbd1', '#7c2f3c', '#dfa833'], ['#ecd9a0', '#46617d', '#4a2f63'], ['#d9a58f', '#3f5a4a', '#8e2f3a']];
  ROWS.forEach((z, i) => [[56, PI / 2], [84, -PI / 2]].forEach(([x, r], j) => { const [wall, roof, cloth] = looks[(i * 2 + j) % 5]; mansion(x, z, r, { wall, roof, cloth }); }));
  fountain(70, -62); manor(106, -62, -PI / 2); garden(104, -92); garden(104, -32);
  // The Dregs: the poor
  for (const [x, r] of [[75, PI / 2], [85, -PI / 2], [97, PI / 2], [107, -PI / 2]]) for (let i = 0; i < 10; i++) { const z = 21 + i * 8.5; if (Math.abs(z - 60) < 5 || rnd() < 0.12) continue; hovel(x + rand(-0.4, 0.4), z + rand(-0.8, 0.8), r + rand(-0.12, 0.12)); }
  const heap = site(91, 61); claim(91, 61, 5, 5); for (let i = 0; i < 26; i++) part(heap.g, blob(rand(0.3, 0.8), 0), pick(['#6b5a3a', '#7d6b45', '#59633a', '#8b7a55']), rand(-1.8, 1.8), rand(0, 0.9), rand(-1.8, 1.8)); heap.solid(cylinder(0.45, 1.7), 0, 0.45, 0, { hard: false }); heap.done();
  // Tanners' End: the crafts
  stables(-84, -10, 0); hall(-98, -9, 0, { w: 11, d: 7, h: 3.2, wall: '#c9a87c', roof: '#a34d39' }); vats(-98, -17, ['#6b4a2c', '#8a6238', '#4c3a28', '#7d6b45']);
  kiln(-80, 10); hall(-96, 10, PI, { w: 11, d: 7, h: 3.2, wall: '#e6cfa4', roof: '#6f7785' }); vats(-96, 18.5, ['#c8433b', '#3f6fb0', '#dfa833', '#9a58d0']);
  hall(-111, 10, PI, { w: 6, d: 5, h: 2.6, stilts: 1.2, wall: WOOD, roof: STRAW, door: 1.2 }); round(-111, -12, 2.6, 6, { wall: '#efe3cb', holes: true });
  // The Muster Yard: soldiers
  hall(-94, -104, 0, { w: 24, d: 8, h: 5 }); round(-113, -78, 3, 9); round(-33, -92, 3.4, 9);
  const rail = site(-94, -70); claim(-94, -70, 20, 1); for (let i = 0; i < 10; i++) part(rail.g, box(2, 0.9, 0.16), i % 2 ? '#f6eed8' : '#c8433b', -9 + i * 2, 0.55); rail.solid(cuboid(10, 0.5, 0.1), 0, 0.5, 0); rail.done();
  // Bishop's Close
  hall(0, -92, 0, { w: 22, d: 10, h: 6, roof: '#4a2f63', door: 2.6, crossed: true }); hall(32, -92, 0, { w: 14, d: 8, h: 4.6, wall: '#b9614a', roof: '#46617d', crossed: true });
  // The Fairground
  tent(24, 77, 3, '#c8433b', '#f6eed8'); tent(52, 77, 3, '#3f6fb0', '#f6eed8'); tent(24, 100, 3, '#dfa833', '#48b06a'); tent(52, 100, 3, '#9a58d0', '#f6eed8'); tent(38, 103, 2.4, '#d24f86', '#ffd84a'); maypole(38, 88);
  // Southfields: the farms
  hall(-88, 62, 0, { w: 16, d: 9, h: 4, wall: WOOD, roof: STRAW, door: 3.4, rh: 5.5 }); wheat(WHEAT.x, WHEAT.z, WHEAT.w, WHEAT.d); pond(-34, 92, 8);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) tree(-66 + j * 6, 78 + i * 8, true, true);
}

export const STACKS = [[17, 12], [-18, 10], [-14.5, 53], [15, 70], [15, 88], [63, -24], [92, -46], [62, -104], [90, 25], [91, 74], [111, 57], [-70, -24], [-88, -34], [-74, -66], [24, -73], [-18, -74], [-27, 38], [43, 30], [38, 54], [-74, 58], [-106, 70], [56, 88], [28, -31], [-28, -32]];
function fillDistricts(f, pyramid) {
  for (const [x, z] of STACKS) f.spawn('stack', x, z); // somewhere to hide
  const row = (kind, x, z, n, dx, dz = 0, ry = 0) => { for (let i = 0; i < n; i++) f.spawn(kind, x + i * dx, z + i * dz, { ry }); };
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { f.spawn('basket', s * 5.2, 51.5 + i * 9.5); f.spawn(i % 2 ? 'sack' : 'crate', s * 5.2, 52.5 + i * 9.5); }
  for (const z of ROWS) for (const [x, r] of [[63, PI / 2], [77, -PI / 2]]) for (const s of [-1, 1]) f.spawn('topiary', x, z + s * 2.6, { ry: r });
  for (const [x, z] of [[63.5, -55.5], [76.5, -55.5], [63.5, -68.5], [76.5, -68.5], [104, -92], [104, -32]]) f.spawn('statue', x, z, { ry: x === 104 ? -PI / 2 : Math.atan2(70 - x, -62 - z) });
  for (const z of [-92, -32]) for (const s of [-1, 1]) for (const t of [-1, 1]) f.spawn('topiary', 104 + s * 5, z + t * 5);
  row('pot', 95.5, -57, 2, 0, -10);
  for (let i = 0; i < 9; i++) f.spawn('laundry', 91, 25 + i * 8.5 + (i > 3 ? 4 : 0));
  for (const [x, z] of [[78, 30], [82.5, 47], [99.5, 35], [104.6, 72], [78, 80], [82.5, 90], [99.5, 97]]) f.spawn('barrel', x, z);
  for (const [x, z] of [[77.8, 40], [104.5, 48], [99.6, 84]]) f.spawn('pot', x, z);
  for (let i = 0; i < 2; i++) { row('fence', 109.5, 109 + i * 6, 3, 2); row('fence', 107.8 + i * 7.2, 111, 2, 0, 2, PI / 2); } f.spawn('trough', 111.5, 112);
  for (let r = 0; r < 4; r++) row('pot', -87.5, 8 + r * 1.1, 4, 1.05); // the potter's whole week
  row('trough', -87, -4.5, 3, 3.5); row('hay', -86, -14.5, 3, 1.6); row('sack', -107, 7, 3, 0, 1.1); f.spawn('cart', -98, -3.6, { ry: 1.4 });
  row('target', -106, -92, 6, 4.6); row('dummy', -104, -60, 6, 4); pyramid('barrel', -80, -92, 3, 0.95, 1.01);
  for (const [x, z, k] of [[28, 88, 'stallRed'], [48, 88, 'stallBlue'], [33, 78, 'stallGold'], [43, 78, 'stallRed']]) f.spawn(k, x, z, { ry: Math.atan2(38 - x, 88 - z) });
  pyramid('barrel', 36.5, 97, 3, 0.95, 1.01); row('basket', 30, 94, 3, 1.2); row('target', 44, 95, 2, 3);
  row('sack', -82, 68.5, 4, 1); f.spawn('scarecrow', -92, 92); f.spawn('scarecrow', -82, 98); f.spawn('cart', -72, 70, { ry: 0.6 }); row('basket', -63, 82, 3, 0, 8);
  for (let r = 0; r < 3; r++) row('cabbage', -9, -80 + r * 2.5, 8, 2.5); // the bishop's kitchen garden
  row('statue', -14, -83, 2, 28); row('barrel', -13, 91, 3, 0, 1.1); row('barrel', -13, 102, 2, 0, 1.1);
}

// ---- Names, shown as you wander in ----
const PLACES = [ // name, x from, x to, z from, z to; first match wins
  ['Market Square', -16, 16, -16, 16], ['The Great Church', -14, 26, -66, -20], ['Gate Street', -15, 15, 48, 120], ['The Fairground', 15, 62, 68, 120],
  ['Goldcrop', 48, 120, -120, -14], ['The Dregs', 67, 120, 13, 120], ['The Abbey', -66, -26, -66, -34], ['The Muster Yard', -120, -76, -120, -34],
  ["Tanners' End", -120, -70, -26, 30], ["Bishop's Close", -45, 47, -120, -66], ['Southfields', -120, -20, 48, 120], ['The Old Town', -70, 120, -34, 68],
];
export const placeName = (x, z) => PLACES.find(p => x > p[1] && x < p[2] && z > p[3] && z < p[4])?.[0] ?? '';

// ---- Where the buildings go ----
export function buildVillage(f) {
  field = f;
  f.fixed(cuboid(170, 1, 170), 0, -1, 0);
  countryside(); townWall(); square();
  church(0, -50, 0, { w: 14, l: 28, h: 9, tw: 6.5, th: 18, spire: 13, open: true });       // the great church
  church(-52, -52, 0, { w: 9, l: 20, h: 7, tw: 4.5, th: 12, spire: 5, roof: '#a34d39' }); cloister(-36, -52); // the abbey
  church(52, 48, 0, { w: 6.5, l: 11, h: 4.5, tw: 3, th: 7, spire: 5, roof: '#a34d39' });     // the little chapel
  const lamp = new THREE.PointLight('#ffcf80', 90, 26); lamp.position.set(0, 6.5, -54); f.scene.add(lamp);

  for (const x of [-31, -21.5, -11.5, 11.5, 21.5, 31]) { house(x, -19, rand(-0.06, 0.06), x === -11.5 ? { floors: 2, sign: '#3f6fb0', w: 7.4 } : x === 11.5 ? { sign: '#c8433b' } : {}); house(x, 19, PI + rand(-0.06, 0.06), Math.abs(x) < 12 ? { floors: 2 } : {}); }
  for (const x of [-60, -41, 41, 60]) { house(x, -8, rand(-0.05, 0.05)); house(x, 8, PI + rand(-0.05, 0.05)); }
  house(-9, 42, PI / 2, { w: 6.5, floors: 1, roof: STRAW }); haystackRamp(-14.4, 42, -PI / 2);
  house(9, 32, -PI / 2); house(9, 43, -PI / 2, { floors: 2 }); house(-9, 31, PI / 2);
  smithy(29, 7.5, PI); windmill(-52, 50);
  for (const [x, z] of [[4.5, 48], [-4.5, -27], [-30, 4.2], [46, 4.5], [46, 32], [-55, -30]]) wayCross(x, z);
  districts();
  claim(0, START.z - 1, 13, 13, 0, 'zone'); claim(16, -48, 13, 28, 0, 'zone'); claim(50, 48, 26, 20, 0, 'zone'); // keep trees off the pen and graveyards
  plants();
}

// ---- Where the breakable things go. Runs again on every reset. ----
export function fillVillage(f) {
  const pyramid = (kind, x, z, n, step, h) => { for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) f.spawn(kind, x + (i + r / 2) * step, z, { y: r * h }); };
  const pen = (x, z, n) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) { f.spawn('fence', x - n + 1 + i * 2, z + s * n); f.spawn('fence', x + s * n, z - n + 1 + i * 2, { ry: PI / 2 }); } };
  pen(START.x, START.z - 1, 5); pen(-28, 58, 8);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) f.spawn('cabbage', -34 + i * 2.3, 53 + r * 2.3);
  f.spawn('scarecrow', -28, 64); f.spawn('scarecrow', -33, 51.6);

  ['stallRed', 'stallBlue', 'stallGold', 'stallRed', 'stallGold', 'stallBlue', 'stallRed', 'stallGold'].forEach((kind, i) => { // ring of market stalls, facing in
    const a = PI / 8 + i * PI / 4; f.spawn(kind, Math.sin(a) * 11.7, Math.cos(a) * 11.7, { ry: a + PI });
  });
  f.spawn('bell', 7.5, -6.5, { ry: -0.7 });
  pyramid('crate', 15.5, -13.5, 4, 0.95, 0.85); pyramid('barrel', -16.5, -14, 3, 0.95, 1.01); pyramid('barrel', 13, 22.5, 3, 0.95, 1.01); pyramid('crate', -79, 53, 4, 0.95, 0.85); pyramid('barrel', -99, 53, 4, 0.95, 1.01);
  for (const [x, z] of [[-7, -15], [-26, -14], [27, -14], [36, 12], [-36, -12], [-46, 5], [55, -4], [14, 36], [5, 27], [-5, 36], [24, 5]]) f.spawn('barrel', x, z);
  for (const [x, z, ry] of [[5.5, 24, 0.4], [-24, 3.5, 1.5], [35, -3.5, 1.7], [-46, 32, 0.2], [40, -36, 0.8]]) f.spawn('cart', x, z, { ry });
  for (const [x, z, y = 0] of [[-46, 42], [-44.4, 42.2], [-45.2, 42.1, 0.81], [-43, 46], [-90, 70], [-88.6, 70], [-89.3, 70, 0.81], [-17, 47], [-5.5, 25]]) f.spawn('hay', x, z, { y });
  for (const [x, z] of [[27, 11], [31.5, 11], [-15, -12], [4.2, 38]]) f.spawn('cauldron', x, z);
  for (let i = 0; i < 5; i++) f.spawn('hive', 40 + i * 1.3, 58);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) f.spawn('grave', 12 + i * 2.7, -59 + r * 5); // churchyard
  for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) f.spawn('grave', 58.5 + i * 2.6, 42 + r * 4);
  for (let r = 0; r < 6; r++) for (const s of [-1, 1]) f.spawn('pew', s * 3, -54.5 + r * 2.4); // great church
  for (const s of [-1, 1]) for (const z of [-60.4, -56.5]) f.spawn('candle', s * 2.7, z, { y: z < -59 ? 0.36 : 0.08 });
  fillDistricts(f, pyramid);
}
