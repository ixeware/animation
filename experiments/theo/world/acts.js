// Poses that fit any build: each takes the figure's dimensions and returns a pose for Figure.pose(). Figure space: the
// person faces +Z, the left hand is at +X, feet near the origin. Blend them with mixPose / poseTrack (engine/rig.js).
//   fig.pose(A.sit(fig.dim, { seat: 0.45, table: 0.74 }));        fig.pose(mixPose(A.pockets(d), A.lean(d, -1), u));
import { standPose, walkPose } from './people.js';
import { mixPose, poseTrack } from '../engine/rig.js';
import { clamp, lerp, TAU, smooth } from '../engine/util.js';

export const dimsOf = d => ({ shY: d.hipH + d.spine + d.shoulder[1], arm: d.upperArm + d.foreArm, sx: d.shoulder[0], headY: d.hipH + d.spine + d.neck[1] + d.headUp, chestY: d.hipH + d.spine });
const sides = side => (side === 'L' ? ['L', 1] : ['R', -1]);
export const stand = (d, o) => standPose(d, o);
export const walk = (d, ph, o) => walkPose(d, ph, o);

// hands in the pockets, weight on one leg
export function pockets(d, { lean = -3, sway = 0 } = {}) {
  const y = d.hipH + 0.012;
  return { ...standPose(d, { lean }), hip: [0.012 + sway, d.hipH - 0.006, 0], handL: [d.hipW + 0.088, y, 0.045], handR: [-d.hipW - 0.088, y, 0.045], elbowL: [1, -0.1, -0.5], elbowR: [-1, -0.1, -0.5], curlL: 0.9, curlR: 0.9 };
}
// both arms up: a cheer, a yell from a table top
export function armsUp(d, { spread = 0.24, k = 1, lean = -6, head = -14 } = {}) {
  const { shY, arm } = dimsOf(d), y = shY + arm * 0.86 * k;
  return { ...standPose(d, { lean }), handL: [spread, y, 0.04], handR: [-spread, y, 0.04], elbowL: [1, 0, -0.2], elbowR: [-1, 0, -0.2], fingersL: [0.15, 1, 0], fingersR: [-0.15, 1, 0], palmL: [0, 0, 1], palmR: [0, 0, 1], curlL: 0.05, curlR: 0.05, spreadL: 1, spreadR: 1, head: [head, 0, 0] };
}
// one arm out, the index finger at dir (figure space)
export function point(d, side = 'R', dir = [0, 0, 1], base = null) {
  const { shY, arm, sx } = dimsOf(d), [n, s] = sides(side), l = Math.hypot(...dir), u = dir.map(v => v / l), r = arm * 0.96;
  return { ...(base || standPose(d, { lean: 4 })), ['hand' + n]: [s * sx + u[0] * r, shY + u[1] * r, u[2] * r], ['elbow' + n]: [s * 0.4, -1, 0], ['fingers' + n]: u, ['palm' + n]: [0, -1, 0], ['curl' + n]: [0.3, 0, 0.95, 0.95, 0.95] };
}
// hands cupped round the mouth
export function cup(d, { lean = 8, base = null } = {}) {
  const y = dimsOf(d).headY - 0.05;
  return { ...(base || standPose(d, { lean })), handL: [0.09, y, 0.17], handR: [-0.09, y, 0.17], elbowL: [1, -0.5, 0.2], elbowR: [-1, -0.5, 0.2], fingersL: [-0.3, 0.6, 0.75], fingersR: [0.3, 0.6, 0.75], palmL: [-1, 0, 0.2], palmR: [1, 0, 0.2], curlL: 0.25, curlR: 0.25, head: [-6, 0, 0] };
}
// a small thing held up to look at or to show. h: 0 at the chest .. 1 above the head; out: how far in front
export function holdUp(d, side = 'R', { h = 0.5, out = 0.26, x = 0.06, base = null, palm = [0, 0, -1] } = {}) {
  const { shY, headY } = dimsOf(d), [n, s] = sides(side);
  return { ...(base || standPose(d)), ['hand' + n]: [s * x, lerp(shY - 0.12, headY + 0.32, h), out], ['elbow' + n]: [s, -0.6, -0.2], ['fingers' + n]: [0, 1, 0.1], ['palm' + n]: palm, ['curl' + n]: [0.55, 0.5, 0.55, 0.6, 0.65] };
}
// sitting on a seat `seat` high with the feet under it; table: hands rest on a table this high (null: on the knees)
export function sit(d, { seat = 0.45, table = 0.74, lean = 8, reach = 0.3, legs = 0 } = {}) {
  const hipY = seat + 0.085, footZ = d.thigh * 0.92 + legs, footY = Math.max(d.ankleH, hipY - 0.02 - d.shin * 0.98), hy = table === null ? hipY + 0.06 : table + 0.03, hz = table === null ? d.thigh * 0.7 : reach;
  return { hip: [0, hipY, 0], hipRot: [0, 0, 0], chest: [lean, 0, 0], head: [-lean * 0.6, 0, 0], handL: [0.15, hy, hz], handR: [-0.15, hy, hz], elbowL: [1, -0.6, -0.3], elbowR: [-1, -0.6, -0.3],
    fingersL: [-0.2, 0, 1], fingersR: [0.2, 0, 1], palmL: [0, -1, 0], palmR: [0, -1, 0], curlL: 0.3, curlR: 0.3, footL: [d.hipW + 0.03, footY, footZ], footR: [-d.hipW - 0.03, footY, footZ], kneeL: [0.1, 1, 0.6], kneeR: [-0.1, 1, 0.6], footRotL: [0, 6, 0], footRotR: [0, -6, 0] };
}
// on a kerb or a low step: knees up, forearms on the knees
export function sitLow(d, { seat = 0.15, lean = 16, open = 0.1 } = {}) {
  const hipY = seat + 0.085, kz = Math.sqrt(Math.max(0.01, d.thigh ** 2 - (d.shin - hipY + d.ankleH) ** 2)), ky = d.shin + d.ankleH - 0.02;
  return { hip: [0, hipY, 0], hipRot: [-8, 0, 0], chest: [lean, 0, 0], head: [-lean * 0.7, 0, 0], handL: [d.hipW + open + 0.02, ky + 0.02, kz + 0.1], handR: [-d.hipW - open - 0.02, ky + 0.02, kz + 0.1], elbowL: [1, -0.4, -0.2], elbowR: [-1, -0.4, -0.2],
    fingersL: [-0.4, -0.5, 0.7], fingersR: [0.4, -0.5, 0.7], palmL: [0, -1, 0], palmR: [0, -1, 0], curlL: 0.35, curlR: 0.35, footL: [d.hipW + open, d.ankleH, kz + 0.06], footR: [-d.hipW - open, d.ankleH, kz + 0.06], kneeL: [0.25, 1, 0.3], kneeR: [-0.25, 1, 0.3], footRotL: [0, 12, 0], footRotR: [0, -12, 0] };
}
// leaning out of the way of a throw: dir -1 to the figure's right .. 1 to its left; duck 0..1 drops under it
export function dodge(d, { dir = 1, duck = 0, base = null } = {}) {
  const P = base || pockets(d), k = Math.abs(dir), dy = -0.3 * duck - 0.03 * k, dx = 0.16 * dir;
  return { ...P, hip: [dx * 0.55, d.hipH + dy, 0], hipRot: [0, 0, -8 * dir], chest: [10 + 38 * duck, 0, -26 * dir * (1 - duck * 0.6)], head: [-8 - 20 * duck, 0, 14 * dir],
    handL: [P.handL[0] + dx * 0.6, P.handL[1] + dy, P.handL[2] + 0.1 * duck], handR: [P.handR[0] + dx * 0.6, P.handR[1] + dy, P.handR[2] + 0.1 * duck],
    footL: [d.hipW + 0.05 + (dir > 0 ? 0.16 * k : 0), d.ankleH, 0.02 + 0.1 * duck], footR: [-d.hipW - 0.05 - (dir < 0 ? 0.16 * k : 0), d.ankleH, -0.02 - 0.12 * duck], kneeL: [0.4, 0, 1], kneeR: [-0.4, 0, 1] };
}
// an overhand throw with the right arm, u 0..1: wind-up, whip, follow-through. The ball leaves the hand at u = THROW_AT
export const THROW_AT = 0.56;
export function throwBall(d, u) {
  const { shY, arm, sx } = dimsOf(d), S = standPose(d, { lean: 4 });
  const wind = { ...S, hip: [0, d.hipH - 0.04, -0.06], hipRot: [0, -34, 0], chest: [-8, -52, 0], head: [0, 40, 0], handR: [-sx - 0.2, shY + 0.16, -0.42], elbowR: [-1, -0.2, -0.6], fingersR: [0, 0.6, -0.8], palmR: [0.3, 0.3, 0.9], curlR: 0.45, handL: [0.16, shY - 0.05, 0.42], elbowL: [1, -0.6, 0], curlL: 0.3,
    footL: [d.hipW + 0.04, d.ankleH + 0.1, 0.3], footRotL: [-10, 8, 0], footR: [-d.hipW - 0.06, d.ankleH, -0.22], footRotR: [0, -50, 0], kneeR: [-0.8, 0, 0.6] };
  const whip = { ...S, hip: [0, d.hipH - 0.07, 0.12], hipRot: [0, 14, 0], chest: [22, 30, 0], head: [-14, -24, 0], handR: [-sx + 0.1, shY + 0.26, 0.5], elbowR: [-1, 0.5, 0], fingersR: [0, 0.3, 1], palmR: [0, -0.6, 0.8], curlR: 0.1, handL: [0.24, shY - 0.3, -0.12], elbowL: [1, -0.4, -0.8], curlL: 0.8,
    footL: [d.hipW + 0.05, d.ankleH, 0.44], footRotL: [0, 6, 0], footR: [-d.hipW - 0.05, d.ankleH + 0.03, -0.3], footRotR: [30, -20, 0] };
  const follow = { ...whip, hip: [0.02, d.hipH - 0.11, 0.2], chest: [40, 46, 0], head: [-26, -34, 0], handR: [0.12, shY - 0.42, 0.42], elbowR: [-1, -0.2, 0.4], fingersR: [0.4, -0.8, 0.5], palmR: [-0.5, -0.5, -0.5], curlR: 0.3, footR: [-d.hipW - 0.02, d.ankleH + 0.16, -0.1], footRotR: [50, -10, 0] };
  return poseTrack([[0, S], [0.38, wind, smooth], [THROW_AT + 0.04, whip], [1, follow, smooth]], clamp(u));
}
// a set shot, u 0..1: dip, rise, release at SHOT_AT, wrist held high after it
export const SHOT_AT = 0.62;
export function shoot(d, u) {
  const { shY, arm, headY } = dimsOf(d), S = standPose(d, { lean: 2 });
  const hold = { ...S, hip: [0, d.hipH - 0.03, 0], handR: [-0.07, shY - 0.06, 0.24], handL: [0.1, shY - 0.08, 0.26], elbowR: [-1, -0.8, 0.1], elbowL: [1, -0.8, 0.1], fingersR: [0, 1, 0.2], fingersL: [-0.3, 0.9, 0.2], palmR: [0, -0.2, 1], palmL: [-1, 0, 0.2], curlR: 0.2, curlL: 0.2, footL: [d.hipW + 0.05, d.ankleH, 0.04], footR: [-d.hipW - 0.05, d.ankleH, 0] };
  const dip = { ...hold, hip: [0, d.hipH - 0.15, -0.02], chest: [10, 0, 0], handR: [-0.07, shY - 0.18, 0.24], handL: [0.1, shY - 0.2, 0.26], kneeL: [0.3, 0, 1], kneeR: [-0.3, 0, 1] };
  const up = { ...hold, hip: [0, d.hipH + 0.02, 0.01], chest: [-6, 0, 0], head: [-10, 0, 0], handR: [-0.09, headY + arm * 0.62, 0.2], handL: [0.12, headY + arm * 0.36, 0.2], elbowR: [-0.6, 0, 1], elbowL: [1, 0, 0.6], fingersR: [0, 0.8, 0.6], palmR: [0, -0.5, 1], footRotL: [14, 8, 0], footRotR: [14, -8, 0], footL: [d.hipW + 0.05, d.ankleH + 0.035, 0.04], footR: [-d.hipW - 0.05, d.ankleH + 0.035, 0] };
  const snap = { ...up, handR: [-0.09, headY + arm * 0.7, 0.3], fingersR: [0, -0.3, 1], palmR: [0, -1, -0.2], curlR: 0.35, handL: [0.16, headY + arm * 0.2, 0.16], head: [-16, 0, 0] };
  return poseTrack([[0, hold], [0.3, dip, smooth], [SHOT_AT - 0.06, up], [SHOT_AT + 0.1, snap], [1, snap]], clamp(u));
}
// a lineman's three-point stance and his first steps out of it (drive 0..1)
export function lineStance(d, { drive = 0, ph = 0 } = {}) {
  const { arm } = dimsOf(d), y = d.hipH * 0.72;
  const set = { hip: [0, y, -0.1], hipRot: [38, 0, 0], chest: [62, 0, 0], head: [-54, 0, 0], handR: [-0.06, 0.03, 0.5], elbowR: [-1, 0.2, -0.3], fingersR: [0, -0.9, 0.4], palmR: [0, -0.3, -1], curlR: 0.5,
    handL: [d.shoulder[0] + 0.07, y * 0.72, 0.22], elbowL: [1, 0.2, -0.6], curlL: 0.9, footL: [d.hipW + 0.1, d.ankleH + 0.03, -0.12], footR: [-d.hipW - 0.1, d.ankleH + 0.03, -0.42], footRotL: [24, 8, 0], footRotR: [38, -8, 0], kneeL: [0.4, 0, 1], kneeR: [-0.4, 0, 1] };
  if (drive <= 0) return set;
  const W = walkPose(d, ph, { stride: 0.46, swing: 0.24, lean: 34, bob: 0.03 }), go = { ...W, hip: [0, d.hipH - 0.14, W.hip[2]], chest: [46, W.chest[1], 0], head: [-34, 0, 0], handL: [d.shoulder[0] + 0.02, d.hipH + d.spine - 0.02, 0.34 + 0.1 * Math.sin(TAU * ph)], handR: [-d.shoulder[0] - 0.02, d.hipH + d.spine - 0.02, 0.34 - 0.1 * Math.sin(TAU * ph)], elbowL: [1, -0.6, -0.2], elbowR: [-1, -0.6, -0.2], fingersL: [0, 0.8, 0.6], fingersR: [0, 0.8, 0.6], palmL: [0, -0.3, 1], palmR: [0, -0.3, 1], curlL: 0.15, curlR: 0.15 };
  return mixPose(set, go, smooth(clamp(drive)));
}
// one hand to the other forearm (a hurt wrist) or to the far shoulder
export function clutch(d, side = 'R', { shoulder = false, base = null } = {}) {
  const { shY, sx } = dimsOf(d), [n, s] = sides(side), o = n === 'L' ? 'R' : 'L', P = base || standPose(d, { lean: 10 });
  return shoulder ? { ...P, ['hand' + n]: [-s * (sx - 0.02), shY + 0.03, 0.1], ['elbow' + n]: [s * 0.3, -1, 0.4], ['palm' + n]: [0, 0, -1], ['fingers' + n]: [-s, 0.3, -0.2], ['curl' + n]: 0.5 }
    : { ...P, ['hand' + o]: [-s * 0.02, shY - 0.2, 0.2], ['elbow' + o]: [-s, -0.7, 0], ['curl' + o]: 0.4, ['hand' + n]: [-s * 0.05, shY - 0.23, 0.26], ['elbow' + n]: [s, -0.7, 0], ['palm' + n]: [0, 0, -1], ['fingers' + n]: [-s, 0.1, 0], ['curl' + n]: 0.7 };
}
// a hand waving above the shoulder
export function wave(d, side = 'R', t = 0, base = null) {
  const { shY, arm } = dimsOf(d), [n, s] = sides(side), w = Math.sin(t * TAU * 2.2);
  return { ...(base || standPose(d)), ['hand' + n]: [s * (0.3 + 0.07 * w), shY + arm * 0.62, 0.1], ['elbow' + n]: [s, -0.3, -0.2], ['fingers' + n]: [s * 0.2 + 0.3 * w, 1, 0], ['palm' + n]: [0, 0, 1], ['curl' + n]: 0.05, ['spread' + n]: 1 };
}
// arms crossed on the chest
export function crossed(d, { lean = -4 } = {}) {
  const y = dimsOf(d).shY - 0.17;
  return { ...standPose(d, { lean }), handL: [-0.1, y, 0.16], handR: [0.1, y - 0.03, 0.17], elbowL: [1, -0.8, 0.2], elbowR: [-1, -0.8, 0.2], fingersL: [-1, 0.2, 0], fingersR: [1, 0.2, 0], palmL: [0, 0, -1], palmR: [0, 0, -1], curlL: 0.5, curlR: 0.5 };
}
