// Chapter III, "The wall" (lines 033-044): a year under the lid. He counts days on a slab, eats the fungus with the wall it grows on, finds his knuckles in the steel, is filmed by a robot; above him
// people build the tomb. Places: engine/mk/cellar.js (his room, the Elephant's Foot, the robot), engine/mk/tomb.js (the tomb, its wall, the roof), engine/mk/desk.js (Lucky's desk).
import * as kit from './kit.js';
import { makeFx } from '../../engine/mk/fx.js';
import { makeFire } from '../../engine/mk/fire.js';
import { makeNotes, face as facing, Strokes, taper } from '../../engine/mk/explain.js';
import { makeCellar, makeRover, makeChunk, CEL } from '../../engine/mk/cellar.js';
import { makeSplit } from '../../engine/mk/bunker.js';
import { piece, merge, lathe, cyl } from '../../engine/mk/gear.js';
import { makeGauge } from '../../engine/mk/zone.js';
import { fix } from '../../engine/mk/tailor.js';
import { Surf } from '../../engine/mk/skin.js';
import { webbing } from '../../engine/mk/body.js';

const { THREE, V, put, alive, MV, EX, fit, THEO, clamp, lerp, DEG, W, H, srand, film, frame, up, ease, stage, blinks, gaze, mixP, ez, actors } = kit;
export default async K => {
  const { M, cam } = K, T = await K.cast('trainee'), N = makeNotes(), X = makeFx({ puffs: 3000, shards: 420, rings: 6, cam }), F = makeFire({ max: 300 }), C = makeCellar(), R = makeRover(), CH = makeChunk(), S = makeSplit(), w = (id, x, k = 0) => K.word(id, x, k);
  // the gauge on his belt, and the same one in his hand
  const GA = makeGauge(), GB = makeGauge(); { const J = T.h.rig, hip = J.H[J.i.hips]; fix(T, 'hips', GA.group, V(0.02, hip.y + 0.115, 0.205)); const jg = T.h.meshes.jacket.geometry, was = jg.userData.rest; jg.userData.rest = Float32Array.from(jg.attributes.aR.array); const Sf = new Surf(T.h, 'jacket'), P = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, q = Sf.near(V(Math.sin(a) * 0.21, hip.y + 0.115, Math.cos(a) * 0.17), 0.3); if (q) P.push(q.p.clone()); } webbing(T.h, 'jacket', P, { name: 'belt', w: 0.036, t: 0.004, lift: 0.004, closed: true, n: 72, taut: 3, mat: { color: '#8A5638', shade: '#4E2E3A', at: 0.04 }, outline: { w: 0.0018, min: 0.8, max: 8 } }); jg.userData.rest = was; }
  const place = (name, light, things, reset) => { const scene = new THREE.Scene(); return stage(K, name, { scene, things, light, reset: (c, P) => { N.begin(); X.begin(); F.begin(); scene.add(X.group, F.mesh); X.group.visible = true; T.capOn(false); T.stick.crescent = 0.13; T.stick.k = 1; T.grime(0.95); GA.group.visible = true; GA.level(0, 0); reset?.(c, P); }, end: () => { X.end(); F.end(); } }); };
  const NAIL = new THREE.Group(); piece(NAIL, lathe([[0, 0], [0.0035, 0.018], [0.0042, 0.03], [0.0042, 0.112], [0.0115, 0.113], [0.0115, 0.118], [0, 0.119]], 12), ['#B9714E', '#5A344E'], { w: 0.0013, max: 8, ink: '#1B1933' });
  const cell = place('cellar', () => C.light(M, 'ember'), [C.group, R.group, CH.group, GB.group, NAIL], c => { C.group.visible = true; C.ember(1, c.t).sky(0).fungus(0.35, null, c.t).tally(9).shake(); }), A = actors(K, cell);
  const split = place('split3', () => S.light(M, 'warm'), [S.group], c => { S.group.visible = true; S.mode('full').tint().fall(2).clock(6, 5).lamp(0.4, 0).alarm(c.t, false).rec(0); S.door.open(0).bolts(1).wheel(0).dent(1).prints(3); }), AS = actors(K, split);
  const sun = (p, size) => M.sun({ center: p.isVector3 ? p.toArray() : p, size }), fc = (c, f, o = {}) => T.face({ wheel: 1, ...f }).apply(c.t, o), me = (c, at, pose, k = 0.5, AA = A) => AA.show(c, T, at, alive(pose, c.t, { k, seed: (at.x || 0) * 3 + (at.z || 0) }), {}), FIST = { curlL: 1, curlR: 1 };
  // steps closer until the tips of thumb and finger lie where they have to (an arm has an end): [where he stands then, his pose]
  const closer = (AA, P, S0, at, p, make, r = 0.0045) => { const a = { ...at }; let E; for (let i = 0; i < 5; i++) { E = make(a); put(P, a, fit(P)(E)); const d = p.clone().sub(AA.tips(P, S0, r).p); if (d.length() < 0.003) break; a.x += d.x; a.z += d.z; } return [a, E]; };
  const dir = (y, p = 0) => V(Math.sin(y * DEG) * Math.cos(p * DEG), Math.sin(p * DEG), Math.cos(y * DEG) * Math.cos(p * DEG));

  // 33 ---- day nine --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  K.in('cellar'); const t33 = 0.05;
  K.shot('nine1', 1.15, c => {
    const t = c.lt, k = ez('io', up(t, 0.1, 0.55)), s = C.stroke(8), away = ease(up(t, 0.66, 0.9)); C.tally(8 + k).fungus(0.05); C.light(M, 'ember', { key: [0.75, 0.42, 0.5], lit: '#FFB888', shade: '#4A3C7A' });
    const rt = V(Math.cos(6 * DEG), 0, -Math.sin(6 * DEG)), u = V().crossVectors(s.n, rt).normalize(), tip = s.a.clone().lerp(s.b, k).addScaledVector(s.n, 0.003 + 0.05 * away).addScaledVector(rt, 0.03 * away), al = V().addScaledVector(rt, 0.5).addScaledVector(s.n, 0.72).addScaledVector(u, -0.42).normalize(), pm = V().addScaledVector(rt, -0.1).addScaledVector(s.n, -0.55).addScaledVector(u, -0.8);
    const E = { ...MV.stand, hip: [0, 0.66, 0], hipRot: [10, 0, 0], chest: [16, 0, 0], head: [2, 8, 0], handR: [-0.2, 0.7, 0.2], elbowL: [1, -0.5, 0.1], footL: [0.2, 0.071, 0.2], footR: [-0.2, 0.071, -0.2] }, [at, EE] = closer(A, T, 'L', { x: s.b.x + 0.6, z: s.b.z + 0.42, yaw: 214 }, tip.clone().addScaledVector(al, 0.05 * T.h.k), () => A.pen(T, 'L', E, { tip, along: al, palm: pm, d: 0.05, r: 0.0042 }), 0.0042); A.show(c, T, at, EE, {}); fc(c, THEO.neutral); const q = A.tips(T, 'L', 0.0042); cell.on(NAIL); NAIL.position.copy(tip); NAIL.quaternion.setFromUnitVectors(V(0, 1, 0), q.along);
    if (t > 0.1) { X.shards(t - 0.1, { kind: 'stone', at: tip.toArray(), n: 9, r0: 0.01, size: [0.004, 0.012], speed: [0.1, 0.6], up: [0, 0.6], seed: 3, floor: 0.02 }); for (let i = 0; i < 4; i++) X.dust(t - 0.14 - i * 0.12, { at: s.a.clone().lerp(s.b, i / 4).addScaledVector(s.n, 0.015).toArray(), n: 5, r: [0.0025, 0.007], speed: [0.05, 0.3], dir: [0, -0.7, 0.4], up: -0.1, life: 0.4, pal: 'cream', lobes: 3, seed: 11 + i }); }
    const m = C.stroke(5).a.clone().lerp(C.stroke(8).b, 0.5); sun(m, 1.1); film(cam, c, [m.x - 0.62, m.y + 0.14, m.z + 1.0, m.x - 0.16, m.y - 0.01, m.z, 38, -3], { creep: 0.06, enter: [0.2, 0.2], seed: 301 }); return { focus: 1.12, blur: 5, range: 0.25, near: 0.05 };
  }).say('a033', t33).cue(0.1, 'scratch');
  // he lies there like a dead man, somebody draws the line round him
  const LY = { x: 1.15, z: 0.35, yaw: 90 }, DEAD = { ...MV.lieB, head: [2, 0, 0], handL: [0.36, 0.95, -0.04], handR: [-0.34, 0.92, -0.04], elbowL: [1, 0.1, -0.2], elbowR: [-1, 0.1, -0.2], palmL: [0, 0, 1], palmR: [0, 0, 1], fingersL: [0.3, -1, 0], fingersR: [-0.3, -1, 0], curlL: 0.4, curlR: 0.4, footL: [0.17, 0.04, 0], footR: [-0.15, 0.03, 0.01], footRotL: [44, 24, 0], footRotR: [44, -24, 0] };
  const RIM = (() => {      // along the body: (from the hips to the head, to his left)
    A.flat({ t: 0 }, T, LY, DEAD, {}); const g = n => { const p = T.at(n); return [p.x - LY.x, p.z - LY.z]; }, h = [T.headAt().x - LY.x, T.headAt().z - LY.z], P = [], o = 0.075, half = s => { const S = s > 0 ? 'L' : 'R', sg = Math.sign(g('hand' + S)[1]) || 1, a = g('ua' + S), e = g('fa' + S), hd = g('f31' + S), th = g('th' + S), ft = g('toe' + S), n = g('neck'); return [[n[0] + 0.03, sg * 0.09], [a[0] + 0.07, a[1] + sg * 0.03], [e[0] + 0.03, e[1] + sg * 0.1], [hd[0] - 0.05, hd[1] + sg * 0.08], [hd[0] - 0.1, hd[1] - sg * 0.02], [hd[0] + 0.06, hd[1] - sg * 0.07], [th[0] + 0.06, th[1] + sg * 0.12], [(th[0] + ft[0]) / 2, (th[1] + ft[1]) / 2 + sg * 0.1], [ft[0] - 0.03, ft[1] + sg * 0.11], [ft[0] - 0.09, ft[1]], [ft[0] + 0.02, ft[1] - sg * 0.06]]; };
    const a = half(1), b = half(-1), sg = Math.sign(a[0][1]); for (let i = 0; i <= 12; i++) { const q = -sg * (1 - i / 12 * 2) * 2.3; P.push([h[0] + Math.cos(q) * 0.235, h[1] + Math.sin(q) * 0.235]); } void o; const L = [...P, ...a, [g('thL')[0] - 0.1, (g('thL')[1] + g('thR')[1]) / 2], ...b.reverse(), P[0], P[1]]; const cu = new THREE.CatmullRomCurve3(L.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), q = new Strokes(); q.add(cu.getSpacedPoints(220), { w: 1, color: '#FFFFFF', press: taper(0.01, 0.02, 0.7) }); T.root.visible = false; return N.chalk(q, { w: 0.02, min: 4, max: 13 }); })();
  K.shot('nine2', 1.05, c => {
    const t = c.lt; C.light(M, 'ember', { key: [0.5, 0.72, -0.46], lit: '#F0B4A8', shade: '#4A3E7E' }); C.fungus(0.05); A.flat(c, T, LY, DEAD, {}); fc(c, { ...THEO.asleep, lid: 1 }); RIM.show({ grow: ease(up(t, 0.02, 0.8)), boil: Math.floor(t * 8) }); RIM.group.position.set(LY.x, 0.03, LY.z); sun([LY.x, 0.2, LY.z], 1.6);
    film(cam, c, [LY.x + 0.16, 2.9, LY.z + 0.36, LY.x + 0.12, 0.1, LY.z + 0.02, 42, -4], { creep: 0.09, enter: [0.18, 0.16], seed: 303 }); return { notes: N.scene, focus: 2.8, blur: 0, range: 1 };
  }).cue(0.02, 'chalk');
  const HUM = [0, 1, 2].map(i => { const q = new Strokes(), P = []; for (let j = 0; j <= 26; j++) { const a = j / 26; P.push(V((a - 0.5) * 0.34, 0.055 * (i - 1) + 0.016 * Math.sin(a * 21 + i), 0)); } q.add(P, { w: 1, color: i === 1 ? '#FFC83A' : '#FFFFFF', press: taper(0.1, 0.1, 0.4) }); return N.chalk(q, { w: 0.013, min: 3, max: 11 }); });
  K.shot('nine3', 1.75, c => {
    const t = c.lt, op = ease(up(t, 0.2, 0.3)), G0 = 1.02, g = up(t, G0, G0 + 0.05) * (1 - up(t, G0 + 0.5, G0 + 0.62)), lk = ease(up(t, G0 + 0.12, G0 + 0.3)); C.light(M, 'ember', { key: [0.6, 0.62, 0.45], lit: '#FFC09A', shade: '#4C3E80' }); C.fungus(0.05); const E = { ...DEAD, chest: [lerp(0, 7, lk), 0, 0], head: [lerp(2, 28, lk), lerp(0, 6, lk), 0] }; A.flat(c, T, LY, E, {});
    fc(c, { ...THEO.neutral, lid: lerp(1, lerp(0.34, 0.24, lk), op), browIn: lerp(0.3, 0.4, lk), browOut: lerp(0.3, 0.36, lk), browL: 0.1 * lk, lookX: 0, lookY: lerp(0.1, -0.85, lk), mouthW: lerp(0.1, 0.075, lk), mouthO: 0.025 * lk }, { blink: blinks(t, [0.42, 0.56]) }); RIM.show({ grow: 1, boil: Math.floor(t * 8) }); RIM.group.position.set(LY.x, 0.03, LY.z);
    // his stomach speaks: stones round him jump
    const b = T.at('spine1').clone(); const r = srand(5); for (let i = 0; i < 26; i++) { const x = LY.x + lerp(-0.7, 0.62, r()), z = LY.z + (r() < 0.5 ? -1 : 1) * lerp(0.36, 0.66, r()), a = r(), sz = lerp(0.008, 0.022, r()); X.piece('rock', 60 + i, [x, 0.02 + g * 0.055 * Math.abs(Math.sin(t * 34 + a * 6)) * (0.4 + a), z], [i + g * t * 9 * a, i * 2, i * 3], sz); }
    HUM.forEach((o, i) => { const u = ((t - G0) * 2.6 + i * 0.33); o.group.visible = false; if (t < G0 || t > G0 + 0.68) return; facing(o, cam, { roll: 4 }).show({ grow: ease(up(t, G0 + i * 0.05, G0 + 0.14 + i * 0.05)), boil: Math.floor(t * 24), out: up(t, G0 + 0.52, G0 + 0.68) }); o.group.position.copy(b).add(V(-0.02, 0.24 + 0.03 * Math.sin(u * 6), 0)); });
    const h = T.headAt(); sun([LY.x + 0.4, 0.2, LY.z], 1.3); film(cam, c, [LY.x + 0.5, 1.36, LY.z + 1.08, LY.x + 0.42, 0.1, LY.z - 0.02, 38, -3], { creep: 0.07, enter: [0.16, 0.12], glide: [[G0 - 0.12, 0.7, 1.05, { pan: [-0.22, 0.02] }]], hit: [[G0, 0.35], [G0 + 0.3, 0.25]], seed: 305 }); void h; return { notes: N.scene, focus: 1.62, blur: 4, range: 0.5 };
  }).cue(0.2, 'eyes open').cue(1.02, 'belly').cue(1.05, 'pebbles');
  K.photo = !!K.q?.get('photo');      // --q "part=wall,photo=1": the robot's last picture without signs on it, for the print on Lucky's desk
  let R0; await (await import('./c03a_wall.js')).default(K, R0 = { T, N, X, F, C, R, CH, S, GA, GB, A, AS, cell, split, place, sun, fc, me, dir, closer, FIST, NAIL, LY, DEAD, w });
  await (await import('./c03b_wall.js')).default(K, R0); await (await import('./c03c_wall.js')).default(K, R0);
  void merge; void cyl; void CEL; void V; void put; void fit; void EX; void W; void H; void mixP; void gaze; void frame;
};
