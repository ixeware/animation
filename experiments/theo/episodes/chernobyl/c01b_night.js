// The second half of chapter I, from the explosion to the badge. Called by c01_night.js with everybody and everything of that night.
import * as kit from './kit.js';
import { face as facing, Strokes, taper } from '../../engine/mk/explain.js';
import { lathe } from '../../engine/mk/gear.js';
import { LIGHTS } from '../../engine/mk/reactor.js';
import { LIGHT } from '../../engine/mk/cel.js';
import { MIRROR } from '../../engine/mk/face2.js';

const { V, W, H, DEG, put, alive, MV, EX, fit, THEO, clamp, lerp, srand, film, frame, up, ease, blinks, gaze, mixP, plus, ez } = kit;
export default async (K, S) => {
  const { M, cam } = K, { T, CH, WK, N, X, F, HR, L, L2, B, C, stars, hall, block, corr, mask, cap, onRail, ON, BY, RZ, RAIL, w, drops, headPx, RY } = S; hall.scene.add(RY); hall.all.add(RY);
  const SOOT = [['soot', -0.44, -0.24, 0.3, 0.2, 0.95], ['soot', 0.52, 0.34, 0.24, -0.6, 0.85], ['soot', 0.3, -0.46, 0.2, 1.0, 0.8]], sun = (p, size) => M.sun({ center: p.isVector3 ? p.toArray() : p, size });
  // the hall afterwards: no roof, stars, light out of the shaft
  const ruin = (glow = '#6FC0FF', k = 1) => { LIGHTS.night(M); HR.broken(true).glow(k, glow); stars.visible = true; };

  // 12 ---- the floor falls away, the lid comes out of it: the same place, the same camera as before ----------------------------------------------------------------------------------------
  const SHIELD = { ...MV.leanB, chest: [-16, 0, 0], head: [16, 0, 0], handL: [0.13, 1.42, 0.3], handR: [-0.13, 1.46, 0.31], elbowL: [1, -0.5, 0.2], elbowR: [-1, -0.5, 0.2], palmL: [0.1, 0.1, 1], palmR: [-0.1, 0.1, 1], fingersL: [-0.3, 1, 0], fingersR: [0.3, 1, 0], curlL: 0.2, curlR: 0.2 };
  K.in('hall');
  K.shot('drop', 0.62, c => {
    const t = c.lt, v = Math.max(0, t - 0.1), r = srand(3); M.light({ key: [0, 0.2, 1], lit: '#FFE3B0', shade: '#54407E', rim: 0, fog: { color: '#FF9A4A', from: 14, len: 60, k: 0.5 }, bg: '#2A1A48' }); L.flip(0.1 * ez('out', clamp(v / 0.52))); if (v <= 0) L.group.position.y -= 0.6 * ease(t / 0.07); L.jump((x, z, i, q) => (v > 0 && q.b < 0.3 ? 26 * v * (0.3 + q.a) - 9 * v * v : 0)); HR.glow(up(t, 0.03, 0.14), '#FFB35A').crane(12).pools(false);
    hall.on(T); cap(0, 0.3 + 7 * v, -1.4 * v); T.cap.position.z -= 5 * v; T.spikes.forEach(s => { s.m.visible = true; }); const k = ease(up(t, 0.12, 0.24)); put(T, { ...ON, z: ON.z - 0.42 * k }, k > 0 ? SHIELD : RAIL); T.face({ ...THEO.scream }).apply(c.t, { wind: 1.2 * k, windDir: [0, 0.2, -1] });
    for (let i = 0; i < 26; i++) { const a = (i + r()) / 26 * 6.283, q = 7.3 + 1.4 * r(); F.burst(v - 0.02 - 0.2 * r(), { at: [Math.sin(a) * q, 0.4 + 2.4 * r(), Math.cos(a) * q], size: lerp(1.1, 3.0, r()), life: 0.5, seed: i, rise: 7 }); }
    X.shards(v, { kind: 'stone', at: [0, 0.3, 0], n: 44, r0: 7.4, size: [0.15, 0.9], speed: [2, 9], up: [6, 17], seed: 3, floor: null }); X.shards(v, { kind: 'steel', at: [0, 0.3, 0], n: 26, r0: 7, size: [0.1, 0.4], speed: [2, 12], up: [8, 20], seed: 5, floor: null }); X.dust(v, { at: [0, 0.3, 0], n: 30, r: [0.6, 2.0], speed: [7, 16], up: 4, life: 1.2, pal: 'taupe', lobes: 6, box: [12, 0.2, 12], seed: 7 });
    sun([0, 4, -8], 18); film(cam, c, [1.15, BY + 2.05, -20.0, 0.75, BY - 0.6, -8, 56, 0], { hit: [[0.02, 0.8], [0.1, 2.2]], lens: 1, seed: 81 }); if (v > 0 && v < 0.0999) {      // six frames drawn differently: he and the lid, nothing else
      const neg = v > 0.0499; HR.group.visible = X.group.visible = F.mesh.visible = stars.visible = false; film(cam, c, neg ? [1.5, BY + 1.75, -20.9, 0.5, BY - 0.4, -9, 50, -6] : [1.15, BY + 2.0, -20.6, 0.7, BY - 0.5, -8, 53, 3], { breath: 0 }); const q = K.px(V(0, L.group.position.y, 0)); F.begin(); X.begin(); RY.userData.set(q[0] / W * 2 - 1, 1 - q[1] / H * 2, { seed: 3 + Math.floor(v * 30), n: 84, r: [0.5, 0.95], ...(neg ? { ink: '#FFE9C0', paper: '#2A174A' } : {}) }); K.mode(neg ? 2 : 1); LIGHT.uMode.value.w = 1; return { hero: false };
    }
    F.mesh.visible = true; return { focus: 9, blur: 4, range: 0.7, flash: ['#FFF0C8', v > 0 ? 0.7 * Math.exp(-Math.max(0, v - 0.1) * 14) : 0], overlay: g => { F.glow(g, K.px, 0.1); } };
  }).cue(0.02, 'floor').cue(0.1, 'blast');

  // 13 ---- the walls fill like a sail ------------------------------------------------------------------------------------------------------------------------------------------------------------
  K.in('block');
  const FIRE = Array.from({ length: 46 }, (_, i) => { const r = srand(i * 7 + 3), a = r() * 6.283, e = r(); return { d: 0.3 * r() ** 1.5, at: [B.top.x + Math.sin(a) * 15 * r(), B.top.y + lerp(2, 26, e), B.top.z + Math.cos(a) * 13 * r() + 6], s: lerp(4, 11, r()), l: lerp(0.5, 1.0, r()), i }; });
  K.shot('walls', 0.95, c => {
    const t = c.lt, e = t < 0.34 ? 0.12 + 0.88 * ez('in', t / 0.34) : 1 + (t - 0.34) * 1.15, v = t - 0.34; B.set(e); for (const f of FIRE) F.burst(v - f.d, { at: f.at, size: f.s, life: f.l, seed: f.i, rise: 14, grow: 0.12 });
    X.dust(v, { at: [B.top.x, B.top.y + 4, B.top.z + 4], n: 40, r: [2, 7], speed: [10, 38], up: 10, life: 2.4, pal: 'smoke', lobes: 7, box: [20, 10, 14], seed: 5 }); X.dust(v, { at: [B.top.x, B.top.y, B.top.z + 14], n: 18, r: [1.4, 4], speed: [12, 30], up: 3, life: 2, pal: 'night', lobes: 6, seed: 9 }); X.shards(v, { kind: 'steel', at: [B.top.x, B.top.y + 12, B.top.z + 8], n: 60, size: [0.3, 1.5], speed: [14, 46], up: [6, 34], seed: 4, floor: null });
    sun([10, 24, -10], 70); film(cam, c, [45, 12, 62, 10.5, 34, -24, 45, 0], { hit: [[0.34, 2.2]], glide: [[0, 0.34, 1.07]], crash: [0.34, 0.5, 0.86], seed: 83 }); return { focus: 90, blur: 0, range: 1, flash: ['#FFF0C8', v > 0 ? 0.6 * Math.exp(-v * 15) : 0], lift: ['#FF9A3C', 0.12 * clamp(e) * Math.exp(-Math.max(0, v) * 2)], overlay: g => { F.glow(g, K.px, 0.14); } };
  }).cue(0, 'swell').cue(0.34, 'burst out');

  // 14 ---- up through the roof, past the lens ----------------------------------------------------------------------------------------------------------------------------------------------------
  K.shot('lidup', 0.75, c => {
    const t = c.lt, r = srand(9), y = lerp(31, 66, ez('out', t / 0.75)); B.set(1.62 + t); block.on(L2); L2.jump(null).flip(0); L2.group.position.set(B.top.x + 0.8, y, B.top.z + 1); L2.group.rotation.set(-0.2 + 1.5 * t, 0.5, 0.16 + 0.5 * t);
    for (let i = 0; i < 34; i++) { const a = r() * 6.283, d = 13 * Math.sqrt(r()), p = 0.7, u = ((t / p + r()) % 1) * p; F.burst(u, { at: [B.top.x + Math.sin(a) * d, B.top.y + 2 + 9 * r(), B.top.z + Math.cos(a) * d], size: lerp(3.5, 7.5, r()), life: p, seed: i, rise: 16 }); }
    X.dust(t + 0.5, { at: [B.top.x, B.top.y + 3, B.top.z], n: 26, r: [2.4, 6], speed: [9, 22], up: 6, life: 2.6, pal: 'smoke', lobes: 7, flat: 0.9, seed: 5 }); X.shards(t + 0.2, { kind: 'steel', at: [B.top.x, B.top.y + 14, B.top.z], n: 50, size: [0.2, 1.1], speed: [3, 16], up: [16, 40], seed: 6, floor: null });
    sun([B.top.x, y, B.top.z], 14); M.light({ key: [-0.4, -0.35, 0.8], lit: '#FFD0A0', shade: '#54508E', rim: 0, fog: { color: '#28346F', from: 60, len: 260, k: 0.6 }, bg: '#141B47' }); film(cam, c, [B.top.x + 7, 80, B.top.z + 20, B.top.x + 0.5, 50, B.top.z + 1, 52, 8], { hit: [[0.0, 0.8]], creep: 0.12, seed: 85 }); return { focus: 26, blur: 3, range: 0.7, overlay: g => { F.glow(g, K.px, 0.1); } };
  }).cue(0, 'lid up');

  // 15 ---- a thousand tons, slowly ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const W1K = N.word('1,000', { size: 3.3 }), WTN = N.word('TONS', { size: 3.3 });
  const smokeRound = (t, k = 1, lit = 'ember', dark = 'coal') => { const r = srand(21); for (let i = 0; i < 13; i++) { const a = r() * 6.283, d = 8 + 5 * r(), rr = lerp(0.8, 2.0, r()) * k; X.cloud(Math.sin(a) * d, 0.5 + 0.25 * Math.sin(t + i), Math.cos(a) * d - 1, rr, i % 3 === 1 ? lit : dark, a, 1, 7); } };
  const inAir = (t, seed = 0) => { const r = srand(31 + seed); for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = lerp(3, 13, r()), y = lerp(1, 24, r()) + 0.35 * t * (r() - 0.3); X.piece(i % 3 ? 'stone' : 'steel', i, [Math.sin(a) * d, y, Math.cos(a) * d * 0.8 - 1], [r() * 6 + t * (r() - 0.5) * 1.4, r() * 6 + t * (r() - 0.5), r() * 6], lerp(0.1, 0.55, r() ** 2)); } X.motes({ at: [0, 10, 2], box: [30, 22, 22], n: 130, size: 0.09, t: t * 0.5, drift: [0.2, 1.2, 0], colors: ['#FFC878', '#FF9A4A', '#FFF0C8'] }); };
  K.in('hall');
  K.shot('flip', 2.9, c => {
    const t = c.lt, u = lerp(0.1, 0.36, t / 2.9); ruin('#FFB35A', 0.8); L.flip(u).jump((x, z, i, q) => (q.b < 0.12 ? 0.9 + 0.7 * q.a + 0.25 * t : 0)); inAir(t); smokeRound(c.t); hall.on(T); T.capOn(false); put(T, { ...ON, z: ON.z - 0.3 }, alive(SHIELD, c.t, { k: 0.4 })); T.face({ ...THEO.dread }).apply(c.t, { wind: 0.5, windDir: [0, 0, -1] });
    M.light({ key: [-0.35, 0.5, 0.8], lit: '#E9E2F6', shade: '#5E5AA0', rim: { pos: [0, -4, 0], r: 34, color: '#FF9A4A', k: 0.8, at: [0.4, 0.3], mix: 0.5 }, fog: { color: '#28346F', from: 60, len: 260, k: 0.6 }, bg: '#141B47' }); sun([0, 12, 0], 18); film(cam, c, [2.6, 2.2, 23.5, 3.6, lerp(10.8, 15.6, ease(t / 2.9)), 0, 58, lerp(-2, 1, t / 2.9)], { creep: 0.03, seed: 87 });
    const a = w('a009', 'thousand'), b = w('a009', 'tons'); facing(W1K, cam, { yaw: -12, roll: 3 }).show(t - a + 0.08, { each: 0.03 }); W1K.group.position.set(13.6, lerp(13.4, 16.4, t / 2.9), 0); facing(WTN, cam, { yaw: -12, roll: 3 }).show(t - b + 0.08, { each: 0.03 }); WTN.group.position.set(13.4, lerp(9.2, 12.2, t / 2.9), 0); return { notes: N.scene, focus: 25, blur: 1, range: 0.8 };
  }).say('a009', 0).cue(0, 'slow').cue(w('a009', 'thousand'), 'letters');

  // 16 ---- and a coin beside it, on the same way at the same moment: both sides ---------------------------------------------------------------------------------------------------------------------------
  const RC0 = 3.3, coinGeo = lathe([[0, -0.2], [RC0 * 0.94, -0.2], [RC0, -0.12], [RC0, 0.12], [RC0 * 0.94, 0.2], [0, 0.2]], 72), COIN = N.ghost([coinGeo], { w: 0.13, min: 4.5, max: 14, fill: 0.24 }), coinS = new Strokes(); for (const s of [-1, 1]) { const y = 0.23 * s, ring = (R0, n = 60) => coinS.add(Array.from({ length: n + 1 }, (_, i) => V(Math.cos(i / n * 6.35) * R0, y, Math.sin(i / n * 6.35) * R0)), { w: 1, color: '#FFFFFF' }); ring(RC0 * 0.8); if (s < 0) coinS.add([V(-0.8, y, 0.75), V(0.1, y, 1.65), V(0.1, y, 0), V(0.1, y, -1.6)], { w: 1.7, color: '#FFFFFF' }).add([V(-0.85, y, -1.6), V(1.0, y, -1.6)], { w: 1.6, color: '#FFFFFF' }); else coinS.add([[-0.5, 1.5], [-0.62, 0.9], [-1.1, 0.5], [-1.3, -0.3], [-0.9, -1.25], [0.05, -1.65], [0.75, -1.25], [0.85, -0.6], [1.35, -0.1], [0.95, 0.1], [1.05, 0.5], [0.8, 0.95], [0.3, 0.95], [0.4, 1.5]].map(([x, z]) => V(x, y, z)), { w: 1.4, color: '#FFFFFF' }).add([V(0.45, y, -0.5), V(0.55, y, -0.42)], { w: 1.8, color: '#FFFFFF' }); } const COINL = N.chalk(coinS, { w: 0.15, min: 4, max: 13, parent: COIN.group });
  const coinAt = u => V(lerp(-19, -9.6, clamp(u / 0.9)), 0.66 * L.at(u).y + 1.2, 1.5), wayS = new Strokes(); { const n = 26; for (let i = 0; i < n; i += 2) wayS.add([0, 0.25, 0.5, 0.75, 1].map(k => coinAt((i + k) / n * 0.9)), { w: 1, color: '#FFFFFF', press: taper(0.2, 0.2, 0.3) }); } const WAY = N.chalk(wayS, { w: 0.24, min: 4.5, max: 12 });
  K.shot('coin', 1.75, c => {
    const t = c.lt, u = lerp(0.375, 0.735, Math.pow(t / 1.75, 1.1)), a = w('a009', 'flips') - 2.9 - 0.1, k = ease(up(t, a, a + 0.32)), q = L.at(u); ruin('#FFB35A', 0.8); L.flip(u).jump((x, z, i, q) => (q.b < 0.12 ? 0.9 + 0.7 * q.a + 0.25 * (2.9 + t) : 0)); inAir(2.9 + t, 5); smokeRound(c.t);
    M.light({ key: [0.3, 0.55, 0.78], lit: '#E9E2F6', shade: '#5E5AA0', rim: { pos: [0, -4, 0], r: 34, color: '#FF9A4A', k: 0.8, at: [0.4, 0.3], mix: 0.5 }, fog: { color: '#28346F', from: 60, len: 260, k: 0.6 }, bg: '#141B47' }); sun([0, 14, 0], 18); film(cam, c, [-7, 3.6, 25.5, -5.2, lerp(14.6, 12.6, t / 1.75), 0, 60, lerp(2, -2, t / 1.75)], { creep: 0.03, seed: 89 });
    const p = coinAt(u); COIN.group.position.copy(p); COIN.group.rotation.set(q.rx, 0, 0); COIN.group.scale.setScalar(lerp(0.4, 1, ez('back', k))); COIN.show({ grow: k, boil: Math.floor(t * 8) }); COINL.show({ grow: k, boil: Math.floor(t * 8) }); WAY.show({ grow: clamp(u / 0.9 * 1.0) * ease(up(t, a - 0.05, a + 0.4)), boil: Math.floor(t * 8) }); return { notes: N.scene, focus: 30, blur: 1, range: 0.8 };
  }).cue(w('a009', 'flips') - 2.95, 'chalk').cue(w('a009', 'coin') - 2.9, 'ting');

  // 17 ---- it comes down on its edge and stays there ---------------------------------------------------------------------------------------------------------------------------------------------------
  K.shot('jam', 1.3, c => {
    const t = c.lt, v = t - 0.2, u = t < 0.2 ? lerp(0.79, 0.9, ez('in', t / 0.2)) : 0.9 + 0.1 * clamp(v / 0.62); ruin('#8FC8FF', lerp(0.5, 0.9, up(t, 0.3, 1.2))); L.flip(u).jump(null); L.group.rotation.z = v > 0 ? 0.02 * Math.sin(v * 60) * Math.exp(-v * 5) : 0; smokeRound(c.t, 0.8, 'azure', 'coal');
    X.dust(v, { at: [0, 0.2, 1], n: 30, r: [0.4, 1.5], speed: [6, 15], up: 1.2, life: 1.6, pal: 'dusk', flat: 1, lobes: 7, box: [12, 0.1, 5], seed: 3 }); X.dust(v, { at: [0, 0.3, 3], n: 12, r: [0.3, 1.0], speed: [2, 9], up: 5, life: 1.3, pal: 'azure', lobes: 6, seed: 8 }); X.shards(v, { kind: 'stone', at: [0, 0.4, 3], n: 46, r0: 3, size: [0.08, 0.55], speed: [2, 9], up: [4, 14], seed: 6 }); const r = srand(8); if (v > 0 && v < 0.5) for (let i = 0; i < 30; i++) { const a = lerp(-0.4, 3.5, r()), s = lerp(8, 22, r()), l = lerp(0.6, 1.8, r()) * (1 - v / 0.5), d = V(Math.cos(a), Math.sin(a) * 0.9 + 0.1, 0.4 * (r() - 0.3)).normalize(), p = V((r() - 0.5) * 6, 0.4, 4 + r()).addScaledVector(d, s * v); p.y -= 4.9 * v * v; if (p.y > 0.05) X.line([p.clone().addScaledVector(d, -l), p], { w: 0.07, color: r() < 0.5 ? '#FFD36B' : '#FFF6DC', press: taper(0.7, 0.1, 0.02) }); }
    sun([0, 5, 2], 13); film(cam, c, [8.6, 1.35, 17.5, 0.2, 5.8, 0, 52, -3], { hit: [[0.2, 2.4], [0.42, 0.7]], glide: [[0.5, 0.8, 1.1]], seed: 91 }); return { focus: 17, blur: 2, range: 0.7, zoomBlur: [0.5, 0.6, 0.1 * Math.exp(-Math.abs(v) * 20)] };
  }).cue(0.2, 'jam').cue(0.24, 'coin ring');

  // 18 ---- the air above it ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  K.in('block');
  K.shot('column', 1.4, c => {
    const t = c.lt, g0 = w('a010', 'glows') + 0.1 - 0.06, k = ez('out3', up(t, g0, g0 + 0.3)), r = srand(5); B.set(9).column(k * (0.94 + 0.06 * Math.sin(t * 40)), c.t, cam).letters(i => (i % 5 === 2 ? 0 : Math.sin(c.t * 31 + i * 2) > -0.8 ? 1 : 0.2)); for (let i = 0; i < 12; i++) { const a = r() * 6.283, d = 13 * Math.sqrt(r()); X.cloud(B.top.x + Math.sin(a) * d, B.top.y + 3 + ((t * 5 + r() * 16) % 16), B.top.z + Math.cos(a) * d, lerp(1.6, 4, r()), 'smoke', a, 1, 7); }
    for (let i = 0; i < 9; i++) { const p = 0.7, u = ((t / p + r()) % 1) * p, a = r() * 6.283, d = 11 * Math.sqrt(r()); F.burst(u, { at: [B.top.x + Math.sin(a) * d, B.top.y + 1 + 3 * r(), B.top.z + 6 + Math.cos(a) * d * 0.5], size: lerp(1.6, 3.6, r()), life: p, seed: i, rise: 9 }); }
    M.light({ key: [-0.4, 0.7, 0.6], lit: k > 0.3 ? '#C4E2FF' : '#B9C6F2', shade: '#4E58A6', rim: k > 0.2 ? { pos: [B.top.x, 60, B.top.z], r: 190, color: '#5FB4FF', k: 0.9 * k, at: [0.3, 0.25], mix: 0.7 } : 0, fog: { color: '#28346F', from: 60, len: 260, k: 0.6 }, bg: '#141B47' }); sun([0, 20, -10], 90); film(cam, c, [26, 4.2, 112, 4, 24, -20, 52, 0], { to: [g0 - 0.12, 0.7, [24, 3.6, 120, 6, 42, -20, 62, 0]], seed: 93 }); return { focus: 130, blur: 0, range: 1, lift: ['#4FA8FF', 0.12 * k], overlay: g => { F.glow(g, K.px, 0.08); } };
  }).say('a010', 0.1).cue(w('a010', 'glows') + 0.04, 'column');

  // 19 ---- his face in that light ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const BLUE = { key: [0.82, 0.3, 0.42], lit: '#BFE6FF', shade: '#4458AC', rim: 0, fog: { color: '#2C4A9E', from: 6, len: 40, k: 0.5 }, bg: '#16245E' };
  K.in('hall');
  const PILLAR = (g, x, y, r) => { g.save(); g.beginPath(); g.arc(x, y, r * 1.02, 0, 7); g.clip(); g.fillStyle = '#10205E'; g.fillRect(x - 2 * r, y - 2 * r, 4 * r, 4 * r); g.fillStyle = '#0B1238'; g.fillRect(x - 2 * r, y - 2 * r, 4 * r, 1.35 * r); for (const [w, c] of [[0.62, '#2C6CF0'], [0.4, '#6FC0FF'], [0.2, '#FFFFFF']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - w * r * 0.7, y - r * 0.62); g.lineTo(x + w * r * 0.7, y - r * 0.62); g.lineTo(x + w * r * 1.15, y + 2 * r); g.lineTo(x - w * r * 1.15, y + 2 * r); g.fill(); } g.restore(); };
  K.shot('blue', 0.62, c => {
    const t = c.lt, DRAW = MIRROR.draw; MIRROR.draw = PILLAR; ruin('#6FC0FF', 1); M.light(BLUE); T.capOn(false); onRail(c, { head: [lerp(-14, 2, ease(up(t, 0.34, 0.5))), lerp(10, -22, ease(up(t, 0.34, 0.5))), 3], chest: [2, 0, 0] }, { ...THEO.dread, sweat: 0, eye: 1.14, lookX: lerp(0.1, -0.7, ease(up(t, 0.24, 0.34))), lookY: lerp(0.35, 0, ease(up(t, 0.24, 0.34))), marks: SOOT, macro: 0.55, mirror: 0.75 * (1 - ease(up(t, 0.26, 0.34))), glint: 0.8 }, { wind: 0.35, windDir: [0, 0.6, -0.4], k: 0.8 }); MIRROR.draw = DRAW;
    X.motes({ at: [0, BY + 1.4, RZ], box: [2.6, 1.8, 2], n: 60, size: 0.012, t: c.t, drift: [0.1, 0.5, 0], colors: ['#BFE6FF', '#FFFFFF', '#FFC878'] }); sun([0, BY + 1.2, ON.z], 7); film(cam, c, frame([0.02, BY + 1.49, ON.z], 0.64, 16, -3, 25, -2), { enter: [0.2, 0.16], seed: 95 }); return { focus: 1.28, blur: 11, range: 0.3, overlay: g => { const [p, q] = headPx(T, 0.135); drops(g, p, q, t - 0.3, { n: 5, seed: 4, from: -2.5, to: -0.7, out: 0.6, r0: 1.42 }); } };
  }).cue(0.3, 'shouts');

  // 20 ---- everybody runs -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  // [who, lane x, z at the beginning, speed, face]: everybody keeps his lane, so nobody runs through anybody; the middle one stays free
  const all = [...WK, CH], FACES = [EX.shock, EX.fear, EX.shout, EX.winded, EX.uneasy, EX.shock, EX.dread, EX.fear, EX.shout, EX.stern, EX.shock], step = 2.1;
  const runs = (c, A, x, z, v, i, face, yaw = 0, o = {}) => { corr.on(A); A.grime(0.5); const s = fit(A).s || 1, P = MV.run((z * (yaw ? -1 : 1)) / (step * s) + i * 0.37, { len: 0.42, lean: 12 + 3 * (i % 4) }); put(A, { x: x + 0.03 * Math.sin(c.t * 7 + i), z, yaw: yaw + 3 * Math.sin(c.t * 5 + i * 2) }, fit(A)(plus(P, { head: [6 * Math.sin(i), 10 * Math.sin(i * 2.3), 0], ...(o.add || {}) }))); mask(A, face, c, { wind: 0.4 }); };
  const alarm = (c, k = 1) => { LIGHTS.alarm(M); C.beacon(c.t, true); C.light(i => (Math.sin(c.t * 23 + i * 2.1) > -0.2 ? 0.85 : 0.2) * k, { col: '#FFB09A', glow: '#FF6A4A', far: '#DDF0FF', farGlow: '#6FC0FF', farK: 1 }); };
  const haze = (c, z0 = -20, z1 = -9, n = 9, seed = 4) => { const r = srand(seed); for (let i = 0; i < n; i++) { const a = r() * 6.283; X.cloud(lerp(-1.9, 1.9, r()), lerp(0.2, 2.9, r()) + 0.05 * Math.sin(c.t * 2 + i), lerp(z0, z1, r()) + 0.4 * c.t % 1, lerp(0.4, 0.95, r()), 'soot', a, 1, 7); } };
  const debris = (seed = 6, z0 = -10, z1 = 6) => { const r = srand(seed); for (let i = 0; i < 46; i++) { const s = r() < 0.5 ? -1 : 1; X.piece(i % 4 ? 'stone' : 'rock', i, [s * lerp(1.1, 2.2, r() ** 0.6), 0.03, lerp(z0, z1, r())], [r() * 6, r() * 6, r() * 6], lerp(0.04, 0.2, r() ** 2)); } };
  const CROWD = [[0, -0.72, 2.6, 4.6], [1, 0.62, 1.4, 4.4], [2, -1.62, 0.6, 4.8], [3, 1.6, -0.2, 4.7], [4, -0.5, -1.6, 4.5], [5, 0.7, -2.6, 4.9], [6, -1.5, -3.6, 4.6], [7, 1.55, -4.6, 4.8], [8, -0.45, -5.6, 4.7], [9, 0.75, -6.8, 4.9], [10, -1.45, -8, 4.8]];
  K.in('corridor');
  K.shot('crowd', 1.05, c => {
    const t = c.lt; alarm(c); haze(c); debris(); for (const [i, x, z, v] of CROWD) { const q = z + v * t; if (q < 6.0) runs(c, all[i], x, q, v, i, FACES[i]); else if (q < 6.6 + 9) runs(c, all[i], x * 0.8 + 0.2, q - 6 - 14.5, v, i, FACES[i]); }
    X.motes({ at: [0, 1.6, 0], box: [4.4, 3, 16], n: 90, size: 0.018, t: c.t, drift: [0.1, 0.2, 1.6], colors: ['#FFB08A', '#BFE6FF', '#FFFFFF'] }); sun([0, 1, 0], 9); film(cam, c, [0.12, 1.02, 7.2, -0.02, 1.32, 0, 50, 2], { creep: -0.05, hit: [[0.12, 0.3], [0.42, 0.35], [0.72, 0.35]], seed: 97 }); return { focus: 5.2, blur: 4, range: 0.5 };
  }).cue(0, 'crowd');

  // 21 ---- he does as well, for three steps ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const AGAINST = [[0, -1.25, 0.2, 4.6], [1, 1.2, -0.8, 4.4], [2, -1.75, -2.4, 4.8], [3, 1.7, -3.4, 4.7], [4, -0.98, -4.6, 4.5], [5, 1.02, -5.8, 4.9], [6, -1.62, -7.2, 4.6], [7, 1.55, -8.2, 4.8], [8, -0.95, -9.4, 4.7], [9, 1.05, -10.6, 4.9], [10, -1.5, -11.6, 4.8]];
  // one run, seen three times: he brakes; he looks back; he goes. t: the time on the whole way
  const way = (c, t, look = null) => {
    const tA = 0.5, tB = 1.12, z = t < tA ? 0.55 + 4.2 * t : t < tA + 0.3 ? 2.65 + 0.42 * ez('out', (t - tA) / 0.3) : t < tB ? 3.07 : 3.07 - 0.2 * ease((t - tB) / 0.1) - 4.6 * Math.max(0, t - tB - 0.05); alarm(c); haze(c); debris(); for (const [i, x, z0, v] of AGAINST) { const q = z0 + v * t; if (q < 6.4) runs(c, all[i], x, q, v, i, FACES[i]); else runs(c, all[i], x, q - 6.4 - 13, v, i, FACES[i]); }
    corr.on(T); T.capOn(false); const SK = { ...MV.leanB, hip: [0, 0.76, -0.06], hipRot: [-10, 0, 0], chest: [-16, 0, 0], head: [16, 0, 0], handL: [0.4, 1.08, 0.12], handR: [-0.4, 1.04, 0.1], footL: [0.13, 0.071, 0.3], footR: [-0.14, 0.071, -0.12], curlL: 0.3, curlR: 0.3 }, lk = ease(up(t, 0.72, 0.86)), back = ease(up(t, 1.02, 1.22)), run1 = MV.run(z / 2.1 + 0.2), run2 = MV.run(-z / 2.1 + 0.55, { len: 0.44, lean: 20 }), brake = ease(up(t, tA, tA + 0.12)), go = ease(up(t, tB + 0.02, tB + 0.2));
    const P = mixP(mixP(run1, plus(SK, { head: [-6 * lk, -44 * lk, 4 * lk], chest: [6 * lk, -24 * lk, 0] }), brake), run2, go); put(T, { x: 0.02, z, yaw: -180 * back }, P); T.face(look || (t < 0.72 ? { ...THEO.dread, marks: SOOT } : t < 1.0 ? { ...THEO.dread, lookX: -1, open: 0.1, marks: SOOT } : { ...THEO.resolve, lookX: -0.5, lid: 0.1, marks: SOOT })).apply(c.t, { wind: 0.4, windDir: [0, 0, -Math.cos(back * Math.PI)], blink: blinks(t, [0.68]) }); return z; };
  K.shot('wrong', 0.68, c => {
    const t = c.lt, z = way(c, t); X.dust(t - 0.5, { at: [0.02, 0.05, 2.9], n: 10, r: [0.05, 0.22], speed: [0.6, 2.4], life: 0.7, pal: 'dirt', lobes: 5, flat: 1, seed: 3 });
    sun([0, 1, 1.6], 6); film(cam, c, [-0.62, 0.42, 5.35, 0.04, 1.06, 1.6, 44, -4], { hit: [[0.52, 0.4]], seed: 99 }); return { focus: clamp(5.35 - z, 1.6, 8), blur: 6, range: 0.35 };
  }).cue(0.5, 'skid');
  // the way he looks: at the door, back over his shoulder, and the fear goes out of his face
  K.shot('doubt', 0.56, c => {
    const t = c.lt, m = ease(up(t, 0.34, 0.46)), gz = gaze([[0, [0.1, 0.1]], [0.06, [-1, 0.1]], [0.3, [-1, 0.0]]], { seed: 4 })(t); way(c, 0.56 + 0.46 * ease(t / 0.56), { ...mixP({ ...THEO.dread, sweat: 0 }, { ...THEO.resolve, lid: 0.14 }, m), ...gz, macro: 0.5, marks: SOOT }); const h = T.headAt(V());
    sun([h.x, h.y - 0.1, h.z], 1.6); film(cam, c, frame([h.x + 0.04, h.y - 0.05, h.z], 0.6, -12, -3, 27, 3), { creep: 0.14, enter: [0.14, 0.14], seed: 100 }); return { focus: 1.25, blur: 12, range: 0.25, overlay: g => { const [p, q] = headPx(T, 0.135); if (t < 0.34) drops(g, p, q, t - 0.02, { n: 5, seed: 8, from: -2.4, to: -0.6, out: 0.7, r0: 1.42 }); } };
  }).say('a011', 0.06);
  K.shot('against', 1.35, c => {
    const t = c.lt + 1.1, z = way(c, t); X.dust(t - 1.18, { at: [0.02, 0.05, 3.0], n: 9, r: [0.06, 0.24], speed: [0.8, 2.8], dir: [0, 0.3, 1], spread: 0.6, life: 0.8, pal: 'dirt', lobes: 5, flat: 1, seed: 5 });
    sun([0, 1, 1], 7); film(cam, c, [-0.1, 1.22, 5.75, 0.02, 1.26, 0, 40, -2], { glide: [[0.02, 0.9, 1.12]], seed: 101 }); return { focus: clamp(5.75 - z, 1.6, 8), blur: 6, range: 0.35, zoomBlur: [0.5, 0.48, 0.05 * up(t, 1.5, 2.4)] };
  }).cue(0.06, 'steps');

  await (await import('./c01c_night.js')).default(K, { ...S, SOOT, sun, haze, debris });
};
