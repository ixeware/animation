// Light of the places of episode 3.
export const noonLight = (M, o = {}) => M.light({ key: [0.1, 1, 0.3], lit: '#FFF9EA', shade: '#9C8CC4', rim: 0, fog: { color: '#CFE4F6', from: 14, len: 60, k: 0.42 }, bg: '#CBE6FA', ...o });

import * as THREE from 'three';
import { makeTheo, THEO } from './theo.js';
import { makeBed, TS } from './bed.js';
import { cel, part } from './cel.js';
// lab: Theo asleep in his bed on a plain ground
export async function bed(sc, M, q) { const T = await makeTheo({ wear: 'pajamas' }), B = makeBed({ sleeper: T }); sc.add(T.root, B.group, part(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), cel({ color: '#C6B196', shade: '#8E7E9C' }), { shadow: false })); return { draw: t => { noonLight(M); M.sun({ center: [0, 0.6, 0], size: 1.7 }); B.lie(T, TS[q.get('p') || 'back']); T.face(THEO.asleep).apply(t); B.apply(); return {}; } }; }

import { makeArena, FLOORS } from './arena.js';
import { makeFist } from './cast/fist.js';
import { makeFx } from './fx.js';
// lab: the picture of the thumbnail
export async function first(sc, M, q) {
  const n = (k, d) => (q.has(k) ? +q.get(k) : d), T = await makeTheo({ wear: 'pajamas' }), B = makeBed({ sleeper: T }), A = await makeArena(), F = await makeFist({ k: n('k', 9.5) }), X = makeFx({ puffs: 900, shards: 160, rings: 4 });
  sc.add(T.root, B.group, A.group, F.root, X.group); sc.userData.cull = A.people.cull;
  return { draw: t => {
    noonLight(M, { fog: { color: '#D3E2F4', from: 7, len: 26, k: 0.62 } }); M.sun({ center: [0, 0.8, 0], size: 4.5 }); A.reset(); if (n('ring', 0)) A.floor.pose(FLOORS.flat, FLOORS.ring, n('ring', 1)); A.update(1, { feel: 'shield' });
    B.group.position.set(0, n('by', 0), 0); B.lie(T, TS.finger); T.face(THEO.asleep).apply(0); B.apply();
    const tip = T.at('f23R').clone().add(new THREE.Vector3(n('fx', 0), n('fy', 0.02), n('fz', 0))); F.dent(n('dent', 1)).at(tip, { dir: [n('dirx', -0.1), -1, n('dirz', 0.5)], back: [n('bx', 0), 0.4, 1] }); F.root.visible = !n('nofist', 0);
    X.begin(); if (n('dust', 1)) for (const [x, z, r, k, y, sd] of [[-4.6, -4.2, 1.15, 5, 0.3, 1], [-6.2, -3.4, 1.6, 4, 0.9, 2], [4.9, -4.6, 1.3, 5, 0.3, 3], [6.6, -3.6, 1.8, 4, 1.0, 4], [-2.6, -5.6, 0.8, 4, 0.1, 5], [2.4, -5.8, 0.75, 4, 0.1, 6], [0.2, -6.4, 0.6, 3, 0, 7]]) X.dust(0.6, { at: [x, y, z], n: k, r: [r * 0.5, r], speed: [0.5, 2.4], spread: 1, up: 0.3, life: 9, flat: 0.7, pal: 'cream', seed: sd });
    if (n('rocks', 1)) { X.shards(0.36, { kind: 'rock', at: [0, 0.1, -2.6], n: 42, size: [0.05, 0.3], speed: [2, 9], up: [3, 8], seed: 7 }); X.rubble({ at: [0, 0, 0], n: 44, r: [1.05, 1.9], arc: [-1.35, 1.35], size: [0.03, 0.17], seed: 4 }); X.rubble({ n: 30, r: [1.6, 5], arc: [1.6, 4.7], size: [0.05, 0.3], seed: 9 }); } X.end(); return { blur: n('blur', 2.2) };
  } };
}
