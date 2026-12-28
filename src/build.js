// Small helpers for making low-poly models out of coloured parts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const mats = new Map();
function mat(color) {
  if (!mats.has(color)) mats.set(color, new THREE.MeshLambertMaterial({ color, flatShading: true }));
  return mats.get(color);
}
export function part(parent, geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function glow(...args) { const m = part(...args); m.userData.glow = true; return m; } // ignores shade, like lit glass

export function lamp(...args) { const m = part(...args); m.userData.lamp = true; return m; } // windows and lanterns: lit up after dark

export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cyl = (a, b, h, n = 9) => new THREE.CylinderGeometry(a, b, h, n);
export const blob = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
export function arch(w, h, d) { // pointed gothic arch, standing on y = 0
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h * 0.6);
  s.quadraticCurveTo(w / 2, h * 0.85, 0, h); s.quadraticCurveTo(-w / 2, h * 0.85, -w / 2, h * 0.6);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -d / 2);
}
export function prism(len, depth, h) { // gabled roof, ridge along x
  const s = new THREE.Shape([[-depth / 2, 0], [depth / 2, 0], [0, h]].map(p => new THREE.Vector2(...p)));
  return new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }).translate(0, 0, -len / 2).rotateY(Math.PI / 2);
}
export function cross(g, color, x, y, z, k = 1) {
  part(g, box(0.16 * k, 1.3 * k, 0.16 * k), color, x, y + 0.65 * k, z);
  part(g, box(0.8 * k, 0.16 * k, 0.16 * k), color, x, y + 0.88 * k, z);
}

// Merge a whole model into one geometry (plus one for glowing parts), so each costs a single draw.
const LIT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
export const LAMP = new THREE.MeshBasicMaterial({ vertexColors: true }); // tinted by the time of day
export function bake(group) {
  group.updateMatrixWorld(true);
  const lit = [], glowing = [], lamps = [];
  group.traverse(m => {
    if (!m.isMesh) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.deleteAttribute('uv'); g.clearGroups(); g.applyMatrix4(m.matrixWorld);
    const n = g.attributes.position.count, c = m.material.color, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    (m.userData.glow ? glowing : m.userData.lamp ? lamps : lit).push(g);
  });
  return { lit: lit.length && mergeGeometries(lit), glow: glowing.length && mergeGeometries(glowing), lamp: lamps.length && mergeGeometries(lamps) };
}
export const leaves = () => LIT.clone(); // trees each need their own, so they can fade alone
export function model({ lit, glow, lamp }) {
  const g = new THREE.Group();
  if (lit) { const m = new THREE.Mesh(lit, LIT); m.castShadow = m.receiveShadow = true; g.add(m); }
  if (glow) g.add(new THREE.Mesh(glow, GLOW));
  if (lamp) g.add(new THREE.Mesh(lamp, LAMP));
  return g;
}
