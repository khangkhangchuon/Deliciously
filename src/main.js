import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { TUNE } from './tune.js';
import { Field } from './world.js';
import { Ram } from './ram.js';
import { START, placeName, taken } from './village.js';
import { People } from './people.js';
import { Hud, clockText, best, saveBest } from './hud.js';
import { Sky } from './day.js';
import { Book } from './book.js';
import { wakeSound, sound } from './sound.js';

await RAPIER.init();
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#9fd4ee');
scene.fog = new THREE.Fog('#b9e0ee', 130, 420);
const hemi = new THREE.HemisphereLight('#dff2ff', '#87a860', 1.7); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0cf', 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.04;
Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 150 });
scene.add(sun, sun.target);
const camera = new THREE.PerspectiveCamera(62, 1, 0.2, 650);
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const field = new Field(scene), ram = new Ram(scene, field), hud = new Hud(), people = new People(scene, field, ram, hud), sky = new Sky(scene, field, sun, hemi), book = new Book(people, hud);

// ---- Input ----
const canvas = renderer.domElement, start = document.getElementById('start');
const keys = new Set(), look = { yaw: 0, pitch: 0.3, dist: TUNE.cameraDistance };
let playing = false, grazeKey = false, tabAt = 0;
function restart() {
  field.reset(); ram.reset(); people.reset(); look.yaw = ram.yaw + Math.PI;
  document.querySelector('h1').textContent = 'Deliciously'; document.getElementById('go').textContent = 'Click to play'; document.getElementById('tip').textContent = '';
}
function win() {
  const old = best(), t = people.clock; if (!old || t < old) saveBest(t);
  document.querySelector('h1').textContent = 'The village is thine';
  document.getElementById('go').textContent = `${clockText(t)}${!old || t < old ? ', thy best yet' : ` (best ${clockText(old)})`}. Click to corrupt it anew`;
  sound.bell(); pause(); document.exitPointerLock?.();
}
function lose() {
  document.querySelector('h1').textContent = people.killer.priest ? 'Exorcised!' : 'Slain!';
  document.getElementById('go').textContent = `${people.killer.name} ${people.killer.fate} after ${clockText(people.clock)}, with ${people.all.length - people.faithful().length} souls thine. Click to try again`; document.getElementById('tip').textContent = people.killer.tip;
  pause(); document.exitPointerLock?.();
}
function play() {
  if (people.won || people.lost) restart();
  wakeSound(); if (!playing) sound.bell(); playing = true; start.classList.add('hidden');
  look.yaw = ram.yaw + Math.PI;
  // If the browser refuses to capture the mouse, dragging still works.
  try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* same */ }
}
function pause() { playing = false; book.toggle(false); keys.clear(); people.gossip.menu = null; start.classList.remove('hidden'); }
start.addEventListener('click', play);
const record = best(); if (record) document.getElementById('go').textContent = `Click to play. Thy best time: ${clockText(record)}`;
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) pause(); });
addEventListener('mousemove', e => {
  if (!playing || book.open || (!document.pointerLockElement && !e.buttons)) return;
  look.yaw -= e.movementX * TUNE.mouse;
  look.pitch = THREE.MathUtils.clamp(look.pitch + e.movementY * TUNE.mouse, -0.15, 1.3);
});
canvas.addEventListener('mousedown', e => { if (!playing || book.open) return; if (e.button === 0) butt(); if (e.button === 2) people.kick(look.yaw); });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { look.dist = THREE.MathUtils.clamp(look.dist + e.deltaY * 0.005, 3, 12); }, { passive: true });
addEventListener('keydown', e => {
  if (!playing || e.metaKey || e.ctrlKey) return;
  if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) { book.toggle(); sound.page(); tabAt = performance.now(); } return; }
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'Escape') { if (book.open) return book.toggle(false); pause(); }
  if (book.open) return;
  if (e.code === 'Space') { if (ram.hidden) people.climbOut(look.yaw + Math.PI); else ram.jump(); }
  if (e.code === 'KeyC') grazeKey = !people.hide();
  if (e.code === 'KeyX') people.use();
  const pickN = /^Digit([1-9])$/.exec(e.code); if (pickN && people.gossip.menu) return people.gossip.choose(pickN[1] - 1);
  const order = { Digit1: 'babble', Digit2: 'tempt', Digit3: 'confess', Digit4: 'riot' }[e.code]; if (order) people.order(order);
  if (e.code === 'KeyZ') people.gear.use(look.yaw);
  if (e.code === 'KeyV') people.kick(look.yaw);
  if (e.code === 'KeyM') sound.mute = !sound.mute;
  if (e.code === 'KeyE') butt();
  if (e.code === 'KeyF') people.steal();
  if (e.code === 'KeyG') people.whisper();
  if (e.code === 'KeyQ') ram.toggleFlop();
  if (e.code === 'KeyB') people.offer();
  if (e.code === 'KeyR') restart();
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Tab' && book.open && performance.now() - tabAt > 400) book.toggle(false); }); // tap it, or hold it
addEventListener('blur', () => keys.clear());
function butt() { if (ram.hidden) return people.climbOut(look.yaw + Math.PI); people.drop(); people.breathe(); ram.butt(); } // nobody headbutts with their mouth full
const held = (...codes) => codes.some(c => keys.has(c)) ? 1 : 0;
function wish() { // which way the player is asking to go, relative to the camera
  const x = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'), z = held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown');
  if (!x && !z) return null;
  const s = Math.sin(look.yaw), c = Math.cos(look.yaw);
  return new THREE.Vector3(x * c - z * s, 0, -x * s - z * c).normalize();
}

// ---- Loop: fixed physics ticks, smooth drawing in between ----
const TICK = 1 / 60, aim = new THREE.Vector3(START.x, 1, START.z), dir = new THREE.Vector3();
let spare = 0, last = performance.now(), camDist = look.dist;
function tick() {
  if (ram.freeze > 0) { ram.freeze -= TICK; return; } // brief pause on impact, for weight
  ram.grazing = playing && grazeKey && keys.has('KeyC') && !ram.flop;
  ram.step(TICK, playing ? wish() : null, held('ShiftLeft', 'ShiftRight') === 1);
  if (playing) people.step(TICK);
  field.step(TICK); ram.sync();
  if (playing && people.won) win();
  if (playing && people.lost) lose();
}
function moveCamera(dt, time) {
  if (!playing) look.yaw += dt * 0.12;
  aim.lerp(dir.copy(ram.m.root.position).add({ x: 0, y: 0.75, z: 0 }), 1 - Math.exp(-14 * dt));
  dir.set(Math.sin(look.yaw) * Math.cos(look.pitch), Math.sin(look.pitch), Math.cos(look.yaw) * Math.cos(look.pitch));
  // Pull in rather than clip through walls.
  const hit = field.world.castRay(new RAPIER.Ray(aim, dir), look.dist, true, RAPIER.QueryFilterFlags.ONLY_FIXED, undefined, undefined, ram.body, c => !field.things.has(c.parent()?.handle));
  const want = hit ? Math.max(1.2, hit.timeOfImpact - 0.3) : look.dist;
  camDist = want < camDist ? want : camDist + (want - camDist) * (1 - Math.exp(-5 * dt));
  camera.position.copy(aim).addScaledVector(dir, camDist);
  camera.position.y = Math.max(0.25, camera.position.y);
  camera.lookAt(aim);
  ram.shake = Math.max(0, ram.shake - dt * 1.6);
  const s = ram.shake * ram.shake * 0.35;
  camera.position.x += Math.sin(time * 71) * s; camera.position.y += Math.sin(time * 83) * s;
  const v = ram.body.linvel(), fov = 62 + Math.max(0, Math.hypot(v.x, v.z) - TUNE.trot) * 1.6;
  camera.fov += (fov - camera.fov) * (1 - Math.exp(-5 * dt)); camera.updateProjectionMatrix();
}
const sign = document.getElementById('place');
let place = '';
function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  for (spare += dt * (book.open ? 0 : people.gossip.menu ? 0.12 : 1); spare >= TICK; spare -= TICK) tick();
  const alpha = ram.freeze > 0 ? 1 : spare / TICK;
  ram.draw(dt, alpha, now / 1000); field.draw(dt, alpha, now / 1000); people.draw(dt, playing ? alpha : 1, now / 1000); moveCamera(dt, now / 1000);
  if (playing) sound.music(people.hunted());
  const here = placeName(ram.pos.x, ram.pos.z);
  if (playing && here && here !== place) { sign.textContent = place = here; sign.getAnimations().forEach(a => a.cancel()); sign.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], 3500); }
  camera.updateMatrixWorld(); sky.draw(people.clock, ram.m.root.position, camera.position); hud.draw(dt, people, camera, look, field);
  field.fadeTrees(dt, camera.position, ram.m.root.position);
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(frame);
if (import.meta.env.DEV) window.game = { ram, field, look, keys, tick, play, camera, renderer, taken, people, hud, book, frame }; // for poking at in the console
