// Things of the episode alone, one view per second:  node render.mjs --ep chernobyl --q part=lab,set=theo --stills 0,1,2 --cols 3 --cell 640 --dir lab
import { makeSplit } from '../../engine/mk/bunker.js';
import { makeValveRoom, makeTossCoin } from '../../engine/mk/valve.js';
import { makeFlat, FL } from '../../engine/mk/flat.js';
import { makeCellar, makeRover, makeChunk } from '../../engine/mk/cellar.js';
import { makeTomb, makePlugWall, makeRoofTop } from '../../engine/mk/tomb.js';
import { makeDesk } from '../../engine/mk/desk.js';
import { actors } from './kit.js';
import * as THREE from 'three';
import { cel, part, emit } from '../../engine/mk/cel.js';
import { put } from '../../engine/mk/act.js';
import { THEO } from '../../engine/mk/theo.js';
import { MV, EX, fit } from '../../engine/mk/moves.js';
import { look } from '../../engine/stage.js';
import { makeWheel, makeTank, makeTanks, makeSign, makeCucumber, makeFork, makeGauge } from '../../engine/mk/zone.js';

import { makeFire } from '../../engine/mk/fire.js';
import { sunStar } from '../../engine/mk/pripyat.js';

import { glow } from './kit.js';
import { makeReactorHall } from '../../engine/mk/hall4.js';
import { makeBlock } from '../../engine/mk/station.js';
import { makeLid, makeSwitchboard, beam, badge, LIGHTS } from '../../engine/mk/reactor.js';
import { makeControlRoom } from '../../engine/mk/control.js';
import { makeCorridor } from '../../engine/mk/plant.js';
import { makeTurbineHall, makeGallery } from '../../engine/mk/halls.js';
import { makeFx } from '../../engine/mk/fx.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export default async K => {
  const { M, cam } = K, q = K.q, set = q.get('set') || 'theo', scene = new THREE.Scene(), ground = part(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), cel({ color: '#C9C2B4' })); scene.add(ground);
  const lit = { key: [0.45, 0.8, 0.5], lit: '#FFFFFF', shade: '#8C84B8', rim: 0, fog: { color: '#BFD8F4', from: 20, len: 60, k: 0.8 }, bg: '#4E9BE8' }, SETS = {};
  const views = (n, f) => { K.world('lab', { scene, reset: () => { M.light(lit); M.sun({ center: [0, 1, 0], size: 3 }); } }); K.in('lab'); for (let i = 0; i < n; i++) K.shot('v' + i, 1, c => f(i, c) || { blur: 0 }); };
  SETS.theo = async () => {
    const T = await K.cast(q.get('who') || 'atom'); scene.add(T.root); const C = [[25, 1.05, 5.4, 24], [0, 1.45, 2.9, 24], [35, 1.45, 2.9, 24], [180, 1.35, 3.2, 26], [90, 1.3, 3.2, 26], [-40, 1.5, 1.7, 26]];
    const P = { ...MV.stand, handL: [0.42, 0.86, 0.14], handR: [-0.42, 0.86, 0.14], elbowL: [1, 0, -0.5], elbowR: [-1, 0, -0.5], curlL: 0.8, curlR: 0.8 }, P2 = { ...MV.stand, handL: [0.52, 1.5, 0.28], elbowL: [1, -0.5, 0], curlL: 1, palmL: [-1, 0.1, 0.2], fingersL: [0, 1, 0.1], handR: [-0.62, 1.62, 0.1], elbowR: [-1, -0.4, -0.1], curlR: [0.7, 0, 1, 1, 1], palmR: [0.2, 0, 1], fingersR: [0, 1, 0] };
    views(C.length * 2, (i, c) => { const [yaw, y, d, fov] = C[i % C.length]; put(T, { yaw }, i < C.length ? P : P2); T.face({ ...THEO.smirk }).apply(c.t, {}); T.veins?.set({ grow: 1, k: +(q.get('k') ?? 1) }); if (T.h.asset.name === 'theo90') glow(T); look(cam, V(0, y, d), V(0, y - 0.02, 0), fov); });
  };
  // the photograph on his card (id_photo.jpg): the trainee this morning, clean, very pleased
  SETS.id = async () => { const T = await K.cast('trainee'); scene.remove(ground); scene.add(T.root); views(2, (i, c) => { M.light({ ...lit, key: [-0.35, 0.75, 0.6], bg: '#8CC4BE', shade: '#8F88BC' }); T.grime(0); T.capOn(true); put(T, { yaw: 6 }, { ...MV.stand, head: [-3, 0, 4] }); T.face({ ...THEO.neutral, lid: 0.1, browIn: 0.37, browOut: 0.33, mouthW: 0.17, mouthO: i ? 0.075 : 0, mouthC: 0.085, teeth: 1, tongue: 0, lookX: 0, lookY: 0.05 }).apply(c.t, {}); look(cam, V(0, 1.56, 1.9), V(0, 1.53, 0), 24); }); };
  // somebody of the cast: who=yellow, face=<a feeling>
  SETS.one = async () => {
    const T = await K.cast(q.get('who') || 'yellow'); scene.add(T.root); const hh = T.h.at ? T.tall || 1.8 : 1.8, C = [[25, 0.95, 4.6, 26], [0, hh * 0.92, 1.3, 24], [38, hh * 0.92, 1.3, 24], [90, hh * 0.92, 1.4, 24], [180, 0.95, 4.6, 26], [-30, hh * 0.8, 2.4, 26]], ex = { ...(EX[q.get('face')] || {}), ...(q.get('e') ? Object.fromEntries(q.get('e').split('~').map(x => x.split(':')).map(([a, b]) => [a, +b])) : {}) };
    const P = { ...MV.stand, handL: [0.36, 0.84, 0.1], handR: [-0.36, 0.84, 0.1], elbowL: [1, 0, -0.5], elbowR: [-1, 0, -0.5] };
    views(C.length, (i, c) => { const [yaw, y, d, fov] = C[i]; put(T, { yaw }, fit(T)(P)); T.F.set({ gaze: [0, 0], ...ex }); T.apply(c.t, {}); look(cam, V(0, y, d), V(0, y - 0.02, 0), fov); });
  };
  // several people, a row for each: whole from the front, from the side and from behind, the face from the front and in three quarters
  SETS.cast = async () => {
    const L = (q.get('who') || 'lucky.doctor.colonel.latch.vera').split('.'), F = []; for (const w of L) { const [n, i] = w.split('-'), A = await K.cast(n, i ? { i: +i } : {}, w); scene.add(A.root); F.push(A); }
    const P = { ...MV.stand, handL: [0.36, 0.84, 0.1], handR: [-0.36, 0.84, 0.1], elbowL: [1, 0, -0.5], elbowR: [-1, 0, -0.5] }, face = (q.get('face') || '').split('.');
    K.world('cast', { scene, reset: () => { M.light(lit); } }); K.in('cast'); F.forEach((A, j) => [[22, 0.52, 1.18], [92, 0.52, 1.18], [186, 0.52, 1.18], [0, 0.92, 0.36], [36, 0.92, 0.36]].forEach(([yaw, h, high], i) => K.shot('c' + j + '_' + i, 1, c => { for (const B of F) B.root.visible = B === A; const tall = A.at('head').y > 0 ? A.h.rig.dim.shoulderY * 1.22 : 1.8, ey = A.F?.L ? A.F.L.ey : tall * 0.94; put(A, { x: 0, z: 0, yaw }, fit(A)(P)); A.F.set({ gaze: [0, 0], ...(EX[face[j] || face[0]] || {}) }); A.apply(c.t, {}); const y = i < 3 ? tall * h : ey, f = 24, H = i < 3 ? tall * high : tall * 0.27, d = H / 2 / Math.tan(f * Math.PI / 360); M.sun({ center: [0, y, 0], size: H * 0.7 }); look(cam, V(0, y, d), V(0, y, 0), f); return { blur: 0 }; })));
  };
  // parts of people from near: [who, yaw, bone or height, shift, height of the frame, feeling]
  SETS.near = async () => {
    const F = {}, L = q.get('of').split('_').map(x => x.split('.')); for (const [w] of L) if (!F[w]) { const [n, i] = w.split('-'); F[w] = await K.cast(n, i ? { i: +i } : {}, w); scene.add(F[w].root); }
    const P = { ...MV.stand, handL: [0.26, 1.02, 0.3], handR: [-0.26, 1.02, 0.3], elbowL: [1, -0.2, -0.5], elbowR: [-1, -0.2, -0.5], palmL: [0, -1, 0], palmR: [0, -1, 0], fingersL: [-0.4, 0, 1], fingersR: [0.4, 0, 1] };
    K.world('near', { scene, reset: () => { M.light(lit); } }); K.in('near'); L.forEach(([w, yaw, bone, H, e], i) => K.shot('n' + i, 1, c => { for (const k in F) F[k].root.visible = k === w; const A = F[w]; put(A, { x: 0, z: 0, yaw: +yaw }, fit(A)(P)); A.F.set({ gaze: [0, 0], ...(EX[e] || {}) }); A.apply(c.t, {}); const p = bone === 'face' ? V(0, A.F.L.ey - 0.02, 0) : A.at(bone).clone(), h = +H / 100, d = h / 2 / Math.tan(12 * Math.PI / 180); M.sun({ center: p.toArray(), size: h * 0.9 }); look(cam, V(p.x, p.y, p.z + d), p, 24); return { blur: 0 }; }));
  };
  SETS.wheel = async () => { const W = makeWheel(); scene.add(W.group); W.group.position.y = -W.yb; const C = [[0, 0, 20, 40, {}], [35, 8, 22, 40, { spin: 0.3 }], [70, 0, 22, 40, { spin: 0.5 }], [10, -6, 5, 40, {}], [20, 4, 20, 40, { spin: 1, hang: 0, blur: 1, legs: 1 }], [15, 0, 9, 24, { spin: 0.12 }]];
    views(C.length, (i, c) => { const [yaw, dy, d, fov, o] = C[i], y0 = -W.yb, a = yaw * Math.PI / 180, t = i === 3 ? V(0, 0.8, 0) : i === 5 ? V(0, y0 - W.R, 0) : V(0, y0, 0); W.set(o); M.sun({ center: [0, 7, 0], size: 9 }); look(cam, V(t.x + Math.sin(a) * d, t.y + dy * 0.6, Math.cos(a) * d), t, fov); }); };
  // a thing at the origin from several sides: [yaw, pitch, distance, fov, height of the target]
  const around = (C, f) => views(C.length, (i, c) => { const [yaw, p, d, fov, ty = 0] = C[i], a = yaw * Math.PI / 180, b = p * Math.PI / 180, r = f?.(i, c); M.sun({ center: [0, ty, 0], size: d * 0.4 }); look(cam, V(Math.sin(a) * Math.cos(b) * d, ty + Math.sin(b) * d, Math.cos(a) * Math.cos(b) * d), V(0, ty, 0), fov); return r; });
  SETS.tank = async () => { const T = makeTank({ n: 9 }); scene.add(T.group); around([[40, 14, 14, 30, 1.2], [90, 5, 14, 30, 1.2], [0, 6, 13, 30, 1.2], [215, 30, 14, 30, 1.2], [20, 4, 7.5, 40, 1.6], [25, 50, 13, 30, 1.2]], i => { T.aim(i === 5 ? 30 : 0, i === 5 ? 10 : 2); }); };
  SETS.sign = async () => { const S = makeSign(); scene.add(S.group); S.tilt(5); around([[0, 0, 5.6, 34, 1.8], [35, 5, 5.6, 34, 1.8], [0, 0, 2.6, 34, 2.3]]); };
  SETS.food = async () => { const g = new THREE.Group(), C = makeCucumber(), F = makeFork(); scene.add(g); g.position.y = 1; g.add(C.group, F.group); F.group.position.set(0.005, -0.13, 0.012); C.group.rotation.x = 0.3; around([[0, 0, 0.75, 30, 1], [40, 10, 0.75, 30, 1], [-30, -8, 0.75, 30, 1], [0, 0, 0.75, 30, 1]], i => { C.bites(i === 3 ? 2 : i === 2 ? 3 : 1); }); };
  SETS.fire = async () => { const F = makeFire(); scene.add(F.mesh); views(12, (i, c) => { F.begin(); const t = i * 0.045; F.burst(t, { at: [-1.6, 1.4, 0], size: 1.2, seed: 3 }); F.burst(t, { at: [1, 1.4, 0], size: 1.2, seed: 5 }); F.flash(i * 0.014, { at: [-2.6, 3.4, 0], dir: [1, 0.05, 0], len: 3.6, wide: 0.8, seed: 2 }); F.flash(i * 0.014, { at: [2, 3.4, 0], dir: [0.3, 0, 1], len: 3.6, wide: 0.8, seed: 4 }); F.end(); look(cam, V(0, 2.2, 9), V(0, 2.2, 0), 34); return { overlay: g => F.glow(g, K.px, 0.5) }; }); };
  SETS.gauge = async () => { const A = makeGauge(); A.group.position.y = 1; scene.add(A.group); around([[0, 5, 0.6, 30, 1], [35, 20, 0.6, 30, 1]], i => { A.level(9, i ? 0.5 : 0); }); };
  SETS.square = async () => { const P = await K.place('pripyat'), A = makeTanks(); scene.remove(ground); scene.add(P.group, A.group); const C = [[0, 1.2, 4.2, 0, 1.6, 0, 40], [0, 2.4, -5, 0, 2.6, 10, 50], [-20, 14, 44, 0, 3, 0, 42], [28, 3, 14, 0, 3, -6, 45], [0, 40, 52, 0, 0, 0, 45], [-3, 1.5, -2, -30, 6, -40, 45]];
    K.world('sq', { scene, reset: () => { P.light(M); M.sun({ center: [0, 2, 8], size: 30 }); } }); K.in('sq'); for (const [i, q] of C.entries()) K.shot('q' + i, 1, c => { P.show({ front: ![0, 2, 4].includes(i) }); look(cam, V(...q.slice(0, 3)), V(...q.slice(3, 6)), q[6]); return { blur: 0, overlay: g => { const s = K.px(P.sun); if (i === 0 || i === 5) sunStar(g, s[0] ?? s.x, s[1] ?? s.y, 40); } }; }); };
  // the block, the night of the test: [camera, target, fov, light, what to set]
  SETS.reactor = async () => {
    scene.remove(ground); const only = (q.get('what') || 'hall.block.corridor.room.phones').split('.'), W = { hall: () => { const g = new THREE.Group(), H = makeReactorHall(), L = makeLid(); g.add(H.group, L.group); return { group: g, H, L }; }, block: makeBlock, corridor: makeCorridor, room: makeControlRoom, phones: makeSwitchboard, small: () => { const g = new THREE.Group(), b = beam(), c = badge(); c.group.position.set(0, 1.2, 0); b.group.position.set(0, 0.4, 0); g.add(b.group, c.group); return { group: g, b, c }; } }, S = {};
    for (const n of only) { S[n] = W[n](); scene.add(S[n].group); }
    const V6 = { hall: [[0, 19, 0.01, 0, 0, 0, 44, 'hall', s => s.H.show(1, 1, 1, 1, 0)], [9, 9, 21, 0, 4, -4, 52, 'hall', s => { s.H.show(1, 0, 1, 1, 1); s.L.jump((x, z, i, k) => 0.35 * Math.max(0, Math.sin(x * 0.9 + z * 0.5))); }], [-2, 8.2, -17, 0, 1, 0, 50, 'hall', s => { s.H.show(1, 1, 1, 1, 1); s.L.jump(null); s.H.glow(1); }], [0, 9, 24, 0, 9, 0, 56, 'night', s => { s.H.broken(1); s.L.top = 20; s.L.flip(0.32); s.H.glow(1, '#6FC0FF'); }], [0, 7, 24, 0, 6, 0, 56, 'night', s => { s.H.broken(1); s.L.flip(1); s.H.glow(1, '#6FC0FF'); }]],
      block: [[34, 12, 92, 0, 32, -20, 46, 'night', s => s.set(0)], [40, 16, 60, 12, 34, -20, 46, 'night', s => s.set(1)], [40, 16, 60, 12, 34, -20, 46, 'night', s => s.set(1.35)], [20, 6, 130, 4, 62, -20, 56, 'night', s => { s.set(9); s.column(1, 1.3, cam); }]],
      corridor: [[0.4, 1.6, 9, -0.1, 1.5, 0, 52, 'corridor', s => s.light(1).beacon(0, false)], [0.12, 1.02, 7.2, -0.02, 1.32, 0, 50, 'alarm', s => s.light(i => (i % 3 === 1 ? 0.1 : 0.8), { col: '#FFB09A', glow: '#FF6A4A' }).beacon(c0.t, true)], [0.6, 1.4, -5, 2.3, 1.5, -2.2, 60, 'corridor', s => s.light(1).beacon(0, false)], [0.8, 1.4, -2, -2.3, 1.5, -0.2, 60, 'corridor', s => s.light(1)], [0.2, 1.2, 9.2, 2.2, 1.0, 6.9, 60, 'corridor', s => s.light(1)], [-0.6, 1.5, 0.4, -2.3, 1.5, 4.4, 60, 'corridor', s => s.light(1)]],
      room: [[0, 1.75, 3.4, 0, 1.7, -3, 56, 'room', s => { s.dials((i, a) => 0.2 + 0.5 * a); }], [0.5, 1.7, 0.95, 0.26, 0.95, 0.05, 40, 'room', s => { s.press(1); }], [0.2, 1.35, 0.4, 0.265, 1.0, 0.05, 30, 'room', s => { s.press(0); }]],
      phones: [[1.2, 1.6, 3.2, 0.5, 1.3, 0, 46, 'room', s => { s.rec(true); s.reels(c0.t * 4); }], [1.75, 1.35, 1.35, 2.1, 1.15, 0, 40, 'room', s => { s.rec(true); s.reels(1.2); }]],
      small: [[0.1, 1.24, 0.3, 0, 1.2, 0, 24, 'room', () => {}], [2, 1.6, 3.4, 0, 0.4, 0, 46, 'room', () => {}]] };
    let c0 = { t: 0 }; K.world('re', { scene, reset: () => {} }); K.in('re'); for (const n of only) for (const [i, v] of V6[n].entries()) K.shot(n + i, 1, c => { c0 = c; for (const k of only) S[k].group.visible = k === n; LIGHTS[v[7]](M); v[8](S[n]); M.sun({ center: v.slice(3, 6), size: Math.max(2, Math.hypot(v[0] - v[3], v[1] - v[4], v[2] - v[5]) * 0.8) }); look(cam, V(...v.slice(0, 3)), V(...v.slice(3, 6)), v[6]); return { blur: 0 }; });
  };
  // the two places people are carried through
  SETS.halls = async () => {
    scene.remove(ground); const A = makeTurbineHall(), Y = makeGallery(), F = makeFire({ max: 420 }), X = makeFx({ puffs: 1600, shards: 60, rings: 2, cam }), T = await K.cast('trainee'); scene.add(A.group, Y.group, F.mesh, X.group, T.root); const C = [[0, -0.6, 0.98, 4.6, -0.4, 1.04, 0, 41, 0], [0, 1.0, 1.3, 4.6, 1.2, 1.5, 0, 52, 0.6], [1, 0.6, 1.05, 4.6, 0.4, 1.12, 0, 41, 0], [1, -1.1, 1.05, 4.6, -1.25, 1.12, 0, 52, 0.6]];
    K.world('halls', { scene, reset: () => { F.begin(); X.begin(); }, end: () => { F.end(); X.end(); } }); K.in('halls'); for (const [i, v] of C.entries()) K.shot('h' + i, 1, c => { const a = v[0] === 0; A.group.visible = a; Y.group.visible = !a; (a ? A : Y).light(M); if (a) A.fire(F, X, c.t + v[8], { x: 0 }); else Y.wind(c.t); put(T, { x: v[4], z: 0, yaw: a ? 90 : -90 }, MV.run(0.2, { len: 0.4, lean: 18 })); T.face({ ...THEO.resolve }).apply(c.t, {}); M.sun({ center: [v[4], 0.9, 0], size: 3.4 }); look(cam, V(...v.slice(1, 4)), V(...v.slice(4, 7)), v[7]); return { focus: 4.6, blur: 4, range: 0.5, overlay: g => { if (a) F.glow(g, K.px, 0.1); } }; });
  };
  // white clothes: folds, seams, soot
  SETS.worn = async () => {
    const T = await K.cast('trainee'), L = await K.cast('limper'), Y = await K.cast('freckle'), O = await K.cast('operator'), W = await K.cast('worker', { i: 1 }), W2 = await K.cast('worker', { i: 5 }), all = [T, L, Y, O, W, W2], on = [[T, 0, 20], [T, 0.45, 200], [T, 0.8, -35], [L, 0.8, 25], [Y, 0.55, 20], [O, 0.3, 25], [W, 0.45, 20], [W2, 0.45, 205]]; for (const A of all) { scene.add(A.root); console.log('[log]', A.name, Object.keys(A.h.meshes).join(' ')); }
    K.world('worn', { scene }); K.in('worn'); on.forEach(([A, g, yaw], i) => K.shot('w' + i, 1, c => { for (const q of all) q.root.visible = q === A; A.grime(g); put(A, { x: 0, z: 0, yaw }, { ...MV.stand, handL: [0.42, 1.02, 0.16], handR: [-0.3, 0.86, 0.1], footL: [0.17, 0.071, 0.06], footR: [-0.15, 0.071, -0.04] }); if (A === T) { T.capOn(i === 0); T.face(THEO.curious).apply(c.t, {}); } else { A.F.set({ gaze: [0, 0] }); A.apply(c.t, {}); } M.light({ ...lit, shade: '#9C90C8', bg: '#7FB4E8' }); M.sun({ center: [0, 0.9, 0], size: 1.6 }); look(cam, V(0, 1.05, 3.4), V(0, 0.86, 0), 32); }));
  };
  // the wall with the steel door: cut open, from his side, from theirs; [camera, target, fov, light, what to set]
  SETS.split = async () => {
    scene.remove(ground); const Z = makeSplit(); scene.add(Z.group); const C = [[0.2, 1.75, 9.2, 0.2, 1.5, 0.5, 23.5, 'cut', () => Z.mode('cut').fall(2).tint('#7D86D8', '#FFFFFF')], [4.9, 1.6, 0.7, 0.3, 1.25, 0, 44, 'dark', t => Z.mode('full').fall(0).alarm(t, true)], [5.2, 1.5, -0.9, 0.3, 1.25, 0.2, 46, 'dark', t => { Z.mode('full').fall(0).alarm(t, true); Z.door.open(104).bolts(1); }], [-4.7, 1.6, 1.0, 0, 1.45, -0.2, 50, 'warm', () => Z.mode('full')], [0.75, 1.15, -2.1, 1.1, 1.12, 0.6, 52, 'warm', () => { Z.mode('full'); Z.door.open(100).bolts(i => (i > 6 ? 1 : 0)); }], [-1.0, 1.15, -0.72, -1.02, 1.02, -1.72, 40, 'warm', () => Z.mode('full')], [-2.0, 1.9, 1.6, -2.6, 1.5, -2.3, 60, 'warm', () => Z.mode('full')], [0.9, 1.42, 0.35, 0.36, 1.38, 0.06, 40, 'dark', () => { Z.mode('full'); Z.door.dent(1).prints(3); }], [0.74, 1.4, 0.12, 0.36, 1.375, 0.055, 36, 'dent', () => { Z.mode('full'); Z.door.dent(1); }]], pick = (q.get('of') || '0.1.2.3.4.5.6.7').split('.').map(Number);
    K.world('split', { scene, reset: () => { Z.mode('full').tint().fall(0).clock(1, 24).lamp(1).alarm(0, false); Z.door.open(0).bolts(1).wheel(0).dent(0).prints(0); } }); K.in('split'); for (const i of pick) K.shot('s' + i, 1, c => { const v = C[i]; Z.light(M, v[7] === 'dent' ? 'dark' : v[7]); if (v[7] === 'dent') M.light({ key: [0.42, 0.86, 0.3], lit: '#D6E2FF', shade: '#5A5596', rim: 0, fog: { color: '#2E2C62', from: 40, len: 14, k: 0.1 }, bg: '#1C1A44' }); v[8](c.t + 0.4); M.sun({ center: v.slice(3, 6), size: Math.max(2, Math.hypot(v[0] - v[3], v[1] - v[4], v[2] - v[5]) * 0.8) }); look(cam, V(...v.slice(0, 3)), V(...v.slice(3, 6)), v[6]); return { blur: 0 }; });
  };
  // the valve and his hands on it; the coin
  SETS.valve = async () => {
    scene.remove(ground); const R = makeValveRoom(), T = await K.cast('trainee'), A = actors(K, { on: q => { if (!q.root.parent) scene.add(q.root); } }), C2 = makeTossCoin({ r: 0.4 }); scene.add(R.group, C2.group, T.root); const at = { x: 0, z: -0.98, yaw: 0 }, pick = (q.get('of') || '0.1.2.3.4.5').split('.').map(Number);
    const grip = (P, a, b) => { let E = { ...P }; for (const [S, d] of [['L', a], ['R', b]]) { const g = R.rim(d), s = S === 'L' ? 1 : -1; put(T, at, fit(T)(E)); E = A.hold(T, S, E, { p: g.p, along: g.along.clone().multiplyScalar(-s), palm: g.out.clone().negate(), r: R.r }); } return E; }, LEAN = { ...MV.stand, hip: [0, 0.8, -0.02], chest: [24, 0, 0], head: [-2, 0, 0], elbowL: [1, 0.1, -0.4], elbowR: [-1, 0.1, -0.4], footL: [0.2, 0.071, 0.16], footR: [-0.2, 0.071, -0.2] };
    const V8 = [[0, 1.35, 2.6, 0, 1.2, -0.6, 46, 1], [0.5, 1.5, 0.75, 0, 1.12, -0.4, 40, 1], [0, 2.1, 0.35, 0, 1.0, -0.35, 40, 1], [0, 1.35, 2.6, 0, 1.2, -0.6, 46, 0], [0, 0, 1.6, 0, 0, 0, 36, 2], [-1.6, 1.3, 0.8, 0, 1.15, -0.7, 44, 1]];
    K.world('valve', { scene }); K.in('valve'); for (const i of pick) K.shot('v' + i, 1, c => { const v = V8[i], hot = v[7]; R.group.visible = T.root.visible = v[7] < 2; C2.group.visible = v[7] === 2; R.heat(hot === 1 ? 1 : 0).light(M, hot === 1 ? 1 : 0); C2.group.rotation.set(0.35, 0.5, 0.1); if (v[7] === 2) M.light(lit); put(T, at, grip(LEAN, -25, 205)); T.face(THEO.resolve).apply(c.t, {}); M.sun({ center: v[7] === 2 ? [0, 0, 0] : [0, 1.1, -0.5], size: 1.6 }); look(cam, V(...v.slice(0, 3)), V(...v.slice(3, 6)), v[6]); return { blur: 0 }; });
  };
  // the two rooms with one wall between them
  SETS.flat = async () => {
    scene.remove(ground); const R = makeFlat(); scene.add(R.group); const C = [[0, 1.5, 9.2, 0, 1.35, 0, 24, 'cut', 'eve'], [-1.0, 1.35, 1.7, -2.3, 1.45, -2, 52, 'full', 'eve'], [-2.36, 1.6, -0.4, -2.36, 1.75, -4, 48, 'full', 'eve'], [-3.0, 1.3, 1.5, -0.5, 0.9, -1.0, 50, 'full', 'eve'], [0.6, 1.4, 1.6, 2.3, 1.1, -1.4, 56, 'full', 'eve'], [0, 1.5, 9.2, 0, 1.35, 0, 24, 'cut', 'night']], pick = (q.get('of') || '0.1.2.3.4.5').split('.').map(Number);
    K.world('flat', { scene }); K.in('flat'); for (const i of pick) K.shot('f' + i, 1, c => { const v = C[i]; R.mode(v[7]).tint(v[7] === 'cut' ? '#8E9AE6' : '#FFFFFF', '#FFFFFF').wheel(c.t).light(M, v[8]); M.sun({ center: v.slice(3, 6), size: 4 }); look(cam, V(...v.slice(0, 3)), V(...v.slice(3, 6)), v[6]); return { blur: 0 }; });
  };
  // the cellar under the lid: [camera, target, fov, light, what to set]; the robot, the piece of plaster
  // Lucky's desk at night: --q part=lab,set=desk,of=0.1.2.3
  SETS.desk = async () => {
    scene.remove(ground); const R = makeDesk(), T = await K.cast('lucky'); scene.add(R.group, T.root); const A = actors(K, { on: x => x, scene }), pick = (q.get('of') || '0.1.2.3').split('.').map(Number), SITD = { ...MV.stand, hip: [0, 0.5, 0], hipRot: [6, 0, 0], chest: [6, 0, 0], head: [6, 0, 0], footL: [0.12, 0.071, 0.44], footR: [-0.12, 0.071, 0.4], kneeL: [0.2, 0.4, 1], kneeR: [-0.2, 0.4, 1], handL: [0.24, 0.79, 0.42], handR: [-0.24, 0.79, 0.4], palmL: [0, -1, 0], palmR: [0, -1, 0], fingersL: [-0.3, 0, 1], fingersR: [0.3, 0, 1], curlL: 0.3, curlR: 0.3 };
    const C = [[0.5, 1.55, 1.75, 0.0, 1.05, -0.5, 40], [0.1, 1.42, -0.25, 0.0, 0.78, 0.1, 40], [-0.5, 1.2, 0.9, 0.46, 0.86, 0.02, 34], [0.0, 1.3, 1.1, 0.0, 1.3, -0.6, 34]];
    K.world('desk', { scene, reset: () => 0 }); K.in('desk'); for (const i of pick) K.shot('d' + i, 1, c => { const v = C[i]; R.light(M); R.flip(i === 1 ? c.lt : 0); T.root.visible = i !== 1; A.show(c, T, { x: 0, z: -0.72, yaw: 0 }, SITD, EX.calm); M.sun({ center: v.slice(3, 6), size: 1.6 }); look(cam, V(...v.slice(0, 3)), V(...v.slice(3, 6)), v[6]); return { blur: 0 }; });
  };
  SETS.cellar = async () => {
    scene.remove(ground); const R = makeCellar(), T = await K.cast('trainee'); scene.add(R.group, T.root); const NEST = R.nest, C = [[0.6, 1.5, 5.6, 0.9, 1.75, -2, 50, 'ember', t => R.ember(1, t).fungus(1, NEST, t).tally(9), [-1.2, 0.3, 20]], [0.6, 1.5, 5.6, 0.9, 1.75, -2, 50, 'day', t => R.ember(0.7, t).sky(1, t).fungus(0.4, NEST, t), [1.4, 0.2, -30]], [2.3, 0.95, 0.9, 2.55, 0.85, -3, 44, 'ember', t => R.ember(1, t).fungus(1, NEST, t)], [2.0, 1.3, -3.55, 1.0, 1.42, -5.1, 46, 'ember', t => R.ember(1, t).fungus(1, NEST, t)], [-2.9, 1.25, 3.9, -3.7, 1.35, -1, 44, 'dark', t => R.ember(0.25, t).fungus(1, null, t), [-3.8, 0.1, 30]], [-1.9, 1.25, -1.75, -2.3, 1.05, -3.6, 42, 'ember', t => R.ember(1, t).tally(8.5)], [2.2, 0.9, 1.6, 6.6, 6.4, 0.3, 62, 'day', t => R.sky(1, t)], [1.0, 1.4, -3.4, -2.2, 1.4, 5, 56, 'ember', t => R.ember(1, t), [-1.6, 0.6, 180]]], pick = (q.get('of') || '0.1.2.3.4.5.6.7').split('.').map(Number);
    K.world('cellar', { scene, reset: () => { R.ember(1, 0).sky(0).fungus(1).tally(0); } }); K.in('cellar'); for (const i of pick) K.shot('c' + i, 1, c => { const v = C[i]; T.root.visible = !!v[9]; if (v[9]) { put(T, { x: v[9][0], z: v[9][1], yaw: v[9][2] }, MV.stand); T.face(THEO.neutral).apply(c.t, {}); } R.light(M, v[7]); v[8](c.t); M.sun({ center: v.slice(3, 6), size: Math.max(2, Math.hypot(v[0] - v[3], v[1] - v[4], v[2] - v[5]) * 0.8) }); look(cam, V(...v.slice(0, 3)), V(...v.slice(3, 6)), v[6]); return { blur: 0 }; });
  };
  SETS.rover = async () => { const R = makeRover(), P = makeChunk(); scene.add(R.group, P.group); P.group.position.set(0, 1.6, 0); around([[28, 14, 2.0, 30, 0.34], [90, 6, 2.0, 30, 0.34], [150, 18, 2.0, 30, 0.34], [10, 0, 0.5, 30, 1.6], [30, 10, 0.5, 30, 1.6], [10, 0, 0.5, 30, 1.6]], i => { R.drive(i * 0.02).neck(i === 0 ? -20 : 0, i === 2 ? -10 : 8).lamp(i === 1 ? 0 : 1); P.bites(i === 5 ? 3 : i === 4 ? 1 : 0); }); };
  // the sarcophagus, its wall with the block, the roof: [camera, target, fov, which, what to set]
  SETS.tomb = async () => {
    scene.remove(ground); const TB = makeTomb(), PW = makePlugWall(), RT = makeRoofTop(), all = { TB, PW, RT }; for (const k in all) scene.add(all[k].group); const C = [[-18, 5, 112, 0, 30, 0, 40, 'TB', () => TB.set(0).move(1).light(M, 'eve')], [30, 4, 104, -4, 30, 0, 42, 'TB', () => TB.set(1).light(M, 'night')], [1.6, 1.5, 6.4, 0.1, 1.35, 0, 42, 'PW', () => PW.light(M).block(0)], [2.4, 1.5, 4.6, 0, 0.9, 0.4, 40, 'PW', () => PW.light(M).block(1.3)], [0.4, 1.3, 7.2, 0, 1.9, -4, 44, 'RT', () => RT.light(M)], [-40, 3, 92, -12, 9, 40, 40, 'TB', () => TB.set(0).move(2).light(M, 'eve')]], pick = (q.get('of') || '0.1.2.3.4.5').split('.').map(Number);
    K.world('tomb', { scene }); K.in('tomb'); for (const i of pick) K.shot('t' + i, 1, c => { const v = C[i]; for (const k in all) all[k].group.visible = k === v[7]; v[8](c.t); const far = v[7] === 'TB'; M.sun({ center: far ? [0, 20, 20] : v.slice(3, 6), size: far ? 90 : Math.max(3, Math.hypot(v[0] - v[3], v[1] - v[4], v[2] - v[5]) * 0.9) }); look(cam, V(...v.slice(0, 3)), V(...v.slice(3, 6)), v[6]); return { blur: 0 }; });
  };
  // wolves: q.p a list of poses (names of WP, run-0.3), one view each: [yaw, pitch, distance]
  SETS.wolf = async () => {
    const { makeWolf, WP } = await import('../../engine/mk/wolf.js'), Wf = makeWolf({ col: q.get('col') || 'grey', torn: q.has('torn') }); scene.add(Wf.group); const L = (q.get('p') || 'stand').split('.'), C = (q.get('v') || '90:8:3.4').split('~').map(x => x.split(':').map(Number)), H = +(q.get('h') || 0.62);
    K.world('wolf', { scene, reset: () => { M.light(lit); } }); K.in('wolf'); L.forEach((n, i) => C.forEach((v, j) => K.shot('w' + i + '_' + j, 1, c => { const [nm, u] = n.split('-'), P = typeof WP[nm] === 'function' ? WP[nm](+(u || 0) / 100) : WP[nm]; Wf.at(0, nm === 'leap' || nm === 'limp' ? 0.3 : 0, 0, 0).set(P).look(q.get('look') || 'angry', +(q.get('gl') || 0)); const [yaw, pit, d, hh] = v, a = yaw * Math.PI / 180, b = pit * Math.PI / 180, t = hh ? Wf.brow() : V(0, H, 0); M.sun({ center: t.toArray(), size: d * 0.4 }); look(cam, V(t.x + Math.sin(a) * Math.cos(b) * d, t.y + Math.sin(b) * d, t.z + Math.cos(a) * Math.cos(b) * d), t, 26); return { blur: 0 }; })));
  };
  await SETS[set]();
};
