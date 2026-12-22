// The shots of "Nine", in order. K: the kit of film.js. In the hall Theo stands on the left and looks along +x, Goran comes from the right.
import * as THREE from 'three';
import * as D from '../../engine/mk/draw2d.js';
import { act, put, aim, num, alive, plus, mixP, ring, decay, ez, TP, GP, EASE } from '../../engine/mk/act.js';
import { W, H as HH, FPS, clamp, lerp, smooth as smooth0, DEG, srand, noise1, overshoot } from '../../engine/util.js';
const smooth = x => smooth0(clamp(x));

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function scenes(K, { EX, THEO }) {
  const { T, G, H, X, C, S, M, cam, crowd, crater, wake, step, sweat, rail, hole, shot, D: dur } = K, R = T.R, TX = -0.5;
  const rest = { iris: 1, pupil: 1 }, mixF = (a, b, u) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k] ?? rest[k] ?? 0, y = b[k] ?? rest[k] ?? 0; o[k] = typeof x === 'number' && typeof y === 'number' ? lerp(x, y, u) : u < 0.5 ? a[k] : b[k]; } return o; };
  const gface = (a, b = a, u = 0, o = {}) => G.F.set({ ...mixF(EX[a], EX[b], u), gaze: [0, 0], ...o }), sun = (x, y, z, size) => M.sun({ center: [x, y, z], size }), lit = i => K.light({ key: [0.35, 0.55, 0.85], ...i });
  // ---- the blow that opens the film: Goran's left fist in Theo's left cheek. Theo stands three quarters to the camera ---------------------------------
  const HIT = V(0.94, -0.16, 0.3).normalize(), ALONG = V(0.95, 0.16, 0.2).normalize(), TW = { x: TX, yaw: 56 }, GW = { x: 0.98, z: -0.04, yaw: -90 };
  // k: how much the blow turns the head (0..1), dep: how deep the fist sits
  const struck = (c, { k = 1, dep = 0.7, face = THEO.deadpan, wind = 0.8, tt = c.t, gf = 'fury', P = {}, Q = {}, br = 0.3 } = {}) => {
    put(T, TW, alive({ ...TP.pocket, hipRot: [-2, -4 * k, 0], chest: [-6 * k, -10 * k, 5 * k], head: [-3 * k, -18 - 8 * k, 12 * k], ...P }, tt, { k: br })); T.face(face).apply(tt, { wind, windDir: [-1, 0.1, -0.2] }); if (dep > 0) K.dentW(HIT.toArray(), dep, 0.92); const h = T.headAt(), p = h.clone().addScaledVector(HIT, R * (1 - dep * 0.56));
    put(G, GW, { ...GP.hitL, handLw: p.clone().addScaledVector(ALONG, K.fistLen), fingersLw: ALONG.clone().negate(), palmLw: [0.1, -1, 0.15], ...Q }); gface(gf); G.apply(); return { h, p };
  };
  const paint = 'rgba(255,255,255,1)';

  // ---- 1. A fist comes at you ------------------------------------------------------------------------------------------------------------------------
  shot('fist', 0.36, c => {
    T.root.visible = false; const u = c.lt / 0.33, far = lerp(0.62, -0.02, EASE.in(clamp(u))), eye = V(-0.5, 1.5, 0.1), tip = V(-0.34, 1.505, 0.09); crowd('calm');
    put(G, { x: lerp(1.05, 0.86, u), z: 0, yaw: -90 }, { ...mixP(GP.windL, GP.hitL, clamp(0.3 + u * 0.8)), handLw: tip.clone().add(V(K.fistLen + far, 0.05 + far * 0.22, 0.03 + far * 0.2)), fingersLw: [-1, -0.16, -0.08], palmLw: [0.12, -1, 0.1], elbowLw: [0.1, 0.3, 1], stretchL: 1.12 }); gface('roar'); G.apply();
    X.streaks({ at: [0.6, 1.7, 0], dir: [1, 0.12, 0], n: 46, t: c.lt, speed: 16, r: [0.35, 1.5], len: [0.5, 2.2], w: [0.004, 0.02] });
    aim(cam, [eye.x, eye.y, eye.z, 1, 1.95, 0.02, 62, -9], [eye.x - 0.02, eye.y, eye.z, 1, 1.68, 0.05, 78, 5], u, { shake: 0.04 + 0.1 * u, t: c.t, ease: 'lin' }); sun(0.4, 1.6, 0, 1.4);
    return { near: 0.03, focus: 0.75, blur: 8, range: 0.35, nearGain: 0.35, zoomBlur: [0.5, 0.5, 0.03 + 0.12 * u * u], overlay: g => D.rays(g, W * 0.5, HH * 0.5, { seed: D.boil(c.f, 1), n: 64, r0: [0.46, 0.82], len: [0.2, 0.6], w: [3, 13], alpha: 0.85 }) };
  }).cue(0, 'whoosh');

  // ---- 2. The blow itself, drawn: ink on paper twice, then night with a star ----------------------------------------------------------------------
  shot('ink', 3 / 30, c => { K.mode(c.i === 2 ? 2 : 1); lit(); const { p } = struck(c, { dep: 0.8, face: { ...THEO.scream, shut: 1, mouthO: 0.12, teeth: 1 }, gf: 'roar', tt: 0.4, br: 0 }); C.show('none'); aim(cam, [-0.02, 1.52, 1.5 - 0.12 * c.i, -0.28, 1.6, 0, 36, 7 - 5 * c.i], undefined, 0, { sway: 0 }); const q = K.px(p);
    return { near: 0.1, overlay: g => { if (c.i < 2) D.wedges(g, q[0], q[1], { seed: 3 + c.i, r0: [0.4, 0.78], n: 50 }); else { D.rays(g, q[0], q[1], { seed: 5, n: 80, r0: [0.12, 0.5], len: [0.2, 0.7], w: [3, 12] }); D.glint(g, q[0], q[1], 330); } } }; }).cue(0, 'hit');

  // ---- 3. Slow motion: a fist in a cheek ---------------------------------------------------------------------------------------------------------------
  shot('cheek', 1.55, c => {
    const s = c.lt * 0.35, dep = 0.74 + 0.07 * Math.sin(s * 34) * decay(s, 5); crowd('wince'); const { h, p } = struck(c, { dep, k: lerp(0.8, 1.15, ez('out', c.u)), face: { ...THEO.deadpan, lid: 0.46, lookX: lerp(0, 0.75, smooth((c.lt - 0.55) * 4)), browL: 0.03 }, wind: 1 - c.u * 0.5, tt: 0.4 + s });
    X.ring(0.05 + s, { at: p, normal: ALONG.toArray(), r0: 0.12, r1: 1.4, time: 0.72, width: 0.13 }).ring(s - 0.05, { at: p, normal: ALONG.toArray(), r0: 0.1, r1: 0.95, time: 0.66, width: 0.09, seed: 4 }); X.shards(0.03 + s * 0.8, { kind: 'splinter', at: p, n: 18, size: [0.012, 0.032], speed: [0.6, 2.2], up: [0, 1.2], g: 1.4, floor: null, spin: 3, seed: 6, wide: 0.8 }); X.streaks({ at: [-0.7, 1.55, 0], dir: [-1, 0.03, -0.1], n: 26, t: s, speed: 7, r: [0.22, 0.9], len: [0.3, 1.1], w: [0.002, 0.008] }); X.motes({ at: [0, 1.55, 0.4], box: [2.4, 1.2, 1.4], n: 40, t: s * 3, size: 0.008 });
    aim(cam, ring([h.x + 0.14, 1.575, 0.02], 1.55, 24, 1.5, 25, 7), ring([h.x + 0.1, 1.575, 0.02], 1.36, 4, 1.56, 23, -3), c.u, { t: c.t, shake: 0.14 * decay(c.lt, 7), ease: 'out' }); sun(0, 1.5, 0, 0.9);
    return { focus: 1.42, blur: 10, range: 0.14, split: 5 * decay(c.lt, 4), glow: [0.26, 0.93] };
  }).say('n01', 0.1);

  // ---- 4. What that punch can stop (a drawing) -----------------------------------------------------------------------------------------------------------
  shot('truck', 0.6, c => ({ scene: K.empty, overlay: g => K.truck(g, c) })).cue(0, 'paper');

  // ---- 5. It stopped on him; everything behind him did not ---------------------------------------------------------------------------------------------
  shot('wave', dur('n02') + 0.22, c => {
    const s = c.lt * 0.8 + 0.03, sp = ez('out', clamp(s / 0.7)); crowd('duck'); C.bob('duck', b => 0.05 * Math.sin(s * 20 - b.x) * decay(s - Math.abs(b.x + 0.5) * 0.05, 4)); H.update(c.t, { wind: 1.4 * decay(s, 1.2) });
    const { h } = struck(c, { dep: 0.62, k: 1, wind: 1.1, tt: c.t, face: { ...THEO.deadpan, lookX: 0.6 }, Q: { head: [-14, 76, -4] } }); wake.position.set(TX - 0.34, 0, 0.02); wake.rotation.y = Math.PI; wake.userData.set(sp);
    X.dust(s, { at: [TX - 0.9, 0.2, 0], n: 34, r: 0.52, dir: [-1, 0.12, 0], spread: 0.5, speed: [3, 15], pal: 'cream', lobes: 8, life: 1.7, drag: 2.2, flat: 0.75, stagger: 0.16, seed: 8 }).shards(s, { kind: 'board', at: [TX - 1.4, 0.1, 0], box: [1.6, 0, 0.7], n: 26, size: [0.2, 0.62], dir: [-1, 0, 0], spread: 0.6, speed: [2, 8], up: [2, 7], spin: 7, seed: 5, stagger: 0.12 }).shards(s, { kind: 'splinter', at: [TX - 1.2, 0.2, 0], box: [1.4, 0.2, 0.8], n: 60, size: [0.06, 0.3], dir: [-1, 0.1, 0], spread: 0.6, speed: [3, 13], up: [1, 7], seed: 9, stagger: 0.1 }).streaks({ at: [TX - 2.2, 1.1, 0], dir: [-1, 0.03, 0], n: 60, t: s, speed: 26, span: 7, r: [0.3, 1.15], len: [0.5, 2.6], w: [0.005, 0.02], alpha: clamp(1.3 - s) }).ring(s, { at: [TX - 0.3, 1.45, 0], normal: [1, 0, 0], r0: 0.3, r1: 2.1, time: 0.6, width: 0.13 });
    aim(cam, [1.15, 0.42, 3.55, -1.0, 1.12, 0, 50, -8], [0.55, 0.5, 2.7, -0.75, 1.14, 0, 46, -3], c.u, { t: c.t, shake: 0.3 * decay(c.lt, 2.6), ease: 'out' }); sun(-0.8, 0.8, 0, 3.4);
    return { focus: 3.2, blur: 6, range: 0.2 };
  }).say('n02', 0.17);

  // ---- 6. Hands in his pockets ------------------------------------------------------------------------------------------------------------------------------
  shot('pocket', 0.95, c => {
    crowd('shock'); struck(c, { dep: 0.55, wind: 0.3, face: THEO.deadpan }); const n = Math.sin(c.lt * 9) * 0.5 + 0.5; T.pocket(0.9 + 0.1 * n); T.apply(c.t, { wind: 0.3 }); X.dust(c.lt + 0.7, { at: [-2.3, 0.1, -0.9], n: 14, r: 0.4, speed: 2, pal: 'cream', lobes: 7, life: 3, seed: 3 }); X.streaks({ at: [-0.6, 0.85, 0.1], dir: [-1, 0.05, 0], n: 10, t: c.lt, speed: 6, r: [0.25, 0.7], len: [0.2, 0.9], w: [0.0015, 0.005], alpha: 1 - c.u * 0.6 });
    // from the pocket up to the fist that is still on his cheek
    const v = num(c.lt, [[0, 0], [0.34, 0.1, 'lin'], [0.62, 0.92, 'io'], [0.95, 1, 'out']]); aim(cam, [-0.16, 0.9, 0.86, -0.5, 0.85, 0.13, 31, -5], [-0.05, 0.5, 0.62, -0.5, 1.075, 0.08, 58, 10], v, { t: c.t, ease: 'lin' }); sun(-0.5, lerp(0.9, 1.2, v), 0, lerp(0.7, 1.05, v));
    return { near: 0.05, focus: lerp(0.8, 0.95, v), blur: lerp(11, 5, v), range: 0.24 };
  }).say('n03', 0.06);
  shot('bored', dur('n03') + 0.12 - 0.95 + 0.06, c => {
    crowd('shock'); const lk = num(c.lt, [[0, 0.9], [0.35, 0.9], [0.55, 0.15, 'out']]), bl = clamp(1 - Math.abs(c.lt - 0.45) / 0.07); const { h } = struck(c, { dep: 0.52 - 0.05 * c.u, k: 0.9, wind: 0.12, face: { ...THEO.deadpan, lid: 0.44, lookX: lk, blink: bl, browL: 0.02 * smooth(c.lt * 2 - 1) }, gf: 'fury' }); X.motes({ at: [0, 1.6, 0.5], box: [2.2, 1, 1.4], n: 36, t: c.t, size: 0.007 });
    aim(cam, [0.1, 1.4, 0.72, -0.46, 1.585, 0, 48, 7], [-0.05, 1.5, 0.5, -0.475, 1.585, 0, 50, -2], c.u, { t: c.t, ease: 'out' }); sun(0, 1.5, 0, 0.8);
    return { near: 0.03, focus: 0.62, blur: 11, range: 0.24, nearGain: 0.8, glow: [0.22, 0.94] };
  });

  // ---- 7. Goran begins to understand ----------------------------------------------------------------------------------------------------------------------------
  shot('gsees', 0.9, c => {
    crowd('shock'); const u = smooth(c.lt / 0.45); struck(c, { dep: 0.5, k: 0.9, wind: 0.1 }); gface('fury', 'stun', u, { gaze: [0.05 * Math.sin(c.lt * 40) * u, -0.16] }); G.apply(); sweat.set(c.t, 0.5 * u); const f = G.at('head');
    aim(cam, [f.x - 1.3, 1.78, f.z - 0.62, f.x - 0.06, f.y + 0.05, f.z + 0.04, 27, -8], [f.x - 1.02, 1.9, f.z - 0.4, f.x - 0.06, f.y + 0.07, f.z + 0.03, 21, -2], c.u, { t: c.t, ease: 'out', shake: 0.03 }); sun(f.x, f.y, f.z, 0.7);
    return { focus: 1.2, blur: 10, range: 0.16 };
  }).cue(0.1, 'gulp');

  // ---- 8. Every hit you take, you keep ---------------------------------------------------------------------------------------------------------------------
  shot('near', 0.55, c => {
    crowd('shock'); const { h } = struck(c, { dep: 0.5, k: 0.9, wind: 0.08, face: { ...THEO.deadpan, lookX: 0.15 } }); aim(cam, ring([h.x + 0.03, 1.6, 0.02], 0.95, 20, 1.55, 23, 0), ring([h.x - 0.012, 1.612, 0.06], 0.62, 18, 1.585, 13, 0), c.u, { t: c.t, ease: 'in' }); sun(0, 1.55, 0, 0.5); return { near: 0.05, focus: 0.55, blur: 10, range: 0.3, glow: [0.2, 0.94] };
  }).say('n04', 0.05);
  const tKeep = K.word('n04', 6, 1.9) + 0.05 - 0.55, KEPT = [0.17, 0.4, 0.6, 0.77, 0.91, 1.03, 1.14, 1.24].filter(t => t < tKeep - 0.1);
  const eye = shot('eye', dur('n04') + 0.1 - 0.55 + 0.12, c => {
    const tk = tKeep, n = KEPT.filter(t => c.lt >= t - 1e-6).length, since = n ? c.lt - KEPT[n - 1] : 9, jolt = c.lt < tk - 0.08 ? decay(since, 13) : 0, seen = n && c.lt < tk - 0.08 ? K.pic.hits[(n - 1) % K.pic.hits.length] : K.pic.refl, rg = clamp((c.lt - tk + 0.12) / 0.22), z = num(c.lt, [[0, 0.98], [tk, 1.16, 'out'], [tk + 0.2, 1.42, 'back'], [c.dur, 3.6, 'in3']]), nr = num(c.lt, [[0, 0], [tk, 0.22, 'out'], [tk + 0.2, 0.62, 'io'], [c.dur, 1, 'io']]), bl = clamp(1 - Math.abs(c.lt - 0.1) / 0.06);
    return { scene: K.empty, overlay: g => { D.eyeMacro(g, c.f, { open: 0.84 * (1 - bl) + 0.08 * smooth(rg), ring: rg, glow: 0.8 * rg + 0.12 * Math.sin(c.lt * 30) * rg, refl: seen, look: [0.1 * Math.sin(c.lt * 2), 0], s: z * (1 + 0.05 * jolt), x: lerp(W * 0.335, W * 0.5, nr) + (n % 2 ? 26 : -26) * jolt, y: HH * lerp(0.505, 0.51, nr) + 10 * jolt, brow: 0.1 }); if (rg > 0 && rg < 1) { g.fillStyle = `rgba(255,214,150,${0.5 * (1 - rg)})`; g.fillRect(0, 0, W, HH); } } };
  }); eye.cue(K.word('n04', 6, 1.9) - 0.6, 'ignite'); KEPT.forEach((t, i) => eye.cue(t, 'echo', { n: i }));

  // ---- 9. It piles up (a drawing) -----------------------------------------------------------------------------------------------------------------------------
  shot('piles', dur('n05') + 0.12, c => ({ scene: K.empty, overlay: g => K.piles(g, c, { t2: K.word('n05', 4, 1.8) + 0.05 }) })).say('n05', 0.05);

  // ---- 10. Hits, hits, hits ------------------------------------------------------------------------------------------------------------------------------------------
  // one blow of the series. o: G pose before and at the hit, hand/foot, where it lands (world, from his head or chest), cameras
  const FR = V(0.05, 0, 0), burst = (g, p, i, sz = 230) => { if (i < 4) D.star(g, p[0], p[1], sz * [0.7, 1.15, 1, 0.6][i], { fill: '#FFFBEA', lw: 16, seed: 7 + i, points: 12 }); };
  const volley = (c, o) => {
    crowd('wince'); const i = c.i, hit = o.at ?? 2, a = i < hit ? (i + 1) / (hit + 1) : 1, s = Math.max(0, (i - hit) / FPS), kick = decay(s, 9); put(T, { x: TX, yaw: o.yaw ?? 90 }, { ...TP.pocket, ...(i >= hit ? mixP(TP.pocket, o.react || {}, kick) : {}) }); T.face({ ...THEO.deadpan, ...(o.face || {}) }).apply(c.t, { wind: 0.9 * kick, windDir: o.wind || [-1, 0, 0] }); const h = T.headAt(), d = V(...o.dir).normalize(), base = o.on === 'chest' ? T.at('chest').add(V(...(o.off || [0, 0, 0]))) : h, rad = o.on === 'chest' ? 0.16 : R * (1 - 0.4 * kick), p = base.clone().addScaledVector(d, rad); if (i >= hit && o.on !== 'chest') K.dentW(d.toArray(), 0.65 * kick, 0.9);
    const far = i < hit ? (hit - i) * (o.reach ?? 0.3) : 0.04 * (1 - kick), key = o.limb || 'handL', S = key.slice(-1), w = p.clone().addScaledVector(d, (key.startsWith('hand') ? K.fistLen : o.sole ?? 0.16) + far); const P = { ...mixP(o.A, o.B, a), [key + 'w']: w }; if (key.startsWith('hand')) { P['fingers' + S + 'w'] = d.clone().negate(); P['palm' + S + 'w'] = o.palm || [0.1, -1, 0.1]; } put(G, { x: o.gx ?? 0.95, z: o.gz ?? 0, yaw: o.gyaw ?? -90 }, P); gface(o.gf || 'fury'); G.apply(); if (o.more) o.more(c, { p, kick, s, h });
    if (i >= hit && !o.dry) X.dust(s * 1.3 + 0.03, { at: p, n: 9, r: 0.1, dir: d.clone().negate().toArray(), spread: 1, speed: [1, 5], pal: 'cream', lobes: 5, life: 0.5, floor: null, seed: 3 + (o.sd || 0) }); if (i >= hit) X.ring(s + 0.02, { at: p, normal: d.toArray(), r0: 0.1, r1: 1.2, time: 0.3, width: 0.16, seed: o.sd || 1 }); X.streaks({ at: p.clone().addScaledVector(d, 0.6), dir: d.toArray(), n: 26, t: c.lt, speed: -20, r: [0.2, 0.9], len: [0.4, 1.4], w: [0.003, 0.012] });
    const K0 = o.cam, K1 = o.cam2 || K0; aim(cam, K0, K1, c.u, { t: c.t, shake: 0.26 * kick * (i >= hit), ease: 'lin' }); sun(p.x, p.y, p.z, o.sun ?? 1.2); const q = K.px(p);
    return { near: 0.05, focus: V(...K0.slice(0, 3)).distanceTo(p), blur: 9, range: 0.22, smear: i < hit ? o.smear || [70, 0] : null, split: i === hit ? 7 : 0, overlay: g => { if (i >= hit) burst(g, q, i - hit, o.star ?? 210); }, ...(i === hit && o.ink ? {} : {}) };
  };
  const SER = [
    { sd: 1, dry: 1, limb: 'handR', A: GP.windR, B: GP.hitR, dir: [0.96, 0.1, -0.24], gx: 0.98, cam: [-0.92, 1.66, 0.78, 0.4, 1.68, -0.1, 46, -6], react: { head: [-12, -8, 0], chest: [-10, 0, 0] }, wind: [-1, 0, 0.2] },
    { sd: 2, on: 'chest', off: [0, -0.06, 0.02], limb: 'handL', A: GP.windL, B: { ...GP.gutR, hipRot: [10, -20, 0], chest: [34, -50, 8], head: [-30, 40, 0], handR: [-0.3, 1.4, 0.2], elbowR: [-0.8, -1, -0.3] }, dir: [0.9, -0.1, 0.42], palm: [0, 0.6, 1], gx: 0.92, cam: [0.1, 0.62, 1.9, -0.2, 1.08, 0, 42, 7], react: { hip: [0, 0.82, -0.05], chest: [14, 0, 0], head: [-8, 0, 0] }, star: 250 },
    { sd: 3, limb: 'handL', A: GP.windL, B: GP.hitL, dir: [0.5, -0.1, 0.86], palm: [-0.4, -1, 0], gx: 0.86, gz: 0.25, cam: [-0.3, 3.5, 0.75, -0.1, 1.5, 0.1, 40, 10], react: { head: [0, 30, -14], chest: [0, 14, -4] }, wind: [0, 0, -1], smear: [30, 70] },
    { sd: 4, limb: 'handR', A: { ...GP.gutR, hip: [0, 0.86, 0], chest: [30, 40, 0], handR: [-0.2, 0.7, 0.3] }, B: { ...GP.hitR, hip: [0, 1.22, 0.2], chest: [-4, 40, 0], head: [2, -30, 0], elbowR: [-0.6, -1, 0.2] }, dir: [0.42, -0.9, -0.1], palm: [-1, 0.2, 0], gx: 0.52, cam: [-0.75, 0.55, 0.95, -0.36, 1.56, 0, 48, -10], react: { head: [-34, 0, 0], chest: [-12, 0, 0], hip: [0, 0.86, 0] }, wind: [0, 1, 0], smear: [0, 110], reach: 0.26 },
    { sd: 5, dry: 1, limb: 'footR', sole: 0.12, A: { ...GP.guard, footR: [-0.1, 1.0, 0.4], footRotR: [-80, 0, 0], hip: [0, 1.26, 0] }, B: { ...GP.guard, hip: [0, 1.28, 0.12], hipRot: [-24, 10, 0], chest: [-16, 10, 0], head: [16, -8, 0], footRotR: [-88, 0, 0], kneeR: [0, 1, 0.3], handL: [0.44, 1.5, 0.2], handR: [-0.5, 1.4, 0] }, dir: [1, 0.04, 0], gx: 1.1, cam: [-0.98, 1.5, 0.42, 0.2, 1.6, 0, 56, 5], react: { head: [-16, 0, 6], chest: [-12, 0, 0] }, star: 260, gf: 'roar' },
    { sd: 6, limb: 'handR', A: { ...GP.windR, handR: [-0.3, 2.6, -0.2], chest: [-14, -20, 0] }, B: { ...GP.hitR, chest: [40, 24, 0], head: [-20, -20, 0], handL: [0.3, 1.5, 0.5] }, dir: [0.3, 0.95, -0.08], palm: [-1, 0, 0], gx: 0.5, cam: [0.35, 0.35, 1.7, -0.3, 1.35, 0, 52, -9], react: { hip: [0, 0.76, 0], head: [16, 0, 0], chest: [8, 0, 0] }, wind: [0, -1, 0], smear: [0, 120], gf: 'roar' },
  ];
  const say6 = 0.04, nineAt = K.word('n06', 4, 1.12) + say6 - 0.04, per = nineAt / SER.length; SER.forEach((o, i) => { const x = shot('many' + (i + 1), per, c => volley(c, o)); if (i === 0) x.say('n06', say6); x.cue(2 / FPS, 'hit2', { n: i }); });

  // ---- 11. Nine thousand --------------------------------------------------------------------------------------------------------------------------------------------------
  shot('nine', dur('n06') + say6 - nineAt + 0.2, c => {
    K.mode(2); C.show('none'); T.root.visible = false; H.group.visible = false; const u = ez('out3', c.lt / 0.16), rush = Math.pow(clamp((c.lt - c.dur + 0.3) / 0.3), 2.2); put(G, { x: 0, yaw: 0 }, { ...GP.hitR, handR: [-0.3, 1.66, 1.18 - 0.06 * c.u + 0.12 * rush], fingersR: [-0.1, -0.02, 1], palmR: [0.12, -1, 0], chest: [22, 26, 0], head: [4, -26, 0] }); gface('roar'); G.apply(); const w = G.at('handR');
    aim(cam, [w.x + 0.42, w.y - 0.36, w.z + 0.72, w.x + 0.3, w.y - 0.02, w.z - 0.4, 56, 8], [w.x + 0.3, w.y - 0.28, w.z + 0.5, w.x + 0.24, w.y - 0.01, w.z - 0.4, 58, -5], u * 0.55 + c.u * 0.45, { t: c.t, ease: 'lin', shake: 0.1 * decay(c.lt, 6) + 0.05 * rush }); if (rush > 0) { cam.position.lerp(V(w.x + 0.06, w.y - 0.05, w.z + 0.3), rush); } sun(w.x, w.y, w.z, 1); const k1 = clamp(c.lt / 0.12);
    return { near: 0.05, bg: '#4A2F7E', overlay: g => { D.wedges(g, W * 0.4, HH * 0.34, { seed: 11 + D.boil(c.f, 2) % 3, r0: [0.52, 0.88], n: 46, color: '#0C0813' }); const j = 26 * decay(c.lt - 0.1, 9) + 10 * rush; D.brushText(g, '9,000', W * 0.6 + Math.sin(c.f * 2.1) * j, HH * 0.74 + Math.cos(c.f * 1.7) * j + 620 * rush, 430, { rot: -0.07, scale: lerp(2.3, 1, ez('out3', k1)) * (1 + 0.06 * c.u + 0.4 * rush), alpha: clamp(k1 * 3), seed: 4, lw: 0.13 }); if (c.i < 1) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(0, 0, W, HH); } } };
  }).cue(0, 'slam');
  Object.assign(K, { kit: { struck, volley, gface, sun, lit, burst, mixF, TX, R, HIT, ALONG, TW, GW } });
}
