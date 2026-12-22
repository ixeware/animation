// The shots of "Nine", in order. K: the kit of film.js. In the hall Theo stands on the left and looks along +x, Goran comes from the right.
import * as THREE from 'three';
import * as D from '../../engine/mk/draw2d.js';
import { act, put, aim, num, alive, plus, mixP, ring, decay, ez, TP, GP, EASE } from '../../engine/mk/act.js';
import { W, H as HH, FPS, clamp, lerp, smooth, DEG, srand, noise1, overshoot } from '../../engine/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function scenes(K, { EX, THEO }) {
  const { T, G, H, X, C, S, M, cam, crowd, crater, wake, step, sweat, rail, hole, shot, D: dur } = K;
  const TX = -0.5, HC = V(TX + 0.05, 1.572, 0), R = T.R;      // where Theo stands, the middle of his head
  const F = { ...THEO.deadpan }, mixF = (a, b, u) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k] ?? 0, y = b[k] ?? 0; o[k] = typeof x === 'number' && typeof y === 'number' ? lerp(x, y, u) : u < 0.5 ? a[k] : b[k]; } return o; };
  const gface = (a, b = a, u = 0, gaze = [0, 0]) => { const o = mixF(EX[a], EX[b], u); G.F.set({ ...o, gaze }); };
  // Goran's left fist on Theo's right cheek. dir: from the middle of the head to the place; dep: how deep; far: metres the fist still has to go
  const CHEEK = V(0.86, -0.1, 0.5).normalize(), fistL = (dep, far = 0, dir = CHEEK, back = V(0.93, 0.12, 0.34).normalize(), c = HC) => ({ handLw: c.clone().addScaledVector(dir, R * (1 - dep * 0.62)).addScaledVector(back, K.fistLen + far), fingersLw: back.clone().negate(), palmLw: V(0.1, -1, 0.25) });

  // ---- 1. The fist ------------------------------------------------------------------------------------------------------------------------------------
  shot('fist', 0.33, c => {
    T.root.visible = false; const u = c.lt / 0.3, far = lerp(0.62, 0, EASE.in(clamp(u))); crowd('calm');
    const eye = V(-0.52, 1.6, 0.05), tip = V(-0.36, 1.585, 0.03); put(G, { x: lerp(1.3, 0.92, u), z: 0.02, yaw: -90 }, { ...mixP(GP.windL, GP.hitL, clamp(0.35 + u * 0.75)), handLw: tip.clone().add(V(K.fistLen + far, 0.06 + far * 0.35, 0.05 + far * 0.35)), fingersLw: [-1, -0.12, -0.12], palmLw: [0.1, -1, 0.1] }); gface('roar'); G.apply();
    X.streaks({ at: [0.6, 1.7, 0], dir: [1, 0.12, 0], n: 46, t: c.lt, speed: 16, r: [0.35, 1.5], len: [0.5, 2.2], w: [0.004, 0.02] });
    aim(cam, [eye.x, eye.y, eye.z, 1, 1.86, 0.03, 58, -6], [eye.x - 0.02, eye.y, eye.z, 1, 1.72, 0.03, 70, 4], u, { shake: 0.05 + 0.1 * u, t: c.t, ease: 'lin' }); M.sun({ center: [0.4, 1.6, 0], size: 1.6 });
    return { focus: 0.7, blur: 9, range: 0.25, zoomBlur: [0.5, 0.52, 0.05 + 0.16 * u], overlay: g => D.rays(g, W * 0.5, HH * 0.54, { seed: D.boil(c.f, 1), n: 60, r0: [0.42, 0.8], len: [0.2, 0.6], w: [3, 13], alpha: 0.85 }) };
  }).cue(0, 'whoosh');

  // the frame of the blow, drawn: ink on paper, then night with a star
  const blow = (c, { a = [0.62, 1.66, 1.55, HC.x + 0.12, 1.56, 0, 32, 5] } = {}) => { crowd('calm'); put(T, { x: TX, yaw: 90 }, { ...TP.pocket, chest: [-8, 10, -4], head: [-4, 14, -10] }); T.face({ ...THEO.scream, shut: 1, mouthO: 0.1, teeth: 1 }).apply(c.t, { wind: 1, windDir: [-0.6, 0, -1] }); K.dentW(CHEEK.toArray(), 0.72); const h = T.headAt(); put(G, { x: 0.92, yaw: -90 }, { ...GP.hitL, ...fistL(0.72, 0, CHEEK, undefined, h) }); gface('roar'); G.apply(); aim(cam, a, a, 0, { sway: 0 }); M.sun({ center: [0, 1.5, 0], size: 1.4 }); };
  shot('ink', 3 / 30, c => { K.mode(c.i === 2 ? 2 : 1); blow(c); C.show('none'); H.group.visible = true; const p = K.px(HC.clone().addScaledVector(CHEEK, R)); return { near: 0.1, overlay: g => { if (c.i < 2) D.wedges(g, p[0], p[1], { seed: 3 + c.i, r0: [0.42, 0.8] }); else { D.rays(g, p[0], p[1], { seed: 5, n: 80, r0: [0.12, 0.5], len: [0.2, 0.7], w: [3, 12] }); D.glint(g, p[0], p[1], 300); } } }; }).cue(0, 'hit');

  // slow motion: the cheek
  shot('cheek', 1.55, c => {
    const s = c.lt * 0.35, dep = 0.72 + 0.05 * Math.sin(s * 30) * decay(s, 6); crowd('wince'); put(T, { x: TX, yaw: 90 }, alive({ ...TP.pocket, chest: [-7, 8, -3], head: [-4 - 2 * c.u, 14 + 3 * c.u, -10 - 2 * c.u] }, c.t, { k: 0.3 })); T.face({ ...THEO.deadpan, lid: 0.5, lookX: 0.35 + 0.2 * smooth(c.u * 2), mouthW: 0.5 }).apply(c.t * 0.5, { wind: 0.9 * (1 - c.u * 0.4), windDir: [-0.8, 0.1, -0.5] }); K.dentW(CHEEK.toArray(), dep); const h = T.headAt(); put(G, { x: 0.92, yaw: -90 }, { ...GP.hitL, ...fistL(dep, 0, CHEEK, undefined, h) }); gface('fury'); G.apply();
    const hit = h.clone().addScaledVector(CHEEK, R * 0.6); X.ring(0.05 + s * 1.1, { at: hit, normal: [0.9, 0.05, 0.3], r0: 0.12, r1: 1.3, time: 0.75, width: 0.15 }).ring(s * 1.1 - 0.05, { at: hit, normal: [0.9, 0.05, 0.3], r0: 0.1, r1: 0.9, time: 0.7, width: 0.1, seed: 4 }); X.shards(0.03 + s * 0.8, { kind: 'splinter', at: hit, n: 16, size: [0.012, 0.03], speed: [0.6, 2.2], up: [0, 1.2], g: 1.4, floor: null, spin: 3, seed: 6, wide: 0.8 }); X.streaks({ at: [-0.6, 1.55, 0], dir: [-1, 0.03, -0.25], n: 22, t: s, speed: 7, r: [0.2, 0.9], len: [0.3, 1.1], w: [0.002, 0.007] }); X.motes({ at: [0, 1.55, 0.4], box: [2.4, 1.2, 1.4], n: 40, t: s * 3, size: 0.008 });
    aim(cam, ring([HC.x + 0.13, 1.57, 0.02], 1.7, 34, 1.68, 24, 6), ring([HC.x + 0.1, 1.57, 0.02], 1.5, 16, 1.6, 22, -3), c.u, { t: c.t, shake: 0.12 * decay(c.lt, 7), ease: 'out' }); M.sun({ center: [0, 1.5, 0], size: 1.0 });
    return { focus: 1.6, blur: 10, range: 0.12, split: 5 * decay(c.lt, 4) };
  }).say('n01', 0.12);
}
