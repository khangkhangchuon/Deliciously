import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { TUNE } from './tune.js';
import { sound } from './sound.js';
import { part, glow, box, cyl, blob, arch, cross, bake, model, leaves } from './build.js';
import { buildVillage, fillVillage } from './village.js';
import { LOOT } from './loot.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

// Collision groups: loose debris hits the world but never trips up the ram.
const DEBRIS = (4 << 16) | 2;
export const SOLID = (2 << 16) | 0xffff;
export const RAM_GROUP = (1 << 16) | (0xffff & ~4);
const WOOD = '#a8713f', WOOD_DARK = '#6f4a2d', WOOD_LIGHT = '#c48f55', STRAW = '#e0ba55', STONE = '#aaa69c', IRON = '#4c4d54';
const { cuboid, cylinder, ball } = RAPIER.ColliderDesc;

// mass: movable. fixed: rooted to the spot. toughness: how sudden a stop breaks it. pieces: how many bits it leaves.
const KINDS = {
  ...LOOT,
  barrel: {
    mass: 15, toughness: 7, sound: 'crack', colors: [WOOD, WOOD_DARK, IRON], pieces: 9, shape: () => cylinder(0.5, 0.4), lift: 0.5,
    build(g) {
      part(g, cyl(0.33, 0.42, 0.5), WOOD, 0, 0.25); part(g, cyl(0.42, 0.33, 0.5), WOOD, 0, -0.25);
      part(g, cyl(0.4, 0.4, 0.07), IRON, 0, 0.27); part(g, cyl(0.4, 0.4, 0.07), IRON, 0, -0.27);
    },
  },
  crate: {
    mass: 11, toughness: 6, sound: 'crack', colors: [WOOD_LIGHT, WOOD], pieces: 9, shape: () => cuboid(0.42, 0.42, 0.42), lift: 0.42,
    build(g) {
      part(g, box(0.78, 0.78, 0.78), WOOD_LIGHT);
      for (const x of [-0.38, 0.38]) for (const z of [-0.38, 0.38]) part(g, box(0.1, 0.84, 0.1), WOOD, x, 0, z);
      for (const y of [-0.37, 0.37]) for (const z of [-0.38, 0.38]) part(g, box(0.84, 0.1, 0.1), WOOD, 0, y, z);
    },
  },
  cabbage: {
    mass: 4, toughness: 5, sound: 'splat', colors: ['#8ccf5a', '#b9e58a'], round: true, pieces: 7, shape: () => ball(0.3), lift: 0.3,
    build(g) { part(g, blob(0.27), '#a9dc78'); for (let i = 0; i < 5; i++) part(g, blob(0.2, 0), '#6fb548', Math.cos(i * 1.26) * 0.17, -0.09, Math.sin(i * 1.26) * 0.17); },
  },
  hay: {
    mass: 9, sound: 'thud', shape: () => cuboid(0.65, 0.4, 0.42).setRestitution(0.35), lift: 0.4,
    build(g) { part(g, box(1.3, 0.8, 0.84), STRAW); for (const x of [-0.35, 0.35]) part(g, box(0.06, 0.83, 0.87), '#a97c32', x); },
  },
  stack: { // big enough for a ram
    fixed: true, shape: () => cylinder(0.65, 1.05), lift: 0.65,
    build(g) { part(g, blob(1.25), STRAW, 0, -0.25).scale.y = 0.85; part(g, blob(0.85), '#eccb6a', 0, 0.35).scale.y = 0.8; for (let i = 0; i < 9; i++) part(g, box(0.05, 0.6, 0.05), '#c99f45', Math.cos(i * 0.7) * 0.95, 0.1 + (i % 3) * 0.2, Math.sin(i * 0.7) * 0.95, 0.5, i, 0.6); },
  },
  stand: { // where someone keeps the things they're proud of
    fixed: true, toughness: 5, sound: 'crack', colors: [WOOD, WOOD_LIGHT], pieces: 5, shape: () => cuboid(0.42, 0.32, 0.32), lift: 0.32,
    build(g) {
      part(g, box(0.9, 0.09, 0.7), WOOD_LIGHT, 0, 0.28); for (const x of [-0.36, 0.36]) for (const z of [-0.26, 0.26]) part(g, box(0.09, 0.56, 0.09), WOOD_DARK, x, -0.04, z);
      part(g, box(0.09, 1.55, 0.09), WOOD_DARK, 0, 0.45, -0.38); part(g, box(0.5, 0.08, 0.08), WOOD_DARK, 0, 1.18, -0.36);
    },
  },
  cauldron: {
    mass: 14, sound: 'clang', shape: () => ball(0.42), lift: 0.42,
    build(g) { part(g, blob(0.42), IRON); part(g, cyl(0.36, 0.33, 0.14), '#3b3c42', 0, 0.33); part(g, cyl(0.3, 0.3, 0.03), '#7d9a3c', 0, 0.4); },
  },
  hive: { // a woven straw beehive
    mass: 5, toughness: 5, sound: 'crack', colors: [STRAW, '#f0a020'], pieces: 9, shape: () => cylinder(0.35, 0.33), lift: 0.35,
    build(g) { [0.36, 0.36, 0.31, 0.22].forEach((r, i) => part(g, cyl(r * 0.92, r, 0.18), i % 2 ? '#c99f45' : STRAW, 0, -0.26 + i * 0.175)); part(g, box(0.16, 0.1, 0.06), '#33261a', 0, -0.2, 0.34); },
  },
  cart: {
    mass: 45, sound: 'thud', shape: () => cuboid(0.75, 0.52, 1.2).setFriction(0.12), lift: 0.52,
    build(g) {
      part(g, box(1.3, 0.12, 2.3), WOOD, 0, 0.1);
      for (const x of [-0.62, 0.62]) part(g, box(0.09, 0.4, 2.3), WOOD_LIGHT, x, 0.32);
      part(g, box(1.3, 0.4, 0.09), WOOD_LIGHT, 0, 0.32, -1.1);
      for (const x of [-0.75, 0.75]) {
        part(g, cyl(0.5, 0.5, 0.11, 12), WOOD_DARK, x, -0.02, 0, 0, 0, Math.PI / 2);
        part(g, cyl(0.13, 0.13, 0.18, 8), STRAW, x, -0.02, 0, 0, 0, Math.PI / 2);
      }
      for (const x of [-0.4, 0.4]) part(g, box(0.08, 0.08, 1.2), WOOD_DARK, x, 0.05, 1.6);
    },
  },
  fence: {
    fixed: true, sound: 'crack', colors: [WOOD, WOOD_LIGHT], pieces: 6, spread: 0.9, shape: () => cuboid(1, 0.5, 0.09), lift: 0.5,
    build(g) {
      for (const x of [-0.92, 0.92]) part(g, box(0.15, 1.15, 0.15), WOOD_DARK, x, 0.05);
      for (const y of [-0.1, 0.32]) part(g, box(2, 0.15, 0.07), WOOD_LIGHT, 0, y, 0.05, 0, 0, y * 0.06);
    },
  },
  scarecrow: {
    fixed: true, sound: 'thud', colors: [STRAW, '#b8503f', '#5b78a8', WOOD], pieces: 12, tall: 0.8, shape: () => cuboid(0.35, 1, 0.2), lift: 1,
    build(g) {
      part(g, box(0.1, 2, 0.1), WOOD_DARK); part(g, box(1.6, 0.1, 0.1), WOOD_DARK, 0, 0.35); part(g, box(0.55, 0.75, 0.32), '#8d6a45', 0, 0.1);
      for (const x of [-0.5, 0.5]) part(g, box(0.55, 0.24, 0.24), '#8d6a45', x, 0.35);
      part(g, blob(0.25), '#ecd59a', 0, 0.78); part(g, new THREE.ConeGeometry(0.33, 0.6, 7), '#7a3f33', 0, 1.15, -0.05, -0.2);
    },
  },
  grave: {
    fixed: true, chunky: true, sound: 'stone', colors: [STONE, '#8f8b82'], pieces: 7, shape: () => cuboid(0.36, 0.5, 0.1), lift: 0.5,
    build(g) { part(g, arch(0.72, 1.05, 0.18), STONE, 0, -0.5); cross(g, '#7f7b73', 0, -0.15, 0.06, 0.4); part(g, box(0.9, 0.12, 1.7), '#6f9a4c', 0, -0.46, 0.85); },
  },
  pew: {
    mass: 18, toughness: 6, sound: 'crack', colors: [WOOD_DARK, WOOD], pieces: 9, spread: 1.4, shape: () => cuboid(1.6, 0.45, 0.32), lift: 0.45,
    build(g) {
      part(g, box(3.2, 0.1, 0.5), WOOD, 0, 0, 0.04); part(g, box(3.2, 0.42, 0.08), WOOD, 0, 0.24, 0.26);
      for (const x of [-1.55, 1.55]) part(g, box(0.1, 0.9, 0.62), WOOD_DARK, x, 0, 0);
    },
  },
  candle: {
    mass: 5, sound: 'clang', shape: () => cylinder(0.75, 0.2), lift: 0.75,
    build(g) {
      part(g, cyl(0.2, 0.26, 0.1), '#d9ac3c', 0, -0.7); part(g, cyl(0.05, 0.05, 1.1, 6), '#d9ac3c', 0, -0.15); part(g, cyl(0.17, 0.06, 0.1), '#d9ac3c', 0, 0.42);
      part(g, cyl(0.07, 0.07, 0.3, 6), '#fff6dd', 0, 0.6); glow(g, blob(0.07, 0), '#ffc14a', 0, 0.84).scale.y = 1.7;
    },
  },
  ...Object.fromEntries([['stallRed', '#c8433b'], ['stallBlue', '#3f6fb0'], ['stallGold', '#dfa833']].map(([name, cloth]) => [name, {
    fixed: true, sound: 'crack', colors: [WOOD, cloth, '#f6eed8', cloth], pieces: 16, spread: 1.2, tall: 0.9, shape: () => cuboid(1.4, 1.1, 0.7), lift: 1.1,
    build(g) {
      part(g, box(2.7, 0.12, 1.2), WOOD_LIGHT, 0, -0.2); part(g, box(2.6, 0.75, 0.08), WOOD, 0, -0.62, 0.5);
      for (const x of [-1.3, 1.3]) for (const z of [-0.6, 0.6]) part(g, box(0.1, z > 0 ? 2.2 : 2.6, 0.1), WOOD_DARK, x, z > 0 ? 0 : 0.2, z);
      for (let i = 0; i < 6; i++) part(g, box(0.48, 0.07, 1.75), i % 2 ? '#f6eed8' : cloth, -1.2 + i * 0.48, 1.33, 0.05, 0.28);
      for (let i = 0; i < 9; i++) part(g, blob(0.14, 0), name === 'stallRed' ? '#d64a3a' : name === 'stallBlue' ? '#c9b27c' : '#8ccf5a', -1.05 + (i % 5) * 0.5, 0, i < 5 ? 0.25 : -0.15);
    },
  }])),
  basket: {
    mass: 5, toughness: 5, sound: 'crack', colors: ['#b98a4a', '#c98a3f', '#e0b070'], pieces: 8, shape: () => cylinder(0.25, 0.34), lift: 0.25,
    build(g) { part(g, cyl(0.36, 0.28, 0.42), '#b98a4a', 0, -0.04); part(g, cyl(0.38, 0.38, 0.07), '#8f6733', 0, 0.16); for (let i = 0; i < 5; i++) part(g, blob(0.15, 0), '#d79a50', Math.cos(i * 1.26) * 0.17, 0.24, Math.sin(i * 1.26) * 0.17); },
  },
  sack: {
    mass: 12, toughness: 7, sound: 'thud', colors: ['#d9c79a', '#e8d9a8'], pieces: 7, shape: () => cylinder(0.4, 0.32), lift: 0.4,
    build(g) { part(g, blob(0.38), '#cdb98a', 0, -0.06); part(g, cyl(0.2, 0.1, 0.2, 7), '#cdb98a', 0, 0.36); part(g, cyl(0.12, 0.12, 0.05, 7), WOOD_DARK, 0, 0.29); },
  },
  pot: {
    mass: 5, toughness: 4, sound: 'clay', colors: ['#c4683f', '#a8522f', '#d98a5c'], chunky: true, pieces: 9, shape: () => cylinder(0.4, 0.3), lift: 0.4,
    build(g) { part(g, cyl(0.33, 0.2, 0.45), '#c4683f', 0, -0.17); part(g, cyl(0.16, 0.33, 0.22), '#c4683f', 0, 0.16); part(g, cyl(0.22, 0.16, 0.13), '#a8522f', 0, 0.33); part(g, cyl(0.335, 0.335, 0.05), '#f0d0a0', 0, 0.03); },
  },
  trough: {
    mass: 30, sound: 'thud', shape: () => cuboid(0.9, 0.3, 0.4), lift: 0.3,
    build(g) { part(g, box(1.8, 0.15, 0.8), WOOD, 0, -0.2); for (const s of [-1, 1]) { part(g, box(1.8, 0.5, 0.1), WOOD_LIGHT, 0, 0.02, s * 0.36); part(g, box(0.1, 0.5, 0.8), WOOD_DARK, s * 0.86, 0.02); } part(g, box(1.65, 0.05, 0.65), '#5fa3c7', 0, 0.14); },
  },
  topiary: {
    fixed: true, sound: 'crack', colors: ['#3f8a3c', '#57a34c'], round: true, pieces: 14, tall: 0.8, shape: () => cylinder(1, 0.4), lift: 1,
    build(g) { part(g, box(0.75, 0.55, 0.75), '#e4dfd3', 0, -0.72); part(g, cyl(0.06, 0.06, 1.2, 6), WOOD_DARK, 0, 0); part(g, blob(0.48), '#3f8a3c', 0, -0.08); part(g, blob(0.34), '#4b9845', 0, 0.55); part(g, blob(0.2), '#57a34c', 0, 0.97); },
  },
  statue: {
    fixed: true, chunky: true, sound: 'stone', colors: ['#e4dfd3', '#cbc5b7', '#f0c040'], pieces: 18, tall: 1.1, shape: () => cuboid(0.5, 1.3, 0.5), lift: 1.3,
    build(g) { // some pompous benefactor
      const M = '#e4dfd3'; part(g, box(1.1, 0.8, 1.1), '#cbc5b7', 0, -0.9); part(g, cyl(0.25, 0.42, 1.1, 8), M, 0, 0.05); part(g, cyl(0.32, 0.25, 0.5, 8), M, 0, 0.75); part(g, blob(0.22), M, 0, 1.2);
      part(g, cyl(0.24, 0.19, 0.16, 6), '#f0c040', 0, 1.42); part(g, box(0.13, 0.7, 0.13), M, 0.42, 0.98, 0.1, 0.2, 0, -0.5); part(g, box(0.13, 0.55, 0.13), M, -0.36, 0.6, 0.1, 0, 0, -0.5);
    },
  },
  laundry: {
    fixed: true, sound: 'crack', colors: ['#efe7d4', '#c9b99a', '#9fb3b8', WOOD_DARK], pieces: 10, spread: 1.6, tall: 0.6, shape: () => cuboid(1.75, 0.95, 0.08), lift: 0.95,
    build(g) { for (const x of [-1.75, 1.75]) part(g, box(0.1, 1.95, 0.1), WOOD_DARK, x, 0, 0, 0, 0, x * 0.03); part(g, box(3.5, 0.03, 0.03), '#d9c79a', 0, 0.85); ['#efe7d4', '#a87c5a', '#c9b99a', '#9fb3b8'].forEach((c, i) => part(g, box(0.6, 0.75 + (i % 2) * 0.3, 0.05), c, -1.2 + i * 0.8, 0.45 - (i % 2) * 0.15, 0, 0, 0, (i % 3 - 1) * 0.05)); },
  },
  target: {
    fixed: true, sound: 'crack', colors: [STRAW, '#c8433b', '#f6eed8'], pieces: 10, tall: 0.6, shape: () => cuboid(0.7, 0.9, 0.2), lift: 0.9,
    build(g) { for (const x of [-0.45, 0.45]) part(g, box(0.1, 1.9, 0.1), WOOD_DARK, x, -0.05, -0.2, 0.2); [[0.75, STRAW], [0.58, '#c8433b'], [0.38, '#f6eed8'], [0.18, '#c8433b']].forEach(([r, c], i) => part(g, cyl(r, r, 0.2, 14), c, 0, 0.1, i * 0.03, Math.PI / 2)); },
  },
  dummy: {
    fixed: true, sound: 'thud', colors: [STRAW, '#b98a4a', IRON], pieces: 11, tall: 0.7, shape: () => cuboid(0.4, 0.95, 0.25), lift: 0.95,
    build(g) { part(g, cyl(0.07, 0.07, 1.9, 6), WOOD_DARK); part(g, cyl(0.32, 0.25, 0.8, 8), '#b98a4a', 0, 0.15); part(g, box(1.5, 0.12, 0.12), WOOD_DARK, 0, 0.4); part(g, blob(0.22), STRAW, 0, 0.78); part(g, cyl(0.12, 0.26, 0.2, 8), IRON, 0, 0.95); part(g, cyl(0.32, 0.32, 0.07, 10), '#3f6fb0', -0.65, 0.35, 0.12, Math.PI / 2); },
  },
  bell: {
    fixed: true, ring: true, shape: () => cylinder(0.45, 0.45).setTranslation(0, -0.65, 0), lift: 1.95,
    build(g) { part(g, cyl(0.24, 0.36, 0.5), '#c7973a', 0, -0.5); part(g, cyl(0.36, 0.52, 0.32), '#d7a746', 0, -0.9); part(g, blob(0.11, 0), IRON, 0, -1.1); part(g, box(0.1, 0.35, 0.1), IRON, 0, -0.12); },
  },
};

const UNIT = box(1, 1, 1), baked = new Map();
export function kindModel(kind) {
  if (!baked.has(kind)) { const g = new THREE.Group(); KINDS[kind].build(g); baked.set(kind, bake(g)); }
  return model(baked.get(kind));
}

export class Field {
  constructor(scene) {
    this.scene = scene;
    this.world = new RAPIER.World({ x: 0, y: TUNE.gravity, z: 0 });
    this.world.timestep = 1 / 60;
    this.things = new Map(); // body handle -> thing
    this.solids = new Set(); // bodies hard enough to knock the ram silly
    this.spinners = [];
    this.trees = [];
    this.chimneys = [];
    this.lanterns = []; this.doors = [];
    this.debris = [];
    buildVillage(this);
    this.reset();
  }

  // Immovable scenery. `hard` walls knock the ram over if he headbutts them.
  fixed(desc, x, y, z, ry = 0, rx = 0, hard = false) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ'));
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z).setRotation(q));
    this.world.createCollider(desc.setCollisionGroups(SOLID), body);
    if (hard) this.solids.add(body.handle);
  }

  // Trees between the camera and the ram turn see-through.
  leafy(mesh, x, y, z, r) { mesh.material = leaves(); this.trees.push({ mesh, r, at: new THREE.Vector3(x, y, z), fade: 1 }); }
  fadeTrees(dt, eye, ram) {
    const line = new THREE.Line3(eye, ram), near = new THREE.Vector3();
    for (const t of this.trees) {
      const blocking = line.closestPointToPoint(t.at, true, near).distanceTo(t.at) < t.r;
      t.fade += ((blocking ? 0.18 : 1) - t.fade) * (1 - Math.exp(-10 * dt));
      const m = t.mesh.material; m.transparent = t.fade < 0.98; m.opacity = m.transparent ? t.fade : 1; m.depthWrite = !m.transparent;
    }
  }

  // Things you can bother.
  spawn(kind, x, z, { y = 0, ry = 0 } = {}) {
    const k = KINDS[kind], mesh = kindModel(kind);
    const pos = new THREE.Vector3(x, y + k.lift, z), rot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry);
    const desc = (k.fixed ? RAPIER.RigidBodyDesc.fixed() : RAPIER.RigidBodyDesc.dynamic().setLinearDamping(0.15).setAngularDamping(0.4))
      .setTranslation(pos.x, pos.y, pos.z).setRotation(rot);
    const body = this.world.createRigidBody(desc), col = k.shape().setCollisionGroups(SOLID);
    if (k.mass) col.setMass(k.mass);
    this.world.createCollider(col, body);
    this.scene.add(mesh); mesh.position.copy(pos); mesh.quaternion.copy(rot);
    const t = { kind, k, body, mesh, swing: 0, vel: new THREE.Vector3(), pos, prevPos: pos.clone(), rot, prevRot: rot.clone() };
    this.things.set(body.handle, t);
    if (k.pieces) this.total++;
    return t;
  }

  reset() {
    for (const t of [...this.things.values()]) this.remove(t);
    for (const d of this.debris) this.remove(d);
    this.debris = []; this.smashed = 0; this.total = 0;
    fillVillage(this);
  }

  remove(t) {
    this.things.delete(t.body.handle);
    this.world.removeRigidBody(t.body);
    this.scene.remove(t.mesh); // geometry and materials are shared, so nothing to dispose
    t.gone = true;
  }

  ring(t) { t.swing = 1; sound.bell(); this.onRing?.(t.pos); }
  kind(name) { return KINDS[name]; }

  smash(t, push) {
    if (t.gone || !t.k.pieces) return;
    const p = t.body.translation(), r = t.body.rotation(), q = new THREE.Quaternion(r.x, r.y, r.z, r.w);
    const w = t.k.spread ?? 0.3, h = t.k.tall ?? 0.35;
    this.remove(t); this.smashed++; sound[t.k.sound](); this.onSmash?.(p, t);
    this.scatter(p, q, w, h, t.k, push);
  }
  // Throw bits about. Also used for straw and flame.
  scatter(p, q, w, h, k, push, shine = false) {
    for (let i = 0; i < k.pieces; i++) {
      const size = k.round ? [0.2, 0.14, 0.2] : k.chunky ? [rand(0.15, 0.35), rand(0.12, 0.3), 0.16] : [rand(0.08, 0.16), rand(0.07, 0.12), rand(0.35, 0.75)];
      const mesh = new THREE.Group(); const bit = part(mesh, UNIT, pick(k.colors)); if (shine) bit.material = new THREE.MeshBasicMaterial({ color: bit.material.color }); bit.scale.set(...size);
      const o = new THREE.Vector3(rand(-w, w), rand(-h, h), rand(-0.2, 0.2)).applyQuaternion(q).add(p);
      o.y = Math.max(0.15, o.y);
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(o.x, o.y, o.z)
        .setLinvel(push.x * rand(0.3, 0.9) + rand(-2.5, 2.5), rand(2, 6.5), push.z * rand(0.3, 0.9) + rand(-2.5, 2.5))
        .setAngvel({ x: rand(-12, 12), y: rand(-12, 12), z: rand(-12, 12) }));
      this.world.createCollider(cuboid(...size.map(v => v / 2)).setMass(1).setCollisionGroups(DEBRIS), body);
      this.scene.add(mesh); mesh.position.copy(o);
      this.debris.push({ body, mesh, life: rand(4, 7), pos: o.clone(), prevPos: o.clone(), rot: new THREE.Quaternion(), prevRot: new THREE.Quaternion() });
    }
    while (this.debris.length > 150) this.remove(this.debris.shift());
  }

  // One physics tick. Anything breakable that stops too suddenly falls to bits.
  step(dt) {
    this.world.step();
    const broken = [];
    for (const t of this.things.values()) {
      if (t.k.fixed) continue;
      this.track(t);
      const v = t.body.linvel();
      if (t.k.toughness && Math.hypot(v.x - t.vel.x, v.y - t.vel.y, v.z - t.vel.z) > t.k.toughness) broken.push([t, t.vel.clone()]);
      t.vel.copy(v);
    }
    for (const [t, v] of broken) this.smash(t, v);
    for (const d of this.debris) { this.track(d); d.life -= dt; if (d.life <= 0) this.remove(d); }
    this.debris = this.debris.filter(d => !d.gone);
  }
  track(t) {
    t.prevPos.copy(t.pos); t.prevRot.copy(t.rot);
    t.pos.copy(t.body.translation()); t.rot.copy(t.body.rotation());
  }
  draw(dt, alpha, time) {
    const place = t => { t.mesh.position.lerpVectors(t.prevPos, t.pos, alpha); t.mesh.quaternion.slerpQuaternions(t.prevRot, t.rot, alpha); };
    for (const t of this.things.values()) {
      if (!t.k.fixed) place(t);
      else if (t.k.ring) { t.swing *= Math.exp(-0.9 * dt); t.mesh.children[0].rotation.x = Math.sin(time * 6) * t.swing * 0.7; }
    }
    for (const d of this.debris) { place(d); d.mesh.scale.setScalar(Math.min(1, Math.max(0.01, d.life * 2))); }
    for (const s of this.spinners) s.rotation.z += dt * 0.5;
  }
}
