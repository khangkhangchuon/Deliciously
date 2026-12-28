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
const signs = ['bread', 'boot', 'meat', 'potion', 'shears', 'candle', 'fish', 'book'];
const NAMES = { bread: 'loaf', meat: 'ham', boot: 'best boot', beads: 'prayer beads' };
export const lootName = kind => NAMES[kind] ?? kind;
export const LOOT = Object.fromEntries([...Object.entries(own), ...signs.map(s => [s, g => icon(g, s, 0, 0, 0)])]
  .map(([name, build]) => [name, { mass: 2, sound: 'thud', loot: true, shape: () => RAPIER.ColliderDesc.ball(0.26), lift: 0.3, build }]));
export const FOOD = new Set(['basket', 'cabbage', 'sack', 'bread', 'meat', 'fish']);
