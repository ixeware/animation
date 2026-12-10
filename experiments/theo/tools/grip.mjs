// Grip solver: finger curl and a thumb pose that close a hand round a prop without going inside it.
//   node tools/grip.mjs --r 0.034 --y 0.065 [--hand 1.0] [--chunky 1.08] [--x0 -0.055 --x1 0.145]
// The prop is a cylinder along the hand's x axis (fingers +y, palm +z), radius r, centre height y, laid against the palm.
// Prints its z, the curl for the pose (curlR/curlL: [thumb, index, middle, ring, pinky]) and thumbR/thumbL ([x, y, z, bend]
// in degrees, see Hand.curl in engine/rig.js). The chain below copies Hand's joints: keep them in step.
import * as THREE from 'three';
const DEG = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t;
export function chain(scale = 1, chunky = 1) {
  const inner = new THREE.Group(); inner.scale.setScalar(scale);
  const fx = [0.031, 0.0105, -0.0105, -0.031], fy = [0.094, 0.099, 0.095, 0.086], fl = [0.072, 0.081, 0.075, 0.058], fr = [0.0108, 0.0112, 0.0108, 0.0098];
  const fingers = [];
  for (let k = 0; k < 4; k++) {
    const L = fl[k], r = fr[k] * chunky, l0 = L * 0.44, l1 = L * 0.31, l2 = L * 0.27;
    const j0 = new THREE.Group(); j0.position.set(fx[k], fy[k], 0); inner.add(j0);
    const j1 = new THREE.Group(); j1.position.y = l0; j0.add(j1); const j2 = new THREE.Group(); j2.position.y = l1; j1.add(j2);
    fingers.push({ js: [j0, j1, j2], seg: [[j0, l0, r, r * 0.96], [j1, l1, r * 0.96, r * 0.9], [j2, l2, r * 0.9, r * 0.82]] });
  }
  const t0 = new THREE.Group(); t0.position.set(0.036, 0.026, 0.008); inner.add(t0);
  const t1 = new THREE.Group(); t1.position.y = 0.044; t0.add(t1);
  const thumb = { js: [t0, t1], seg: [[t0, 0.044, 0.0135 * chunky, 0.0125 * chunky], [t1, 0.034, 0.0125 * chunky, 0.0105 * chunky]] };
  const curl = c => {
    const sp = [10, 3, -4, -11];
    fingers.forEach(({ js: [j0, j1, j2] }, k) => { const v = c[k + 1]; j0.rotation.set(v * 82 * DEG, 0, -sp[k] * 0.3 * DEG); j1.rotation.x = v * 100 * DEG; j2.rotation.x = v * 72 * DEG; });
    const t = c[0]; t0.rotation.set(lerp(8, 52, t) * DEG, lerp(-12, -38, t) * DEG, lerp(-52, -30, t) * DEG, 'ZYX'); t1.rotation.x = lerp(8, 58, t) * DEG;
    inner.updateMatrixWorld(true);
  };
  return { inner, fingers, thumb, curl, scale };
}
// worst penetration (m, > 0 = inside) of one digit into a solid given by its signed distance sd(p) (< 0 inside)
export function pen(digit, sd, scale) {
  let worst = -1; const p = new THREE.Vector3();
  for (const [j, l, r0, r1] of digit.seg) for (let i = 0; i <= 8; i++) { const u = i / 8; p.set(0, l * u, 0).applyMatrix4(j.matrixWorld); worst = Math.max(worst, (r0 + (r1 - r0) * u) * scale - sd(p)); }
  return worst;
}
// largest curl of each finger that keeps it out of the solid
export function solveFingers(h, sd, { gap = 0.0005, base = [0.25, 0.3, 0.3, 0.35, 0.4], max = 1 } = {}) {
  const out = base.slice();
  for (let k = 1; k < 5; k++) { let best = 0; for (let v = 0; v <= max + 1e-9; v += 0.01) { const c = base.slice(); c[k] = v; h.curl(c); if (pen(h.fingers[k - 1], sd, h.scale) > -gap) break; best = v; } out[k] = +best.toFixed(2); }
  return out;
}
// a thumb pose that touches the solid (0.3-3 mm off it) with its tip as far round the front (+z) as it gets, below the centre
export function solveThumb(h, sd, { yc, r }) {
  const [t0, t1] = h.thumb.js, tip = new THREE.Vector3(); let best = null;
  for (let rx = -10; rx <= 90; rx += 5) for (let ry = -60; ry <= 30; ry += 5) for (let rz = -100; rz <= -20; rz += 5) for (const b of [0, 15, 30, 45, 60]) {
    t0.rotation.set(rx * DEG, ry * DEG, rz * DEG, 'ZYX'); t1.rotation.x = b * DEG; h.inner.updateMatrixWorld(true);
    const p = pen(h.thumb, sd, h.scale); if (p > -0.0003 || p < -0.003) continue;
    tip.set(0, 0.034, 0).applyMatrix4(t1.matrixWorld); if (tip.x < 0.04 || tip.y > yc || tip.y < yc - r - 0.02) continue;
    if (!best || tip.z > best.z) best = { z: tip.z, thumb: [rx, ry, rz, b] };
  }
  return best && best.thumb;
}
export const cylX = (yc, zc, R, x0 = -1, x1 = 1) => p => {
  const radial = Math.hypot(p.y - yc, p.z - zc) - R, ax = Math.max(x0 - p.x, p.x - x1);
  return ax > 0 ? Math.hypot(Math.max(radial, 0), ax) : radial;
};
if (import.meta.url === `file://${process.argv[1]}`) {
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : +a[i + 1]; };
  const r = opt('r', 0.034), yc = opt('y', 0.065), hand = opt('hand', 1), chunky = opt('chunky', 1.08);
  const h = chain(hand, chunky), zc = 0.017 * chunky * hand + r - 0.001, sd = cylX(yc, zc, r, opt('x0', -0.055), opt('x1', 0.145));
  console.log(JSON.stringify({ pos: [opt('x', 0.045), yc, +zc.toFixed(4)], curl: solveFingers(h, sd).map((v, i) => i ? v : 0), thumb: solveThumb(h, sd, { yc, r }) }));
}
