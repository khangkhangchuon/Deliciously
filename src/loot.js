// Prized possessions: what villagers carry, and what you can bite off them.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { part, box, cyl, blob } from './build.js';
import { icon } from './village.js';

const own = {
  purse(g) { part(g, blob(0.2), '#7a3f6a', 0, -0.05); part(g, cyl(0.12, 0.06, 0.12, 7), '#7a3f6a', 0, 0.16); part(g, blob(0.08, 0), '#f0c040', 0, 0.12, 0.1); },
  hammer(g) { part(g, cyl(0.035, 0.035, 0.6, 6), '#a8713f'); part(g, box(0.36, 0.16, 0.16), '#4c4d54', 0, 0.28); },
  goblet(g) { part(g, cyl(0.17, 0.09, 0.2, 8), '#f0c040', 0, 0.14); part(g, cyl(0.03, 0.03, 0.2, 6), '#f0c040'); part(g, cyl(0.13, 0.13, 0.04, 8), '#f0c040', 0, -0.1); },
  ladle(g) { part(g, cyl(0.03, 0.03, 0.6, 6), '#a8713f'); part(g, blob(0.13), '#a8713f', 0, -0.32, 0.05); },
  rake(g) { part(g, cyl(0.035, 0.035, 0.9, 6), '#a8713f'); part(g, box(0.5, 0.06, 0.06), '#6f4a2d', 0, 0.45); for (let i = -2; i <= 2; i++) part(g, box(0.04, 0.16, 0.04), '#6f4a2d', i * 0.11, 0.53); },
  sword(g) { part(g, box(0.08, 0.7, 0.03), '#c3c8cf', 0, 0.2); part(g, box(0.3, 0.06, 0.07), '#f0c040', 0, -0.15); part(g, cyl(0.035, 0.035, 0.2, 6), '#5b3a22', 0, -0.27); },
  doll(g) { part(g, cyl(0.07, 0.17, 0.32, 7), '#b8503f', 0, -0.05); part(g, blob(0.12), '#ecd59a', 0, 0.2); },
  lute(g) { part(g, blob(0.2), '#c48f55', 0, -0.12).scale.z = 0.5; part(g, box(0.07, 0.5, 0.05), '#6f4a2d', 0, 0.2); },
  beads(g) { for (let i = 0; i < 9; i++) part(g, blob(0.055, 0), '#6b2f2f', Math.cos(i * 0.7) * 0.17, Math.sin(i * 0.7) * 0.17); part(g, box(0.05, 0.24, 0.05), '#f0c040', 0, -0.3); part(g, box(0.15, 0.05, 0.05), '#f0c040', 0, -0.27); },
};
// Hats sit on a head whose centre is at y 0.2.
export function hatShape(g, type, cloth) {
  if (type === 'hood') { part(g, new THREE.ConeGeometry(0.31, 0.5, 7), cloth, 0, 0.42, -0.06, -0.25); part(g, cyl(0.2, 0.32, 0.16, 8), cloth, 0, 0); }
  if (type === 'cap') part(g, cyl(0.2, 0.28, 0.16, 8), cloth, 0, 0.42);
  if (type === 'coif') part(g, blob(0.28), '#efe7d4', 0, 0.27, -0.05).scale.y = 0.85;
  if (type === 'straw') { part(g, cyl(0.46, 0.48, 0.05, 10), '#e0ba55', 0, 0.38); part(g, cyl(0.17, 0.25, 0.2, 8), '#e0ba55', 0, 0.48); }
  if (type === 'helm') { part(g, cyl(0.1, 0.28, 0.24, 8), '#8f959e', 0, 0.42); part(g, cyl(0.38, 0.4, 0.04, 10), '#8f959e', 0, 0.32); }
  if (type === 'plume') { part(g, cyl(0.32, 0.26, 0.14, 9), cloth, 0, 0.42); part(g, box(0.06, 0.5, 0.16), '#f6eed8', 0.2, 0.68, -0.08, -0.5); }
  if (type === 'hennin') { part(g, new THREE.ConeGeometry(0.22, 0.95, 8), cloth, 0, 0.78, -0.2, -0.4); part(g, box(0.3, 0.8, 0.03), '#f6eed8', 0, 0.75, -0.46, 0.15); }
  if (type === 'wimple') { part(g, blob(0.3), '#f6eed8', 0, 0.2, -0.06); part(g, blob(0.32), cloth, 0, 0.29, -0.11); }
  if (type === 'priest') { part(g, cyl(0.55, 0.55, 0.05, 14), '#24212b', 0, 0); part(g, cyl(0.24, 0.27, 0.22, 10), '#24212b', 0, 0.13); part(g, cyl(0.28, 0.28, 0.06, 10), '#7a2fa0', 0, 0.05); }
}
// Who each hat fools: they won't count as witnesses.
export const FOOLS = { hood: ['poor', 'town'], cap: ['town', 'shop', 'craft'], coif: ['town', 'shop', 'poor'], straw: ['farmer', 'poor'], helm: ['soldier'], plume: ['rich'], hennin: ['rich'], wimple: ['pious'], priest: ['town', 'shop', 'rich', 'poor', 'craft', 'soldier', 'farmer', 'pious'] };
const HAT_CLOTH = { hood: '#6b7a55', cap: '#a8623f', plume: '#7c2f6a', hennin: '#8e2f6a', wimple: '#4a4a50' };
for (const type in FOOLS) own[`hat_${type}`] = g => { const h = new THREE.Group(); h.position.y = type === 'priest' ? 0 : -0.35; g.add(h); hatShape(h, type, HAT_CLOTH[type]); };
const signs = ['bread', 'boot', 'meat', 'potion', 'shears', 'candle', 'fish', 'book'];
const NAMES = { bread: 'loaf', meat: 'ham', boot: 'best boot', beads: 'prayer beads', hat_helm: 'helmet', hat_straw: 'straw hat', hat_plume: 'feathered cap', hat_priest: "priest's hat", hive: 'beehive' };
export const lootName = kind => NAMES[kind] ?? kind.replace('hat_', '');
export const LOOT = Object.fromEntries([...Object.entries(own), ...signs.map(s => [s, g => icon(g, s, 0, 0, 0)])]
  .map(([name, build]) => [name, { mass: 2, sound: 'thud', loot: true, shape: () => RAPIER.ColliderDesc.ball(0.26), lift: 0.3, build }]));
export const FOOD = new Set(['basket', 'cabbage', 'sack', 'bread', 'meat', 'fish']);
