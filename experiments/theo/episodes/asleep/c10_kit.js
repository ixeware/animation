// The tools of chapter X: Theo's room over the laundromat and the clock round his bed, the eleven who keep him awake, those who stand at his door, the ride of the camera round the bed.
//   const Q = await siegeOf(K)    Q.room('lamp', { state, n }) first in every shot of the attic;  Q.sit(c, n, yaw, ...) Theo on his bed in the n-th night;  Q.ride(c, n) one turn of the camera = one day
import { actors, V, D, THREE, put, aim, num, mixP, decay, ez, alive, MV, EX, fit, THEO, W, H, clamp, lerp, DEG, smooth } from './kit.js';
import { NAMES, STAND, LOOKS, AWAKE } from './c12_ring.js';
import { ironBall, chain } from '../../engine/mk/gear.js';

export { NAMES, STAND, LOOKS, AWAKE };
export const xyz = v => [v.x, v.y, v.z];

export async function siegeOf(K) {
  if (K.siegeKit) return K.siegeKit;
  const VO = await K.place('void'), PS = await K.place('street'), PL = await K.place('laundry'), P = await K.place('attic'), { R, B, X, ST, L } = P, cam = K.cam, T = await K.cast('theo'), N = await K.cast('noon'), CH = {}, C0 = V(0.15, 0, -0.03), TOP = 0.52; for (const n of NAMES) CH[n] = await K.cast(n);
  N.tied = await K.cast('noon', { sleeve: { w: [0.017, 0.09], bag: 0.06, to: 1.32, drop: 0.55 } }, 'noonTied');
  const Q = { VO, PS, PL, P, R, B, X, ST, L, cam, T, N, CH, C0, TOP, A: actors(K, P), AS: actors(K, PS), AL: actors(K, PL), AV: actors(K, VO) };
  const rest = () => { CH.six.swing(null); CH.eight.wield(null); CH.eleven.serve(false); CH.seven.draw(0); CH.seven.over.mesh.visible = CH.six.gear.ball.visible = true; }; Q.rest = rest;
  for (const w of ['attic', 'street', 'laundry']) { const r0 = K.worlds[w].reset; K.worlds[w].reset = c => { r0(c); rest(); T.headG.visible = true; if (w !== 'attic') L.group.position.set(0, 0, 0); else B.group.visible = B.p1.visible = B.p2.visible = true; }; }
  // before every shot of the room: the light, how much of it stands, how many nights have been (their numerals stay dim), how bright the one of this night is
  Q.room = (m = 'lamp', { state = 0, n = 0, on = 1, dim = 0.42, rise = 0.78, time = null, ...o } = {}) => { R.state(state); R.dial.position.y = rise; for (let i = 1; i <= 12; i++) R.num(i, i < n ? dim : i === n ? on : 0); if (time) R.time(time); P.light(m, o); return Q; };

  // ---- the boy who may not sleep ------------------------------------------------------------------------------------------------------------------------------------------------------
  // from tired in the first night to wide open in the eleventh
  Q.eyes = n => { const k = clamp((n - 1) / 10); return { shut: 0, sleep: 0, drool: 0, eye: lerp(1, 1.14, k), eyeS: lerp(1, 1.1, k), lid: lerp(0.4, 0, smooth(k * 1.5)), stare: smooth((k - 0.2) / 0.45), bags: lerp(0.6, 1, k), tired: smooth(k * 1.3), browIn: lerp(0.31, 0.42, k), browOut: lerp(0.32, 0.31, k), mouthW: lerp(0.12, 0.085, k), mouthC: -0.018, shine: 1 }; };
  Q.SIT = { ...MV.stand, hip: [0, 0.155, -0.08], hipRot: [-8, 0, 0], chest: [10, 0, 0], head: [-4, 0, 0], footL: [-0.13, 0.055, 0.17], footR: [0.12, 0.06, 0.26], footRotL: [12, -70, -30], footRotR: [12, 70, 30], kneeL: [1, 0.3, 0.42], kneeR: [-1, 0.3, 0.42], handL: [0.235, 0.31, 0.2], handR: [-0.235, 0.31, 0.2], palmL: [-0.2, -1, 0.1], palmR: [0.2, -1, 0.1], fingersL: [-0.25, -0.15, 1], fingersR: [0.25, -0.15, 1], elbowL: [1, -0.4, -0.5], elbowR: [-1, -0.4, -0.5], curlL: 0.35, curlR: 0.35 };
  Q.sit = (c, n, yaw = -90, pose = {}, face = {}, o = {}) => Q.A.show(c, T, { x: C0.x + (o.x || 0), y: TOP + (o.y || 0), z: C0.z + (o.z || 0), yaw }, alive({ ...Q.SIT, ...pose }, c.t, { k: 0.4 }), { ...Q.eyes(n), ...face }, o);
  Q.face = () => V(0, 0, 0).applyMatrix4(T.skull.matrixWorld);

  // ---- one day, one turn of the camera -----------------------------------------------------------------------------------------------------------------------------------------------------
  // it stops opposite the numeral of the night: the numeral shines behind his head. Q.look(n): how he has to sit to look into it
  Q.at = (w, r, y) => [C0.x + Math.sin(w * DEG) * r, y, C0.z - Math.cos(w * DEG) * r]; Q.look = n => -30 * n;
  Q.when = (c, t, night = 'lamp') => { const q = c.lt / t; return q < 0.3 ? 'day' : q < 0.56 ? 'dawn' : night; }; Q.lit = (c, t) => smooth((c.lt - 0.62 * t) / (0.3 * t));
  Q.ride = (c, n, { t = 0.75, r = 2.05, r1 = r - 0.12, y0 = 1.95, y = 1.3, ty = 1.13, fov = 51, turn = 330, roll = 9, off = 0, side = 0, more = 3, shake = 0 } = {}) => { const u = ez('out', clamp(c.lt / t)), w1 = n * 30 + 180 + off, w = lerp(w1 - turn, w1, u) + more * Math.max(0, c.lt - t), v = (1 - clamp(c.lt / t)), e = Q.at(w, lerp(r, r1, c.u), lerp(y0, y, u)), sd = [Math.cos(w * DEG) * side, Math.sin(w * DEG) * side]; aim(cam, [...e, C0.x + sd[0], ty, C0.z + sd[1], fov, roll * v], undefined, 0, { t: c.t, shake }); return { w, u, smear: [60 * v * v, 0] }; };

  // ---- the eleven ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  // pose in Theo's measures (raw: his own), arm: his weapon at rest, big: a cheat, from: a light of his own
  Q.champ = (c, n, at, pose = null, face = null, { arm = false, big = 1, from = null, lit, shade, raw = false, on = P, ...o } = {}) => { const M = CH[n]; on.on(M); if (big !== 1) { M.root.scale.setScalar(big); M.root.userData.cheat = 1; } if (arm) { if (n === 'eight') M.wield({ near: 'R', end: 0.09, face: [0, 0, 1] }); if (n === 'eleven') M.serve(true); if (n === 'six') { const a = (at.yaw || 0) * DEG; M.swing([at.x + (0.62 * Math.cos(a) + 0.1 * Math.sin(a)) * big, (at.y || 0) + 0.23 * big, (at.z || 0) + (-0.62 * Math.sin(a) + 0.1 * Math.cos(a)) * big], { sag: 0.05 }); } } if (from) M.lightFrom(from, { lit, shade }); put(M, at, raw ? pose : pose ? fit(M)(pose) : M.stand && arm ? M.stand : fit(M)(STAND[n])); M.F?.set({ gaze: [0, 0], ...(face || LOOKS[n]) }); M.apply(c.t, o); if (from) M.lightFrom(null); return M; };
  // arms crossed, serious: how they stand before his door
  Q.GUARD = { ...MV.stand, ...MV.crossed };
  // hits the house from outside: it goes back by k (0..1) of a hand, everything in it follows a little later
  Q.jolt = (t, times, { d = 0.05, f = 34, k = 9 } = {}) => times.reduce((a, q) => { const s = t - q; return s < 0 ? a : { x: a.x + d * decay(s, k) * Math.sin(s * f), hit: Math.max(a.hit, decay(s, 12)), n: a.n + 1, s }; }, { x: 0, hit: 0, n: 0, s: 9 });
  // the ball she brings for a house: twice as big as the one of the hall. Q.ball(at, from): where it hangs, where its chain comes from
  const BL = new THREE.Group(), ib = ironBall({ k: 1, r: 0.42 }), ch = chain({ n: 260, r: 0.052, t: 0.0135, w: 0.004 }); BL.add(ib, ch); Q.iron = ib; Q.ball = (at, from, { sag = 0.04, on = P, spin = 0 } = {}) => { on.on(BL); const p = V(...(at.toArray ? at.toArray() : at)), h = V(...(from.toArray ? from.toArray() : from)), d = h.clone().sub(p).normalize(); ib.position.copy(p); ib.quaternion.setFromUnitVectors(V(0, 1, 0), d); if (spin) ib.rotateY(spin); const e = p.clone().addScaledVector(d, ib.userData.eye), L2 = []; for (let i = 0; i <= 18; i++) { const u = i / 18, q = h.clone().lerp(e, u); q.y -= sag * 4 * u * (1 - u); L2.push(q); } ch.userData.set(L2); return p; };
  return (K.siegeKit = Q);
}
void THREE; void D; void num; void mixP; void EX; void THEO; void W; void H;
