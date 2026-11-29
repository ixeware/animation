// The hook's shot, shared by the engine (scenes.js: the quotes, the faces for the watermark and the layout check), the card
// painter (blender/cards.js: our 2D Magnus and Fischer for every frame) and Blender (blender/hook.py reads the cameras
// the painter writes). The author on 29.11: «а попробуй блендер для этого ролика, типо 2д интегрированное в 3д».
// World units are decimetres with y up, as in the engine; Blender gets metres with z up: (x, y, z) -> (x, z, y) / 10.
import { clamp, lerp, ease, noise1 } from '../../engine/js/core.js';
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
  magnus: { k: 0.009, at: [M[0], M[1] - 0.45, M[2]], box: [-320, -250, 320, 1110] },
  fischer: { k: 0.012, at: F, box: [-260, -230, 260, 1290] },   // the box's foot is the floor
};

// camera: in front of Magnus, then round him to the slide's framing
const FRONT = { yaw: Math.PI, pitch: 0.03, dist: 12.5, fov: 1300, cx: 540, cy: 790 };
const SLIDE = { yaw: 0, pitch: -0.067, dist: 12.0, fov: 1300, cx: 330, cy: 847 };
export function camAt(lt) {
  const u = ease.whip(clamp((lt - WHIP[0]) / (WHIP[1] - WHIP[0])));
  const hold = ease.inOut(clamp(lt / WHIP[0]));
  const front = { ...FRONT, dist: lerp(12.5, 11.2, hold), yaw: FRONT.yaw + lerp(0.07, -0.02, hold) };
  const after = clamp((lt - WHIP[1]) / (DUR - WHIP[1]));
  const slide = { ...SLIDE, dist: SLIDE.dist - 0.45 * ease.inOut(after) };
  const c = {};
  for (const k of ['yaw', 'pitch', 'dist', 'fov', 'cx', 'cy']) c[k] = lerp(front[k], slide[k], u);
  const s = lt - WHIP[1];   // the stop: a small overshoot past the slide's angle that settles
  if (s > 0) c.yaw += -0.03 * Math.sin(s * 15) * Math.exp(-s * 9);
  c.yaw += noise1(lt * 0.5, 1) * 0.006; c.pitch += noise1(lt * 0.45, 2) * 0.004;   // hand-held drift
  c.target = M;
  return c;
}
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
