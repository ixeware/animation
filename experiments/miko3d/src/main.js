// Demo: the cold open of ep01 in the Miko look. Seven shots, ~1.4 s each, cut out of story order like an anime hook:
// the ball already flying, Brick winding up, the throw from the floor, Theo's glare, the catch that bursts the ball
// and cracks the floor, Brick's fear, the laundry ticket with the math. Story time (tau) is separate from screen
// time: each shot maps its seconds onto tau with its own speed (slow motion, hit-stop).
import * as THREE from 'three';
import { W, H, FPS, clamp, lerp, inv, seg, ease, track, noise1, pulse, smooth, rng, DEG } from './util.js';
import { LIGHT, setLayer } from './toon.js';
import { Puppet, poseAt, P } from './rig.js';
import { buildTheo, buildBrick } from './chars.js';
import { buildGym, SUN_D } from './gym.js';
import { Ball, Burst, Splinters, DustRing, Shock, Cracks, Ticket, tornSkin, Motes } from './fx.js';
import { blendExpr, EXPR } from './face.js';
import { Post } from './post.js';
import * as OV from './overlay.js';

THREE.ColorManagement.enabled = false;
await Promise.all(['700 64px Caveat', '600 64px Caveat', '64px Anton', '64px "JetBrains Mono"', 'bold 64px "JetBrains Mono"'].map(f => document.fonts.load(f)));

const canvas = document.getElementById('c');
const ov = document.getElementById('ov'), og = ov.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const post = new Post(renderer, W, H);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.03, 120);
camera.layers.enable(1); camera.layers.enable(2);

const gym = buildGym(); scene.add(gym.root);
const theo = buildTheo(); scene.add(theo.root);
const brick = buildBrick(); scene.add(brick.root);
const ball = new Ball(); scene.add(ball.group);
const skin = tornSkin(); scene.add(skin);
const ticket = new Ticket(); scene.add(ticket.mesh);
const cracks = new Cracks(gym.crackCanvas, gym.crackTex);

// ------------------------------------------------------------------------------------------- story timing
const T_IMPACT = 0.32, T_BURST = 0.345;
const THEO_AT = new THREE.Vector3(3.8, 0, 0), BRICK_AT = new THREE.Vector3(-4.2, 0, 0);

// ------------------------------------------------------------------------------------------- poses
const bs = brick.spec, ts = theo.spec;
const B0 = Puppet.rest(bs), T0 = Puppet.rest(ts);
const BR = {};
BR.ready = P(B0, { x: BRICK_AT.x, z: BRICK_AT.z, rotY: 90, hipsY: -0.03, spine: [4, 0, 0], handR: [-0.3, -0.32, 0.12], handL: [0.3, -0.32, 0.12],
  footR: [-0.17, 0.075, -0.05], footL: [0.17, 0.075, 0.1], yawR: -10, yawL: 10 });
BR.cock = P(BR.ready, { hipsY: -0.07, hipsRot: [0, -30, 0], spine: [-7, -22, -8], chest: [-5, -14, -6], neck: [-4, 20, 4], head: [-6, 44, 8],
  handR: [-0.52, 0.43, -0.3], elbowR: [-1, -0.35, 0.15], palmR: [0.8, 0.4, 0.5],
  handL: [0.62, 0.24, 0.22], elbowL: [0.1, -1, 0.1], palmL: [0.4, -0.2, 1],
  footR: [-0.05, 0.075, -0.4], kneeR: [-0.7, 0, 0.7], yawR: -65, footL: [0.06, 0.075, 0.42], kneeL: [-0.2, 0, 1], yawL: -15 });
BR.load = P(BR.cock, { hipsY: -0.05, hipsRot: [0, -40, 0], spine: [-9, -27, -10], chest: [-6, -17, -7], neck: [-4, 24, 4], head: [-6, 52, 8],
  handR: [-0.6, 0.42, -0.38], footL: [0.06, 0.34, 0.12], toeL: 25, kneeL: [-0.3, 0.2, 1] });
BR.stride = P(BR.load, { hipsY: -0.11, hipsRot: [0, -5, 0], spine: [-2, -28, -6], chest: [-2, -16, -6], neck: [-2, 14, 2], head: [-4, 30, 4],
  handR: [-0.55, 0.52, -0.25], elbowR: [-1, 0.1, -0.1], footL: [0.06, 0.075, 0.72], toeL: 0, kneeL: [-0.1, 0, 1], yawL: -10 });
BR.release = P(BR.stride, { hipsY: -0.13, hipsRot: [0, 32, 0], spine: [16, 18, 6], chest: [10, 12, 4], neck: [-6, -12, 0], head: [-10, -24, -4],
  handR: [-0.62, 0.42, 0.42], elbowR: [-0.5, -0.8, -0.2], palmR: [-0.9, 0, 0.5],
  handL: [0.36, -0.05, -0.12], elbowL: [0.4, 0, -1], palmL: [-1, 0, 0],
  footR: [-0.04, 0.13, -0.4], toeR: 35, yawR: -25, kneeR: [-0.3, 0, 1] });
BR.follow = P(BR.release, { hipsY: -0.15, hipsRot: [0, 42, 0], spine: [32, 26, 8], chest: [16, 14, 4], neck: [-14, -20, 0], head: [-18, -30, -4],
  handR: [0.22, -0.3, 0.32], elbowR: [-0.6, 0.4, -0.6], palmR: [1, 0, 0],
  handL: [0.36, -0.2, -0.3], footR: [-0.02, 0.36, -0.14], toeR: 50, kneeR: [-0.2, 0.2, 1] });
BR.recover = P(BR.ready, { z: BRICK_AT.z, x: BRICK_AT.x + 0.35, hipsY: -0.05, spine: [8, 0, 0], footR: [-0.17, 0.075, 0.05], footL: [0.17, 0.075, 0.25],
  handR: [-0.32, -0.2, 0.2], handL: [0.32, -0.24, 0.16] });
BR.hold = P(BR.recover, { hipsY: -0.04, spine: [6, 0, 0], chest: [4, 0, 0], neck: [12, 0, 0], head: [20, 4, 0],
  handR: [-0.1, 0.06, 0.34], elbowR: [-1, -0.7, -0.3], palmR: [0.6, 1, 0.2],
  handL: [0.1, 0.06, 0.34], elbowL: [1, -0.7, -0.3], palmL: [-0.6, 1, 0.2] });
BR.flinch = P(BR.hold, { hipsY: -0.02, spine: [-4, 0, 0], chest: [-4, 0, 0], neck: [8, 0, 0], head: [14, 0, 0],
  handR: [-0.12, -0.03, 0.3], handL: [0.12, -0.03, 0.3], footL: [0.17, 0.075, 0.12] });

const brickKeys = [
  [-2.0, BR.ready], [-1.35, BR.cock, ease.out], [-0.6, P(BR.cock, { handR: [-0.55, 0.45, -0.33], spine: [-8, -24, -9] })], [-0.42, BR.load, ease.inOut],
  [-0.2, BR.stride, ease.inOut], [0.0, BR.release, ease.in], [0.24, BR.follow, ease.out], [0.95, BR.recover, ease.inOut],
  [1.25, BR.hold, ease.inOut], [1.78, BR.hold], [2.05, BR.flinch, ease.out], [4.0, BR.flinch],
];

const TH = {};
TH.stand = P(T0, { x: THEO_AT.x, z: THEO_AT.z, rotY: -90, hipsY: -0.015, spine: [2, 0, 0], chest: [-1, 0, 0], head: [-3, 0, 0],
  handR: [-0.21, -0.28, 0.05], handL: [0.21, -0.28, 0.05], elbowR: [-0.2, 0, -1], elbowL: [0.2, 0, -1],
  footR: [-0.12, 0.07, 0.0], footL: [0.12, 0.07, 0.03], yawR: -8, yawL: 8 });
TH.catch = P(TH.stand, { handL: [0.14, 0.1, 0.43], elbowL: [0.5, -1, -0.2], palmL: [0, -1, 0.05], bendL: 88, chest: [0, -6, 0], head: [-3, 0, 0] });
const theoKeys = [[-3, TH.stand], [0.18, TH.stand], [0.29, TH.catch, ease.out], [1.45, TH.catch], [2.3, TH.stand, ease.inOut], [5, TH.stand]];

// ------------------------------------------------------------------------------------------- ball path (from the posed hands)
const tmpV = new THREE.Vector3();
function palmPoint(pup, side, out = 0.0) {
  const h = pup.seg['hand' + side];
  h.updateMatrixWorld(true);
  const size = pup === brick ? 1.32 : 1.0;
  const c = h.localToWorld(new THREE.Vector3(0, -0.058 * size, 0));
  const n = new THREE.Vector3(0, 0, 1).transformDirection(h.matrixWorld);
  return c.addScaledVector(n, out);
}
brick.apply(poseAt(brickKeys, 0)); const REL = palmPoint(brick, 'R', ball.R + 0.03);
theo.apply(poseAt(theoKeys, T_IMPACT)); const CATCH = palmPoint(theo, 'L', ball.R + 0.02);
const DIR = CATCH.clone().sub(REL).normalize();

function ballAt(tau) {
  if (tau < 0) { brick.apply(poseAt(brickKeys, tau)); return palmPoint(brick, 'R', ball.R + 0.03); }
  const u = clamp(tau / T_IMPACT);
  const p = REL.clone().lerp(CATCH, u);
  p.y = lerp(REL.y, CATCH.y, ease.out(u)) + 0.05 * Math.sin(Math.PI * u);   // drops early, comes in flat at hand height
  return p;
}

// effects that start at the burst
const burst = new Burst(CATCH, DIR, T_BURST); scene.add(burst.group);
const feetC = new THREE.Vector3(THEO_AT.x, 0, THEO_AT.z + 0.015);
const splinters = new Splinters(feetC, T_BURST + 0.01, { c: new THREE.Vector2(3.2, 0.25), r: 0.55 }); scene.add(splinters.group);
const dustRing = new DustRing(feetC, T_BURST + 0.01, 24, 5); scene.add(dustRing.group);
const shock = new Shock(feetC, CATCH, DIR, T_BURST); scene.add(shock.group);
const motes = new Motes(feetC, T_BURST + 0.2); scene.add(motes.points);
gym.floorU.uCrackRect.value.set(feetC.x, feetC.z, 3.2, 3.2);

// ------------------------------------------------------------------------------------------- shots
const SHOTS = [
  { name: 'ball', t0: 0.0, t1: 1.0, tau: t => 0.1 + t * 0.12 },
  { name: 'brickCU', t0: 1.0, t1: 2.45, tau: t => -1.45 + (t - 1.0) * 0.62 },
  { name: 'wide', t0: 2.45, t1: 3.95, tau: t => -0.78 + (t - 2.45) * 0.62 },
  { name: 'theoCU', t0: 3.95, t1: 4.95, tau: t => 0.15 + (t - 3.95) * 0.06 },
  { name: 'impact', t0: 4.95, t1: 6.5, tau: t => track([[4.95, 0.215], [5.32, 0.32, ease.lin], [5.45, 0.336, ease.lin], [6.5, 1.12, ease.out]], t) },
  { name: 'brickFear', t0: 6.5, t1: 8.0, tau: t => 1.3 + (t - 6.5) },
  { name: 'ticket', t0: 8.0, t1: 10.0, tau: t => 2.55 + (t - 8.0) },
];
export const DURATION = 10;
// the ticket lands flat with its text facing the last camera
const TK_END = new THREE.Vector3(3.36, 0.004, 0.17), TK_START = new THREE.Vector3(3.62, 0.92, 0.1);
const TK_CAM = new THREE.Vector3(2.92, 0.44, 0.38);
const TK_Q = (() => {
  const up = new THREE.Vector3(TK_END.x - TK_CAM.x, 0, TK_END.z - TK_CAM.z).normalize(), n = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(up, n);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, n)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.12));
})();
const T_HIT = 5.32;   // screen time of the impact

function shotAt(t) { return SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1]; }

function setCam(pos, look, fov, roll = 0) {
  camera.position.set(...pos);
  camera.up.set(0, 1, 0);
  camera.lookAt(new THREE.Vector3(...look));
  camera.rotateZ(roll * DEG);
  camera.fov = fov; camera.updateProjectionMatrix();
}
function shake(t, t0, amp, dur = 0.45) {
  const k = t < t0 ? 0 : Math.exp(-(t - t0) / dur * 3);
  if (k < 0.001) return;
  camera.position.x += noise1(t * 38, 1) * amp * k; camera.position.y += noise1(t * 41, 2) * amp * k; camera.position.z += noise1(t * 35, 3) * amp * k * 0.5;
  camera.rotateZ(noise1(t * 30, 4) * amp * 0.6 * k);
}
function project(v) { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H, p.z]; }

// lighting presets per shot (key from the windows, rim cheated per angle)
function light(key, rim, rimCol = [1.0, 0.82, 0.55], fog = [14, 46, 0.55]) {
  LIGHT.uLightDir.value.set(...key).normalize();
  LIGHT.uRimDir.value.set(...rim).normalize();
  LIGHT.uRimCol.value.setRGB(...rimCol);
  LIGHT.uFogNear.value = fog[0]; LIGHT.uFogFar.value = fog[1]; LIGHT.uFogAmt.value = fog[2];
}

// ------------------------------------------------------------------------------------------- frame
const blobs = gym.floorU.uBlob.value, blobA = gym.floorU.uBlobA.value;
function setBlobs() {
  const list = [];
  const sh = new THREE.Vector2(SUN_D.x, SUN_D.z).normalize().multiplyScalar(0.06);
  for (const [pup, big] of [[theo, 0.3], [brick, 0.36]]) {
    for (const k of ['R', 'L']) {
      const f = pup.seg['foot' + k]; const p = f.getWorldPosition(new THREE.Vector3());
      const lift = clamp(1 - (p.y - pup.spec.ankleY) / 0.4);
      const fwd = new THREE.Vector3(0, 0, 0.12).applyQuaternion(f.getWorldQuaternion(new THREE.Quaternion()));
      list.push([p.x + fwd.x + sh.x, p.z + fwd.z + sh.y, 0.17, 0.17, 0.75 * lift]);
    }
    const hp = pup.hips.getWorldPosition(new THREE.Vector3());
    list.push([hp.x + sh.x * 3, hp.z + sh.y * 3, big, big * 0.8, 0.45]);
  }
  if (ticket.mesh.visible) { const p = ticket.mesh.position; list.push([p.x + 0.01, p.z - 0.01, 0.085, 0.11, 0.55 * clamp(1 - p.y / 0.4)]); }
  for (const b of gym.balls) list.push([b.position.x + 0.03, b.position.z - 0.05, 0.16, 0.13, 0.6]);
  for (let i = 0; i < 10; i++) {
    const l = list[i];
    if (l) { blobs[i].set(l[0], l[1], l[2], l[3]); blobA[i] = l[4]; } else blobA[i] = 0;
  }
}

function renderFrame(t) {
  const shot = shotAt(t);
  const tau = shot.tau(t);
  const ls = t - shot.t0, len = shot.t1 - shot.t0, u = ls / len;

  // ---- characters
  brick.apply(poseAt(brickKeys, tau));
  // a little life on top of the keys: trembling arm while loaded, breathing
  if (tau < -0.4) brick.chest.rotation.z += noise1(tau * 18, 9) * 0.01;
  theo.apply(poseAt(theoKeys, tau));
  const sink = 0.022 * seg(tau, T_BURST, T_BURST + 0.08, ease.out);
  theo.root.position.y = -sink;
  theo.chest.scale.setScalar(1 + 0.008 * Math.sin(tau * 2.4));
  // hair and hood shiver after the impact (secondary motion; the body itself does not move an inch)
  const shiver = tau > T_BURST ? Math.exp(-(tau - T_BURST) * 4.5) : 0;
  for (const s of theo.spikes) {
    s.quaternion.copy(s.userData.q0);
    s.rotateX(Math.sin((tau - T_BURST) * 55 + s.userData.ph) * 0.16 * shiver);
    s.rotateZ(Math.cos((tau - T_BURST) * 47 + s.userData.ph) * 0.12 * shiver);
  }
  theo.hood.position.z = -0.035 - 0.015 * shiver * Math.sin(tau * 60);

  // ---- faces
  let te = blendExpr('calm', 'glare', seg(tau, -0.5, 0.16));
  te = blendExpr(te, 'glareHard', seg(tau, 0.2, 0.3));
  te.redDot = shot.name === 'theoCU' ? seg(tau, 0.15, 0.21) : 0;
  theo.face.set(te);
  let be;
  if (tau < -0.3) be = blendExpr('smug', 'smug', 0);
  else if (tau < 0.6) be = blendExpr('smug', 'effort', seg(tau, -0.3, -0.05) * (1 - seg(tau, 0.25, 0.6)));
  else if (tau < 1.75) be = blendExpr('smug', 'doubt', seg(tau, 1.2, 1.6));
  else be = blendExpr('doubt', 'fear', seg(tau, 1.75, 1.92, ease.out));
  be.lookY = tau > 1.2 && tau < 1.75 ? -0.9 : tau >= 1.75 ? 0.25 : 0;
  be.sweat = tau > 1.9 ? seg(tau, 1.9, 2.05) : 0;
  be.sweatY = seg(tau, 2.0, 2.8);
  be.blink = tau > 1.4 && tau < 1.47 ? 1 : 0;
  brick.face.set(be);

  // ---- ball, smear copies, burst
  const flying = tau < T_IMPACT;
  ball.mesh.visible = tau < T_BURST;
  const bp = ballAt(Math.min(tau, T_IMPACT));
  brick.apply(poseAt(brickKeys, tau));   // ballAt may have re-posed Brick for a hand position
  ball.mesh.position.copy(bp);
  ball.mesh.rotation.set(0, 0, 0);
  if (tau >= 0) ball.mesh.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1).cross(DIR).normalize().negate(), tau * 95);
  if (tau >= T_IMPACT && tau < T_BURST) {             // squash against the palm
    const k = seg(tau, T_IMPACT, T_BURST, ease.out);
    ball.mesh.position.addScaledVector(DIR, 0.03 * k);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), DIR);
    ball.mesh.quaternion.copy(q);
    ball.mesh.scale.set(1 - 0.5 * k, 1 + 0.35 * k, 1 + 0.35 * k);
  } else ball.mesh.scale.setScalar(1);
  const ghostOn = tau > 0.0 && tau < T_IMPACT && shot.name !== 'theoCU';
  ball.ghosts.forEach((g, i) => {
    const tt = tau - (i + 1) * 0.011;
    g.visible = ghostOn && tt > 0;
    if (!g.visible) return;
    g.position.copy(ballAt(tt)); g.rotation.copy(ball.mesh.rotation);
    g.material.uniforms.uOpacity.value = 0.34 * (1 - i / ball.ghosts.length);
    g.scale.setScalar(1 - i * 0.03);
  });
  brick.apply(poseAt(brickKeys, tau));
  burst.update(tau);
  splinters.update(tau);
  dustRing.update(tau, camera);
  shock.update(tau);
  motes.update(tau);
  cracks.draw(seg(tau, T_BURST, T_BURST + 0.14, ease.out));
  gym.floorU.uCrackOn.value = tau > T_BURST ? 1 : 0;

  // the torn skin in Brick's hands (shot 6 on), the ticket falling from Theo's pocket (shot 7)
  skin.visible = tau > 1.0;
  if (skin.visible) {
    const a = palmPoint(brick, 'R', 0.05), b = palmPoint(brick, 'L', 0.05);
    skin.position.copy(a).lerp(b, 0.5).add(new THREE.Vector3(0, 0.03, 0));
    skin.rotation.set(0.1, 0.6, -0.3);
  }
  {
    const t0 = 2.5, t1 = 3.5, k = clamp((tau - t0) / (t1 - t0));
    ticket.mesh.visible = tau > t0 - 0.1;
    const p = TK_START.clone().lerp(TK_END, ease.inOut(k));
    p.x += Math.sin(k * 9.5) * 0.08 * (1 - k); p.z += Math.cos(k * 7.0) * 0.06 * (1 - k);
    p.y = lerp(TK_START.y, TK_END.y, 1 - Math.pow(1 - k, 1.2));
    ticket.mesh.position.copy(p);
    const flutter = 1 - ease.out(k);
    const wob = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(k * 11) * 1.1 * flutter, Math.cos(k * 8) * 0.9 * flutter, Math.sin(k * 6) * 0.8 * flutter + 1.6 * flutter));
    ticket.mesh.quaternion.copy(TK_Q).multiply(wob);
    ticket.bend(0.22 * flutter * Math.sin(k * 14) + 0.015);
  }

  gym.crowd.uTime.value = tau + 10;
  gym.rays.material.uniforms.uTime.value = t;
  gym.dust.mat.uniforms.uTime.value = t;

  // ---- camera, light and post per shot
  let po = { dof: 0, bloom: 0.55, thresh: 0.95, exposure: 1.0, vig: 0.38, ca: 0.006, grain: 0.022, seed: Math.floor(t * FPS) % 97 };
  OV.clear(og, W, H);
  const boil = Math.floor(t * FPS / 2);
  light([-0.3, 0.62, 0.72], [0.7, 0.3, -0.6]);
  switch (shot.name) {
    case 'ball': {
      const off = new THREE.Vector3(lerp(0.78, 0.44, ease.out(u)), lerp(0.03, 0.06, u), lerp(0.33, 0.24, u));
      const cpos = bp.clone().add(off);
      const look = bp.clone().add(new THREE.Vector3(-0.5, 0.02, -0.06));
      setCam(cpos.toArray(), look.toArray(), 42, lerp(-8, -4, u));
      shake(t, 0, 0.012, 4);
      light([-0.2, 0.7, 0.68], [-0.8, 0.3, -0.4], [1.0, 0.85, 0.6]);
      const [bx, by] = project(bp);
      po.zoom = { x: bx / W, y: 1 - by / H, amt: 0.16 };
      po.dof = 3;
      OV.radialLines(og, W, H, { cx: bx, cy: by, n: 70, seed: boil, r0: 260, r1: 1500, wMax: 7, alpha: 0.55 });
      OV.streaks(og, W, H, { seed: boil, n: 26, angle: Math.atan2(by - H / 2, bx - W / 2) + Math.PI, alpha: 0.35, len: 600 });
      break;
    }
    case 'brickCU': {
      setCam([lerp(-3.4, -3.56, ease.inOut(u)), lerp(1.47, 1.5, u), lerp(0.45, 0.37, ease.inOut(u))], [-4.14, 1.69, 0.02], 34, lerp(-5, -8, u));
      light([-0.15, 0.55, 0.82], [-0.85, 0.45, -0.25], [1.0, 0.8, 0.5]);
      po.dof = 7;
      if (ls < 0.22) OV.focusLines(og, W, H, { seed: boil, n: 120, inner: 0.78, alpha: 0.85 * (1 - ls / 0.22) });
      break;
    }
    case 'wide': {
      setCam([lerp(5.4, 5.15, ease.inOut(u)), lerp(0.32, 0.37, u), lerp(0.92, 0.85, u)], [-4.0, lerp(1.0, 1.08, u), -0.2], 31, lerp(2.5, 1.5, u));
      light([-0.3, 0.62, 0.72], [-0.75, 0.35, 0.3], [1.0, 0.85, 0.6]);
      break;
    }
    case 'theoCU': {
      setCam([lerp(2.82, 3.04, ease.out(u)), lerp(1.34, 1.37, u), lerp(0.2, 0.16, u)], [3.8, 1.46, 0.0], 34, lerp(1.5, 0.5, u));
      light([-0.2, 0.55, 0.8], [0.85, 0.35, -0.4], [1.0, 0.82, 0.55]);
      po.dof = 9;
      OV.focusLines(og, W, H, { seed: boil, n: 150, inner: 0.74, alpha: 0.9 });
      break;
    }
    case 'impact': {
      const pre = t < T_HIT;
      setCam([lerp(2.0, 2.15, ease.out(u)), lerp(0.55, 0.6, u), lerp(1.7, 1.55, ease.out(u))], [3.62, 0.86, 0.0], 44, -3);
      shake(t, T_HIT, 0.06, 0.5);
      light([-0.25, 0.6, 0.76], [0.4, 0.3, -0.85], [1.0, 0.84, 0.6]);
      const [hx, hy] = project(CATCH);
      if (t >= T_HIT && t < T_HIT + 0.034) { po.flash = 0.92; po.flashCol = [1, 1, 1]; }
      else if (t >= T_HIT + 0.034 && t < T_HIT + 0.1) { po.flash = 0.35; po.flashCol = [1.0, 0.55, 0.45]; }
      if (t >= T_HIT + 0.03 && t < T_HIT + 0.2) OV.burstStar(og, hx, hy, 260 + 500 * (t - T_HIT), boil, (t - T_HIT - 0.03) / 0.17);
      if (t >= T_HIT && t < T_HIT + 0.55) {
        const k = (t - T_HIT) / 0.55;
        OV.impactStrokes(og, W, H, { cx: hx, cy: hy, seed: boil, n: 28, k: 1 - k, alpha: 1 - k * k });
        if (k < 0.5) OV.radialLines(og, W, H, { cx: hx, cy: hy, n: 60, seed: boil + 7, r0: 120 + 600 * k, r1: 1400, wMax: 9, alpha: 0.6 * (1 - k * 2) });
      }
      if (pre) OV.streaks(og, W, H, { seed: boil, n: 18, angle: 0.05, alpha: 0.25, len: 500 });
      break;
    }
    case 'brickFear': {
      setCam([lerp(-2.36, -2.52, ease.inOut(u)), lerp(1.26, 1.3, u), lerp(-0.46, -0.38, u)], [-3.85, 1.5, 0.0], 34, lerp(3, 4.5, u));
      light([-0.1, 0.5, 0.86], [-0.6, 0.4, 0.7], [1.0, 0.86, 0.62]);
      po.dof = 7;
      if (tau > 1.78) {
        const hp = brick.head.localToWorld(new THREE.Vector3(0.1, 0.22, 0.0));
        const [sx, sy] = project(hp);
        OV.surpriseMarks(og, sx, sy, 90, seg(tau, 1.78, 1.9), -1);
      }
      break;
    }
    case 'ticket': {
      const e = ease.inOut(seg(ls, 0.15, 1.55));
      const c0 = new THREE.Vector3(2.55, 0.34, 0.85), l0 = new THREE.Vector3(3.7, 0.16, 0.08);
      const c1 = TK_CAM.clone().lerp(TK_END, 0.18), l1 = new THREE.Vector3(3.42, 0.03, 0.15);
      setCam(c0.clone().lerp(c1, e).toArray(), l0.clone().lerp(l1, e).toArray(), lerp(40, 34, e), lerp(-3, 0, e));

      light([-0.3, 0.7, 0.65], [0.7, 0.4, -0.6], [1.0, 0.85, 0.6]);
      break;
    }
  }
  setBlobs();
  post.render(scene, camera, po);
}

// ---- hooks for render.mjs
window.DURATION = DURATION;
window.renderFrame = (t) => { renderFrame(t); return true; };
window.SHOTS = SHOTS.map(s => [s.name, s.t0, s.t1]);
window.READY = true;
window.dbg = { THREE, theo, brick, camera, scene, renderFrame, post, gym };
