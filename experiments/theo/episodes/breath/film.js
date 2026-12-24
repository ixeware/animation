// "Five tons": six seconds in the sun, made to show what the engine learned from Miko's latest films (RULES.md, "Камера дышит").
// A wrecking ball of five tons meets Theo's head at forty miles an hour.
//   node render.mjs --ep breath --fps 60
// Everything that is explained is drawn beside the action while it goes on: the elephant that weighs as much, the way of the ball, the way of the force.
import * as THREE from 'three';
import { mkStage } from '../../engine/mk/stage.js';
import { makeTheo, THEO } from '../../engine/mk/theo.js';
import { sticker, sharp } from '../../engine/mk/sticker.js';
import { film, frame, glide } from '../../engine/mk/lens.js';
import { track, step, gaze, blinks } from '../../engine/mk/motion.js';
import { makeNotes, face, Strokes, taper } from '../../engine/mk/explain.js';
import { elephant } from '../../engine/mk/sculpt.js';
import { makeWrecker } from '../../engine/mk/metal.js';
import { makeBlades, makeInkStar, makeSlabs, cloudWall, lenses, makeInkRays, sparks } from '../../engine/mk/blast.js';
import { makePlaza } from '../../engine/mk/plaza.js';
import { makeCrowd } from '../../engine/mk/crowd.js';
import { makeFx } from '../../engine/mk/fx.js';
import { LIGHT } from '../../engine/mk/cel.js';
import { makeReel } from '../../engine/mk/reel.js';
import { put, alive, plus, TP } from '../../engine/mk/act.js';
import { clamp, lerp, smooth, noise1, srand, FPS, W, H } from '../../engine/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), up = (t, a, b) => clamp((t - a) / (b - a)), ease = u => smooth(clamp(u));
// the cuts stand on the beats of the music (163.6 a minute): the eye is the eighth beat, the blow comes half a beat later than one expects
const BEAT = 22 / 60;
export async function build(S, timing, q) {
  const M = mkStage(S), K = makeReel({ S, M, timing, post: { blur: 0 } }), cam = S.camera, T = await makeTheo(), sc = new THREE.Scene(), P = makePlaza(), N = makeNotes(), X = makeFx({ puffs: 900, shards: 260, rings: 4, cam });
  sticker(M, T); const C = await makeCrowd({ who: ['c1', 'c2', 'c5', 'c6', 'c7', 'c9', 'c10', 'c4'] }), B = makeWrecker({ r: 0.53, chain: 17 }); sharp(B.group);
  sc.add(T.root, P.group, B.group, X.group, C.group); sc.userData.cull = C.cull;
  // ---- who looks on -------------------------------------------------------------------------------------------------------------------------------
  const spots = [[-9.6, -10.6, 0], [-6.3, -10.7, 1], [-3.3, -9.9, 2], [3.2, -10.7, 3], [6.2, -10, 4], [9.5, -10.6, 5], [12.6, -5.6, 6], [13.2, -1.8, 7], [12.7, 2.6, 1], [-12.8, -5, 3], [13, 6.4, 0]];
  C.seat('watch', P.places(spots.map(([x, z, w], i) => [x, z, w, ['stand', 'mouth', 'stand', 'head', 'stand'][i % 5], ['awe', 'shock', 'calm', 'shock', 'awe'][i % 5]]))); C.seat('after', P.places(spots.map(([x, z, w], i) => [x, z, w, ['head', 'mouth', 'head'][i % 3], ['shock', 'awe', 'shock'][i % 3]]))); C.seat('duck', P.places(spots.map(([x, z, w], i) => [x, z, w, ['shield', 'duck', 'head', 'shield'][i % 4], ['wince', 'wince', 'shock', 'fear'][i % 4]])));
  // ---- the kit of the blow ---------------------------------------------------------------------------------------------------------------------------
  const BL = makeBlades({ n: 30 }), RY = makeInkRays(), IK = makeInkStar({ r: 3.4 }), SL = makeSlabs({ r: 2.0, n: 15, big: 0.8, color: '#F0E0C8', gap: [1.45, 0.62] }); sc.add(BL.mesh, RY, IK, SL);
  // ---- drawings beside the action ---------------------------------------------------------------------------------------------------------------------
  const el = elephant({ gather: 0 }), eg = [el.body, el.head, ...el.tusks, ...el.ears].map(g => new THREE.Mesh(g)); el.hinge.forEach((h, i) => { const m = eg[4 + i]; m.position.set(...h); m.rotation.set(0, (i ? -1 : 1) * 0.7, 0.1); });
  const ELE = N.ghost(eg, { w: 0.05, min: 3, max: 12, fill: 0.16 }), W5 = N.word('5', { size: 0.4 }), WT = N.word('TONS', { size: 0.4 }), WM = N.word('40 MPH', { size: 0.62 }), WAY = N.pipe({ r: 0.085 }), F1 = N.pipe({ r: 0.042, xray: true }), F2 = N.pipe({ r: 0.042, xray: true, order: 7 });
  const loop = (S2, c, r, turns, seed, w = 1) => { const n = 60, p = [], s = srand(seed), a0 = s() * 6; for (let i = 0; i <= n; i++) { const a = a0 + i / n * turns * 6.283, k = r * (1 + 0.06 * Math.sin(a * 1.7 + seed) + 0.09 * i / n); p.push(V(c[0] + Math.cos(a) * k * 1.12, c[1] + Math.sin(a) * k, c[2])); } S2.add(p, { w, press: taper(0.1, 0.25, 0.3), color: '#FFFFFF' }); return S2; };
  const sling = new Strokes(); for (const [x, k] of [[0.34, 1], [-0.46, 1.22]]) sling.add([[x, 0.98, 0.34 * k], [x, 1.25, 0.74 * k], [x, 1.8, 0.9 * k], [x * 0.9, 2.4, 0.78 * k], [x * 0.5, 3.05, 0.34 * k], [-0.05, 4.4, 0]].map(p => V(...p)), { w: 1, color: '#FFFFFF' }); sling.add([[-0.05, 4.4, 0], [-0.04, 6.4, 0], [-0.05, 12, 0]].map(p => V(...p)), { w: 1.15, color: '#FFFFFF' }); const SG = N.chalk(sling, { w: 0.05, min: 3, max: 12, parent: ELE.group });
  const mark = N.chalk(loop(new Strokes(), [0, 0, 0], 0.17, 1.22, 5), { w: 0.014, min: 3.4, max: 12 });

  const jk = new Strokes(); for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const r = 0.68 + i * 0.12, h = 0.52 - i * 0.12; jk.add(Array.from({ length: 9 }, (_, j) => { const a = lerp(-h, h, j / 8); return V(sd * Math.cos(a) * r, Math.sin(a) * r - 0.05, 0); }), { w: 1 - i * 0.2, press: taper(0.3, 0.3, 0.1), color: '#FFFFFF' }); }
  const jerk = N.chalk(jk, { w: 0.026, min: 3, max: 12 });

  // ---- the ball on its chain: a real pendulum, 15.5 m long, 40 miles an hour at the lowest point ------------------------------------------------------------
  const HEAD = V(), L = 15.5, A0 = 1.309, w0 = 17.9 / (L * A0), swing = left => { T.headAt(HEAD); return B.swing(-A0 * Math.sin(w0 * Math.max(0, left)), [HEAD.x - 0.62, HEAD.y - 0.02 + L, HEAD.z - 0.1], L); };
  const stick = (k = 1) => { T.headAt(HEAD); B.hang([HEAD.x - 0.62 - 0.03 * (1 - k), HEAD.y - 0.02, HEAD.z - 0.1]).press(HEAD, 0.186); return T; };
  // the arc the ball will take, from `left` seconds before the blow to his head
  const arc = (from, to = 0.045, n = 9) => { T.headAt(HEAD); return Array.from({ length: n }, (_, i) => { const a = -A0 * Math.sin(w0 * lerp(from, to, i / (n - 1))); return [HEAD.x - 0.62 + L * Math.sin(a) + 0.02, HEAD.y - 0.02 + L * (1 - Math.cos(a)), HEAD.z - 0.1]; }); };
  K.world('square', { scene: sc, reset: c => {
    P.light(M); M.sun({ center: [0, 1, 0], size: 6 }); P.update(c.t); N.begin(); X.begin(); C.show('watch'); B.reset(); B.group.visible = true; T.root.visible = true; T.pocket(1); T.dent(); T.cast(); T.stick.dir = null; T.stick.halo(0); P.show().clouds(); P.group.visible = C.group.visible = true; BL.mesh.visible = RY.visible = false; IK.userData.set(0); SL.userData.set(-1);
  }, end: () => X.end() }); K.in('square');
  const theo = (c, Pose, E, o = {}) => { put(T, { yaw: 0 }, alive(Pose, c.t, { k: 0.5 })); T.face({ ...THEO.deadpan, ...E }).apply(c.t, o); return T; }, calm = TP.pocket;

  // 1 ---- "Five tons of steel." The ball falls into the picture and jerks at its chain; the elephant that weighs the same is drawn beside it ------------------
  K.shot('five', 4 * BEAT, c => {
    const t = c.lt, at = V(1.0, 7.62, -3), fall = t < 0.15 ? 1.12 * (1 - (t / 0.15) ** 2) : -0.12 * Math.exp(-(t - 0.15) * 8) * Math.sin((t - 0.15) * 34), sw = 0.032 * Math.sin(t * 2.1 + 0.6);
    theo(c, calm, {}); B.swing(sw, [at.x, at.y + fall + 9, at.z], 9); M.sun({ center: at.toArray(), size: 3 });
    film(cam, c, frame([0, 7.38, -3], 2.62, 8, -27, 34), { hit: [[0.15, 0.9]], glide: [[0.3, 1.0, 1.1, { pan: [0.03, -0.02], roll: -1.2 }]], leave: [0.34, 0.5], seed: 2 });
    P.clouds([[208, 11.5, 62], [175, 18.5, 66], [161, 25, 60], [226, 14, 48]]);
    const k = 0.35, e = ELE.group; e.scale.setScalar(k); face(ELE, cam, { yaw: 24, pitch: 6 }); e.position.set(-0.88, 7.07, -3); e.rotateZ(0.05 * Math.sin(t * 2.1 - 0.5)); const g = up(t, 0.44, 0.98); ELE.show({ grow: g * 1.05, boil: Math.floor(t * 8) }); SG.group.visible = false; SG.show({ grow: up(t, 0.4, 0.7), boil: Math.floor(t * 8) });
    face(W5, cam, { roll: 5, yaw: -16 }).show(t + 0.05); face(WT, cam, { roll: 5, yaw: -16 }).show(t - 0.44, { each: 0.034 }); const x = V().setFromMatrixColumn(cam.matrixWorld, 0), y = V().setFromMatrixColumn(cam.matrixWorld, 1), o = V(0.2, 6.66, -2.6); W5.group.position.copy(o).addScaledVector(x, -0.47).addScaledVector(y, -0.06); WT.group.position.copy(o).addScaledVector(x, 0.15);
    const c0 = V(at.x, at.y + fall, at.z); face(jerk, cam); jerk.group.position.copy(c0).addScaledVector(V().setFromMatrixColumn(cam.matrixWorld, 2), 0.3); jerk.show({ grow: up(t, 0.15, 0.22), boil: Math.floor(t * 12), out: up(t, 0.34, 0.5) });
    return { focus: 5.2, blur: 7, range: 0.3, notes: N.scene };
  }).say('steel').cue(0, 'chain').cue(0.15, 'jerk').cue(0, 'pop').cue(0.44, 'letters').cue(0.44, 'chalk');

  // 2 ---- "Forty miles…" We fly behind the ball; its way is drawn to his head ------------------------------------------------------------------------------------
  K.shot('miles', 2 * BEAT, c => {
    theo(c, calm, {}); const left = lerp(0.86, 0.2, c.lt / c.dur); swing(left); P.show({ left: false }); const b = B.center().clone(), v = c.lt; T.stick.halo(0.008);
    M.sun({ center: [b.x * 0.4, 1.5, 0], size: 9 }); const cx = b.x - lerp(2.5, 2.9, v / c.dur), cy = b.y + lerp(0.95, 0.75, v / c.dur), tg = V(0, 1.2, 0).lerp(b, 0.62); film(cam, c, [cx, cy, 1.55, tg.x, tg.y, tg.z, 43, 0], { creep: 0.03, roll: lerp(-5, 1, ease(v / c.dur)), seed: 5 });
    WAY.show(arc(left - 0.03), 0, ease(up(v, 0, 0.26)), { heads: 1 }); face(WM, cam, { roll: -4, yaw: 20 }).show(v - 0.1, { each: 0.03 }); const x = V().setFromMatrixColumn(cam.matrixWorld, 0), y = V().setFromMatrixColumn(cam.matrixWorld, 1); WM.group.position.copy(b).addScaledVector(x, 1.5).addScaledVector(y, 0.5); WM.group.scale.setScalar(0.74);
    return { smear: [58, 34], island: 1, notes: N.scene, focus: 4, blur: 0, overlay: g => lenses(g, { n: 15, ang: 0.42, t: c.t, v: 3.4, len: [160, 620], w: [3, 12], alpha: 0.85, seed: 4, keep: [W * 0.42, H * 0.5, 300] }) };
  }).cue(0, 'whoosh').cue(0.1, 'letters');

  // 3 ---- He hears it: the eyes first, then the head ------------------------------------------------------------------------------------------------------------------
  const LOOK = plus(calm, { head: [3, -46, 5], chest: [0, -7, 0] }), turnTo = track([[0, calm], [0.12, LOOK, { d: 0.27 }]]), eyes = gaze([[0, [0, 0]], [0.12, [-1.3, 0.1]]], { seed: 3 });
  const shade = (k, d) => { T.headAt(HEAD); const dir = V(...d).normalize(), side = V().crossVectors(dir, V(0, 1, 0)).normalize(); T.cast(HEAD.clone().addScaledVector(dir, 1.2).addScaledVector(side, k), 0.53, dir); };
  K.shot('hears', BEAT, c => {
    const t = c.lt, gust = ease(up(t, 0.12, 0.42)); theo(c, turnTo(t), { ...eyes(t), lid: lerp(0.42, 0.2, ease(up(t, 0.04, 0.14))), browL: 0.05 * up(t, 0.05, 0.15) }, { wind: 0.25 + 0.75 * gust, windDir: [1, 0, -0.2], swing: [0, 0, 0.12 * gust] }); swing(0.36 + 0.42 - t); B.group.visible = false; T.stick.dir = [-0.7, 0.7]; shade(lerp(-1.02, -0.52, ease(up(t, 0.1, 0.42))), [-0.62, 0.42, 0.66]);
    film(cam, c, frame([0, 1.43, 0], 0.98, -14, 2, 24, 0, [0.12, 0]), { enter: [0.2, 0.1], glide: [[0, 0.5, 1.14, { back: 0 }]], seed: 7, roll: 1.5 });
    return { focus: 2.35, blur: 19, range: 0.16, overlay: g => lenses(g, { n: 9, ang: 0.06, t: c.t, v: 3.6, len: [220, 640], w: [3, 13], alpha: 0.9 * gust, seed: 8, keep: [W * 0.5, H * 0.42, 330] }) };
  }).cue(0.02, 'whine').cue(0.1, 'turn');

  // 4 ---- The ball in his eyes ------------------------------------------------------------------------------------------------------------------------------------------
  K.shot('eyes', BEAT, c => {
    const t = c.lt, u = t / c.dur; theo(c, LOOK, { macro: 1, lookX: -0.25, lookY: 0.05, lid: lerp(0.2, 0.36, ease(up(u, 0.45, 0.8))), mirror: lerp(0.14, 0.62, u ** 1.5), glint: 1 }, { wind: 1, windDir: [1, 0, -0.2], swing: [0, 0, 0.12] }); B.group.visible = false; T.stick.dir = [-0.85, 0.5]; shade(lerp(-0.62, -0.36, u), [-0.9, 0.36, 0.5]); T.headAt(HEAD);
    film(cam, c, frame([HEAD.x - 0.05, HEAD.y + 0.012, HEAD.z], 0.23, -50, 1, 20, -3), { leave: [0.2, 0.35], creep: 0.12, seed: 9 }); return { focus: 0.65, blur: 12, range: 0.5 };
  }).cue(0, 'hold');

  // 5 ---- One eye, almost no sound: the square lies in it, the ball grows until it fills it; his lid sinks, he is not impressed ------------------------------------------------
  K.shot('iris', 1.5 * BEAT - 0.1, c => {
    const t = c.lt, u = t / c.dur; theo(c, LOOK, { macro: 1, deep: 1, bags: 0, zoom: [-0.305, 0.03, 0.3], lookX: -0.1 - 0.12 * ease(up(t, 0.06, 0.15)), lookY: 0.05, lid: lerp(0.16, 0.34, ease(up(t, 0.2, 0.36))), mirror: lerp(0.2, 1, u ** 2), glint: 1 }, { wind: 1, windDir: [1, 0, -0.2], swing: [0, 0, 0.12] }); B.group.visible = false; T.stick.dir = [-0.85, 0.5]; shade(-0.2, [-0.9, 0.36, 0.5]); T.headAt(HEAD);
    const e = V(-0.305, 0.03, 0.952).applyMatrix4(T.skull.matrixWorld); film(cam, c, frame(e.toArray(), 0.064, -56, 2, 20, 4), { enter: [0.12, 0.2], leave: [0.16, 0.4], creep: 0.2, seed: 15 }); return { focus: cam.position.distanceTo(e), blur: 8, range: 0.6, hero: false };
  }).cue(0, 'hush');

  // 6 ---- Two drawings, one white, one black: only the stripe keeps its colour --------------------------------------------------------------------------------------------
  K.shot('ink', 0.1, c => {
    const neg = c.lt > 0.0499; theo(c, calm, {}, { wind: 1, windDir: [1, 0, 0], swing: [0, 0, 0.2] }); stick(); T.comb(B.center(), 0.53); film(cam, c, frame([-0.24, 1.42, 0], neg ? 1.7 : 1.5, 4, 2, 28, neg ? -4 : 3), { breath: 0 }); K.mode(neg ? 2 : 1); LIGHT.uMode.value.w = 1; const p = K.px([HEAD.x - 0.13, HEAD.y, HEAD.z]);
    P.group.visible = C.group.visible = false; RY.userData.set(p[0] / W * 2 - 1, 1 - p[1] / H * 2, { seed: 3 + Math.floor(c.lt * 30), ...(neg ? { ink: '#F3EEFF', paper: '#2C2150' } : {}) });
    return { hero: false };
  });

  // 7 ---- The blow: the picture is thrown back, the force runs through him into the ground ----------------------------------------------------------------------------
  K.shot('blow', 3 * BEAT, c => {
    const t = c.lt, w = Math.exp(-t * 3.2); theo(c, calm, { lid: 0.42 }, { wind: 1.3 * w, windDir: [1, 0, 0], swing: [0, 0, 0.3 * Math.exp(-t * 5) * Math.cos(t * 22)] }); stick(); T.comb(B.center(), 0.53); C.show('duck'); const h = HEAD.clone(); T.stick.halo(t > 0.12 ? 0.008 : 0);
    M.sun({ center: [0, 0.8, 0], size: 5 }); film(cam, c, frame([-0.12, 1.3, 0], 1.55, 6, 6, 32, -2), { crash: [0, 0.75, 0.35], hit: [[0, 1.5]], seed: 11, lens: 0.45 });
    BL.show(t, cam, { at: [h.x + 0.15, h.y + 0.01, h.z], dir: [1, 0.1], spread: 0.85, len: 2.5, hold: 0.14, gone: 0.3 }); IK.userData.set(clamp(t / 0.09)); SL.userData.set(t); cloudWall(X, t - 0.01, { at: [0, 0, -0.6], r: [1.5, 5.4], n: 30, high: 0.95, time: 0.8, life: 2.4, front: 0 }); X.shards(t, { kind: 'stone', at: [0, 0.1, -0.2], r0: 1.35, n: 64, speed: [0.8, 5], up: [2, 6.2], size: [0.03, 0.15], seed: 4, gap: [1.5, 0.75] });
    const u = ease(up(t, 0.24, 0.6)), o = up(t, 0.82, 1.05), g0 = ease(up(t, 0.6, 0.95)) * 0.5; F1.show([[h.x - 1.35, h.y + 0.02, h.z], [h.x - 0.4, h.y, h.z], [h.x, h.y - 0.06, h.z], [0.02, 1.2, 0], [0.06, 0.85, 0], [0.12, 0.45, 0.02], [0.17, 0.1, 0.05], [0.6, 0.06, 0.25], [1.5, 0.08, 0.5]], g0, u, { out: o }); F2.show([[0.02, 1.2, 0], [-0.03, 0.88, 0], [-0.11, 0.45, 0], [-0.17, 0.1, 0.05], [-0.6, 0.06, 0.35], [-1.4, 0.08, 0.7]], 0, clamp((u - 0.42) / 0.58), { out: o });
    const p = K.px([h.x - 0.1, h.y, h.z]), z = Math.exp(-t * 9) * 0.5; return { notes: N.scene, zoomBlur: [p[0] / W, 1 - p[1] / H, z], island: 1, flash: ['#FFFFFF', t < 0.017 ? 0.75 : 0], overlay: g => { if (t < 0.12) sparks(g, p[0], p[1], { n: 22, r: [160, 640], w: 26, k: 1 - 0.4 * up(t, 0, 0.12), out: up(t, 0.04, 0.12), seed: 3 }); } };
  }).cue(0, 'impact').cue(0.24, 'force').say('ball', 0.45);

  // 8 ---- "And the only thing that breaks is the ball." One take: cracks, the fall, a slow way to his face ----------------------------------------------------------------
  const D7 = 4 * BEAT, ask = 2 * BEAT + 0.08, back = 3 * BEAT + 0.03, end7 = D7 + 0.56;
  const eyes7 = gaze([[0, [0.1, 0]], [0.2, [-2.3, 0.15]], [ask, [0.1, 0.05]], [back, [-2.3, 0.2]], [D7 + 0.12, [-2.1, -1.1]], [end7, [0, 0.02]]], { seed: 6 });
  const turn7 = track([[0, calm], [0.24, plus(calm, { head: [0, -13, 0] })], [ask + 0.03, plus(calm, { head: [2, -2, -3] })], [back + 0.03, plus(calm, { head: [0, -14, 1] })], [D7 + 0.13, plus(calm, { head: [7, -16, 0] })], [end7, plus(calm, { head: [1, 3, -2] })]]);
  const lid7 = step([[0, 0.42], [0.16, 0.3], [ask, 0.47], [back, 0.26], [end7 - 0.02, 0.42]], 0.12), brow7 = step([[0, 0], [ask + 0.04, 0.1], [back, 0.02], [end7 + 0.14, 0.09]], 0.16), print = [['bolt', -0.76, 0.18, 0.075, 0.2, 1], ['bolt', -0.72, -0.12, 0.078, -0.3, 1], ['dirt', -0.6, 0.03, 0.17, -0.5, 0.75]];
  K.shot('breaks', 2.6, c => {
    const t = c.lt; theo(c, turn7(t), { ...eyes7(t), lid: lid7(t), browL: brow7(t), macro: 0.45 * ease(up(t, 1.2, 2.1)), marks: t > D7 ? print : [] }, { blink: blinks(t, [ask + 0.16, end7 - 0.04, end7 + 0.3]), wind: 0.08 + 0.4 * Math.exp(-Math.max(0, t - D7) * 4) * (t > D7), windDir: [1, 0, 0.2] }); stick(); const b = B.center().clone();
    B.crack(clamp(0.13 * ease(up(t, 0, 0.1)) + 0.33 * ease(up(t, BEAT / 2, BEAT / 2 + 0.12)) + 0.22 * ease(up(t, 2 * BEAT, 2 * BEAT + 0.1)) + 0.45 * ease(up(t, 3 * BEAT, 3 * BEAT + 0.24)))); if (t < D7) T.comb(b, 0.53); else B.burst(t - D7, { away: [-1.9, 0.5, 0.35], keep: { x: 0, z: 0, r: 0.27 } });
    M.sun({ center: [-0.3, 1.2, 0], size: 2.6 }); film(cam, c, frame([-0.42, 1.5, 0], 1.42, 3, 2, 26), { glide: [[0.95, 1.35, 1.62, { pan: [0.56, 0.02], roll: 1 }]], hit: [[D7, 0.3], [D7 + 0.48, 0.4]], seed: 13 });
    const m = up(t, 0.3, 0.62), e = up(t, 3 * BEAT, 3 * BEAT + 0.25); face(mark, cam).show({ grow: m, boil: Math.floor(t * 8), out: e }); mark.group.position.set(HEAD.x - 0.36, HEAD.y + 0.05, HEAD.z + 0.5);
    // every crack throws chips of steel at the camera's side
    [BEAT / 2, 2 * BEAT, 3 * BEAT].forEach((tc, i) => X.shards(t - tc, { kind: 'steel', at: [HEAD.x - 0.3, HEAD.y + [0.02, 0.24, -0.16][i], HEAD.z + 0.34], n: 7 + 4 * i, size: [0.007, 0.021 + 0.004 * i], dir: [-0.5, 0.5, 0.8], spread: 1, gap: [0, 1.25], speed: [0.5, 1.7], up: [0.4, 1.9], life: 1.2, seed: 21 + i }));
    // what the blow has left: the star, the slabs, the rest of the cloud; specks in the sun
    IK.userData.set(1); SL.userData.set(t + 1.05); C.show('after'); cloudWall(X, t + 1.04, { at: [0, 0, -0.6], r: [1.5, 5.4], n: 30, high: 0.95, time: 0.8, life: 3.1, front: 0 }); X.motes({ at: [0, 1.4, 0.2], box: [4, 2, 2.6], n: 46, size: 0.008, t, drift: [0.12, -0.05, 0.03], seed: 3 });
    return { focus: cam.position.distanceTo(HEAD) - 0.1, blur: 17, range: 0.2, notes: N.scene };
  }).cue(BEAT / 2, 'crack').cue(2 * BEAT, 'crack').cue(3 * BEAT, 'crack').cue(D7, 'fall').cue(D7 + 0.5, 'land');
  return K.done();
}
