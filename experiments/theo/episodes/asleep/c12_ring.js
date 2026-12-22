// The last day in the arena, what chapters XII and XIII share: the eleven champions with what they hold, a little stage at any hour of the dial, the drawn frames
// of a blow, Theo after eleven days without sleep, the friends of the night shift with their bandages, the man's desk with the red button.
import { actors, V, D, THREE, put, mixP, decay, ez, alive, MV, EX, THEO, SIM, W, H, clamp, lerp, DEG, fit, smooth } from './kit.js';
import { makeSoundDesk } from '../../engine/mk/desk.js';
import { makeHorns } from '../../engine/mk/props.js';
import { makeExtra } from '../../engine/mk/crowd.js';
import { bandage } from '../../engine/mk/cast/town.js';
import { wireJaw } from './ringprops.js';
import { TS } from '../../engine/mk/bed.js';

export const NAMES = ['one', 'twoa', 'twob', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine9', 'ten', 'eleven'];
export const HOUR = { one: 1, twoa: 2, twob: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine9: 9, ten: 10, eleven: 11 };
export const HAZE = { fog: { color: '#D3E2F4', from: 9, len: 34, k: 0.55 } };
// eleven days awake (tired), after the beating (hurt 2)
export const AWAKE = { shut: 0, sleep: 0, drool: 0, eye: 1, eyeS: 1, lid: 0.38, browIn: 0.4, browOut: 0.29, mouthW: 0.1, mouthC: -0.03, bags: 0.8, tired: 1, shine: 1 };
export const BEATEN = { ...AWAKE, hurt: 2, lid: 0.3, browIn: 0.46, browOut: 0.27 };

// how each of them stands when nothing happens (Theo's measures)
const LOOSE = { curlL: 0.4, curlR: 0.4 };
export const STAND = {
  one: { ...MV.stand, hip: [0, 0.82, 0], handL: [0.04, 0.98, 0.2], handR: [-0.04, 1.0, 0.22], elbowL: [1, -0.4, 0], elbowR: [-1, -0.4, 0], palmL: [-0.3, 0, -1], palmR: [0.3, 0, -1], fingersL: [-1, 0, 0.2], fingersR: [1, 0, 0.2] },
  twoa: { ...MV.stand, hipRot: [0, -20, 0], chest: [0, -10, 0], head: [0, 26, 0], handR: [-0.44, 0.96, 0.2], elbowR: [-0.8, -0.6, 0], handL: [0.14, 0.92, -0.18], curlR: 1 }, twob: { ...MV.stand, hipRot: [0, 20, 0], chest: [0, 10, 0], head: [0, -26, 0], handL: [0.44, 0.96, 0.2], elbowL: [0.8, -0.6, 0], handR: [-0.14, 0.92, -0.18], curlL: 1 },
  three: { ...MV.stand, chest: [-4, 0, 0], head: [-6, 0, 4], handL: [0.0, 1.06, 0.24], handR: [-0.02, 1.02, 0.24], elbowL: [1, -0.5, 0.1], elbowR: [-1, -0.5, 0.1], palmL: [0, 1, 0], palmR: [0, 1, 0], fingersL: [-1, 0.1, 0.3], fingersR: [1, 0.1, 0.3], curlL: 0.4, curlR: 0.4 },
  four: { ...MV.stand, hip: [0, 0.66, -0.06], hipRot: [24, 0, 0], chest: [30, -8, 0], head: [-34, 6, 0], handL: [0.36, 0.62, 0.26], handR: [-0.38, 0.56, 0.22], elbowL: [1, 0.2, -0.3], elbowR: [-1, 0.2, -0.3], fingersL: [0.2, -0.8, 0.6], fingersR: [-0.2, -0.8, 0.6], curlL: 0.55, curlR: 0.55, footL: [0.22, 0.071, 0.12], footR: [-0.2, 0.071, -0.14] },
  five: { ...MV.stand, chest: [-4, 0, 0], head: [4, 0, 0], handL: [0.36, 0.9, 0.1], handR: [-0.38, 0.92, 0.12], elbowL: [1, -0.1, -0.4], elbowR: [-1, -0.1, -0.4], curlL: 1, curlR: 1, footL: [0.2, 0.071, 0.03], footR: [-0.2, 0.071, 0] },
  six: { ...MV.stand, hipRot: [0, -14, 4], chest: [-2, 6, -4], head: [0, 10, 0], handL: [0.34, 0.86, 0.06], curlL: 1, handR: [-0.2, 0.94, 0.04], elbowR: [-1, 0.1, -0.5], palmR: [1, 0, 0], fingersR: [0.4, -0.6, 0.6], curlR: 0.8, footL: [0.16, 0.071, 0.06], footR: [-0.14, 0.071, -0.04] },
  seven: { ...MV.stand, chest: [4, 14, 0], head: [10, -12, 0], handR: [0.16, 0.96, 0.24], elbowR: [-0.8, -0.8, 0.2], palmR: [0, -0.3, -1], fingersR: [1, -0.1, 0], curlR: 0.7, handL: [0.24, 0.92, 0.1], elbowL: [0.9, -0.2, -0.6], curlL: 0.8 },
  nine9: { ...MV.stand, hip: [0, 0.81, 0], chest: [22, 0, 5], head: [6, 0, -12], handL: [0.22, 0.76, 0.18], handR: [-0.22, 0.74, 0.16], ...LOOSE },
  ten: { ...MV.stand, chest: [10, 0, 0], head: [20, 0, 0], handL: [0.24, 0.78, 0.1], handR: [-0.24, 0.78, 0.1], ...LOOSE },
  eleven: { ...MV.stand, chest: [-2, 0, 0], handL: [0.04, 0.94, -0.18], palmL: [0, 0, -1], fingersL: [-1, 0, 0], elbowL: [1, -0.2, -0.6], handR: [-0.28, 1.12, 0.22], palmR: [0, 1, 0], fingersR: [-0.2, 0, 1], elbowR: [-0.6, -1, 0], curlR: 0.1 },
};
// so many looks as faces
export const LOOKS = { one: { ...EX.calm, slit: 0.3 }, twoa: EX.smug, twob: EX.smug, three: { ...EX.bored, browUp: 0.6 }, four: { ...EX.rage, open: 0.2 }, five: EX.stern, six: { ...EX.smug, smile: 0.5 }, seven: EX.calm, eight: { ...EX.calm, browIn: 0.5 }, nine9: { ...EX.bored, browIn: 0.8 }, ten: EX.sad, eleven: { ...EX.calm, browUpL: 0.8, slit: 0.2 } };

export async function ringOf(K) {
  const P = await K.place('arena'), { T, A, B, X } = P, G = actors(K, P), N = await K.cast('noon'), CH = {}, E = { P, T, A, B, X, G, N, CH, cam: K.cam }; for (const n of NAMES) CH[n] = await K.cast(n);
  // a stage of its own at hour h, r metres from the middle: x to the right when one looks from the middle outwards (clockwise), y up, z to the middle; yaw 0 looks to the middle, 90 to the right
  E.stage = (h, r = 9) => { const a = h * 30 * DEG, q = A.dial(h, r, 0), cx = Math.cos(a), sx = Math.sin(a), p = (x = 0, y = 0, z = 0) => [q.x + x * cx - z * sx, y, q.z + x * sx + z * cx], v = (x, y, z) => [x * cx - z * sx, y, x * sx + z * cx]; return { p, v, yaw: w => w - h * 30, at: (x, y, z, yaw = 0, o = {}) => { const g = p(x, y, z); return { x: g[0], y: g[1], z: g[2], yaw: yaw - h * 30, ...o }; }, cam: (a1, fov, roll = 0) => [...p(...a1.slice(0, 3)), ...p(...a1.slice(3, 6)), fov, roll], key: (x, y, z) => v(x, y, z) }; };
  const PIL = [B.p1, B.p2].map(p => [p, p.position.clone(), p.rotation.clone()]);
  // before every shot: the day, everything put away
  const _iq = new THREE.Quaternion(); E.dent = (dir, depth = 0, size = 0.95, flat = 0.12) => { T.headG.getWorldQuaternion(_iq).invert(); T.dent(V(...dir).applyQuaternion(_iq).toArray(), depth, size, flat); };      // after the pose: a blow on the ball, given in the world
  E.day = ({ bed = true, haze = HAZE, ...o } = {}) => { P.light({ ...haze, ...o }); T.dent(); A.sky.visible = A.people.group.visible = true; B.group.visible = bed; for (const [p, q, r] of PIL) { p.position.copy(q); p.rotation.copy(r); p.visible = true; } CH.six.swing(null); CH.eight.wield(null); CH.eleven.serve(false); CH.seven.draw(0); };
  E.arm = (n, at, h) => { const C = CH[n]; if (n === 'eight') C.wield({ near: 'R', end: 0.09, face: [0, 0, 1] }); if (n === 'eleven') C.serve(true); if (n === 'six') { const a = (at.yaw || 0) * DEG, z = C.root.scale.y || 1; C.swing([at.x + (0.62 * Math.cos(a) + 0.1 * Math.sin(a)) * z, (at.y || 0) + 0.23 * z, at.z + (-0.62 * Math.sin(a) + 0.1 * Math.cos(a)) * z], { sag: 0.05 }); } void h; };
  // a champion where the shot wants him; o.arm: his weapon at rest, o.big: a cheat for pictures from high above, o.from: a light of his own
  E.champ = (c, n, at, pose, face = EX.stern, { arm = false, big = 1, from = null, lit, shade, ...o } = {}) => { const C = CH[n]; P.on(C); if (big !== 1) { C.root.scale.setScalar(big); C.root.userData.cheat = 1; } if (arm) E.arm(n, at); if (from) C.lightFrom(from, { lit, shade }); put(C, at, typeof pose === 'function' ? pose(C) : pose || (C.stand && arm ? C.stand : fit(C)(STAND[n] || MV.crossed))); C.F?.set({ gaze: [0, 0], ...face }); C.apply(c.t, o); if (from) C.lightFrom(null); return C; };
  // all of them on their numerals (r may be a function of the name)
  E.all = (c, { r = 17.6, skip = [], face = n => LOOKS[n], pose = null, big = 1, arm = true, dx = 0.34, turn = () => 0, ...o } = {}) => { for (const n of NAMES) { if (skip.includes(n)) continue; const h = HOUR[n], S = E.stage(h, typeof r === 'function' ? r(n) : r), x = n === 'twoa' ? -dx * big : n === 'twob' ? dx * big : 0; E.champ(c, n, S.at(x, 0, 0, turn(n)), pose ? pose(n) : null, typeof face === 'function' ? face(n) : face, { arm, big, ...o }); } };
  // eleven round a place: a circle of radius r with a gap towards -z, where Noon is
  E.circle = (c, cx, cz, { r = 3.4, from = 34, to = 326, skip = [], face = n => LOOKS[n], pose = null, arm = true, turn = null, ...o } = {}) => { NAMES.forEach((n, i) => { if (skip.includes(n)) return; const a = lerp(from, to, i / (NAMES.length - 1)) * DEG, at = { x: cx + Math.sin(a) * r, y: 0, z: cz - Math.cos(a) * r, yaw: -a / DEG }; E.champ(c, n, at, pose ? pose(n, at) : null, face(n, at), { arm, ...o }); void turn; }); };
  E.theo = (c, at, pose, face = {}, o = {}) => G.show(c, T, at, pose, { ...AWAKE, ...face }, { tone: -0.3, ...o });
  // the drawn frames of a blow: E.mode(s) at the top of the shot, E.post(s, place, options, seed) as its answer (after aim)
  E.mode = (s, on = true) => { const f = on && s >= 0 && s < 1.9 / 30 ? (s < 0.9 / 30 ? 1 : 2) : 0; K.mode(f); if (f) A.people.group.visible = false; return f; };
  E.post = (s, p, o = {}, seed = 4, { ink = true, k = 1 } = {}) => { const hit = s >= 0, q = K.px(V(...(p.toArray ? p.toArray() : p))), t0 = ink ? 1.9 / 30 : 0; return { blur: 0, ...o, ...(hit && ink && s < 0.06 ? { bg: '#FBF6E8' } : {}), flash: hit && s > t0 ? ['#FFFBEA', 0.7 * k * decay(s - t0, 16)] : o.flash, split: hit ? 6 * k * decay(s, 8) : o.split || 0, overlay: g => { if (hit && ink && s < 0.9 / 30) D.wedges(g, q[0], q[1], { seed, r0: [0.34, 0.7], n: 50 }); else if (hit && ink && s < 1.9 / 30) { D.rays(g, q[0], q[1], { seed: seed + 1, n: 80, r0: [0.12, 0.5], len: [0.2, 0.7], w: [3, 12] }); D.glint(g, q[0], q[1], 340); } o.overlay?.(g); } }; };
  // the ground of the hook: after(1) the ring has risen, (2) the bed stands on a pillar in a funnel, (3) without the ninth roof. E.FIST: the giant fist (F), pressed on a fingertip
  const FL = P.FLOORS; E.after = n => { A.floor.pose(n === 1 ? FL.rise : FL.crater); if (n > 2) A.ruin([9]); B.group.position.y = n === 1 ? -0.055 : -0.12; if (n === 1) X.rubble({ n: 44, r: [1.05, 1.9], arc: [-1.35, 1.35], size: [0.03, 0.17], seed: 4 }); }; E.FL = FL; E.Y = -0.16; E.DOWN = [-0.1, -1, 0.5];
  E.big = (F, k) => { F.root.matrix.scale(V(k, k, k)); F.root.matrixWorldNeedsUpdate = true; return F; }; E.tip = () => T.at('f23R').clone().add(V(0.004, 0.024, 0)); E.struck = (c, F, dent = 1, o = {}) => { P.bed(c, o.pose || TS.finger, { hurt: 2, tired: 0.6, ...o.face }, o); const tip = E.tip(), d = V(...E.DOWN).normalize(); P.on(F).dent(dent).at(tip.clone().addScaledVector(d, F.hollow * dent * 0.86 + (o.press || 0)), { dir: E.DOWN, back: [0, 0.4, 1] }); return tip; };
  E.wreck = (s, k = 7) => { for (const [x, z, r, n, y, sd] of [[-2.6, -5.6, 0.8, 4, 0.1, 5], [2.4, -5.8, 0.75, 4, 0.1, 6], [0.2, -6.4, 0.6, 3, 0, 7], [-4.6, -4.2, 1.15, 5, 0.3, 1], [4.9, -4.6, 1.3, 5, 0.3, 3], [-6.2, -3.4, 1.6, 4, 0.9, 2], [6.6, -3.6, 1.8, 4, 1.0, 4]].slice(0, k)) X.dust(s * 0.8 + 0.02, { at: [x * lerp(0.6, 1, smooth(s * 2)), y, z * lerp(0.7, 1, smooth(s * 2))], n, r: [r * 0.5, r], speed: [0.5, 2.4], spread: 1, up: 0.3, life: 9, grow: 0.3, flat: 0.7, pal: 'cream', seed: sd }); X.shards(s + 0.04, { kind: 'rock', at: [0, 0.1, -2.6], n: 42, size: [0.05, 0.3], speed: [2, 9], up: [3, 8], seed: 7 }); X.rubble({ n: 44, r: [1.05, 1.9], arc: [-1.35, 1.35], size: [0.03, 0.17], seed: 4 }); X.rubble({ n: 30, r: [1.6, 5], arc: [1.6, 4.7], size: [0.05, 0.3], seed: 9 }); };
  // Theo asleep after the beating; Noon with his hands folded; a friend at the rail of section twelve
  E.HURT = { hurt: 2, tired: 0.6, drool: 0 }; E.sleep = (c, at, pose, face = {}, o = {}) => G.show(c, T, at, pose, { ...THEO.asleep, ...E.HURT, ...face }, { tone: -0.3, ...o });
  E.HANDS = { handL: [0.12, 0.96, 0.18], handR: [-0.12, 0.96, 0.18], palmL: [-0.6, 0, -1], palmR: [0.6, 0, -1], fingersL: [-1, -0.2, 0], fingersR: [1, -0.2, 0] };
  E.noon = (c, at, pose, face = EX.kind, k = 1, o = {}) => G.noon(c, N, at, pose, face, { k, wind: 0.4, ...o });
  E.seat = (c, C, ang, pose, face, { r = RAIL, y = FY, yaw = 0, dx = 0, seed = 1, live = 1, ...o } = {}) => { P.on(C); const at = A.dial(ang / 30, r, y), a = ang * DEG; put(C, { x: at.x + Math.cos(a) * dx, y, z: at.z + Math.sin(a) * dx, yaw: -ang + yaw }, alive(fit(C)(pose), c.t, { seed, k: live })); C.F.set({ gaze: [0, 0], ...face }); C.apply(c.t, o); return C; };
  // asleep in the wall at half past six: folded up in the middle of the broken boards, arms and bare feet hanging out
  const IN = { ...MV.sit, hip: [0, 0.5, 0], hipRot: [-22, 0, 0], chest: [40, 4, 0], head: [30, 16, 12], handL: [0.4, 0.4, 0.44], elbowL: [1, 0.1, -0.2], palmL: [-0.4, 0, -1], fingersL: [0.1, -1, 0.2], handR: [-0.42, 0.32, 0.42], elbowR: [-1, 0.1, -0.2], palmR: [0.4, 0, -1], fingersR: [-0.1, -1, 0.2], curlL: 0.35, curlR: 0.35, footL: [0.22, 0.12, 0.5], footR: [-0.16, 0.02, 0.54], footRotL: [24, 16, 0], footRotR: [30, -12, 0], kneeL: [0.3, 1, 0.6], kneeR: [-0.2, 1, 0.6] };
  E.IN = IN; E.HOLE = null; E.inHole = (c, { grow = 1, face = {}, day = {}, pose = {}, wind = 0.1, sleeper = true, shade = 0.35 } = {}) => { const H0 = E.HOLE, S = E.stage(6.5, 21.6); E.day({ bed: false, key: S.key(-0.55, 0.75, 0.55), haze: {}, ...day }); A.update(3, { feel: 'calm' }); P.on(H0.at(6.5).grow(grow)); if (!sleeper) return S; const o = H0.w(0, 0.84, 0.3), b = Math.sin(c.t * 1.9); P.on(T); put(T, { x: o.x, y: o.y, z: o.z, yaw: H0.yaw() }, { ...IN, chest: [40 + 1.4 * b, 4, 0], ...pose }); T.tone(shade); T.face({ ...THEO.asleep, hurt: 2, tired: 1, ...face }).apply(c.t, { wind }); return S; };
  E.shake = (s, k = 0.12) => s > 0 ? k * decay(s, 6) : 0.006;
  // the sun straight overhead, as one sees it when one looks up at it
  E.sun = (g, r = 150, a = 1) => { const q = K.px(V(0, 900, 0.01)); if (!isFinite(q[0])) return; const gr = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r * 4.2); gr.addColorStop(0, `rgba(255,253,238,${a})`); gr.addColorStop(0.2, `rgba(255,250,224,${0.92 * a})`); gr.addColorStop(0.3, `rgba(255,240,190,${0.4 * a})`); gr.addColorStop(1, 'rgba(255,236,180,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
  // people of the first row, close
  const EXT = {}, RAIL = 22.72, FY = 3.0; for (const n of ['c3', 'c6', 'c8', 'c10']) { EXT[n] = await makeExtra(n); EXT[n].group = EXT[n].root; } E.RAIL = RAIL; E.FY = FY;
  E.extra = (c, n, ang, pose, face, dx = 0, o = {}) => { const C = P.on(EXT[n]), a = ang * DEG, at = A.dial(ang / 30, o.r || RAIL, o.y ?? FY); put(C, { x: at.x + Math.cos(a) * dx, z: at.z + Math.sin(a) * dx, y: o.y ?? FY, yaw: -ang + (o.yaw || 0) }, alive(fit(C)(pose), c.t, { seed: n.length + dx })); C.F.set({ gaze: [0, 0], ...face }); C.apply(c.t); return C; };
  // the desk at the eighth hour
  const DESK = makeSoundDesk(), q0 = A.dial(8, 19.5, 0), ry = Math.atan2(q0.x, q0.z); E.DESK = DESK; E.dl = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), ry).add(q0); E.dd = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), ry); E.dyaw = ry / DEG;
  E.desk = (c, { press = 0, vu = 0.1, reels = 0 } = {}) => { P.on(DESK.group); DESK.group.position.copy(q0); DESK.group.rotation.y = ry; DESK.vu(c.t, vu).reels(c.t * reels).press(press); return DESK; };
  // a pointing finger whose tip lies over the button: C who, S which hand, hover 0..1; he stands at E.dl(at)
  E.press = (c, C, S, { hover = 1, at = [0.36, 0, 0.52], lean = 0, face = EX.calm, pose = {}, k = 1 } = {}) => { const b = DESK.button(), n = DESK.normal(), f = E.dd(0.1 * (S === 'R' ? 1 : -1), -0.86, -0.5).normalize(), tip = b.clone().addScaledVector(n, lerp(-0.012, 0.1, hover)), w = tip.clone().addScaledVector(f, -0.205 * k), s0 = E.dl(...at), sg = S === 'R' ? -1 : 1, go = W1 => put(C, { x: s0.x, z: s0.z, yaw: E.dyaw + 180 }, { ...fit(C)({ ...MV.stand, chest: [6 + 6 * lean, 6, 0], head: [10, 8, 0], ...pose }), ['hand' + S + 'w']: W1.toArray(), ['fingers' + S + 'w']: f.toArray(), ['palm' + S + 'w']: E.dd(0, -0.5, 0.86).toArray(), ['elbow' + S]: [sg, -0.2, -0.4], ['curl' + S]: [0.55, 0.02, 0.9, 1, 1], ['shrug' + S]: 4 }); P.on(C); for (let j = 0; j < 3; j++) { go(w); w.add(tip).sub(C.at('f13' + S).addScaledVector(f, 0.022)); } go(w); C.F.set({ gaze: [0, 0], ...face }); C.apply(c.t); };
  // horns on the rim: E.horns(i) one of six
  const HR = []; E.horn = (i, h, { buzz = 0, t = 0, y = 7.6 } = {}) => { const q = HR[i] || (HR[i] = makeHorns({ n: 4, k: 0.42 })); P.on(q); q.position.copy(A.dial(h, 21.5, y)); q.rotation.set(0.12, -h * 30 * DEG, 0, 'YXZ'); if (buzz) q.userData.buzz(t); return q; };
  return E;
}
// the night shift, mended: people of their own, so that the bandages stay out of the earlier chapters
export async function mended(K, list = ['boxer', 'sumo', 'fencer', 'texas', 'brick', 'bro1', 'bro2', 'bro3']) {
  const F = {}, HURT = { sumo: ['head'], fencer: ['neck', 'nose'], texas: ['nose'], brick: ['head'], bro1: ['nose'], bro2: ['head'], bro3: ['neck'], bro4: ['nose', 'neck'], bro5: ['head'], bro6: ['nose'], bro7: ['head', 'nose'] }; for (const n of list) { const Q = F[n] = await K.cast(n, {}, n + '_mended'); if (n === 'boxer') wireJaw(Q); for (const b of HURT[n] || []) bandage(Q, b); } return F;
}
