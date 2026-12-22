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
export async function first(sc, M, q) { const T = await makeTheo({ wear: 'pajamas' }), B = makeBed({ sleeper: T }), A = await makeArena(), F = await makeFist({ k: +(q.get('k') || 9) }), X = makeFx({ puffs: 700, shards: 120, rings: 4 }), n = (k, d) => (q.has(k) ? +q.get(k) : d); sc.add(T.root, B.group, A.group, F.root, X.group);
  return { draw: t => { noonLight(M); M.sun({ center: [0, 0.8, 0], size: 4.5 }); A.reset(); A.floor.pose(FLOORS.flat, FLOORS.ring, n('ring', 1)); A.update(1, { feel: 'shield' }); B.group.position.set(0, -0.16, 0); B.lie(T, TS.finger); T.face(THEO.asleep).apply(0); B.apply(); const p = T.at('f23R'), tip = p.clone().add(new THREE.Vector3(0.0, 0.03, 0)); F.at(tip.clone().add(new THREE.Vector3(n('fx', 0), n('fy', 0.0), n('fz', 0))), { dir: [-0.12, -1, 0.05], back: [0.1, 0.1, 1], arm: [n('ax', 0.5), 1, -0.25] }); X.begin(); X.dust(0.5, { at: [0, 0, 0], n: 34, r: [0.25, 1.3], speed: [4, 9], spread: 1, up: 0.5, life: 3, flat: 0.75, pal: 'cream', seed: 5 }); X.shards(0.42, { kind: 'rock', at: [0, 0.2, 0], n: 60, size: [0.06, 0.34], speed: [2, 9], up: [2, 7], seed: 7 }); X.end(); return { blur: 0 }; } }; }
