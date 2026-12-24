// 0 · The bed: three blows of the strongest man alive, a sleeper who does not notice, sixty thousand people who hum, and the eyes that open.
import * as THREE from 'three';
import * as D from '../../engine/mk/draw2d.js';
import { put, act, aim, num, plus, mixP, ring, decay, ez, alive } from '../../engine/mk/act.js';
import { MV, EX, fit, lay, mir } from '../../engine/mk/moves.js';
import { TS } from '../../engine/mk/bed.js';
import { THEO } from '../../engine/mk/theo.js';
import { SIM } from '../../engine/mk/soft.js';
import { makeFist } from '../../engine/mk/cast/fist.js';
import { makeExtra } from '../../engine/mk/crowd.js';
import { makeHorns, makeSign } from '../../engine/mk/props.js';
import { makeSoundDesk } from '../../engine/mk/desk.js';
import { fluffBall, tray } from '../../engine/mk/gear.js';
import { ringOf } from './c12_ring.js';
import { actors } from './kit.js';
import { W, H, FPS, clamp, lerp, smooth as smooth0, DEG, srand, noise1, overshoot } from '../../engine/util.js';

const smooth = x => smooth0(clamp(x)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export default async K => {
  const P = await K.place('arena'), { T, A, B, X, FLOORS: FL } = P, N = await K.cast('noon'), NN = await K.cast('noon', { k: 2.8 }, 'NOON'), F = await makeFist({ k: 9.5 }), cam = K.cam, { shot, D: dur, word, cuts } = K; F.group = F.root; const ACT = actors(K, P);
  const noon = (c, n, at, pose, face = EX.kind, o = {}) => { P.on(n); n.lightFrom([0.05, 1, 0.22], { lit: '#FFFFFF' }); n.shadow(false); put(n, at, fit(n)(pose)); n.F.set({ gaze: [0, 0], ...face }); n.apply(c.t, o); return n; };
  // the face he has in chapters XII and XIII: this is the same morning, after eleven nights without sleep and a beating
  const HURT = { hurt: 2, tired: 0.6 }, bed = (c, pose, face = {}, o) => P.bed(c, pose, { ...HURT, ...face }, o);
  const theo = (c, at, pose, face = {}, o = {}) => { P.on(T); put(T, at, pose); T.face({ ...THEO.asleep, drool: 0, ...HURT, ...face }).apply(c.t, o); return T; };
  const tipOf = () => T.at('f23R').clone().add(V(0.004, 0.024, 0)), HAZE = { fog: { color: '#D3E2F4', from: 7, len: 26, k: 0.6 } }, DOWN = [-0.1, -1, 0.5];
  // clouds that stand behind the bed after a blow, stones that lie and fly
  const wreck = (s, k = 7) => { for (const [x, z, r, n, y, sd] of [[-2.6, -5.6, 0.8, 4, 0.1, 5], [2.4, -5.8, 0.75, 4, 0.1, 6], [0.2, -6.4, 0.6, 3, 0, 7], [-4.6, -4.2, 1.15, 5, 0.3, 1], [4.9, -4.6, 1.3, 5, 0.3, 3], [-6.2, -3.4, 1.6, 4, 0.9, 2], [6.6, -3.6, 1.8, 4, 1.0, 4]].slice(0, k)) X.dust(s * 0.8 + 0.02, { at: [x * lerp(0.6, 1, smooth(s * 2)), y, z * lerp(0.7, 1, smooth(s * 2))], n, r: [r * 0.5, r], speed: [0.5, 2.4], spread: 1, up: 0.3, life: 9, grow: 0.3, flat: 0.7, pal: 'cream', seed: sd }); X.shards(s + 0.04, { kind: 'rock', at: [0, 0.1, -2.6], n: 42, size: [0.05, 0.3], speed: [2, 9], up: [3, 8], seed: 7 }); X.rubble({ n: 44, r: [1.05, 1.9], arc: [-1.35, 1.35], size: [0.03, 0.17], seed: 4 }); X.rubble({ n: 30, r: [1.6, 5], arc: [1.6, 4.7], size: [0.05, 0.3], seed: 9 }); };
  // the ground after the first blow (1), after the second (2): the bed stands on a pillar in a funnel; without the ninth roof (3)
  const after = n => { A.floor.pose(n === 1 ? FL.rise : FL.crater); if (n > 2) A.ruin([9]); B.group.position.y = n === 1 ? -0.055 : -0.12; if (n === 1) X.rubble({ n: 44, r: [1.05, 1.9], arc: [-1.35, 1.35], size: [0.03, 0.17], seed: 4 }); };
  // the fist on the tip of his finger
  const struck = (c, dent = 1, o = {}) => { bed(c, o.pose || TS.finger, o.face || {}, o); const tip = tipOf(), d = V(...DOWN).normalize(); P.on(F).dent(dent).at(tip.clone().addScaledVector(d, F.hollow * dent * 0.86 + (o.press || 0)), { dir: DOWN, back: [0, 0.4, 1] }); return tip; };
  await K.place('void'); const SIGN = makeSign({ w: 3.4, h: 1.05, lines: [['DO NOT WAKE HIM', 0.52, 0.54]] }), HORNS = makeHorns({ n: 4, k: 0.42 }), TODO = (c, text) => ({ blank: true, bg: '#2A1F35', overlay: g => { g.fillStyle = '#2A1F35'; g.fillRect(0, 0, W, H); g.fillStyle = '#F6ECD6'; g.font = '90px Marker'; g.textAlign = 'center'; g.fillText(text, W / 2, H / 2); } });
  const LOW = [0.1, 0.42, 2.42, 0.08, 1.02, 0, 50], HIT = 0.28 + word('a001', 'hits');

  K.in('arena');
  // ---- a001 · 1. it comes down on you ----------------------------------------------------------------------------------------------------------------------------------
  shot('fist', 0.5, c => {
    const u = clamp(c.lt / 0.47), e = ez('in', u), eye = V(-0.5, 0.98, 0.5), way = V(0.34, 0.8, -0.86).normalize(), p = eye.clone().addScaledVector(way, lerp(2.5, 0.72, e)).add(V(lerp(-0.42, 0, e), lerp(-0.2, 0, e), 0)), d = eye.clone().sub(p).normalize(); P.light(HAZE); P.sun(0, 2, -2, 6); B.group.visible = false;
    const back = p.clone().addScaledVector(d, -0.62); noon(c, NN, { x: lerp(0.95, 0.7, e), z: lerp(-4.5, -3.2, e), y: -0.4 }, { ...MV.cross, hipRot: [30, 0, 0], chest: [46, 40, 0], head: [12, -66, 12], handRw: back.toArray(), elbowR: [-1, 0.7, 0], shrugR: 10, handL: [0.42, 1.1, -0.3] }, { ...EX.smile, wide: 0.9, slit: 0, open: 0.25 }, { wind: 1 });
    P.on(F).dent(0).at(p, { dir: d.toArray(), back: [0.12, 1, 0.3] }); SIM.wind = [0, 4, -7]; X.streaks({ at: p.toArray(), dir: d.toArray(), n: 60, t: c.lt, speed: 22, r: [0.9, 3], len: [0.8, 3], w: [0.006, 0.03] });
    aim(cam, [eye.x, eye.y, eye.z, eye.x + way.x, eye.y + way.y, eye.z + way.z, 62, -8], [eye.x, eye.y - 0.05, eye.z + 0.05, eye.x + way.x, eye.y + way.y, eye.z + way.z, 76, 3], u, { t: c.t, shake: 0.03 + 0.08 * u, ease: 'lin' }); const q = K.px(p);
    return { focus: 2.4, blur: 4, range: 0.3, nearGain: 0.2, zoomBlur: [clamp(q[0] / W), clamp(q[1] / H), 0.02 + 0.11 * u * u], overlay: g => D.rays(g, q[0], q[1], { seed: D.boil(c.f, 1), n: 70, r0: [0.52, 0.9], len: [0.2, 0.6], w: [3, 14], alpha: 0.85 }) };
  }).say('a001', 0.28).cue(0, 'whoosh');
  // ---- 2. who throws it, over whose bed ----------------------------------------------------------------------------------------------------------------------------------
  shot('lunge', 0.46, c => {
    const u = clamp(c.lt / 0.44), k = ez('in', clamp(u * 1.1)), h = V(-1.9, 6.1, -4.9).lerp(V(-0.15, 2.5, -0.7), k); P.light(HAZE); P.sun(0, 2, -1, 6); bed(c, TS.back, {}, { wind: 0.3 + u }); SIM.wind = [0, -2 * u, 3 * u]; SIM.gust = 3;
    noon(c, NN, { x: -0.25, z: lerp(-3.6, -3.2, u), y: 0 }, { ...mixP(MV.bigWind, MV.bigHit, k), hip: [0, lerp(0.7, 0.62, k), lerp(-0.05, 0.12, k)], hipRot: [lerp(4, 30, k), lerp(-40, 26, k), 0], chest: [lerp(0, 60, k), lerp(-76, 44, k), 0], head: [lerp(6, -40, k), lerp(66, -40, k), 0], handRw: h.toArray(), elbowR: [-1, 0.5, -0.3], palmR: [0.4, -1, 0], fingersRw: [0.2, -0.8, 0.6], handL: [lerp(0.3, 0.34, k), 1.12, lerp(0.42, -0.2, k)], elbowL: [1, -0.4, -0.2], footL: [0.17, 0.071, 0.34], footR: [-0.2, 0.071, -0.42] }, { ...EX.smile, wide: 0.7, slit: 0 }, { wind: 1 });
    aim(cam, [-3.1, 0.5, 3.0, 0.1, 2.9, -1.6, 58, -9], [-2.8, 0.5, 2.7, 0.0, 2.2, -1.2, 58, -4], u, { t: c.t, shake: 0.02 + 0.06 * u, ease: 'out' }); return { focus: 6, blur: 2, range: 0.5, smear: [0, 34 * u * u] };
  }).cue(0.05, 'air');
  // ---- 3. the wind of it on his face -------------------------------------------------------------------------------------------------------------------------------------
  shot('pillow', 0.32, c => {
    const u = clamp(c.lt / 0.3); P.light({ ...HAZE, ...(c.i > 1 ? { lit: '#C9C2E2', shade: '#7E74A6' } : {}) }); P.sun(-0.4, 0.8, 0, 1.6); bed(c, { ...TS.back, head: [10, -34, 0] }, { mouthW: 0.12 + 0.04 * Math.sin(c.lt * 26) }, { wind: 1.6 + u, windDir: [1, -0.5, 0.2] }); SIM.wind = [4, -4, 3]; SIM.gust = 5;
    X.streaks({ at: [-0.4, 1.2, 0.1], dir: [0.5, -1, 0.3], n: 26, t: c.lt, speed: 12, r: [0.3, 1.2], len: [0.2, 0.9], w: [0.002, 0.008] }); aim(cam, [0.04, 1.02, 0.78, -0.62, 0.8, 0, 32, -4], [-0.04, 1.0, 0.7, -0.62, 0.81, 0, 30, 2], u, { t: c.t, shake: 0.05 }); return { focus: 0.95, blur: 6, range: 0.25 };
  });
  // ---- 4. one finger -------------------------------------------------------------------------------------------------------------------------------------------------------
  shot('arm', Math.max(0.2, HIT - 1.28), c => {
    const u = clamp(c.lt / (c.dur - 0.03)), up = ez('back', clamp((c.lt - 0.04) / 0.16)); P.light(HAZE); bed(c, mixP(TS.back, TS.finger, up), {}, { wind: 1.4, windDir: [0.3, -1, 0.4] }); SIM.wind = [0, -3, 2]; SIM.gust = 3; const tip = tipOf(), d = V(...DOWN).normalize(), p = tip.clone().addScaledVector(d, -lerp(2.6, 0.03, u));
    P.on(F).dent(0).at(p, { dir: DOWN, back: [0, 0.4, 1] }); X.streaks({ at: [tip.x, 2.2, -0.5], dir: DOWN, n: 40, t: c.lt, speed: 22, r: [0.5, 2], len: [0.5, 2], w: [0.004, 0.02] }); aim(cam, [0.14, 0.44, 2.7, 0.08, 1.06, 0, 50, 3], LOW, u, { t: c.t, shake: 0.03 + 0.04 * u }); return { focus: 2.5, blur: 3, range: 0.16, smear: [0, 40 * (1 - u)] };
  });
  // ---- 5. the blow, drawn: ink on paper twice, a night with a star, then light --------------------------------------------------------------------------------------------
  shot('ink', 4 / 30, c => {
    K.mode(c.i === 2 ? 2 : c.i === 3 ? 0 : 1); P.light({ key: [-0.3, 0.6, 0.7] }); const tip = struck(c, 0.7); A.people.group.visible = c.i === 3; aim(cam, [0.06, 0.62, 2.1 - 0.1 * c.i, -0.06, 1.12, 0, 44, 6 - 4 * c.i], undefined, 0, { sway: 0 }); const q = K.px(tip);
    return { flash: c.i === 3 ? ['#FFFBEA', 0.55] : undefined, overlay: g => { if (c.i < 2) D.wedges(g, q[0], q[1], { seed: 3 + c.i, r0: [0.42, 0.8], n: 52 }); else if (c.i === 2) { D.rays(g, q[0], q[1], { seed: 5, n: 84, r0: [0.12, 0.5], len: [0.2, 0.7], w: [3, 12] }); D.glint(g, q[0], q[1], 360); } } };
  }, { sim: false }).cue(0, 'impact_huge');
  // ---- 6. the frame of the thumbnail, almost still ----------------------------------------------------------------------------------------------------------------------------
  shot('stop', 1.5, c => {
    const s = c.lt * lerp(1, 0.22, smooth(c.lt * 5)), w = decay(c.lt, 5); SIM.rate = lerp(1, 0.24, smooth(c.lt * 5)); P.light(HAZE); A.people.group.visible = true; A.floor.pose(FL.flat, FL.rise, ez('out3', clamp(c.lt / 0.5))); A.update(c.t, { feel: 'shield' }); B.group.position.set(0, -0.055 * ez('out3', clamp(c.lt / 0.16)), 0);
    SIM.wind = [0, 0.1, 0.5 * w]; SIM.gust = 0.4 + 0.5 * w; const tip = struck(c, lerp(0.7, 1, smooth(c.lt * 4)) + 0.06 * Math.sin(c.lt * 44) * w, { wind: 0.5 + w, windDir: [-0.7, 0.3, 0.2] }); wreck(s * 1.5 + 0.1);
    X.ring(s + 0.02, { at: tip.toArray(), normal: DOWN, r0: 0.2, r1: 2.6, time: 0.5, width: 0.1, seed: 2 }).ring(s - 0.03, { at: tip.toArray(), normal: DOWN, r0: 0.12, r1: 1.7, time: 0.46, width: 0.08, seed: 5 }).ring(s, { at: [0, 0.03, 0], normal: [0, 1, 0], r0: 1.6, r1: 9, time: 0.5, width: 0.1, seed: 8 }); X.motes({ at: [0, 1.1, 0.4], box: [4, 2, 2], n: 60, t: s * 3, size: 0.012 });
    aim(cam, LOW, [-0.06, 0.4, 2.12, -0.02, 1.02, 0, 48, -4], c.u, { t: c.t, shake: 0.12 * w, ease: 'out' }); return { focus: 2.45, blur: 3, range: 0.14, split: 7 * w, flash: ['#FFFBEA', 0.5 * decay(c.lt, 22)] };
  });
  // ---- 7. what one finger does to a fist --------------------------------------------------------------------------------------------------------------------------------------
  shot('dent', 0.72, c => {
    const w = decay(c.lt, 6); P.light(HAZE); SIM.rate = 0.3; const tip = struck(c, 1, { press: 0.012 * smooth(c.u) + 0.008 * Math.sin(c.lt * 50) * w }); A.people.group.visible = true; A.update(c.t, { feel: 'shield' }); wreck(0.5); X.shards(c.lt * 0.4 + 0.1, { kind: 'splinter', at: tip.toArray(), n: 12, size: [0.008, 0.02], speed: [0.2, 0.9], up: [-0.3, 0.3], g: 0.6, floor: null, seed: 4 });
    aim(cam, [tip.x + 0.3, tip.y - 0.34, 0.86, tip.x + 0.02, tip.y + 0.01, 0, 34, 8], [tip.x + 0.14, tip.y - 0.3, 0.68, tip.x + 0.01, tip.y, 0, 32, 2], c.u, { t: c.t, shake: 0.05 * w + 0.01, ease: 'out' }); P.sun(tip.x, tip.y, 0, 0.8); return { focus: 0.8, blur: 8, range: 0.25 };
  }).cue(0, 'skin');
  // ---- 8. the bed goes into the stone -------------------------------------------------------------------------------------------------------------------------------------------
  shot('legs', 0.5, c => {
    const k = ez('out3', clamp(c.lt / 0.2)); P.light(HAZE); struck(c, 1); B.group.position.y = -0.02 - 0.12 * k; A.floor.pose(FL.flat, FL.rise, 0.2 + 0.8 * k); A.update(c.t, { feel: 'shield' }); for (const [x, z] of [[1.1, 0.6], [-1.1, 0.6]]) X.shards(c.lt, { kind: 'rock', at: [x, 0.03, z], n: 22, size: [0.012, 0.05], speed: [0.6, 2.8], up: [1, 3.8], seed: 3 + x }).dust(c.lt, { at: [x, 0, z], n: 10, r: [0.02, 0.07], speed: [0.8, 2.6], life: 0.7, flat: 0.8, pal: 'cream', seed: 6 + x }).ring(c.lt, { at: [x, 0.02, z], r0: 0.08, r1: 0.9, time: 0.35, width: 0.14, seed: 3 + x });
    for (let i = 0; i < 9; i++) { const r = srand(40 + i), a = i / 9 * 6.28 + r() * 0.5, L = (0.3 + 0.7 * r()) * ez('out3', clamp(c.lt / 0.12)), q = [[1.1, 0.006 - 0.1, 0.6]]; for (let j = 1; j < 6; j++) q.push([1.1 + Math.cos(a + (r() - 0.5) * 0.7) * L * j / 5, -0.094, 0.6 + Math.sin(a + (r() - 0.5) * 0.7) * L * j / 5]); X.line(q, { w: 0.02, color: '#3A2436', press: u => 1 - 0.9 * u }); }
    aim(cam, [2.1, 0.16, 1.7, 1.0, 0.3, 0.42, 42, -7], [1.95, 0.15, 1.62, 0.98, 0.22, 0.42, 40, -4], c.u, { t: c.t, shake: 0.16 * decay(c.lt, 8) }); P.sun(1, 0.2, 0.5, 1.4); return { focus: 1.4, blur: 5, range: 0.25 };
  }).cue(0, 'stone');
  // ---- 9. and out through the whole ring ------------------------------------------------------------------------------------------------------------------------------------------
  shot('wave', 0.95, c => {
    const s = c.lt; P.light(); P.sun(0, 0, 0, 16); struck(c, 1); F.root.visible = false; noon(c, N, { x: -0.25, z: -1.3, yaw: 0 }, { ...MV.gut, handR: [0.02, 0.9, 0.6], chest: [40, 60, 0] }, EX.smile, { wind: 1 }); B.group.position.y = -0.055; A.floor.pose(FL.flat, FL.rise, ez('out3', clamp(s / 0.3)), { shake: 0.25 * decay(s, 3), t: s }); A.update(c.t, { feel: 'awe', feel2: 'shield', mix: clamp(s * 3), wind: 1, wave: 0.6 * decay(s, 2) });
    X.ring(s + 0.02, { at: [0, 0.1, 0], r0: 2, r1: 23, time: 0.8, width: 0.1, seed: 3 }).ring(s - 0.08, { at: [0, 0.2, 0], r0: 1.6, r1: 19, time: 0.8, width: 0.07, seed: 6 }); for (let i = 0; i < 30; i++) { const r = srand(90 + i), a = i / 30 * 6.283 + r() * 0.2, q = lerp(3, 19 + 2 * r(), ez('out', clamp(s / 0.9))); X.cloud(Math.sin(a) * q, 0.2, Math.cos(a) * q, lerp(0.35, 1.25, r()) * smooth(s * 6), 'cream', a, 1.2, 6, 0.4, clamp((s - 0.5) / 0.6)); } X.shards(s, { kind: 'rock', at: [0, 0.4, 0], n: 60, size: [0.08, 0.4], speed: [6, 15], up: [4, 11], seed: 8 });
    aim(cam, [2.4, 7, 10, 0, 0.4, 0, 48, 5], [4.6, 12, 17.5, 0, 1.6, -1, 52, 0], c.u, { t: c.t, shake: 0.02 * decay(s, 5), ease: 'out' }); return { split: 5 * decay(s, 6) };
  }).cue(0, 'wave');

  // ---- a002 · 10. you lift one finger ----------------------------------------------------------------------------------------------------------------------------------------------
  { const [a, b] = cuts('a002', 0, 'end-1.35', 'end');
    shot('calm', a, c => {
      const push = 0.006 * Math.sin(c.lt * 60) * (1 - c.u * 0.4); P.light(HAZE); after(1); A.update(c.t, { feel: 'awe' }); struck(c, 1, { press: push, face: { mouthW: 0.115 + 0.02 * Math.sin(c.lt * 5), mouthC: 0.07 }, wind: 0.2 }); wreck(3);
      X.feathers(c.lt + 0.5, { at: [-0.35, 1.7, 0.35], n: 7, size: [0.05, 0.1], speed: [0.1, 0.5], fall: 0.3, seed: 6 }); aim(cam, [0.34, 1.02, 1.5, -0.42, 1.0, 0, 38, 3], [0.2, 1.0, 1.24, -0.45, 1.0, 0, 37, 0], c.u, { t: c.t, shake: 0.006 }); P.sun(-0.4, 0.9, 0, 1.3); return { focus: 1.5, blur: 6, range: 0.3 };
    }).say('a002', 0.05);
    shot('brow', b, c => {
      const k = smooth((c.lt - 0.3) / 0.3), st = 1 - k; P.light(HAZE); A.update(c.t, { feel: 'awe' }); B.group.visible = false; const tr = 0.01 * st * Math.sin(c.lt * 70); noon(c, NN, { x: 0.1, z: -3.1, y: -0.2 }, { ...MV.bigHit, hip: [0, 0.62, 0.1], hipRot: [28, 14, 0], chest: [54, 30, 0], head: [2 - 8 * k, -30, 5 * k], handRw: [-0.2 + tr, 1.75, -0.4], elbowR: [-1, 0.4, 0] }, { smile: lerp(0.9, 0.1, k), grim: 0.3 * k, browDn: 1.4 * st, browUpL: 1.5 * k, browUpR: 0.5 * k, wide: 0.7 * k, slit: 0.3 * st, teeth: 0.8 * st, clench: st, iris: lerp(1, 0.75, k), pupil: 1, gaze: [0, -0.25] }, { wind: 0.4 });
      const h = NN.at('head').add(V(0, 0.24, 0.24)); aim(cam, [0.35, 1.7, 0.75, h.x + 0.05, h.y - 0.12, h.z, 36, -6], [0.25, 1.85, 0.4, h.x + 0.05, h.y - 0.05, h.z, 30, -3], c.u, { t: c.t, shake: 0.012 * st, ease: 'out' }); P.sun(h.x, h.y - 0.4, h.z, 2.6); return { focus: 4.4, blur: 5, range: 0.3 };
    }).cue(0.3, 'boing'); }

  // ---- a003 · 11. in your own bed, in the middle of a stadium ----------------------------------------------------------------------------------------------------------------------
  { const [a, b] = cuts('a003', 0, 'end-1.25', 'end');
    shot('bed', a, c => {
      P.light({ fog: { color: '#D3E2F4', from: 16, len: 60, k: 0.35 } }); after(1); A.update(c.t, { feel: 'calm', sway: 0.2 }); bed(c, TS.back, {}); noon(c, N, { x: -0.1, z: -1.75 }, alive({ ...MV.stand, handR: [-0.1, 1.13, 0.3], palmR: [0.2, 0.3, -1], fingersR: [0.6, 0.6, 0.2], curlR: 1, elbowR: [-0.8, -1, 0], head: [16, -10, 0] }, c.t), { ...EX.stern, browIn: 0.4 }, { wind: 0.3 });
      const w1 = word('a003', 'bed') + 0.05, m = Math.max(w1 + 0.6, word('a003', 'stadium') + 0.15), q = num(c.lt, [[0, [-0.16, 1.02, 0.95, -0.62, 0.82, 0, 28, 5]], [w1, [0.75, 1.75, 3.4, -0.05, 0.75, 0, 40, 1], 'io'], [m, [4.6, 9.4, 21.4, 0, 3.6, -4, 52, 0], 'io'], [c.dur, [5.2, 10.4, 22.6, 0, 3.9, -4, 52, 0], 'out']]);
      aim(cam, q, q, 0, { t: c.t }); P.sun(0, 0.6, 0, lerp(2, 26, smooth((c.lt - w1) / 0.8))); X.motes({ at: [0, 1.6, 1], box: [5, 3, 5], n: 50, t: c.t, size: 0.02 }); return { focus: Math.hypot(q[0] - q[3], q[1] - q[4], q[2] - q[5]), blur: 3, range: 0.5 };
    }).say('a003', 0);
    shot('dial', b, c => {
      P.light(); after(1); A.update(c.t, { feel: 'calm' }); bed(c, TS.back, {}); noon(c, N, { x: -0.1, z: -1.75 - 0.5 * c.lt }, MV.walk(c.lt * 0.8), EX.kind); P.sun(0, 0, 0, 24); aim(cam, [0, 44, 0.6, 0, 0, 0, 54, -8], [0, 39, 0.6, 0, 0, 0, 54, 4], c.u, { t: c.t, ease: 'lin' }); return {};
    }); }

  // ---- a004 · 12. his second punch takes out the ring --------------------------------------------------------------------------------------------------------------------------------
  { const [a, b, d] = cuts('a004', 0, 'takes+0.1', "You'd", 'end');
    shot('wind', a, c => {
      const u = c.u, k = ez('io', clamp(c.lt / (c.dur - 0.16))), go = ez('in', clamp((c.lt - c.dur + 0.16) / 0.16)); P.light(HAZE); after(1); A.update(c.t, { feel: 'awe', feel2: 'duck', mix: u }); bed(c, TS.back, {}, { wind: 0.5 }); const h = V(-1.6, 2.4, -2.2).lerp(V(-2.9, 5.4, -6.1), k).lerp(V(-0.2, 3.4, -1), go);
      noon(c, NN, { x: 0.5, z: -3.4 }, { ...mixP(MV.guard, MV.bigWind, k), hip: [0, lerp(0.8, 0.64, k), -0.06 * k], hipRot: [lerp(10, 2, k) + 20 * go, lerp(-10, -52, k) + 60 * go, 0], chest: [lerp(22, -6, k) + 44 * go, lerp(-20, -96, k) + 90 * go, 0], head: [lerp(6, 8, k), lerp(20, 82, k) - 60 * go, 0], handRw: h.toArray(), elbowR: [-1, 0.2, -0.6], handL: [0.24, 1.2, 0.5], elbowL: [1, -0.4, 0], footL: [0.2, 0.071, 0.36], footR: [-0.24, 0.071, -0.44] }, { ...EX.fury, clench: 0.6, smile: 0.4 }, { wind: 0.8 }); X.streaks({ at: [-1.8, 3.5, -4], dir: [-0.5, 0.6, -0.8], n: 30, t: c.lt, speed: 14, r: [0.5, 2.4], len: [0.4, 1.8], w: [0.006, 0.02], alpha: smooth(k * 3) * (1 - go) });
      aim(cam, [1.42, 0.44, 1.86, -0.25, 2.5, -2, 64, -7], [1.54, 0.42, 1.94, -0.4, 2.8, -2.2, 66, -12], k, { t: c.t, shake: 0.008 + 0.06 * go }); P.sun(0, 2, -1.5, 6); return { focus: 6, blur: 2, range: 0.5, smear: [go * 60, go * 30] };
    }).say('a004', 0).cue(0.1, 'whoosh_up');
    shot('ring', b, c => {
      const s = c.lt - 0.1, k = ez('out3', clamp(s / 0.42)); P.light(); P.sun(0, 0, 0, 14); A.floor.pose(FL.rise, FL.crater, k, { shake: s > 0 ? 0.35 * decay(s, 3) : 0, t: c.lt }); A.update(c.t, { feel: 'duck', feel2: 'shield', mix: k, wind: k, wave: 0.8 * decay(Math.max(0, s), 2) }); B.group.position.y = -0.055 - 0.065 * k + (s > 0 ? 0.1 * decay(s, 6) * Math.abs(Math.sin(s * 26)) : 0); bed(c, s < 0 ? TS.back : mir(TS.side), {}, { at: s < 0 ? {} : { turn: -74, z: 0.18 } });
      noon(c, N, { x: -0.35, z: -1.0, y: s < 0 ? 5 * -s * 8 : 0.35 }, s < 0 ? MV.dive : { ...MV.smash, handR: [0.02, 0.72, 0.4] }, EX.fury, { wind: 1 }); if (s < 0) X.streaks({ at: [-0.3, 5, -0.8], dir: [0, -1, 0], n: 20, t: c.lt, speed: 50, r: [0.1, 0.9], len: [2, 6], w: [0.02, 0.06] });
      if (s >= 0) { X.ring(s, { at: [0, 0.6, 0], r0: 2, r1: 21, time: 0.7, width: 0.12, seed: 4 }).ring(s - 0.1, { at: [0, 0.3, 0], r0: 2, r1: 17, time: 0.7, width: 0.08, seed: 9 }); X.shards(s, { kind: 'rock', at: [0, 0.2, 0], n: 130, size: [0.12, 0.62], speed: [3, 14], up: [5, 15], seed: 12, box: [9, 0, 9] }); for (let i = 0; i < 26; i++) { const r = srand(190 + i), a = i / 26 * 6.283 + r() * 0.2, q = lerp(6, 13 + 7 * r(), ez('out', clamp(s / 0.9))); X.cloud(Math.sin(a) * q, 0.4 + 1.2 * r() * s, Math.cos(a) * q, lerp(0.4, 1.7, r() ** 2) * smooth(s * 7), 'cream', a, 1.2, 6, 0.4, clamp((s - 0.6) / 0.7)); } }
      aim(cam, [1.8, 15, 9.4, 0, 0, -0.2, 50, -10], [2.6, 17.5, 11.5, 0, 0, -0.2, 52, 4], c.u, { t: c.t, shake: 0.05 * decay(Math.max(0, s), 4) * (s > 0), ease: 'out' }); return { split: s > 0 ? 7 * decay(s, 7) : 0, flash: ['#FFFBEA', s > 0 ? 0.6 * decay(s, 16) : 0] };
    }).cue(0.1, 'impact_huge').cue(0.2, 'stone');
    shot('rolled', d, c => {
      const s = c.lt + 0.12, tr = 0.004 * Math.sin(c.lt * 50); P.light(HAZE); after(2); A.update(c.t, { feel: 'shock' }); bed(c, mir(TS.side), { mouthW: 0.1 }, { at: { turn: -74, z: 0.2, y: B.at.y - 0.035 }, breath: 1 }); P.on(F).dent(0).at([-0.52 + tr, 0.6, -0.33], { dir: [0.12, -1, 0.12], back: [0, 0.2, 1] }); wreck(4, 3);
      X.feathers(s, { at: [-0.5, 0.8, -0.2], n: 80, size: [0.05, 0.13], speed: [1.5, 7], fall: 0.36, seed: 3, floor: 0 }); X.dust(s, { at: [-0.5, 0.7, -0.3], n: 7, r: [0.03, 0.11], speed: [0.6, 1.8], life: 1.2, pal: 'cream', seed: 2 }); aim(cam, [0.72, 1.0, 2.05, -0.22, 0.98, 0, 40, -3], [0.5, 0.96, 1.75, -0.28, 0.94, 0, 39, 1], c.u, { t: c.t, shake: 0.05 * decay(c.lt, 6) }); P.sun(-0.2, 0.9, 0, 1.8); return { focus: 2, blur: 5, range: 0.3 };
    }).cue(0, 'pillow'); }

  // ---- a005 · 13. his third takes the roof off section nine ---------------------------------------------------------------------------------------------------------------------------------
  const hem = (k, y = 0.26) => B.hem(k, [lerp(-0.42, -0.58, k), 0.6 + y, 0.02], 0.24);
  { const [a, b, e, d] = cuts('a005', 0, 'takes+0.05', 'section+0.45', 'You', 'end');
    shot('hook', a, c => {
      const s = (c.lt - c.dur * 0.42) / (c.dur * 0.36), x = lerp(3.6, -4.2, clamp(s)), pull = smooth(c.lt / 0.4); SIM.rate = 0.6; P.light(HAZE); after(2); A.update(c.t, { feel: 'shock', feel2: 'duck', mix: smooth(s) }); hem(pull, 0.24); bed(c, mixP(TS.back, TS.hem, pull), {}, { wind: s > 0 && s < 1.6 ? 2 : 0.3, windDir: [-1, 0.2, 0] }); SIM.wind = [s > 0 ? -5 * decay(s, 1) : 0, 0.6, 0]; SIM.gust = 2; wreck(4, 3);
      P.on(F).slim(0.62).dent(0).at([x, 1.84, -0.12], { dir: [-1, -0.02, 0.05], back: [0, 1, 0.25] }); X.feathers(0.5 + c.lt * 0.6, { at: [-0.5, 1.2, 0], n: 26, size: [0.05, 0.12], speed: [1.5, 6], seed: 3 }); X.streaks({ at: [x + 1.6, 1.84, -0.1], dir: [-1, 0, 0], n: 50, t: c.lt, speed: 20, span: 5, r: [0.2, 0.9], len: [0.6, 2.4], w: [0.006, 0.026], alpha: clamp(s * 4) * clamp((1.5 - s) * 3) });
      aim(cam, [0.35, 0.62, 2.55, -0.1, 1.22, 0, 54, 2], [0.05, 0.58, 2.4, -0.2, 1.24, 0, 54, -4], c.u, { t: c.t, shake: 0.006 + 0.09 * (s > 0 && s < 1.3 ? 1 : 0) }); return { focus: 2.3, blur: 3, range: 0.2, smear: [s > 0 && s < 1 ? -46 : 0, 0] };
    }).say('a005', 0).cue(a * 0.42, 'whoosh_big');
    shot('roof', b, c => {
      const s = c.lt, k = 0.62 * ez('in', clamp((s - 0.06) / (c.dur + 0.1))); P.light({ fog: { color: '#D3E2F4', from: 20, len: 70, k: 0.3 } }); after(2); A.roof(9, Math.max(0.002, k)); A.update(c.t, { feel: 'duck', wind: 1, wave: 0.4 }); B.group.visible = false; X.streaks({ at: [-22, 10, 0], dir: [-1, 0.62, 0], n: 70, t: s, speed: 40, span: 26, r: [1, 9], len: [2, 8], w: [0.03, 0.12] });
      X.shards(s, { kind: 'timber', at: [-35, 20, 0], n: 46, size: [0.5, 2.6], speed: [4, 20], up: [4, 16], dir: [-1, 0.3, 0], spread: 1, box: [4, 1, 22], floor: null, seed: 5 }).shards(s, { kind: 'tile', at: [-37, 20.4, 0], n: 70, size: [0.3, 0.9], speed: [4, 22], up: [6, 18], dir: [-1, 0.3, 0], spread: 1, box: [6, 1, 24], floor: null, seed: 8 }); X.dust(s, { at: [-34, 18.6, 0], n: 16, r: [0.6, 2], speed: [3, 14], dir: [-1, 0.6, 0], spread: 0.6, box: [2, 1, 22], life: 1.6, pal: 'cream', seed: 6, floor: null });
      aim(cam, [-9, 3.4, 5.5, -33, 15.5, 0, 50, 6], [-10.5, 3.2, 6, -33, 18.5, -0.5, 52, -3], c.u, { t: c.t, shake: 0.03 * (1 - c.u) }); P.sun(-28, 8, 0, 18); return { focus: 26, blur: 0 };
    }).cue(0, 'roof');
    shot('lid', e, c => {
      const u = c.u, r9 = A.roofs[9]; P.light({ fog: { color: '#D3E2F4', from: 60, len: 160, k: 0.4 } }); after(3); A.update(c.t, { feel: 'awe' }); B.group.visible = true; bed(c, TS.back, {}); r9.visible = true; r9.position.set(lerp(-44, -60, u), lerp(30, 45, u), lerp(6, 25, u)); r9.quaternion.setFromEuler(new THREE.Euler(0.4 + 1.5 * u, 1.2 * u, 0.5 + 1.9 * u));
      X.shards(0.4 + c.lt, { kind: 'timber', at: [-38, 22, 0], n: 40, size: [0.5, 2.4], speed: [4, 20], up: [10, 22], dir: [-1, 0.6, 0.5], spread: 1, box: [4, 1, 20], floor: null, seed: 5 }).shards(0.4 + c.lt, { kind: 'tile', at: [-38, 22, 0], n: 70, size: [0.3, 0.9], speed: [4, 24], up: [10, 24], dir: [-1, 0.6, 0.5], spread: 1, box: [6, 1, 20], floor: null, seed: 8 });
      aim(cam, [-70, 50, 42, -22, 14, 2, 50, 8], [-73, 53, 46, -26, 16, 4, 50, 1], u, { t: c.t, shake: 0.006 }); P.sun(-20, 6, 0, 34); return {};
    }).cue(0, 'air_big');
    shot('blanket', d, c => {
      const k = lerp(0.35, 1, ez('io', clamp((c.lt - word('a005', 'pulling') + word('a005', 'You') + 0.1) / 0.55))), sm = Math.max(0, Math.sin((c.lt - 1.5) * 9)) * smooth((c.lt - 1.5) * 5) * smooth((2.3 - c.lt) * 5); P.light({ fog: { color: '#D3E2F4', from: 9, len: 50, k: 0.5 } }); after(3); A.update(c.t, { feel: 'awe' }); hem(k, 0.23 + 0.06 * k); bed(c, { ...TS.hem, head: [2, -22, 0], handL: [0.12, lerp(1.24, 1.3, k), 0.235], handR: [-0.12, lerp(1.24, 1.3, k), 0.235] }, { mouthW: 0.11 + 0.03 * sm, mouthO: 0.03 * sm, drool: 0.6 }, { wind: 0.25, at: { y: 0.573 } });
      X.shards(0.9 + c.lt * 0.8, { kind: 'tile', at: [-30, 26, -2], n: 40, size: [0.3, 0.7], speed: [1, 8], up: [2, 8], box: [8, 4, 14], floor: null, seed: 8 }); X.feathers(1.2 + c.lt, { at: [-0.4, 1.5, 0], n: 22, size: [0.04, 0.1], speed: [0.5, 3], seed: 9 }); aim(cam, [0.62, 0.98, 0.78, -0.62, 1.14, 0.02, 42, 4], [0.36, 0.98, 0.62, -0.63, 1.1, 0.02, 41, -1], c.u, { t: c.t }); P.sun(-0.4, 0.9, 0, 1.5); return { focus: 1.5, blur: 4, range: 0.35 };
    }).cue(0.2, 'cloth'); }

  // ---- a006 · 14. sixty thousand people hum ----------------------------------------------------------------------------------------------------------------------------------------------------
  const EXT = {}; for (const n of ['c3', 'c6', 'c8', 'c10']) { EXT[n] = await makeExtra(n); EXT[n].group = EXT[n].root; } const RAIL = 22.72, FY = 3.0;
  const extra = (c, n, ang, pose, face, dx = 0) => { const E = P.on(EXT[n]), a = ang * DEG, at = A.dial(ang / 30, RAIL, FY); put(E, { x: at.x + Math.cos(a) * dx, z: at.z + Math.sin(a) * dx, y: FY, yaw: -ang }, alive(fit(E)(pose), c.t, { seed: n.length + dx })); E.F.set({ gaze: [0, 0], ...face }); E.apply(c.t); return E; };
  const heart = (sw, k = 0) => ({ ...MV.stand, chest: [2, 0, 5 * sw], hipRot: [0, 0, 3 * sw], hip: [0.035 * sw, 0.833, 0], head: [6, 0, 7 * sw], handR: [0.07, 1.16, 0.17], elbowR: [-1, -0.7, 0.2], palmR: [0.2, 0, -1], fingersR: [1, 0.25, 0], curlR: 0.15, ...(k ? { handL: [-0.02, 1.08, 0.2], elbowL: [1, -0.7, 0.2], palmL: [-0.2, 0, -1], fingersL: [-1, 0.3, 0], curlL: 0.15 } : {}) }), HUM = { blink: 1, smile: 0.35, browUp: 0.5, browIn: 0.35, open: 0 };
  { const [a, b, d] = cuts('a006', 0, 'people+0.35', 'Everybody', 'end');
    shot('stands', a, c => {
      const a0 = lerp(128, 152, c.u) * DEG, a1 = a0 + 0.62; P.light({ fog: { color: '#D3E2F4', from: 16, len: 60, k: 0.4 } }); after(3); B.group.visible = false; A.update(c.t, { feel: 'hum', sway: 1 }); for (let j = 0; j < 3; j++) { const r = 20.8 + j * 1.1, y = 5.0 + 1.5 * j; X.hum({ pts: [0, 1, 2, 3, 4].map(i => { const q = 128 * DEG + 0.12 + i * 0.34; return [Math.sin(q) * r, y + 0.25 * Math.sin(i * 1.7 + j), -Math.cos(q) * r]; }), t: c.t, seed: j * 2, n: 3, w: 0.035, amp: 0.2, gap: 0.16, len: 2.2, speed: 3 }); }
      aim(cam, [Math.sin(a0) * 19.2, 4.3, -Math.cos(a0) * 19.2, Math.sin(a1) * 25.5, 6.2, -Math.cos(a1) * 25.5, 46, 2], undefined, 0, { t: c.t }); P.sun(Math.sin(a1) * 25, 6, -Math.cos(a1) * 25, 12); return { focus: 9, blur: 2, range: 0.6 };
    }).say('a006', 0);
    shot('singers', b, c => {
      const sw = Math.sin(c.t * 2.5), at = A.dial(6, RAIL, FY); P.light({ key: [-0.35, 0.85, -0.6], fog: { color: '#D3E2F4', from: 6, len: 40, k: 0.4 } }); after(3); B.group.visible = false; A.update(c.t, { feel: 'hum', sway: 1 }); extra(c, 'c8', 180, heart(sw), { ...HUM, browIn: 0.6 }, -0.72); extra(c, 'c3', 180, heart(sw, 1), { ...HUM, browIn: 0.9 }, 0); extra(c, 'c6', 180, heart(sw), HUM, 0.74);
      X.hum({ pts: [[2.6, 4.9, 21.6], [1, 5.0, 21.3], [-0.6, 4.75, 21.0], [-2.6, 5.1, 20.4]], t: c.t, w: 0.012, amp: 0.07, gap: 0.09, len: 0.9 }); aim(cam, [0.5, 4.3, 19.9, 0.05, 4.45, 22.7, 38, -2], [-0.2, 4.3, 20.3, 0.0, 4.47, 22.7, 37, 1], c.u, { t: c.t }); P.sun(at.x, 4.2, at.z, 2.4); return { focus: 2.7, blur: 4, range: 0.3 };
    });
    shot('rule', d, c => {
      const ang = 165, a = ang * DEG, s = SIGN; P.light({ key: [-0.35, 0.85, -0.6], fog: { color: '#D3E2F4', from: 9, len: 40, k: 0.4 } }); after(3); B.group.visible = false; A.update(c.t, { feel: 'hum', sway: 0.8 }); P.on(s); s.position.copy(A.dial(5.5, 21.78, 1.72)); s.rotation.set(0, -a, 0.03);
      const lean = { ...MV.stand, hip: [0, 0.83, -0.06], hipRot: [12, 0, 0], chest: [24, 0, 0], head: [2, 0, 6 + 3 * Math.sin(c.t * 2)], handR: [0.0, 1.335, 0.3], elbowR: [-0.8, -1, 0], palmR: [1, 0, -0.2], fingersR: [0, 1, 0.1], curlR: [0.7, 0, 1, 1, 1], handL: [0.22, 0.86, 0.12], palmL: [-1, 0, 0.2], fingersL: [0, -1, 0.1], curlL: 0.3 }; { const E10 = extra(c, 'c10', ang, lean, { ...(c.lt < 0.35 ? { slit: 0.1 } : {}), wide: 0.6, browUp: 0.9, pout: 0.6, open: 0.1, gaze: [0, -0.2] }, 0.1), q10 = A.dial(ang / 30, RAIL, FY);
        const po = { ...lean, holdR: true }; delete po.handR; const at10 = { x: q10.x + Math.cos(a) * 0.1, z: q10.z + Math.sin(a) * 0.1, y: FY, yaw: -ang }; const r10 = ACT.reach(E10, at10, po, [{ S: 'R', bone: 'f22R', to: t => ACT.face(t, -0.034, 0.012) }], 4); put(E10, at10, fit(E10)(r10)); E10.apply(c.t); }
      const p = q => A.dial(5.5, q, 0); const up = ez('io', clamp((c.lt - word('a006', 'knows') + word('a006', 'Everybody') + 0.15) / 0.45)); aim(cam, [p(18.7).x + 0.4, 1.8, p(18.7).z + 0.2, p(21.9).x, 1.78, p(21.9).z, 41, -5], [p(20.1).x + 0.1, 3.9, p(20.1).z, p(22.7).x, 4.02, p(22.7).z, 32, 1], up, { t: c.t, ease: 'lin' }); P.sun(p(22).x, 3, p(22).z, 2.8); return { focus: 2.5, blur: 6, range: 0.35 };
    }); }

  // ---- a007 · 15. asleep: never lost; awake: never won. The pictures come from part teaser (c00m_teaser.js), which needs the people of chapter V: the film is put together from both ----------------------------------------------------------------------------------------------
  { const [a, b] = cuts('a007', 0, 'Awake', 'end'); K.in('void'); shot('asleep', a, c => TODO(c, 'frames of part teaser')).say('a007', 0); shot('awake', b, c => TODO(c, 'frames of part teaser')); }

  // ---- a008 · 16. fifteen thousand hours, a book of drawn figures, and nothing on the page -----------------------------------------------------------------------------------------------------------
  { const [a, b] = cuts('a008', 0, 'and', 'end'), FLIP = [MV.guard, MV.wind, MV.cross, MV.slip, MV.upperW, MV.upper, MV.leanB, MV.kickW, MV.kickF, MV.land, MV.duck, MV.gut, mir(MV.hook), MV.spin, MV.kickS, MV.guard, mir(MV.wind), mir(MV.cross), MV.leap, MV.dive, MV.land, MV.block, MV.knee, MV.upper, MV.pocket]; K.in('void');
    shot('hours', a, c => {
      const n = Math.floor(c.i / 3), pose = FLIP[n % FLIP.length], yaw = [35, -40, 60, 20, -65, 40][n % 6]; K.mode(1); P.light({ key: [-0.5, 0.7, 0.6] }); K.worlds.void.on(T); put(T, { x: -1.0 + 0.16 * ((n * 7) % 5 - 2), yaw }, pose); T.face(THEO.asleep).apply(c.t); aim(cam, [0, 1.0, 5.6, 0, 0.92, 0, 26, 0], undefined, 0, { sway: 0 }); const h = Math.floor(14600 * ez('out', clamp(c.lt / (c.dur - 0.3))));
      return { overlay: g => { const j = srand(n + 3); g.save(); g.translate((j() - 0.5) * 8, (j() - 0.5) * 8); D.pen(g, [[250, 938], [560, 930], [930, 940]], { w: 7, seed: n + 2 }); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = D.C2.ink; g.font = '330px Anton'; g.fillText(h.toLocaleString('en-US'), 960, 640); g.font = '112px Marker'; g.fillStyle = D.C2.red; g.fillText('hours asleep', 976, 790); g.restore(); } };
    }, { sim: false }).say('a008', 0).cue(0, 'flip');
    shot('blank', b, c => {
      const k = smooth(c.lt / 0.3), bl = c.lt % 1.7 > 1.55 ? 1 : 0; P.light({ key: [-0.4, 0.8, 0.6] }); K.worlds.void.on(T); put(T, { x: 0, y: -0.02, yaw: -8 }, { ...MV.stand, handR: [-0.3, 1.02 + 0.14 * k, 0.16], palmR: [0, 1, 0.3], fingersR: [-0.8, 0.1, 0.5], elbowR: [-0.5, -1, 0], handL: [0.3, 1.02 + 0.14 * k, 0.16], palmL: [0, 1, 0.3], fingersL: [0.8, 0.1, 0.5], elbowL: [0.5, -1, 0], shrugL: 16 * k, shrugR: 16 * k, head: [2, 6, 5 * k] }); T.face({ ...THEO.deadpan, blink: bl, lookX: 0.5 * Math.sin(c.lt * 2.2), browIn: 0.34, browOut: 0.33, mouthW: 0.09, mouthC: -0.02 }).apply(c.t);
      aim(cam, [0, 1.1, 4.6, 0, 1.0, 0, 27, 0], [0, 1.16, 3.9, 0, 1.06, 0, 27, 0], c.u, { t: c.t }); return { bg: '#FBF6E8', vig: [0.1, '#8A7A6A'], glow: null, overlay: g => { g.save(); g.globalAlpha = 0.22; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#8A7F90'; g.font = '330px Anton'; g.globalAlpha = 0.16 * (1 - k); g.fillText('14,600', 960, 640); g.restore(); if (c.lt < 0.34) D.dryBrush(g, lerp(-300, W + 200, c.lt / 0.3), 560, 1900, 760, { color: '#FBF6E8', seed: 5, n: 40, solid: 0.8 }); } };
    }).cue(0, 'swipe'); }

  // ---- a009 · 17. he gets out of bed -----------------------------------------------------------------------------------------------------------------------------------------------------------------------
  K.in('arena');
  { const [a, b, d, e] = cuts('a009', 0, 'bed-0.45', 'Eleven', "it's", 'end'), Y = -0.16, SIT = { ...MV.sit, hip: [0, 0.6, -0.08], chest: [14, 0, 0], head: [26, 0, 8], handL: [0.26, 0.7, 0.0], handR: [-0.26, 0.7, 0.0], palmL: [0, -1, 0], palmR: [0, -1, 0], elbowL: [1, 0, -0.6], elbowR: [-1, 0, -0.6] };
    shot('feet', a, c => {
      const k = ez('in', clamp(c.lt / 0.24)), t = c.lt - 0.24; P.light(HAZE); after(3); A.update(c.t, { feel: 'awe' }); P.on(T); const f = z => [z, 0.071 + 0.3 * (1 - k), 0.26 + 0.06 * (1 - k)]; put(T, { x: 0.05, y: Y, z: 0.52 }, { ...SIT, footL: f(0.11), footR: f(-0.12), footRotL: [lerp(30, 0, k), 8, 0], footRotR: [lerp(34, 0, k), -10, 0] }); T.face({ ...THEO.asleep, ...HURT }).apply(c.t); B.apply();
      X.dust(t, { at: [0.05, Y, 0.84], n: 9, r: [0.012, 0.035], speed: [0.8, 2], life: 0.36, flat: 1, up: 0, seed: 4, floor: Y }); X.ring(t, { at: [0.05, Y + 0.02, 0.84], r0: 0.1, r1: 1.2, time: 0.4, width: 0.1, seed: 3 }); aim(cam, [0.75, Y + 0.2, 1.9, 0.02, Y + 0.24, 0.8, 34, 4], [0.68, Y + 0.17, 1.75, 0.02, Y + 0.22, 0.8, 33, 1], c.u, { t: c.t, shake: 0.03 * decay(Math.max(0, t), 8) * (t > 0) }); P.sun(0, 0.3, 0.7, 1.1); return { focus: 1.3, blur: 5, range: 0.3 };
    }).say('a009', 0).cue(0.24, 'step');
    shot('rise', b, c => {
      const k = ez('io', clamp(c.lt / 0.55)); P.light(HAZE); after(3); A.update(c.t, { feel: 'awe' }); P.on(T); put(T, { x: 0.05, y: Y, z: lerp(0.52, 0.86, k) }, mixP(SIT, MV.sleep, k)); T.face({ ...THEO.asleep, ...HURT }).apply(c.t, { wind: 0.3 }); B.apply(); SIM.wind = [0.8, 0, 0.3]; X.motes({ at: [0, 1, 1], box: [4, 2, 2], n: 50, t: c.t, size: 0.012 });
      aim(cam, [0.62, Y + 0.12, 2.9, -0.04, 0.72, 0.7, 48, 5], [0.5, Y + 0.14, 2.6, -0.04, 0.98, 0.8, 48, -2], c.u, { t: c.t, ease: 'io' }); P.sun(0, 0.7, 0.8, 1.8); return { focus: 2.2, blur: 4, range: 0.3 };
    });
    // ten bodies, each on its own hour; nobody lies on the eleventh, and nobody explains it
    const LIE = [['one', 1, 18, 12, {}], ['twoa', 2, 17.7, 0, {}, -0.42], ['twob', 2, 17.7, 0, {}, 0.42], ['three', 3, 17.6, -26, {}], ['five', 5, 17.6, 34, {}], ['six', 6, 17.8, -18, { side: -1 }], ['seven', 7, 17.6, 16, {}], ['eight', 8, 17.8, 0, { turn: 78 }], ['nine9', 9, 17.7, 24, {}], ['ten', 10, 17.5, -14, { side: -1 }]], CH = {}; for (const [n] of LIE) CH[n] = await K.cast(n); const BALL = fluffBall({ r: 0.95, col: ['#7E7488', '#48405A'], feet: ['#E9BE9C', '#A87868'] });
    const FOLDED = { ...MV.lieB, handL: [-0.1, 1.2, 0.16], handR: [0.1, 1.12, 0.17], elbowL: [1, -0.4, 0.2], elbowR: [-1, -0.4, 0.2], footL: [0.06, 0.05, 0], footR: [-0.06, 0.05, 0], footRotL: [44, 6, 0], footRotR: [44, -6, 0], head: [4, 0, 0] };
    P.fallen = (c, { skip = [], big = 1 } = {}) => { for (const [n, h, r, dy, o, sx = 0] of LIE) { if (skip.includes(n)) continue; const X1 = CH[n], q = A.dial(h, r, 0), a = h * 30, rt = [Math.cos(a * DEG), Math.sin(a * DEG)]; P.on(X1); X1.root.scale.setScalar(big); X1.root.userData.cheat = 1; lay(X1, { x: q.x + rt[0] * sx, z: q.z + rt[1] * sx, yaw: 180 - a + dy, ...o }, /^two/.test(n) ? FOLDED : o.side === -1 ? MV.lieF : o.turn ? MV.lieS : MV.lieB); X1.F?.set(n === 'eight' || n === 'nine9' ? EX.asleep : EX.ko); X1.apply(c.t); } const b = A.dial(4, 17.6, 0.72 * big); P.on(BALL); BALL.scale.setScalar(big); BALL.position.copy(b); BALL.rotation.set(-0.9, 2.2, 0.3); };
    // the girl is not on her eight: she lies in his bed, her hammer is where she fought. A tray on the eleven
    const E = await ringOf(K), TR = tray({ k: 1.0 }), S11 = E.stage(11, 17.6); E.withGirl(); P.girl = E.girl; P.rest = (c, big = 1) => { P.fallen(c, { big, skip: ['eight'] }); E.hammer(); E.girl(c); P.on(TR); TR.position.set(...S11.p(0.02, 0.016, 0.62)); TR.rotation.set(0, 0.4, 0); TR.scale.setScalar(big * 1.15); };
    shot('eleven', d, c => {
      const k = ez('io', clamp((c.lt - 0.2) / 0.5)); P.light({ key: [0.22, 1, 0.3], fog: { color: '#D3E2F4', from: 60, len: 90, k: 0.3 } }); after(3); A.update(c.t, { feel: 'hum', sway: 0.7 }); P.rest(c, lerp(1, 1.75, smooth((k - 0.3) / 0.7))); theo(c, { x: 0.05, y: Y, z: 0.95, yaw: 180 }, MV.sleep); noon(c, N, { x: 0, z: -17.6 }, MV.stand, EX.kind);
      const lo = [-10.6 + 0.6 * c.lt, 2.5 + 0.6 * c.lt, -5.2, -16.4, 0.4, -7.2, 56, 10]; aim(cam, lo, [0, 57, 5.5, 0, 0, 0.1, 44, 0], k, { t: c.t, ease: 'lin', shake: 0.004 }); P.sun(0, 0, 0, lerp(16, 23, k));
      return { focus: lerp(6, 56, k), blur: 0, smear: [0, 60 * Math.sin(Math.PI * k)], overlay: g => { for (let i = 1; i <= 10; i++) { const s = c.lt - 0.68 - i * 0.042; if (s < 0) continue; const p = K.px(A.dial(i, 17.7, 0.4)), z = 66 * (1 + 0.5 * decay(s, 16)), u = clamp(s / 0.07), u2 = clamp((s - 0.05) / 0.07), j = D.boil(c.f, 3) + i; D.pen(g, [[p[0] - z, p[1] - z], [p[0] + 0.1 * z, p[1] + 0.05 * z], [p[0] + z, p[1] + z]], { w: 17, color: '#D8392F', seed: j, upto: u, lo: 0.5 }); if (u2 > 0) D.pen(g, [[p[0] + z, p[1] - z], [p[0] - 0.05 * z, p[1] + 0.1 * z], [p[0] - z, p[1] + z]], { w: 17, color: '#D8392F', seed: j + 20, upto: u2, lo: 0.5 }); } } };
    }).cue(0, 'whoosh').cue(0.72, 'ticks10');
    shot('alone', e, c => {
      P.light({ fog: { color: '#DCE6F2', from: 8, len: 40, k: 0.45 } }); after(3); A.update(c.t, { feel: 'hum', sway: 0.7 }); theo(c, { x: 0.05, y: Y, z: 0.95, yaw: 180 }, alive(MV.sleep, c.t), {}, { wind: 0.4, windDir: [1, 0, 0] }); noon(c, N, { x: 0, z: -17.4 }, alive({ ...MV.stand, chest: [-2, 0, 0], handL: [0.12, 0.96, 0.18], handR: [-0.12, 0.96, 0.18], palmL: [-0.6, 0, -1], palmR: [0.6, 0, -1], fingersL: [-1, -0.2, 0], fingersR: [1, -0.2, 0] }, c.t), EX.kind, { wind: 0.7 }); E.girl(c); SIM.wind = [1.6, 0, 0.2];
      X.hum({ pts: [[-9, 2.6, -15], [-4, 3.2, -14], [2, 2.9, -14], [9, 3.4, -15]], t: c.t, w: 0.02, amp: 0.2, gap: 0.24, len: 2.4, speed: 2 }); aim(cam, [0.95, 1.12, 3.6, 0.32, 1.32, -8, 26, -1], [0.72, 1.08, 3.0, 0.24, 1.3, -8, 22, 0], c.u, { t: c.t }); P.sun(0, 0.6, -4, 12); return { focus: 20, blur: 3, range: 0.6 };
    }); }

  // ---- a010 · 18. you make a fist, he nods ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
  { const [a, b, d] = cuts('a010', 0, 'He', 'man', 'end'), Y = -0.16;
    shot('clench', a, c => {
      const f = i => ez('back', clamp((c.lt - 0.18 - i * 0.075) / 0.16)); P.light({ fog: { color: '#D3E2F4', from: 4, len: 30, k: 0.6 } }); after(3); A.update(c.t, { feel: 'hum', sway: 0.7 }); const s = c.lt - 0.18 - 0.45, tr = s > 0 ? 0.0016 * Math.sin(c.lt * 90) : 0; theo(c, { x: 0, y: Y, z: 1, yaw: 20 }, { ...MV.sleep, handR: [-0.25 + tr, 0.86, 0.2], palmR: [1, 0, 0.1], fingersR: [0, -1, 0.35], elbowR: [-0.7, 0, -1], curlR: [0.2 + 0.7 * f(4), 0.12 + 0.88 * f(3), 0.12 + 0.88 * f(2), 0.12 + 0.88 * f(1), 0.12 + 0.88 * f(0)] }, {}, { wind: 0.3 });
      const h = T.at('handR'); X.ring(s, { at: h.toArray(), normal: [0, 0.2, 1], r0: 0.05, r1: 0.7, time: 0.4, width: 0.12, seed: 4 }); aim(cam, [h.x + 0.1, h.y + 0.02, h.z + 0.85, h.x + 0.01, h.y - 0.02, h.z, 28, 5], [h.x + 0.05, h.y + 0.02, h.z + 0.72, h.x + 0.01, h.y - 0.02, h.z, 27, 0], c.u, { t: c.t, shake: s > 0 ? 0.03 * decay(s, 5) : 0 }); P.sun(h.x, h.y, h.z, 0.6); return { focus: 0.78, blur: 7, range: 0.3 };
    }).say('a010', 0).cue(0.62, 'clench');
    shot('nod', b, c => {
      const k = num(c.lt, [[0, 0], [0.24, 0], [0.42, 1, 'io'], [0.66, 0.1, 'io'], [2, 0]]), g = smooth(c.lt / 0.16); P.light({ fog: { color: '#DCE6F2', from: 6, len: 30, k: 0.4 } }); after(3); A.update(c.t, { feel: 'hum', sway: 0.7 }); B.group.visible = false; noon(c, N, { x: 0, z: -17.4 }, alive({ ...MV.stand, chest: [-2, 0, 0], head: [-2 + 13 * k, -26 * g, -3 * g] }, c.t), { ...EX.kind, gaze: [-0.75 * g, -0.1], blink: k > 0.75 ? 0.7 : 0, smile: 0.7 }, { wind: 0.5 });
      const h = N.at('head').add(V(0, 0.08, 0.08)); aim(cam, [0.42, h.y - 0.14, -15.3, h.x + 0.02, h.y - 0.03, h.z, 25, -2], [0.36, h.y - 0.12, -15.55, h.x + 0.02, h.y - 0.02, h.z, 24, 0], c.u, { t: c.t }); P.sun(h.x, h.y - 0.1, h.z, 1.3); return { focus: 2, blur: 4, range: 0.3 };
    });
    // the man at the sound desk: we see his back, white gloves, a cup of coffee; one finger above one red button
    const DESK = makeSoundDesk(), XI = await K.cast('eleven'), q0 = A.dial(8, 19.5, 0), ry = Math.atan2(q0.x, q0.z), loc = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), ry).add(q0), dir = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), ry);
    P.desk = (c, { press = 0, hover = 1, lean = 0 } = {}) => {
      P.on(DESK.group); DESK.group.position.copy(q0); DESK.group.rotation.y = ry; DESK.vu(c.t, 0.66).reels(c.t).press(press); const b = DESK.button(), n = DESK.normal(), f = dir(0.1, -0.86, -0.5).normalize(), tip = b.clone().addScaledVector(n, lerp(-0.012, 0.1, hover)), w = tip.clone().addScaledVector(f, -0.205); P.on(XI);
      const pose = W1 => put(XI, { x: loc(0.36, 0, 0.52).x, z: loc(0.36, 0, 0.52).z, yaw: ry / DEG + 180 }, { ...fit(XI)(MV.stand), chest: [6 + 6 * lean, 6, 0], head: [10, 8, 0], handRw: W1.toArray(), fingersRw: f.toArray(), palmRw: dir(0, -0.5, 0.86).toArray(), elbowR: [-1, -0.2, -0.4], curlR: [0.8, 0.02, 0.95, 1, 1], shrugR: 4 }); for (let j = 0; j < 3; j++) { pose(w); w.add(tip).sub(XI.at('f23R').addScaledVector(f, 0.024)); } pose(w); XI.F.set({ ...EX.calm }); XI.apply(c.t); };
    shot('desk', d * 0.58, c => {
      P.light({ key: [0.3, 0.9, -0.25], fog: { color: '#DCE6F2', from: 8, len: 44, k: 0.45 } }); after(3); A.update(c.t, { feel: 'hum', sway: 0.7 }); theo(c, { x: 0, y: Y, z: 1, yaw: 180 }, MV.sleep); P.girl(c); noon(c, N, { x: 0, z: -17.4 }, alive({ ...MV.stand, head: [6, -26, 0] }, c.t), EX.kind); P.desk(c, { hover: 1.25 - 0.4 * ez('io', c.u), lean: c.u });
      const e = loc(1.05, 1.95, 1.75), e2 = loc(0.95, 1.8, 1.35), l = loc(0.02, 1.02, -1.1), l2 = loc(0.12, 0.98, -0.9); aim(cam, [e.x, e.y, e.z, l.x, l.y, l.z, 52, -2], [e2.x, e2.y, e2.z, l2.x, l2.y, l2.z, 50, 1], c.u, { t: c.t }); P.sun(loc(0, 1, 0).x, 1, loc(0, 1, 0).z, 1.7); return { focus: 1.7, blur: 2.5, range: 0.5 };
    });
    shot('button', d * 0.42, c => {
      const k = ez('in', clamp((c.lt - c.dur + 0.2) / 0.17)); P.light({ key: [0.35, 0.9, 0.2], fog: { color: '#DCE6F2', from: 3, len: 14, k: 0.7 } }); after(3); B.group.visible = false; P.desk(c, { hover: lerp(0.95, 0, k), press: smooth((k - 0.86) / 0.14) }); const b = DESK.button(), n = DESK.normal(), r = dir(1, 0, 0), e = b.clone().addScaledVector(n, 0.36).addScaledVector(r, 0.1).add(dir(0, -0.06, 0.34)), e2 = b.clone().addScaledVector(n, 0.3).addScaledVector(r, 0.07).add(dir(0, -0.05, 0.28)), l = b.clone().add(V(0, 0.02, 0)); aim(cam, [e.x, e.y, e.z, l.x, l.y, l.z, 38, 8], [e2.x, e2.y, e2.z, l.x, l.y - 0.02, l.z, 38, 3], c.u, { t: c.t }); P.sun(b.x, b.y, b.z, 0.6); return { focus: 0.45, blur: 6, range: 0.25 };
    }); }

  // ---- a011 · 19. the buzzer ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  // in the air, all of him behind the fist, the fist on its way to that face
  const FLYW = { ...MV.wind, hip: [0, 0.8, 0], hipRot: [18, -30, 0], chest: [22, -60, 0], footL: [0.1, 0.42, 0.22], footR: [-0.14, 0.3, -0.42], footRotL: [30, 8, 0], footRotR: [70, -10, 0], kneeL: [0.1, 0, 1], kneeR: [-0.2, 0, 1] }, FLYP = { ...MV.cross, hip: [0, 0.8, 0.05], hipRot: [26, 34, 0], chest: [26, 74, 0], head: [-20, -64, 0], footL: [0.1, 0.5, 0.05], footR: [-0.12, 0.34, -0.62], footRotL: [40, 8, 0], footRotR: [84, -6, 0], kneeL: [0.1, 0, 1], kneeR: [-0.1, 0, 1], handL: [0.3, 1.0, -0.2] };
  const meet = (c, k, o = {}) => { const face = V(0.05, 1.98, -16.55), hand = V(-0.02, 1.86, -14.55).lerp(face, k); theo(c, { x: 0.02, y: lerp(0.42, 0.62, k), z: lerp(-14.2, -15.3, k), yaw: 180 }, { ...mixP(FLYW, FLYP, k), ...(k > 0.4 ? { handRw: hand.toArray() } : {}) }, o.face || {}, { wind: 0.7, windDir: [0, 0, 1] }); noon(c, N, { x: 0.05, z: -16.72 }, alive({ ...MV.stand, chest: [-3, 0, 0], head: [22, 0, 0], handL: [0.12, 0.96, 0.18], handR: [-0.12, 0.96, 0.18], palmL: [-0.6, 0, -1], palmR: [0.6, 0, -1], fingersL: [-1, -0.2, 0], fingersR: [1, -0.2, 0] }, c.t, { k: 0.4 }), o.noon || EX.kind, { wind: 0.4 }); };
  { const [b, d] = cuts('a011', 0, 'stops+0.12', 'end');
    shot('buzz', 0.7, c => {
      const j = Math.sin(c.lt * 170), q = A.dial(10.6, 21.5, 7.6), y = -(10.6 * 30); P.light(); after(3); A.update(c.t, { feel: 'shock' }); B.group.visible = false; const h = P.on(HORNS); h.position.copy(q); h.rotation.set(0.12, y * DEG, 0, 'YXZ'); h.userData.buzz(c.t); const n = V(0, 0, 1).applyQuaternion(h.quaternion), p = q.clone().addScaledVector(n, 0.4); for (let i = 0; i < 4; i++) X.ring((c.lt * 1.3 + i * 0.13) % 0.5, { at: p.toArray(), normal: n.toArray(), r0: 0.4, r1: 3.4, time: 0.5, width: 0.16, tear: 0.1, seed: i + D.boil(c.f, 2), color: '#FFE9C0', color2: '#F28A1E' });
      const e = q.clone().addScaledVector(n, 3.1); aim(cam, [e.x + 0.5, q.y - 1.0, e.z, q.x, q.y - 0.02, q.z, 40, -7 + 2 * j], [e.x + 0.4, q.y - 0.9, e.z, q.x, q.y, q.z, 37, -4 + 2 * j], c.u, { t: c.t, shake: 0.1 }); P.sun(q.x, q.y, q.z, 2.2); return { focus: 3, blur: 3, range: 0.4, split: 7, overlay: g => D.brushText(g, 'BZZZT', W * 0.5 + 9 * j, H * 0.88, 250, { fill: '#F6C24A', line: '#1B1020', rot: -0.05 + 0.02 * j, seed: D.boil(c.f, 2), lw: 0.14 }) };
    }).cue(0, 'buzzer');
    shot('hush', b, c => {
      const at = A.dial(6, RAIL, FY), k = smooth(c.lt / 0.1); P.light({ key: [-0.35, 0.85, -0.6], fog: { color: '#D3E2F4', from: 6, len: 40, k: 0.4 } }); after(3); B.group.visible = false; A.update(c.t, { feel: 'hum', feel2: 'shock', mix: 1 }); const S = { browUp: 1.5 * k, wide: 1.3 * k, iris: lerp(1, 0.6, k), open: 0.0, grim: 0.5, blink: 1 - k }; extra(c, 'c8', 180, heart(0.4), S, -0.72); extra(c, 'c3', 180, heart(0.4, 1), { ...S, browIn: 0.9 }, 0); extra(c, 'c6', 180, heart(0.4), S, 0.74);
      aim(cam, [-0.35, 4.32, 20.75, 0.0, 4.5, 22.7, 34, 0], [-0.3, 4.32, 20.95, 0.0, 4.5, 22.7, 33, 0], c.u, { t: c.t }); P.sun(at.x, 4.2, at.z, 2.4); return { focus: 1.9, blur: 4, range: 0.3 };
    }, { sim: false }).say('a011', 0.05);
    shot('frozen', d, c => {
      P.light({ fog: { color: '#DCE6F2', from: 5, len: 34, k: 0.45 } }); SIM.rate = 0.05; after(3); A.update(3, { feel: 'shock' }); B.group.visible = false; meet(c, 0.6 + 0.02 * c.u, { face: { flut: 1.2 * Math.max(0, Math.sin(c.lt * 34)) } }); X.motes({ at: [0, 1.3, -15.4], box: [4, 3, 3], n: 90, t: 1 + c.lt * 0.05, size: 0.014 }); X.shards(0.34 + c.lt * 0.01, { kind: 'rock', at: [0, 0, -14.4], n: 26, size: [0.015, 0.07], speed: [0.5, 3], up: [1.5, 5], floor: null, seed: 5 });
      const q = ring([0, 1.35, -15.5], 3.5, lerp(66, 104, ez('io', c.u)), 1.2, 38, -3); aim(cam, q, q, 0, { t: c.t }); P.sun(0, 1, -15.6, 2.2); return { focus: 3.4, blur: 3, range: 0.35 };
    }); }
  // ---- a012 · 20. halfway through the punch, you wake up ----------------------------------------------------------------------------------------------------------------------------------------------------------------
  { const [a, b] = cuts('a012', 0, 'wake-0.25', 'end');
    shot('half', a, c => {
      const k = lerp(0.62, 0.8, c.u); P.light({ fog: { color: '#DCE6F2', from: 5, len: 34, k: 0.45 } }); SIM.rate = 0.12; after(3); A.update(3, { feel: 'shock' }); B.group.visible = false; meet(c, k, { face: { flut: 1.4 * Math.max(0, Math.sin(c.lt * 40)), mouthC: 0.02 }, noon: { ...EX.kind, smile: 0.9 } }); X.motes({ at: [0, 1.3, -15.4], box: [4, 3, 3], n: 90, t: 1 + c.lt * 0.08, size: 0.014 });
      const h = T.at('handR'); X.streaks({ at: [h.x, h.y, h.z + 0.6], dir: [0, 0.1, -1], n: 16, t: c.lt * 0.12, speed: 16, span: 2.4, r: [0.12, 0.4], len: [0.3, 1.1], w: [0.003, 0.01] }); aim(cam, [1.5, 1.05, -13.3, 0.02, 1.52, -16.1, 40, 7], [1.15, 1.1, -13.9, 0.05, 1.58, -16.3, 34, 2], c.u, { t: c.t, ease: 'lin' }); P.sun(0, 1, -15.6, 2.2); return { focus: 2.9, blur: 4, range: 0.35 };
    }).say('a012', 0);
    shot('wake', b, c => {
      const o = c.lt - 0.34, k = ez('back2', clamp(o / 0.12)), fl = o < 0 ? Math.max(0, Math.sin(c.lt * 44)) : 0; P.light({ fog: { color: '#DCE6F2', from: 4, len: 24, k: 0.6 } }); after(3); A.update(3, { feel: 'shock' }); B.group.visible = false; SIM.rate = 0.05; meet(c, 0.82, { face: o < 0 ? { flut: 2 * fl } : { shut: 0, sleep: 0, drool: 0, eye: 1.12 * k, eyeS: lerp(1.2, 0.86, smooth((o - 0.25) / 0.2)), lid: 0, big: 0.5, shine: 1, bags: 0.5, browIn: lerp(0.3, 0.44, k), browOut: lerp(0.33, 0.4, k), browY: 0.03 * k, mouthW: 0.07, mouthO: 0.035 * k, sweat: smooth((o - 0.4) / 0.3), gloom: 0.7 * smooth((o - 0.5) / 0.3) } }); N.root.visible = false;
      const h = V(0, 0, 0).applyMatrix4(T.skull.matrixWorld), n = V(0, 0, 1).transformDirection(T.skull.matrixWorld), z = lerp(1.35, 1.0, ez('out3', clamp(o / 0.25))) - 0.12 * clamp((o - 0.3) / 1.4); aim(cam, [h.x + n.x * z + 0.05, h.y + n.y * z - 0.02, h.z + n.z * z, h.x + n.x * 0.1, h.y + 0.01, h.z + n.z * 0.1, 26, lerp(5, 0, k)], undefined, 0, { t: c.t, shake: o > 0 ? 0.06 * decay(o, 6) + 0.006 : 0.004 }); P.sun(h.x, h.y, h.z, 0.6);
      return { focus: z - 0.12, blur: 5, range: 0.3, split: o > 0 ? 9 * decay(o, 5) : 0, zoomBlur: o > 0 ? [0.5, 0.5, 0.09 * decay(o, 9)] : undefined };
    }).cue(0.34, 'gasp'); }
};
