// The film: seven shots that follow the reference hook shot for shot (style guide §10), told with our own scene:
// dodgeball, DAY 210. Brick throws, Theo stops the ball with one open hand, the ball bursts, Brick gets scared,
// and we end on Theo's laundry ticket with the numbers that explain it.
import * as THREE from 'three';
import { W, H, FPS, DEG, clamp, lerp, inv, smooth, ease, noise1, overshoot, impulse } from './util.js';
import { makeBall } from './gym.js';
import { makeTheo, makeBrick } from './cast.js';
import { THEO, BRICK, lerpE } from './faces.js';
import { mixPose, poseTrack, addPose } from './rig.js';
import { Streaks, Burst, Puffs, makeMotes, contactBlob } from './fx.js';
import { makeTicket, makeTrail, makeShred } from './props.js';
import { speedLines, burstStar, impactFrame, glint, dread, grain, inkBurst } from './overlay.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---- poses (figure space: faces +Z, its left hand is +X, metres; rotations [pitch, yaw, roll] in degrees) -------------
const T_STAND = {
  hip: [0, 0.832, 0], chest: [3, 0, 0], head: [4, 0, 0],
  handL: [0.2, 0.8, 0.04], elbowL: [0.5, -0.3, -1], fingersL: [0.05, -1, 0.12], palmL: [-0.55, 0, -0.85], curlL: [0.7, 0.12, 0.12, 0.16, 0.22], spreadL: 0.1,
  handR: [-0.085, 0.885, 0.1], elbowR: [-1, -0.2, -0.6], fingersR: [0.2, -0.3, 0.9], palmR: [0, -1, 0.2], curlR: [0.6, 0.7, 0.7, 0.7, 0.7], spreadR: 0.2,
  footL: [0.085, 0.065, 0], footR: [-0.085, 0.065, 0], footRotL: [0, 12, 0], footRotR: [0, -12, 0],
};
const T_CATCH = { ...T_STAND, chest: [2, 14, -1], head: [4, -12, 0],
  handR: [-0.1, 1.25, 0.45], elbowR: [-0.6, -0.8, -0.2], fingersR: [0.05, 1, 0.1], palmR: [0, 0.04, 1], curlR: [0.05, 0.02, 0.02, 0.02, 0.05], spreadR: 1 };
const T_FIST = { ...T_CATCH, chest: [2, 10, 0], head: [4, -9, 0], handR: [-0.12, 1.2, 0.4], fingersR: [0.05, 1, 0.25], palmR: [0.3, 0, 1], curlR: [0.75, 0.95, 0.95, 0.95, 0.95], spreadR: 0.2 };
const T_LOWER = { ...T_STAND, handR: [-0.2, 0.82, 0.06], elbowR: [-0.5, -0.3, -1], fingersR: [-0.05, -1, 0.12], palmR: [1, 0, 0.15], curlR: [0.6, 0.85, 0.85, 0.85, 0.85], spreadR: 0.2 };
const T_READ = { ...T_LOWER, chest: [7, 8, 0], head: [26, 12, 2],
  handL: [0.21, 1.06, 0.3], elbowL: [0.9, -0.5, -0.4], fingersL: [-0.25, 0.75, 0.55], palmL: [0.22, 0.62, -0.75], curlL: [0.85, -0.04, -0.04, -0.02, 0.02], spreadL: 0.25 };

const B_BASE = { hip: [0, 1.0, 0], hipRot: [0, 0, 0], chest: [3, 0, 0], head: [0, 0, 0], shrugL: 0, shrugR: 0, kneeL: [0.1, 0.1, 1], kneeR: [-0.1, 0.1, 1],
  handL: [0.33, 0.96, 0.03], elbowL: [0.35, -0.45, -1], fingersL: [0, -1, 0.1], palmL: [-1, 0, 0.15], curlL: [0.3, 0.4, 0.45, 0.5, 0.55], spreadL: 0.3,
  handR: [-0.33, 0.96, 0.03], elbowR: [-0.35, -0.45, -1], fingersR: [0, -1, 0.1], palmR: [1, 0, 0.15], curlR: [0.3, 0.4, 0.45, 0.5, 0.55], spreadR: 0.3,
  footL: [0.15, 0.08, 0], footR: [-0.15, 0.08, 0], footRotL: [0, 14, 0], footRotR: [0, -14, 0] };
const GRIP = { curlR: [0.3, 0.32, 0.34, 0.36, 0.4], spreadR: 0.9 };
const POINT = { fingersL: [0, 0.05, 1], palmL: [0.1, -1, 0], curlL: [0.5, 0, 0.9, 0.95, 0.95], spreadL: 0.1 };
const B_READY = { ...B_BASE, ...GRIP, hip: [-0.02, 0.96, 0], hipRot: [0, -22, 0], chest: [-2, -42, -2], head: [4, 38, 0],
  handR: [-0.44, 1.56, -0.1], elbowR: [-0.8, -0.5, -0.5], fingersR: [-0.1, 0.7, -0.7], palmR: [0.15, 0.7, 0.7],
  handL: [0.2, 1.3, 0.5], elbowL: [0.6, -0.7, -0.2], fingersL: [0, 0.4, 0.9], palmL: [-0.6, -0.6, 0.3],
  footL: [0.12, 0.08, 0.3], footR: [-0.2, 0.08, -0.26], footRotL: [0, 8, 0], footRotR: [0, -55, 0] };
const B_WIND = { ...B_BASE, ...GRIP, ...POINT, hip: [-0.05, 0.9, -0.06], hipRot: [0, -40, 0], chest: [-12, -70, -8], head: [10, 64, 6],
  handR: [-0.42, 1.9, -0.34], elbowR: [-0.7, -0.5, -0.6], fingersR: [-0.3, 0.6, -0.75], palmR: [0.1, 0.78, 0.6],
  handL: [0.12, 1.5, 0.78], elbowL: [0.4, -0.8, 0],
  footL: [0.1, 0.08, 0.42], footR: [-0.22, 0.08, -0.36], footRotL: [0, 5, 0], footRotR: [0, -65, 0] };
const B_WIND2 = { ...B_WIND, hip: [-0.07, 0.88, -0.1], chest: [-15, -76, -9], head: [11, 69, 6], handR: [-0.4, 1.94, -0.42], handL: [0.1, 1.52, 0.76] };
const B_STRIDE = { ...B_WIND, hip: [-0.03, 0.93, 0.12], hipRot: [0, -30, 0], chest: [-14, -66, -8], head: [10, 60, 4],
  handR: [-0.44, 1.92, -0.14], handL: [0.2, 1.42, 0.86],
  footL: [0.13, 0.44, 0.6], footRotL: [-22, 5, 0], kneeL: [0.1, 0.5, 1], footR: [-0.22, 0.08, -0.36], footRotR: [8, -65, 0] };
const B_PLANT = { ...B_WIND, hip: [0, 0.86, 0.4], hipRot: [0, 6, 0], chest: [2, -30, -4], head: [4, 26, 2],
  handR: [-0.46, 1.86, 0.14], elbowR: [-0.9, -0.2, -0.4], fingersR: [-0.2, 0.75, -0.6], palmR: [0.1, 0.6, 0.8],
  handL: [0.36, 1.25, 0.72], elbowL: [0.7, -0.7, -0.1], fingersL: [0, 0.3, 1], palmL: [-0.3, -0.9, 0], curlL: [0.8, 0.8, 0.8, 0.8, 0.8],
  footL: [0.14, 0.08, 0.98], footRotL: [0, 8, 0], footR: [-0.22, 0.1, -0.3], footRotR: [20, -50, 0] };
const B_RELEASE = { ...B_PLANT, hip: [0.02, 0.86, 0.56], hipRot: [4, 28, 0], chest: [24, 34, 6], head: [-12, -28, 0],
  handR: [-0.12, 1.7, 1.36], elbowR: [-0.7, 0.3, -0.3], fingersR: [0, 0.45, 0.9], palmR: [0, -0.9, 0.45], curlR: [0.1, 0.05, 0.05, 0.05, 0.1], spreadR: 0.8,
  handL: [0.34, 1.12, 0.42], elbowL: [0.8, -0.3, -0.5],
  footR: [-0.2, 0.16, -0.22], footRotR: [45, -30, 0] };
const B_FOLLOW = { ...B_RELEASE, hip: [0.05, 0.84, 0.66], hipRot: [8, 40, 0], chest: [42, 62, 8], head: [-34, -52, 0],
  handR: [0.26, 0.92, 0.72], elbowR: [-0.6, 0.2, 0.6], fingersR: [0.5, -0.8, 0.2], palmR: [-0.3, -0.2, -0.9], curlR: [0.2, 0.25, 0.3, 0.3, 0.35], spreadR: 0.4,
  handL: [0.44, 1.18, 0.3],
  footR: [-0.2, 0.5, 0.05], footRotR: [70, -10, 0] };
const B_FOLLOW2 = { ...B_FOLLOW, hip: [0.04, 0.88, 0.74], hipRot: [6, 30, 0], chest: [30, 44, 5], head: [-22, -38, 0], handR: [0.2, 0.95, 0.8], footR: [-0.2, 0.08, 0.72], footRotR: [0, -14, 0] };
const B_END = { ...B_BASE, hip: [0, 0.97, 0.86], hipRot: [0, 6, 0], chest: [6, 8, 0], head: [4, -6, 0],
  handR: [-0.3, 1.0, 0.95], handL: [0.36, 0.98, 0.88],
  footL: [0.15, 0.08, 0.98], footR: [-0.2, 0.08, 0.72], footRotL: [0, 12, 0], footRotR: [0, -16, 0] };
const B_HOLD = { ...B_END, chest: [9, 4, 0], head: [24, -8, 0],
  handR: [-0.14, 1.36, 1.22], elbowR: [-0.8, -0.6, -0.1], fingersR: [0.25, 0.08, 1], palmR: [0, 1, -0.08], curlR: [0.2, 0.14, 0.14, 0.18, 0.24], spreadR: 0.5 };
const B_FEAR = { ...B_HOLD, hip: [-0.02, 0.95, 0.76], hipRot: [-4, 4, 0], chest: [-9, 2, 2], head: [-4, -3, 3], shrugL: 0.05, shrugR: 0.055,
  handR: [-0.2, 1.4, 1.1], palmR: [-0.2, 0.9, 0.3],
  handL: [0.42, 1.2, 0.92], elbowL: [0.8, -0.6, -0.2], fingersL: [0.1, 1, 0.2], palmL: [-0.2, 0, 1], curlL: [0.1, 0.1, 0.1, 0.15, 0.2], spreadL: 0.9,
  footR: [-0.22, 0.08, 0.5], footRotR: [0, -20, 0] };
export const POSES = { T_STAND, T_CATCH, T_FIST, T_LOWER, T_READ, B_READY, B_WIND, B_WIND2, B_STRIDE, B_PLANT, B_RELEASE, B_FOLLOW, B_FOLLOW2, B_END, B_HOLD, B_FEAR };

// ---- helpers ------------------------------------------------------------------------------------------------------------
function look(cam, pos, tgt, fov, roll = 0) { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.fov = fov; cam.lookAt(tgt); if (roll) cam.rotateZ(roll * DEG); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); }
const shakeV = (t, amp, f = 19, seed = 1) => V(noise1(t * f, seed) * amp, noise1(t * f, seed + 3) * amp, noise1(t * f, seed + 7) * amp);
const proj = (v, cam) => { const p = v.clone().project(cam); return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H]; };
const mixV = (a, b, u) => a.clone().lerp(b, u);

export function buildFilm(S, q) {
  const { scene, camera } = S;
  const theo = makeTheo(), brick = makeBrick();
  theo.fig.root.position.set(3.6, 0, 0.2); theo.fig.root.rotation.y = -Math.PI / 2; scene.add(theo.fig.root);
  brick.fig.root.position.set(-2.2, 0, 0.9); brick.fig.root.rotation.y = Math.PI / 2; scene.add(brick.fig.root);

  // props
  const ball = makeBall('red'), R = ball.userData.r, ballG = new THREE.Group(); ballG.add(ball); scene.add(ballG);
  const trail = makeTrail(R); scene.add(trail.group);
  const burst = new Burst(scene, ball.material.map);
  const streaks = new Streaks(150, 4); scene.add(streaks.mesh);
  const motes = makeMotes(); scene.add(motes.points);
  const puffs = new Puffs(scene, 10);
  const shred = makeShred(ball.material.map); scene.add(shred);
  const ticket = makeTicket(); theo.fig.handL.add(ticket.group);
  const grip = hang => { if (hang) { ticket.group.position.set(0, 0.13, 0.02); ticket.group.rotation.set(0, 0, 0.16); } else { ticket.group.position.set(0.046, 0.078, 0.0235); ticket.group.rotation.set(0, 0, -0.09); } };
  // balls left over from the game
  const spare = [];
  for (const [c, x, z, ry] of [['blue', 5.3, -1.9, 0.4], ['yellow', 2.0, -2.3, 1.2], ['green', -0.9, 2.9, 2], ['purple', -5.6, -1.2, 0.7], ['yellow', -3.0, 2.2, 2.6], ['blue', 7.4, 2.6, 1.9]]) {
    const b = makeBall(c); b.position.set(x, R, z); b.rotation.set(ry, ry * 2, 0); scene.add(b);
    const bl = contactBlob(0.42); bl.position.set(x, 0.012, z); scene.add(bl);
    spare.push([b, bl]);
  }

  // anchors: where the ball leaves Brick's hand and where Theo's palm meets it
  const HOLD = V(0, 0.066, 0.128);
  theo.fig.pose(T_CATCH); const CATCH = theo.fig.handR.localToWorld(V(0, 0.043, 0.0185 + R));
  brick.fig.pose(B_RELEASE); const REL = brick.fig.handR.localToWorld(HOLD.clone());
  const DIR = CATCH.clone().sub(REL), LEN = DIR.length(); DIR.normalize();
  const ballAt = s => REL.clone().addScaledVector(DIR, s * LEN);
  const FEET = V(3.6, 0, 0.2);
  brick.fig.pose(B_WIND); const HC_WIND = brick.fig.world('headC');
  brick.fig.pose(B_HOLD); const HC_HOLD = brick.fig.world('headC'), PALM_HOLD = brick.fig.handR.localToWorld(V(0, 0.06, 0.03));
  theo.fig.pose(T_STAND); const HC_T = theo.fig.world('headC');
  grip(false); theo.fig.pose(T_READ); const TK = ticket.group.localToWorld(V(0, 0, 0)), TKN = ticket.group.localToWorld(V(0, 0, 1)).sub(TK).normalize();

  const _X = V(1, 0, 0);
  function setBall(pos, { stretch = 1, spin = 0, dir = DIR } = {}) {
    ballG.visible = true; ballG.position.copy(pos); ballG.quaternion.setFromUnitVectors(_X, dir);
    const k = 1 / Math.sqrt(stretch); ballG.scale.set(stretch, k, k); ball.rotation.set(0, 0, -spin);
  }
  function reset(t) {
    ballG.visible = false; trail.hide(); burst.hide(); streaks.mesh.visible = false; puffs.hide(); shred.visible = false;
    theo.fig.handR.visible = false; grip(true); ticket.glow(0); spare.forEach(a => a.forEach(o => { o.visible = true; }));
    S.crowd.update(t, 0); motes.update(t, 0);
  }
  const base = t => ({ time: t, bloom: [0.24, 0.46, 1.08], shaft: 0.014, exposure: 1, contrast: 1.11, sat: 1.21, vig: 0.32 });

  // ---- 1. the ball flies into the lens ------------------------------------------------------------------------------------
  function s1(lt, t, f) {
    const u = clamp(lt / 1.0);
    brick.fig.pose(poseTrack([[0, B_RELEASE], [0.6, B_FOLLOW, ease.out]], 0.12 + lt * 0.4));
    brick.setFace(lerpE(BRICK.strain, BRICK.grin, smooth(u))); brick.update(t, {});
    theo.fig.pose(T_STAND); theo.setFace(THEO.glare); theo.update(t, {});
    const p = ballAt(lerp(0.3, 0.64, u));
    setBall(p, { stretch: 1.1, spin: t * 11 });
    const dist = 0.17 + 1.5 * Math.pow(1 - u, 2.1);
    const off = V(0, -0.05, -0.34).multiplyScalar(Math.pow(1 - u, 1.4));
    const cp = p.clone().addScaledVector(DIR, dist).add(off).add(shakeV(t, 0.005 + 0.012 * u, 23));
    const tgt = p.clone().addScaledVector(DIR, -0.7 * (1 - u)).add(V(0, 0.06 * (1 - u), 0));
    look(camera, cp, tgt, lerp(50, 46, u), lerp(-13, -6, u));
    streaks.update(p, DIR, camera.position, t, { speed: 24, alpha: 0.6, span: 16, inner: 0.3, width: 0.6 });
    return { post: { ...base(t), focus: dist, blur: 15, flash: [1, 1, 1, u > 0.94 ? (u - 0.94) / 0.06 * 0.85 : 0] },
      overlay: g => { const [x, y] = proj(p, camera); speedLines(g, x, y, { n: 84, inner: lerp(0.46, 0.7, u), alpha: 0.62, seed: f }); grain(g, f); } };
  }

  // ---- 2. Brick: wind-up and grin -----------------------------------------------------------------------------------------
  function s2(lt, t, f) {
    let P = poseTrack([[0, B_READY], [0.45, B_WIND, t => overshoot(t, 0.8)], [1.14, B_WIND2, smooth], [1.5, mixPose(B_WIND2, B_STRIDE, 0.55), ease.in]], lt);
    const tr = smooth(inv(0.4, 0.8, lt)) * (1 - inv(1.14, 1.3, lt));
    P = addPose(P, { handR: [noise1(t * 31, 1) * 0.012 * tr, noise1(t * 29, 2) * 0.012 * tr, 0], head: [noise1(t * 23, 3) * 0.5 * tr, 0, noise1(t * 19, 4) * 0.6 * tr], hip: [0, -0.012 * tr, 0] });
    brick.fig.pose(P);
    const g1 = smooth(inv(0.2, 0.9, lt));
    brick.setFace(lerpE(BRICK.grin, { ...BRICK.grin, smile: 0.145, open: 0.135, browIn: 0.135, eyeH: 0.06, lidDrop: 0.5 }, g1)); brick.update(t, {});
    setBall(brick.fig.handR.localToWorld(HOLD.clone()), { stretch: 1 - 0.05 * tr, dir: V(0, 1, 0) });
    theo.fig.pose(T_STAND); theo.update(t, {});
    const hc = HC_WIND.clone().lerp(brick.fig.world('headC'), 0.6), k = ease.out(inv(0, 1.15, lt)), lu = ease.in(inv(1.14, 1.5, lt));
    const cp = hc.clone().add(V(lerp(1.85, 1.08, k) + 0.25 * lu, lerp(-0.74, -0.46, k), lerp(1.3, 0.76, k) + 0.12 * lu)).add(shakeV(t, 0.004 * tr + 0.012 * lu, 27));
    look(camera, cp, hc.clone().add(V(-0.06, 0.03 - 0.05 * lu, 0.12)), lerp(36, 30, k), lerp(-4, -12, k) + 5 * lu);
    return { post: { ...base(t), focus: cp.distanceTo(hc), blur: 9 },
      overlay: g => {
        const gl = inv(0.95, 1.05, lt) * (1 - inv(1.12, 1.3, lt));
        if (gl > 0) { const [x, y] = proj(brick.skull.localToWorld(V(-0.16, -0.5, 0.86)), camera); glint(g, x, y, 70 * gl, gl, lt * 3); }
        grain(g, f);
      } };
  }

  // ---- 3. low wide: Brick throws, Theo just stands there --------------------------------------------------------------------
  function s3(lt, t, f) {
    const TP = 0.4, TR = 0.54;
    brick.fig.pose(poseTrack([[0, mixPose(B_WIND2, B_STRIDE, 0.55)], [0.16, B_STRIDE], [TP, B_PLANT], [TR, B_RELEASE], [0.84, B_FOLLOW, ease.out], [1.5, B_FOLLOW2]], lt));
    brick.setFace(lerpE(BRICK.grin, BRICK.strain, smooth(inv(0.2, 0.45, lt)))); brick.update(t, {});
    theo.fig.pose(addPose(T_STAND, { hip: [0, Math.sin(t * 2.1) * 0.003, 0] })); theo.setFace(THEO.glare); theo.update(t, {});
    let p;
    if (lt < TR) { p = brick.fig.handR.localToWorld(HOLD.clone()); setBall(p, { dir: V(0, 1, 0) }); }
    else {
      // speed ramp: it leaves his hand like a shot, then time stretches as it closes in on Theo
      const u = inv(TR, 1.5, lt), s = 0.74 * (1 - Math.pow(1 - u, 2.6));
      p = ballAt(s); setBall(p, { stretch: lerp(1.3, 1.12, u), spin: t * 30 });
      trail.update(p, DIR, lerp(1.7, 0.8, u) * smooth(inv(0, 0.08, u)), 0.85);
    }
    puffs.update(lt - TP, brick.fig.world('anL').setY(0), { size: 0.5, spread: 0.6 });
    const k = smooth(lt / 1.5), st = impulse(lt - TP, 9) * 0.014 * (lt >= TP ? 1 : 0);
    const cp = V(lerp(6.45, 6.05, k), lerp(0.21, 0.29, k), lerp(1.7, 1.54, k)).add(shakeV(t, st, 31));
    look(camera, cp, V(-3.58, lerp(1.64, 1.52, k), 0.04), lerp(28, 25.5, k), lerp(-3, -0.5, k));
    return { post: { ...base(t), focus: 8, blur: 10, nearGain: 0.28 },
      overlay: g => {
        const a = inv(TR - 0.02, TR + 0.03, lt) * lerp(1, 0.55, inv(TR + 0.1, TR + 0.4, lt));
        if (a > 0) { const [x, y] = proj(p, camera); speedLines(g, x, y, { n: 44, inner: 0.34, alpha: 0.5 * a, seed: f }); }
        grain(g, f);
      } };
  }

  // ---- 4. Theo's face: no blink ---------------------------------------------------------------------------------------------
  function s4(lt, t, f) {
    theo.fig.pose(addPose(T_STAND, { head: [lerp(0, 3, smooth(lt)), 0, 0] }));
    const E = lerpE(THEO.glare, THEO.fierce, smooth(inv(0.35, 0.7, lt))); E.refl = smooth(inv(0.42, 1.0, lt));
    const w = ease.in(inv(0.35, 1.0, lt));
    theo.setFace(E); theo.update(t, { wind: 0.04 + 0.6 * w });
    brick.fig.pose(B_FOLLOW2); brick.update(t, {});
    const hc = theo.fig.world('headC'), k = 0.78 * ease.out(inv(0, 0.5, lt)) + 0.22 * inv(0, 1, lt);
    const cp = hc.clone().add(mixV(V(-1.95, -0.17, 0.52), V(-0.86, -0.05, 0.2), k)).add(shakeV(t, 0.003 * w, 29));
    look(camera, cp, hc.clone().add(V(0, lerp(-0.06, 0.0, k), 0)), 30, lerp(3, 0, k));
    motes.update(t, w * 0.5);
    return { post: { ...base(t), focus: cp.distanceTo(hc) - 0.12, blur: 11, vig: 0.36 },
      overlay: g => { const [x, y] = proj(hc, camera); speedLines(g, x, y, { n: 56, inner: lerp(0.95, 0.62, w), alpha: 0.55 * w, seed: f }); grain(g, f); } };
  }

  // ---- 5. the hit: the ball bursts on his open hand ---------------------------------------------------------------------------
  function s5(lt, t, f) {
    const n = Math.round(lt * FPS), N_HIT = 6, N_BURST = 9, T_HIT = N_HIT / FPS, T_B = N_BURST / FPS, tau = lt - T_B;
    let P = poseTrack([[0, T_STAND], [0.15, T_CATCH, ease.out], [0.75, T_CATCH], [1.15, T_FIST, smooth], [1.5, mixPose(T_FIST, T_LOWER, 0.25), smooth]], lt);
    if (n >= N_HIT) P = addPose(P, { handR: [0, 0, -0.022 * impulse(lt - T_HIT, 14)] });
    theo.fig.pose(P); theo.fig.handR.visible = n >= 1;
    const wind = n < N_HIT ? 0.55 : 0.06 + 1.0 * impulse(lt - T_HIT, 2.6);
    theo.setFace(lerpE(THEO.fierce, THEO.bored, smooth(inv(0.95, 1.3, lt)))); theo.update(t, { wind });
    brick.fig.pose(B_FOLLOW2); brick.update(t, {});
    S.crowd.update(t, smooth(inv(T_B, T_B + 0.2, lt)));
    motes.update(t, impulse(tau, 1.5) * (tau >= 0 ? 1 : 0));
    let bp = CATCH;
    if (n < N_HIT) {
      bp = ballAt(1 - (1 - n / N_HIT) * 1.35 / LEN); setBall(bp, { stretch: 1.3, spin: t * 34 });
      trail.update(bp, DIR, 1.7, 0.95, 0.2);
    } else if (n < N_BURST) {
      const sq = [0.72, 0.52, 0.4][n - N_HIT];
      setBall(CATCH.clone().addScaledVector(DIR, R * (1 - sq)), { stretch: sq });
    } else burst.update(tau, CATCH, FEET, DIR);
    // camera: tight on the hand, then the blast knocks it back
    const A = { p: V(1.95, 1.3, 2.55), t: V(3.2, 1.27, 0.12), fov: 30 }, B = { p: V(1.2, 1.0, 3.55), t: V(3.24, 1.04, 0.12), fov: 32 };
    const C = { p: V(2.15, 1.3, 2.35), t: V(3.36, 1.25, 0.12), fov: 30 };     // ...and then it creeps back in on him
    const kick = n < N_BURST ? 0 : overshoot(inv(T_B, T_B + 0.32, lt), 0.9), back = n < N_BURST ? 0 : 0.92 * smooth(inv(T_B + 0.34, 1.45, lt));
    const pre = ease.out(inv(0, T_HIT, lt)) * 0.06;
    const cp = mixV(A.p, B.p, kick).lerp(C.p, back).addScaledVector(V(1.25, 0, -2.4).normalize(), pre * 2.7);
    const sh = n >= N_BURST ? shakeV(t, 0.07 * impulse(tau, 5), 34) : n >= N_HIT ? shakeV(n, 0.02, 1) : V();
    look(camera, cp.add(sh), mixV(A.t, B.t, kick).lerp(C.t, back).add(sh.clone().multiplyScalar(0.6)), lerp(lerp(A.fov, B.fov, kick), C.fov, back), n >= N_BURST ? 2.5 * impulse(tau, 3) * Math.sin(tau * 30) : 0);
    if (n < N_HIT) streaks.update(bp, DIR, camera.position, t, { speed: 30, alpha: 0.75, span: 7, inner: 0.14, spread: 0.26, width: 0.55, front: 0.1 });
    const fl = n === N_BURST ? 0.6 : n === N_BURST + 1 ? 0.22 : 0;
    return { post: { ...base(t), focus: camera.position.distanceTo(CATCH), blur: n < N_BURST ? 16 : 20, flash: [1, 0.97, 0.9, fl] },
      overlay: g => {
        const [x, y] = proj(CATCH, camera);
        if (n < N_HIT) speedLines(g, x, y, { n: 50, inner: 0.5, alpha: 0.4, seed: f });
        else if (n === N_HIT) speedLines(g, x, y, { n: 70, inner: 0.2, reach: 0.5, alpha: 0.9, seed: f, width: 1.6 });
        else if (n === N_HIT + 1) impactFrame(g, S.glc, x, y, f, { invert: true });
        else if (n === N_HIT + 2) impactFrame(g, S.glc, x, y, f, { invert: false });
        else if (tau < 0.2) {
          const a = 1 - tau / 0.2;
          burstStar(g, x, y, 330 * (0.6 + tau * 4), f, { fill: '#FFF6DE', alpha: a * 0.95, points: 14 });
          inkBurst(g, x, y, 240 + tau * 1500, 520 + tau * 2600, f, { alpha: a, lw: 9 });
        }
        grain(g, f);
      } };
  }

  // ---- 6. Brick: a scrap of the ball lands in his hand ---------------------------------------------------------------------
  function s6(lt, t, f) {
    const fear = smooth(inv(0.74, 0.84, lt));
    let P = poseTrack([[0, B_END], [0.36, B_HOLD, ease.out], [0.74, B_HOLD], [0.98, B_FEAR, ease.out], [1.5, addPose(B_FEAR, { hip: [0, 0, -0.03], chest: [-2, 0, 0] })]], lt);
    const tr = fear * (0.6 + 0.4 * Math.sin(t * 7));
    P = addPose(P, { handR: [noise1(t * 37, 1) * 0.006 * tr, noise1(t * 41, 2) * 0.006 * tr, 0], handL: [noise1(t * 39, 4) * 0.006 * tr, noise1(t * 43, 5) * 0.005 * tr, 0], head: [noise1(t * 33, 6) * 0.8 * tr, noise1(t * 35, 7) * 0.8 * tr, 0] });
    brick.fig.pose(P);
    let E = lerpE(BRICK.grin, BRICK.blank, smooth(inv(0.0, 0.3, lt)));
    E.lookY = lerp(E.lookY, -0.085, smooth(inv(0.3, 0.45, lt)) * (1 - fear));
    E = lerpE(E, BRICK.fear, fear); E.sweat = fear * (0.75 + 0.75 * inv(0.84, 1.5, lt));
    brick.setFace(E); brick.update(t, { blink: lt > 0.5 && lt < 0.58 ? 1 : 0 });
    theo.fig.pose(T_LOWER); theo.fig.handR.visible = true; theo.update(t, {});
    burst.update(1.2 + lt, CATCH, FEET, DIR);
    spare[4].forEach(o => { o.visible = false; });      // from this angle the yellow ball would sit right behind his hip like a growth
    // the scrap flutters down into his palm, then slides off when his hand starts to shake
    shred.visible = true;
    const palm = brick.fig.handR.localToWorld(V(0, 0.06, 0.03)), land = 0.4;
    if (lt < land) {
      const u = lt / land, e = u * u;
      shred.position.copy(palm).add(V(0.5 * (1 - u) + Math.sin(u * 9) * 0.05 * (1 - u), 1.25 * (1 - e), -0.25 * (1 - u)));
      shred.rotation.set(2.2 * (1 - u) * 3, 1.7 * (1 - u) * 3, 0.9 * (1 - u) * 2 - Math.PI / 2);
    } else {
      const sl = ease.in(inv(1.0, 1.5, lt));
      shred.position.copy(palm).add(V(0.08 * sl, -0.9 * sl * sl, 0.12 * sl));
      shred.quaternion.copy(brick.fig.handR.getWorldQuaternion(new THREE.Quaternion())); shred.rotateX(sl * 2.2);
    }
    const hc = HC_HOLD.clone().lerp(brick.fig.world('headC'), 0.7);
    const z = ease.out(inv(0.74, 0.92, lt)), k = inv(0, 1.5, lt);
    const cpA = hc.clone().add(V(1.62 - 0.1 * k, 0.3, -0.95)), cpB = hc.clone().add(V(1.05, 0.1, -0.5));
    const tgA = mixV(hc, PALM_HOLD, 0.5).add(V(0, 0.02, 0)), tgB = hc.clone().add(V(0, -0.02, 0));
    const vz = smooth(inv(0.92, 1.5, lt));                                    // dolly back + zoom in: the room closes on him
    const cp = mixV(cpA, cpB, z).add(V(0.42, 0.04, -0.2).multiplyScalar(vz)).add(shakeV(t, 0.006 * fear, 31));
    look(camera, cp, mixV(tgA, tgB, z), lerp(30, 25, z) - 6.5 * vz, lerp(2, -5, z) - 2 * vz);
    return { post: { ...base(t), focus: cp.distanceTo(hc), blur: 9, sat: lerp(1.21, 0.88, fear), vig: lerp(0.32, 0.5, fear), tint: [lerp(1, 0.93, fear), lerp(1, 0.95, fear), lerp(1, 1.07, fear)] },
      overlay: g => { dread(g, fear * (0.85 + 0.15 * Math.sin(t * 9)), 3 + (f % 2)); grain(g, f); } };
  }

  // ---- 7. the ticket ---------------------------------------------------------------------------------------------------------
  function s7(lt, t, f) {
    grip(false); ticket.glow(0.3);
    let P = poseTrack([[0, mixPose(T_LOWER, T_READ, 0.3)], [0.55, T_READ, ease.out], [2.0, T_READ]], lt);
    P = addPose(P, { handL: [Math.sin(t * 1.9) * 0.0015, Math.sin(t * 2.3 + 1) * 0.002, 0] });
    theo.fig.pose(P); theo.fig.handR.visible = true; theo.setFace(THEO.calm); theo.update(t, { wind: 0.05 });
    brick.fig.pose(B_FEAR); brick.setFace(BRICK.fear); brick.update(t, {});
    burst.update(3.0 + lt, CATCH, FEET, DIR);
    const k = 0.9 * ease.out(inv(0, 1.2, lt)) + 0.1 * inv(0, 2, lt);
    const cp = TK.clone().addScaledVector(TKN, lerp(0.98, 0.31, k)).add(V(0.1, 0.1, 0.06).multiplyScalar(1 - k));
    look(camera, cp, TK.clone().add(V(0, 0.004, 0)), 30, lerp(7, -2, k));
    const fo = lerp(2.6, cp.distanceTo(TK), smooth(inv(0.15, 0.6, lt)));
    return { post: { ...base(t), focus: fo, blur: 12, vig: 0.4 },
      overlay: g => { grain(g, f); } };
  }

  const SHOTS = [[0, 1.0, s1], [1.0, 2.5, s2], [2.5, 4.0, s3], [4.0, 5.0, s4], [5.0, 6.5, s5], [6.5, 8.0, s6], [8.0, 10.0, s7]];
  const DURATION = 10;

  // debug: ?dbg=poses shows every pose from three sides (t = index)
  const names = Object.keys(POSES);
  function dbgPose(t) {
    const i = Math.floor(t + 1e-6), name = names[Math.floor(i / 3) % names.length], v = i % 3, who = name[0] === 'T' ? theo : brick, other = who === theo ? brick : theo;
    reset(t); other.fig.root.visible = false; who.fig.root.visible = true;
    who.fig.pose(POSES[name]); theo.fig.handR.visible = true; who.update(t, {});
    if (name === 'T_READ') grip(false);
    if (who === brick && /READY|WIND|STRIDE|PLANT/.test(name)) setBall(brick.fig.handR.localToWorld(HOLD.clone()), { dir: V(0, 1, 0) });
    const c = who.fig.world('chest'), a = [20, 90, 160][v] * DEG + (who === theo ? Math.PI : 0), d = who === theo ? 3.0 : 3.9;
    // camera circles the figure: view 0 = front three-quarter, 1 = side, 2 = back three-quarter
    look(camera, V(c.x + Math.cos(a) * d, c.y + 0.15, c.z + Math.sin(a) * d), V(c.x, c.y - 0.2, c.z), 30);
    return { post: { ...base(t), blur: 0, shaft: 0.01 }, overlay: g => { g.fillStyle = '#fff'; g.font = '60px Bebas'; g.fillText(name + ' / ' + ['front', 'side', 'back'][v], 40, 80); } };
  }

  function frame(t, f) {
    if (q.get('dbg') === 'poses') return dbgPose(t);
    reset(t);
    const sh = SHOTS.find(s => t >= s[0] - 1e-6 && t < s[1] - 1e-6) || SHOTS[SHOTS.length - 1];
    return sh[2](t - sh[0], t, f);
  }
  // sound cues for audio.py (seconds)
  const cues = [{ t: 0, n: 'fly_start' }, { t: 1.0, n: 'lens_hit' }, { t: 2.0, n: 'glint' }, { t: 2.62, n: 'squeak1' }, { t: 2.9, n: 'stomp' }, { t: 3.04, n: 'throw' },
    { t: 4.0, n: 'face' }, { t: 5.0, n: 'approach' }, { t: 5 + 6 / FPS, n: 'contact' }, { t: 5 + 9 / FPS, n: 'burst' }, { t: 6.9, n: 'pat' }, { t: 7.24, n: 'fear' }, { t: 7.5, n: 'stepback' },
    { t: 8.0, n: 'ticket_up' }, { t: 9.1, n: 'ticket_land' }];
  return { frame, duration: q.get('dbg') === 'poses' ? names.length * 3 : DURATION, cues, SHOTS };
}
