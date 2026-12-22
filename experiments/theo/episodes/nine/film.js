// "Nine": one minute in the drawn look (engine/mk). Theo takes the 9,000th punch with his hands in his pockets, then gives one back.
// The picture is a list of shots with lengths of their own; a shot that carries a line is as long as the line needs (timings.json).
import * as THREE from 'three';
import { mkStage } from '../../engine/mk/stage.js';
import { LIGHT } from '../../engine/mk/cel.js';
import { makeTheo, THEO } from '../../engine/mk/theo.js';
import { makeGoran } from '../../engine/mk/goran.js';
import { makeCrowd, makeExtra, FEEL, pose as seatPose } from '../../engine/mk/crowd.js';
import { makeHall } from '../../engine/mk/hall.js';
import { makeTown, makeBreach } from '../../engine/mk/town.js';
import { makeFx, makeCrater } from '../../engine/mk/fx.js';
import { makeRail, makeFurrow, makeSweat } from '../../engine/mk/props.js';
import * as D from '../../engine/mk/draw2d.js';
import { act, put, aim, num, alive, plus, mixP, ring, decay, ez, TP, GP } from '../../engine/mk/act.js';
import { project } from '../../engine/stage.js';
import { W, H as HH, FPS, clamp, lerp, smooth, DEG, srand, noise1, overshoot } from '../../engine/util.js';
import { scenes } from './scenes.js';
import { scenes2 } from './scenes2.js';
import { scenes3 } from './scenes3.js';
import { scenes4 } from './scenes4.js';
import { truck, pictures, piles, K_ } from './inserts.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const EX = { calm: {}, rage: { browDn: 1, slit: 0.35, sneer: 0.8, teeth: 0.8, grim: 0.4, flare: 1 }, shock: { browUp: 1, wide: 1, open: 0.9 }, shout: { browDn: 0.8, open: 1, sneer: 0.5, wide: 0.3 }, fear: { browIn: 1, wide: 0.8, open: 0.35, grim: 0.4 }, grin: { smile: 1.4, open: 0.6, browUpL: 1.2, browDnR: 1, slit: 0.3, show: 1.1 }, fury: { browDn: 2.2, browOut: 0.7, slit: 0.2, sneer: 1.1, teeth: 1, grim: 0.8, open: 0.3, flare: 1.2, clench: 1 }, roar: { browDn: 2.2, browOut: 0.8, wide: 0.6, open: 1.1, sneer: 1, flare: 1.4, show: 0.5 }, stun: { browUp: 1.8, browIn: 0.6, wide: 1.5, open: 0.55, iris: 0.62, pupil: 0.8 }, smug: { browUpL: 1.2, browDnR: 1, slit: 0.3, smile: 0.7 }, dread: { browIn: 1.8, browUp: 0.5, wide: 1.4, open: 0.35, grim: 0.8, iris: 0.55, pupil: 0.7 }, uneasy: { browIn: 1.1, browUp: 0.3, wide: 0.5, grim: 0.5, iris: 0.8 }, winded: { browUp: 1.4, browIn: 1.2, wide: 1.6, open: 1.15, iris: 0.5, pupil: 0.6 } };

export async function build(S, timing, q) {
  const M = mkStage(S, { shadow: 3072 }), cam = S.camera, only = q.get('part');
  // ---- the hall and everybody in it -----------------------------------------------------------------------------------------------------------
  const hall = new THREE.Scene(), H = makeHall(); hall.add(H.group); const T = await makeTheo(), G = await makeGoran(); hall.add(T.root, G.root); const X = makeFx({ puffs: 900, shards: 220, rings: 10 }); hall.add(X.group);
  const C = await makeCrowd({}); hall.add(C.group); const all = (sd, pose, names = ['back', 'left', 'right', 'front'], o = {}) => names.flatMap((n, i) => H.seats(n, { sd: sd + i * 3, pose, ...o })), pick = L => a => L[Math.floor(a * L.length * 0.9999)];
  const CR = { calm: pick([['sit', 'calm'], ['sit', 'calm'], ['lean', 'amused'], ['arms', 'stern']]), wince: pick([['cheeks', 'wince'], ['head', 'wince'], ['sit', 'wince'], ['mouth', 'shock']]), shock: pick([['head', 'shock'], ['mouth', 'shock'], ['cheeks', 'fear'], ['stand', 'shock']]), awe: pick([['stand', 'awe'], ['stand', 'awe'], ['head', 'awe'], ['mouth', 'shock']]), duck: pick([['duck', 'wince'], ['duck', 'wince'], ['duck', 'fear']]), cheer: pick([['cheer', 'shout'], ['cheer', 'shout'], ['cheer', 'laugh'], ['head', 'shout']]) };
  const crowd = name => { if (!C.sets[name]) C.seat(name, all(3, CR[name])); C.show(name); };
  const E = await makeExtra('c6'); hall.add(E.root); E.root.visible = false;
  const crater = makeCrater({ r: 0.9, seed: 4 }), wake = makeFurrow({ len: 3.2, w: 0.62, seed: 7, n: 34, spread: 2.1 }), step = makeCrater({ r: 0.62, seed: 9, n: 11 }), sweat = makeSweat(G), rail = makeRail(); hall.add(crater, wake, step, rail);
  const hole = makeBreach({ r: 1.5, seed: 8, inside: '#7DBBEE', out: 1 }); hole.position.set(H.W - 0.1, 3.7, 0); hole.rotation.y = -Math.PI / 2; hall.add(hole);
  let town = null; const K = { T, G, E, FEEL, CR, all, H, X, C, S, M, cam, hall, crowd, crater, wake, step, sweat, rail, hole, V, q, get town() { if (!town) { town = new THREE.Scene(); K.TW = makeTown(); town.add(K.TW.group); K.X2 = makeFx({ puffs: 700, shards: 260, rings: 10 }); town.add(K.X2.group); } return town; } };

  // ---- the state every frame starts from ----------------------------------------------------------------------------------------------------------
  K.light = (o = {}) => M.light({ key: [-0.5, 0.75, 0.55], lit: '#ffffff', shade: '#A492C6', rim: 0, fog: { color: '#F3E2BC', from: 9, len: 40, k: 0.55 }, bg: '#F3E2BC', ...o });
  K.mode = m => { LIGHT.uMode.value.set(m, 0.055, 0.3, 0); for (const o of [...H.patches, ...H.shafts]) o.visible = m === 0; };
  K.reset = () => { H.group.visible = true; K.light(); K.mode(0); M.sun({ center: [0, 1, 0], size: 5 }); M.sunDepth = 60; if (T.root.parent !== hall) hall.add(T.root); if (G.root.parent !== hall) hall.add(G.root); T.root.visible = G.root.visible = true; E.root.visible = false; T.pocket(1); T.dent(); T.glow?.(0); sweat.set(0, 0); crowd('calm'); X.begin(); for (const o of [crater, wake, step, hole]) o.userData.set(0); crater.position.set(0, 0, 0); rail.visible = false; H.update(0); H.board('8,999'); G.gut?.(0); };
  // the head of Theo struck from a side of the world; the pose must be applied first
  const _iq = new THREE.Quaternion(); K.dentW = (dir, depth, size = 0.95) => { T.headG.getWorldQuaternion(_iq).invert(); T.dent(V(...dir).applyQuaternion(_iq).toArray(), depth, size); };
  const gh = n => G.rig.H[G.rig.i[n]]; K.fistLen = gh('handL').distanceTo(gh('f31L')) + 0.014 * G.k; K.px = (v, c = cam) => project(v.isVector3 ? v : V(...v), c);
  K.D = id => (timing.lines && timing.lines[id] ? timing.lines[id].dur : { n01: 1.6, n02: 1.4, n03: 2.3, n04: 2.2, n05: 2.7, n06: 1.9, g01: 1.7, n07: 2.8, n08: 1.5, n09: 0.5, n10: 0.45, n11: 0.6, c01: 2, n12: 2.6, g02: 1.5, n13: 1.5, n14: 1.0, n15: 3.1, g03: 1.2 }[id]); K.word = (id, i, d) => (timing.lines && timing.lines[id] && timing.lines[id].words ? timing.lines[id].words[i][1] : d);

  K.empty = new THREE.Scene(); K.truck = truck; K.piles = piles; K.pic = K_;

  // ---- the list of shots ------------------------------------------------------------------------------------------------------------------------------
  const shots = [], cues = []; let n = 0;
  K.shot = (name, dur, fn, o = {}) => { const k = Math.max(1, Math.round(dur * FPS)), s = { name, t0: n / FPS, t1: (n + k) / FPS, n: shots.length + 1, dur: k / FPS, fn, ...o }; shots.push(s); n += k; return { say: (id, dt = 0) => { cues.push({ t: s.t0 + dt, name: 'voice', id }); return s; }, cue: (dt, name, o = {}) => { cues.push({ t: s.t0 + dt, name, shot: s.name, ...o }); return s; }, s }; };
  K.cue = (t, name, o = {}) => cues.push({ t, name, ...o }); K.now = () => n / FPS;
  K.prepare = snap => pictures(K, snap, { EX, THEO }); scenes(K, { EX, THEO }); scenes2(K, { EX, THEO }); scenes3(K, { EX, THEO }); scenes4(K, { EX, THEO });
  cues.sort((a, b) => a.t - b.t);
  const POST = { near: 0.08, focus: 3, blur: 0, range: 0.08, glow: [0.35, 0.9], vig: [0.22, '#3A1E30'] };
  const frame = (t, f) => { const fr = Math.max(0, Math.min(n - 1, f ?? Math.round(t * FPS))); let s = shots.find(x => fr / FPS >= x.t0 - 1e-6 && fr / FPS < x.t1 - 1e-6) || shots[shots.length - 1]; const lt = fr / FPS - s.t0, c = { t: fr / FPS, f: fr, lt, i: Math.round(lt * FPS), dur: s.dur, u: clamp(lt / s.dur), left: s.dur - lt, s };
    K.t = c.t; K.reset(); const r = s.fn(c) || {}; X.end(); /*dbgHide*/ if (q.has('hide')) { const h = q.get('hide'); if (h.includes('c')) C.show('none'); if (h.includes('h')) H.group.visible = false; if (h.includes('t')) T.root.visible = false; if (h.includes('r')) H.roof.visible = false; } if (K.X2) { if (r.scene === town) K.X2.end(); } if (r.blank) return r; M.use(r.scene || hall); const m = LIGHT.uMode.value.x; return { post: { ...POST, ...(m ? { glow: null, vig: null, bg: m === 1 ? '#FBF8F0' : '#0E0A16' } : {}), scene: r.scene || hall, time: c.t, ...r, ...(q.has('nosh') ? { shadow: false } : {}) }, overlay: r.overlay }; };
  globalThis.NINE = K;
  return { duration: n / FPS, shots, cues, frame, prepare: K.prepare ? snap => K.prepare(snap) : undefined };
}
