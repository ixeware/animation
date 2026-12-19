// The hook's shot, shared by the engine (scenes.js: the quotes, the faces for the watermark and the layout check), the card
// painter (blender/cards.js: our 2D Magnus and Fischer for every frame) and Blender (blender/hook.py reads the cameras
// the painter writes). The author on 29.11: «а попробуй блендер для этого ролика, типо 2д интегрированное в 3д».
// World units are decimetres with y up, as in the engine; Blender gets metres with z up: (x, y, z) -> (x, z, y) / 10.
import { clamp, lerp, ease, smooth, noise1 } from '../../engine/js/core.js';
import { EXPR, exprAt } from '../../engine/js/characters.js';

export const DUR = 4.8;
export const WHIP = [1.95, 2.5];   // the camera's turn round Magnus
export const HATE = 2.75;          // Fischer's line

export const M = [0, 16.8, 0];       // Magnus's head; he stands facing +z, toward the table
export const MYAW = 0.05;
export const F = [16.2, 15.5, 56];   // Fischer's head, standing behind the table (low enough that it hides him to the waist)
export const TB = { x0: 12.3, x1: 20.9, z0: 45.4, z1: 52.6, y: 7.5, th: 0.4 };
export const BD = { x: 15.0, z: 49.0, n: 0.52, fr: 0.26 };   // board centre, square, frame
export const LAMP = [16.0, 27, 49.5];

// the cards: the rig's units (the head about 210 wide) to decimetres, the rig's origin (the middle of the face) in the
// world, and how much of the rig each card holds [x0, y0, x1, y1] (y down, as the rig draws)
export const CARD = {
  magnus: { k: 0.009, at: [M[0], M[1] - 0.45, M[2]], box: [-330, -250, 330, 1830] },   // k at the slide's size; magnusK for the frame
  fischer: { k: 0.012, at: F, box: [-310, -230, 310, 1290] },   // the box's foot is the floor
};

// camera. The author on the first draft (29.11): «в начале нужно также как от лица магнуса сначала от лица фишера» (rule
// 83): first over Fischer's shoulder (the back of his head near on the right, Magnus far off in the dark on the left,
// standing just above his line), then a whip round the room to the slide's framing over Magnus's shoulder. Both shots keep
// Magnus on the left and Fischer on the right, so the swing goes round the +x side of the line between them.
// Shot A looks a little down over Fischer's head, so that Magnus stands whole above his caption, feet clear of its
// first row; it pushes in slowly while the line is read.
const SHOT_A = { yaw: 2.56, pitch: 0.16, dist: [15.6, 14.6], fov: 1300, cx: 748, cy: 900 };
const SHOT_B = { yaw: 0, pitch: -0.067, dist: 12.0, fov: 1300, cx: 330, cy: 847 };
const C = [(M[0] + F[0]) / 2, 0, (M[2] + F[2]) / 2];   // the whip swings round the middle of the room
const AIM = [(TB.x0 + TB.x1) / 2, 12, (TB.z0 + TB.z1) / 2];   // the table, under the lamp
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
function aboutTarget(E, T, cx, cy) {   // a camera at E looking at T, as yaw/pitch/dist about T (eyeOf undoes it)
  const d = sub3(E, T), dist = Math.hypot(...d);
  return { target: T, dist, pitch: Math.asin(d[1] / dist), yaw: Math.atan2(d[0], -d[2]), fov: 1300, cx, cy };
}
export function camAt(lt) {
  const hold = ease.inOut(clamp(lt / WHIP[0]));
  const a = { ...SHOT_A, dist: lerp(SHOT_A.dist[0], SHOT_A.dist[1], hold), yaw: SHOT_A.yaw + lerp(0.012, -0.012, hold), target: F };
  const after = clamp((lt - WHIP[1]) / (DUR - WHIP[1]));
  const b = { ...SHOT_B, dist: SHOT_B.dist - 0.45 * ease.inOut(after), target: M };
  const u = ease.whip(clamp((lt - WHIP[0]) / (WHIP[1] - WHIP[0])));
  let c;
  if (u <= 0) c = a;
  else if (u >= 1) c = b;
  else {   // round the middle of the room on the +x side: angle and radius about C, the height and the aim in between
    const Ea = eyeOf(a), Eb = eyeOf(b);
    const tA = Math.atan2(Ea[0] - C[0], Ea[2] - C[2]);
    let tB = Math.atan2(Eb[0] - C[0], Eb[2] - C[2]);
    while (tB < tA) tB += 2 * Math.PI;
    const th = lerp(tA, tB, u), r = lerp(Math.hypot(Ea[0] - C[0], Ea[2] - C[2]), Math.hypot(Eb[0] - C[0], Eb[2] - C[2]), u);
    const E = [C[0] + r * Math.sin(th), lerp(Ea[1], Eb[1], u), C[2] + r * Math.cos(th)];
    // the aim goes from Fischer to the lit table and stays on it while the camera swings round, then settles on Magnus:
    // the lamp and the board streak through the middle of the whip (aimed at the empty middle of the room, its middle
    // frames were black, like a cut). Magnus and the table are too far apart to share the frame until the very end.
    const wF = 1 - smooth(clamp(u / 0.35)), wM = smooth(clamp((u - 0.62) / 0.38));
    const T = [0, 1, 2].map(k => wF * F[k] + wM * M[k] + (1 - wF - wM) * AIM[k]);
    c = aboutTarget(E, T, lerp(a.cx, b.cx, u), lerp(a.cy, b.cy, u));
  }
  const s = lt - WHIP[1];   // the stop: a small overshoot past the slide's angle that settles
  if (s > 0) c.yaw += -0.03 * Math.sin(s * 15) * Math.exp(-s * 9);
  c.yaw += noise1(lt * 0.5, 1) * 0.006; c.pitch += noise1(lt * 0.45, 2) * 0.004;   // hand-held drift
  return c;
}
// Magnus's card is cheated larger while he stands far off in shot A, so that the whole figure keeps our proportions
// (a big head on a short body, like Fischer's) instead of a real man's; near, from behind, he is the slide's size. The
// change happens inside the whip, where everything is a smear.
export const MK = [0.0117, 0.009];
export const magnusK = lt => lerp(MK[0], MK[1], ease.whip(clamp((lt - WHIP[0]) / (WHIP[1] - WHIP[0]))));
export function eyeOf(c) {
  const T = c.target;
  return [T[0] + c.dist * Math.sin(c.yaw) * Math.cos(c.pitch), T[1] + c.dist * Math.sin(c.pitch), T[2] - c.dist * Math.cos(c.yaw) * Math.cos(c.pitch)];
}

// how a person at P facing yaw (0: +z) is seen from the camera: front 1 (the face) .. -1 (the back of the head); turn:
// where the nose points on screen, -1 .. 1 (the rig slides the face that way; from behind, the back of the head slides
// the other way)
function viewOf(P, yaw, c) {
  const E = eyeOf(c), dx = E[0] - P[0], dz = E[2] - P[2], l = Math.hypot(dx, dz) || 1;
  const f = [Math.sin(yaw), Math.cos(yaw)], r = [Math.cos(yaw), -Math.sin(yaw)];
  const front = (f[0] * dx + f[1] * dz) / l, side = (r[0] * dx + r[1] * dz) / l;
  return { front, turn: clamp(side, -1, 1) };
}
export const FYAW = Math.atan2(M[0] - F[0], M[2] - F[2]);   // Fischer faces Magnus
export const magnusView = c => viewOf(M, MYAW, c);
export const fischerView = c => viewOf(F, FYAW, c);

// faces: Magnus tired of it, glancing to his right (where Fischer stands) just before the turn; Fischer staring at the
// board, then up at us before his line
const KM = [[0, { ...EXPR.tired, lid: 0.42, look: [0.05, 0.12], curve: -0.12, brow: -0.15 }],
  [0.85, { ...EXPR.tired, lid: 0.32, look: [0, 0], curve: -0.15, brow: -0.1 }],
  [1.5, { ...EXPR.tired, lid: 0.34, look: [-0.55, 0.08], curve: -0.12, brow: 0.1 }]];
const KF = [[0, { ...EXPR.focus, lid: 0.3, look: [0, 0.5], curve: -0.08 }],
  [2.58, { ...EXPR.focus, lid: 0.22, look: [0, 0], curve: -0.1, brow: 0.7 }]];
export const magnusFace = lt => exprAt(KM, lt);
export const fischerFace = lt => exprAt(KF, lt);
