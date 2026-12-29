import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { TUNE, MISCHIEF as M } from './tune.js';
import { RAM_GROUP } from './world.js';
import { START } from './village.js';
import { part } from './build.js';
import { sound } from './sound.js';

const WOOL = '#2b2932', WOOL_LIGHT = '#393642', FACE = '#46424c', HORN = '#d9c196', HOOF = '#1b191f';
const UP = new THREE.Vector3(0, 1, 0);
const RADIUS = 0.5;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

function buildRam() {
  const root = new THREE.Group(), tilt = new THREE.Group(), torso = new THREE.Group();
  root.add(tilt); tilt.position.y = -RADIUS; tilt.add(torso); torso.position.y = 0.82;
  const puff = (r, x, y, z, c = WOOL) => part(torso, new THREE.IcosahedronGeometry(r, 1), c, x, y, z, x * 3, z * 4, 0);
  puff(0.44, 0, 0, 0.26); puff(0.46, 0, 0.02, -0.22); puff(0.36, 0, 0.17, 0.02, WOOL_LIGHT);
  for (const s of [-1, 1]) { puff(0.27, s * 0.24, 0.05, 0.32, WOOL_LIGHT); puff(0.28, s * 0.25, 0.02, -0.3); puff(0.24, s * 0.27, -0.06, 0, WOOL_LIGHT); }
  const tail = new THREE.Group(); tail.position.set(0, 0.16, -0.62); torso.add(tail);
  part(tail, new THREE.IcosahedronGeometry(0.14, 1), WOOL_LIGHT, 0, 0, -0.05);

  const neck = new THREE.Group(); neck.position.set(0, 0.2, 0.5); torso.add(neck);
  part(neck, new THREE.IcosahedronGeometry(0.27, 1), WOOL, 0, 0.08, 0.05);
  const head = new THREE.Group(); head.position.set(0, 0.3, 0.2); neck.add(head);
  part(head, new THREE.BoxGeometry(0.3, 0.32, 0.36), FACE, 0, 0, 0.05);
  part(head, new THREE.BoxGeometry(0.22, 0.21, 0.28), '#5a5560', 0, -0.07, 0.3);
  part(head, new THREE.BoxGeometry(0.14, 0.05, 0.03), HOOF, 0, 0, 0.445);
  part(head, new THREE.IcosahedronGeometry(0.2, 1), WOOL_LIGHT, 0, 0.17, -0.03);
  for (const s of [-1, 1]) {
    part(head, new THREE.IcosahedronGeometry(0.075, 1), '#fff3c4', s * 0.14, 0.05, 0.18);
    part(head, new THREE.BoxGeometry(0.03, 0.028, 0.075), '#141216', s * 0.208, 0.05, 0.195);
    part(head, new THREE.BoxGeometry(0.24, 0.05, 0.12), FACE, s * 0.27, -0.08, -0.02, 0, 0, s * -0.45);
    let last; // curled horn: shrinking segments along a spiral
    for (let i = 0; i <= 15; i++) {
      const u = i / 15, a = 1.7 + u * 5.2, r = 0.21 - u * 0.09;
      const p = new THREE.Vector3(s * (0.15 + u * 0.2), 0.06 + Math.sin(a) * r, -0.06 + Math.cos(a) * r);
      if (last) {
        const seg = part(head, new THREE.CylinderGeometry(0.085 * (1 - u * 0.8), 0.085 * (1.06 - u * 0.8), p.distanceTo(last) * 1.35, 7), i % 2 ? HORN : '#c2a878');
        seg.position.lerpVectors(last, p, 0.5); seg.quaternion.setFromUnitVectors(UP, p.clone().sub(last).normalize());
      }
      last = p;
    }
  }
  const legs = [];
  for (const [x, z] of [[-0.21, 0.36], [0.21, 0.36], [-0.21, -0.36], [0.21, -0.36]]) {
    const hip = new THREE.Group(), knee = new THREE.Group();
    hip.position.set(x, 0.62, z); tilt.add(hip); hip.add(knee); knee.position.y = -0.27;
    part(hip, new THREE.CylinderGeometry(0.11, 0.075, 0.32, 6), WOOL, 0, -0.12);
    part(knee, new THREE.CylinderGeometry(0.055, 0.05, 0.3, 6), FACE, 0, -0.12);
    part(knee, new THREE.CylinderGeometry(0.065, 0.08, 0.1, 6), HOOF, 0, -0.3);
    legs.push({ hip, knee, front: z > 0, left: x < 0 });
  }
  return { root, tilt, torso, tail, neck, head, legs };
}

export class Ram {
  constructor(scene, field) {
    this.field = field; this.world = field.world;
    this.m = buildRam(); scene.add(this.m.root);
    this.body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(START.x, 1, START.z).setCcdEnabled(true).setCanSleep(false));
    this.collider = this.world.createCollider(RAPIER.ColliderDesc.capsule(0.3, RADIUS)
      .setRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2))
      .setMass(60).setFriction(0).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min).setCollisionGroups(RAM_GROUP), this.body);
    this.pos = new THREE.Vector3(); this.prevPos = new THREE.Vector3();
    this.rot = new THREE.Quaternion(); this.prevRot = new THREE.Quaternion();
    this.vel = new THREE.Vector3();
    this.hitbox = new RAPIER.Cuboid(0.55, 0.5, 0.5);
    this.shake = 0; this.freeze = 0;
    this.reset();
  }
  reset() {
    this.yaw = START.yaw; this.flop = 0; this.buttT = 0; this.cool = 0; this.air = 0; this.jumpAsk = 0;
    this.phase = 0; this.bleatT = 0; this.landT = 0; this.pitch = 0; this.slope = 0; this.hit = new Set();
    this.hidden = null; this.grazing = false; this.tow = null; this.breath = M.breath; this.winded = false; this.speed = 0; this.kickT = 0; this.jumpy = 0; this.fire = 0; this.gas = 0; this.wear(null);
    this.body.setEnabled(true); this.cover?.removeFromParent(); this.cover = null;
    this.body.setEnabledRotations(false, false, false, true); this.collider.setFriction(0);
    this.body.setTranslation({ x: START.x, y: 0.6, z: START.z }, true); this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true); this.body.setRotation(this.facing(), true);
    this.sync(); this.sync();
  }
  facing() { return new THREE.Quaternion().setFromAxisAngle(UP, this.yaw); }
  forward() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  sync() {
    this.prevPos.copy(this.pos); this.prevRot.copy(this.rot);
    this.pos.copy(this.body.translation()); this.rot.copy(this.body.rotation());
  }

  bleat() { if (this.bleatT <= 0) { this.bleatT = 0.8; sound.bleat(); } }
  wear(kind, mesh) { this.hat = kind; this.hatT = M.hatTime; this.hatMesh?.removeFromParent(); this.hatMesh = mesh; if (mesh) { mesh.position.set(0, kind === 'hat_priest' ? 0.34 : 0.28, -0.02); this.m.head.add(mesh); } }
  hide(spot, cover, seen) { // tuck himself inside, horns showing
    this.hidden = { spot, seen }; this.cover = cover; cover.position.set(spot.pos.x, 0.65, spot.pos.z); this.m.root.parent.add(cover); this.speed = 0; this.buttT = 0;
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setTranslation({ x: spot.pos.x, y: 0.42, z: spot.pos.z }, true); this.body.setEnabled(false);
  }
  burst(a) {
    this.hidden = null; this.cover.removeFromParent(); this.cover = null; this.yaw = a; const p = this.body.translation(); this.body.setEnabled(true);
    this.body.setTranslation({ x: p.x + Math.sin(a) * 2, y: 0.7, z: p.z + Math.cos(a) * 2 }, true); this.body.setLinvel({ x: Math.sin(a) * 9, y: 5, z: Math.cos(a) * 9 }, true); this.air = 0.2; this.shake = 0.4;
  }
  jump() { this.jumpAsk = 0.14; }
  butt() {
    if (this.flop || this.cool > 0 || this.hidden) return;
    this.cool = TUNE.buttCooldown; this.buttT = 0.28; this.hit.clear();
    const f = this.forward(), v = this.body.linvel(), run = Math.max(0, v.x * f.x + v.z * f.z);
    this.buttSpeed = run + TUNE.buttLunge;
    this.body.setLinvel({ x: f.x * this.buttSpeed, y: v.y, z: f.z * this.buttSpeed }, true);
  }
  toggleFlop() {
    if (this.hidden) return;
    if (!this.flop) this.goLimp(Infinity);
    else if (this.limpFor > 0.4) this.standUp();
  }
  goLimp(time) {
    this.flop = time; this.limpFor = 0; this.buttT = 0;
    this.body.setEnabledRotations(true, true, true, true); this.collider.setFriction(0.6);
    const f = this.forward(), v = this.body.linvel(), k = 2.5 + Math.hypot(v.x, v.z) * 0.5;
    this.body.setLinvel({ x: v.x, y: v.y + 3, z: v.z }, true);
    this.body.setAngvel({ x: f.z * k + f.x * 2, y: Math.random() * 6 - 3, z: -f.x * k + f.z * 2 }, true);
  }
  standUp() {
    const f = new THREE.Vector3(0, 0, 1).applyQuaternion(this.rot);
    if (Math.hypot(f.x, f.z) > 0.2) this.yaw = Math.atan2(f.x, f.z);
    this.flop = 0; this.collider.setFriction(0);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true); this.body.setEnabledRotations(false, false, false, true);
    this.body.setRotation(this.facing(), true);
    this.body.setLinvel({ x: 0, y: 3, z: 0 }, true);
  }

  // Look for ground under his chest and rump.
  ground() {
    const f = this.forward(), p = this.body.translation();
    let best = null;
    for (const o of [0, 0.35, -0.35]) {
      const ray = new RAPIER.Ray({ x: p.x + f.x * o, y: p.y, z: p.z + f.z * o }, { x: 0, y: -1, z: 0 });
      const hit = this.world.castRayAndGetNormal(ray, RADIUS + 0.28, true, undefined, RAM_GROUP, undefined, this.body);
      if (hit && hit.normal.y > 0.5 && (!best || hit.normal.y > best.normal.y)) best = hit;
    }
    return best;
  }
  inFront() {
    const f = this.forward(), p = this.body.translation(), found = [];
    this.world.intersectionsWithShape({ x: p.x + f.x * 0.95, y: p.y + 0.2, z: p.z + f.z * 0.95 }, this.facing(), this.hitbox,
      c => { found.push(c.parent()); return true; }, undefined, RAM_GROUP, undefined, this.body);
    return found.filter(Boolean);
  }

  step(dt, wish, galloping) {
    const v = this.body.linvel(), speed = Math.hypot(v.x, v.z);
    this.cool -= dt; this.bleatT -= dt; this.jumpAsk -= dt; this.landT -= dt;
    this.speed = speed; this.kickT -= dt; this.jumpy -= dt; this.fire -= dt; this.gas -= dt; if (this.hat && (this.hatT -= dt) <= 0) this.wear(null);
    galloping = galloping && !!wish && !this.winded && !this.tow && !this.grazing && !this.hidden && !this.flop;
    if (galloping && this.gas <= 0) { this.breath -= dt; if (this.breath <= 0) this.winded = true; } else { this.breath = Math.min(M.breath, this.breath + M.breathBack * dt); if (this.breath > M.breath * 0.35) this.winded = false; }
    if (this.hidden) return;
    if (this.body.translation().y < -5) return this.reset();
    if (this.flop) {
      this.limpFor += dt; this.flop -= dt;
      if (this.flop <= 0 || (this.jumpAsk > 0 && this.limpFor > 0.4)) { this.jumpAsk = 0; this.standUp(); }
      return;
    }
    const ground = v.y < 4 ? this.ground() : null;
    if (ground) { if (this.air > 0.35) { this.landT = 0.18; sound.thud(); } this.air = 0; } else this.air += dt;
    const f0 = this.forward();
    this.slope = ground ? Math.asin(THREE.MathUtils.clamp(ground.normal.x * f0.x + ground.normal.z * f0.z, -1, 1)) : 0;

    if (this.buttT > 0) { this.buttT -= dt; this.strike(); }
    else {
      let target = 0;
      if (wish) {
        const diff = wrap(Math.atan2(wish.x, wish.z) - this.yaw);
        const turn = THREE.MathUtils.lerp(TUNE.trotTurn, TUNE.gallopTurn, THREE.MathUtils.clamp((speed - TUNE.trot) / (TUNE.gallop - TUNE.trot), 0, 1)) * dt;
        this.yaw = wrap(this.yaw + THREE.MathUtils.clamp(diff, -turn, turn));
        target = (this.grazing ? 1.1 : this.tow ? M.tow : (galloping ? TUNE.gallop : TUNE.trot) * (this.gas > 0 ? 1.5 : 1)) * Math.max(0.25, Math.cos(diff));
      }
      const f = this.forward(), k = ease(this.air < 0.1 ? TUNE.grip * (target > speed ? 0.6 : 1) : TUNE.airGrip, dt);
      const nx = v.x + (f.x * target - v.x) * k, nz = v.z + (f.z * target - v.z) * k;
      this.body.setLinvel({ x: nx, y: v.y, z: nz }, true);
      if (speed > TUNE.ploughSpeed) { // galloping flattens fences without a headbutt
        for (const b of this.inFront()) { const t = this.field.things.get(b.handle); if (t?.k.fixed && t.k.pieces) { this.field.smash(t, new THREE.Vector3(v.x, 0, v.z)); this.shake = 0.25; } }
      }
    }
    if (this.jumpAsk > 0 && this.air < 0.12) {
      const n = this.body.linvel(); this.body.setLinvel({ x: n.x, y: TUNE.jump * (this.jumpy > 0 ? 1.65 : 1), z: n.z }, true);
      this.jumpAsk = 0; this.air = 1e-3 + 0.12;
    }
    this.body.setRotation(this.facing(), true);
  }

  strike() {
    const f = this.forward();
    let struck = false, wall = false;
    for (const b of this.inFront()) {
      if (this.hit.has(b.handle)) continue;
      const t = this.field.things.get(b.handle);
      if (!t) { if (this.field.solids.has(b.handle)) wall = true; continue; }
      this.hit.add(b.handle); struck = true;
      const power = TUNE.buttPower + this.buttSpeed * 0.6, push = f.clone().multiplyScalar(power);
      if (t.k.ring) { this.field.ring(t); continue; }
      if (t.k.fixed) { this.field.smash(t, push); continue; }
      const m = t.body.mass(), heavy = Math.min(1, 20 / m), c = t.body.translation();
      t.body.applyImpulseAtPoint({ x: push.x * m * heavy, y: TUNE.buttLift * m * Math.max(heavy, 0.6), z: push.z * m * heavy }, { x: c.x, y: c.y - 0.12, z: c.z }, true);
      t.vel.copy(t.body.linvel()); // being butted doesn't count as a crash; landing does
      sound[t.k.sound === 'clang' ? 'clang' : 'thud']();
    }
    const door = wall && !struck && this.field.onKnock?.(this.pos); // a door, not just a wall
    if (struck || wall) {
      const v = this.body.linvel();
      this.body.setLinvel({ x: v.x * 0.45, y: v.y, z: v.z * 0.45 }, true);
      this.shake = door ? 0.15 : 0.45; this.freeze = 0.05; if (door) this.buttT = 0;
    }
    if (wall && !struck && !door) { // headbutting a house: the house wins
      this.body.setLinvel({ x: -f.x * 4, y: 1, z: -f.z * 4 }, true);
      sound.thud(); this.goLimp(1.4);
    }
  }

  draw(dt, alpha, time) {
    const { root, tilt, torso, tail, neck, head, legs } = this.m;
    root.position.lerpVectors(this.prevPos, this.pos, alpha);
    root.quaternion.slerpQuaternions(this.prevRot, this.rot, alpha);
    const v = this.body.linvel(), speed = Math.hypot(v.x, v.z), flying = this.air > 0.12 && !this.flop;
    const run = THREE.MathUtils.clamp((speed - TUNE.trot - 0.5) / (TUNE.gallop - TUNE.trot), 0, 1), go = Math.min(1, speed / 2.5);
    this.phase += dt * (3 + speed * 1.75) * go;
    const ph = this.phase, k = ease(14, dt);
    const ang = (o, key, to) => { o.rotation[key] += (to - o.rotation[key]) * k; };

    this.pitch += ((flying ? THREE.MathUtils.clamp(-v.y * 0.06, -0.45, 0.45) : this.flop ? 0 : this.slope) - this.pitch) * k;
    const kick = this.kickT > 0 ? Math.sin(this.kickT / 0.32 * Math.PI) : 0;
    tilt.rotation.x = this.pitch + kick * 0.55 + (flying ? 0 : Math.sin(ph) * 0.11 * run);
    legs.forEach(({ hip, knee, front, left }, i) => {
      if (this.flop) { ang(hip, 'x', (front ? -0.9 : 0.9) + Math.sin(time * 17 + i * 2) * 0.35); ang(knee, 'x', 0.5); return; }
      if (kick && !front) { ang(hip, 'x', 1.7); ang(knee, 'x', 0); return; }
      if (flying) { ang(hip, 'x', front ? -0.95 : 0.95); ang(knee, 'x', front ? 0.7 : 0.2); return; }
      const trotPh = ph + (front === left ? 0 : Math.PI), gallopPh = ph + (front ? 0 : 2.4) + (left ? 0.35 : 0);
      const swing = THREE.MathUtils.lerp(Math.sin(trotPh) * 0.55, Math.sin(gallopPh) * 0.95, run) * go;
      const bend = Math.max(0, THREE.MathUtils.lerp(Math.cos(trotPh), Math.cos(gallopPh), run)) * 0.9 * go;
      ang(hip, 'x', -swing); ang(knee, 'x', bend);
    });
    const squash = this.landT > 0 ? Math.sin(this.landT / 0.18 * Math.PI) * 0.16 : 0;
    torso.position.y = 0.82 + (flying || this.flop ? 0 : Math.abs(Math.sin(ph)) * 0.06 * go) - squash * 0.7 + Math.sin(time * 2.2) * 0.008;
    torso.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.4);
    torso.rotation.z = Math.sin(ph) * 0.07 * go * (1 - run); // a little swagger at a trot
    tail.rotation.y = Math.sin(time * (this.bleatT > 0 ? 34 : 9)) * 0.55;
    const butting = this.buttT > 0, bleating = this.bleatT > 0;
    this.nod = Math.max(0, (this.nod ?? 0) - dt);
    ang(neck, 'x', butting ? 0.85 : this.grazing && !this.hidden ? 1.5 + Math.sin(time * 9) * 0.08 : this.nod > 0 ? 0.15 + Math.sin(time * 16) * 0.2 : bleating ? -0.35 : run * 0.4 + Math.sin(ph * 2) * 0.05 * go);
    ang(head, 'x', butting ? 0.65 : bleating ? -0.3 + Math.sin(time * 60) * 0.05 : -run * 0.25);
    ang(head, 'y', go < 0.2 && !butting ? Math.sin(time * 0.7) * Math.sin(time * 0.31) * 0.6 : 0);
    ang(head, 'z', this.flop ? Math.sin(time * 9) * 0.4 : 0);
    neck.position.z = 0.5 + (butting ? 0.14 : 0);
  }
}
