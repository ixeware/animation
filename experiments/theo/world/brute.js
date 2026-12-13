// The rival for flying fights (clash10): a giant drawn the way the reference style draws its villains, far fuller than
// anyone at school. Bare chest with the muscles both modelled and cut in ink (pecs, sternum, abs, serratus, the iliac
// lines, collarbones, shoulder blades), arms with a biceps peak and veins, cloth wraps on the wrists, huge hands with
// knuckles and nails, a comic face (glowing eyes, wrinkles, a cleft chin, the shadow of a shaved beard) under a buzz cut
// with a widow's peak. Our own character: no mane, no scar, no suit.
//   const b = makeBrute(); b.setFace(BRUTE.roar); b.fig.pose(...); b.update(t, { blink });
import * as THREE from 'three';
import { toonMat, part } from '../engine/toon.js';
import { tube, ellipsoid, sculpt, prof, cyl, rbox } from '../engine/geo.js';
import { inkLine, limbPoint } from '../engine/drawn.js';
import { makePerson, drawFace } from './people.js';
import { lerp, clamp, smooth, DEG, TAU, srand, rr } from '../engine/util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sm = (a, b, x) => smooth(clamp((x - a) / (b - a)));
const SKIN = '#B98A72', HAIR = '#211A1E', INKC = '#2A1418';

// ---- the trunk ------------------------------------------------------------------------------------------------------------
// chest frame: y up from the chest joint, +Z front. Half width X(y) and half depth Z(y) of a squared section that flares at the
// lats and narrows to the waist; the muscles are pushed out of the front and the back
const XY = [[-0.5, 0.172], [-0.4, 0.19], [-0.25, 0.2], [-0.1, 0.222], [0.02, 0.262], [0.13, 0.302], [0.22, 0.318], [0.29, 0.304], [0.33, 0.27], [0.36, 0.2]];
const ZY = [[-0.5, 0.128], [-0.4, 0.138], [-0.25, 0.142], [-0.1, 0.148], [0.02, 0.163], [0.13, 0.178], [0.22, 0.172], [0.29, 0.156], [0.33, 0.136], [0.36, 0.1]];
const TY = [[-1, -0.5], [-0.8, -0.46], [-0.4, -0.27], [0, -0.06], [0.4, 0.16], [0.75, 0.3], [1, 0.36]];
const EXP = 2.7;      // superellipse: squarer than an ellipse
const ROWS = [-0.36, -0.25, -0.16, -0.075, 0.005];      // the tendinous lines of the abs
function pecs(ax, y) {
  const v = sm(0.055, 0.095, y) * (1 - sm(0.25, 0.335, y)), h = sm(0.012, 0.042, ax) * (1 - sm(0.215, 0.29, ax));
  return 0.044 * v * h * (0.55 + 0.45 * (1 - sm(0.1, 0.28, y)));
}
function abs(ax, y) {
  if (y > ROWS[4] || y < ROWS[0] || ax > 0.125) return 0;
  let k = 0; while (k < ROWS.length - 2 && y > ROWS[k + 1]) k++;
  const vy = Math.pow(Math.sin(Math.PI * clamp((y - ROWS[k]) / (ROWS[k + 1] - ROWS[k]))), 0.5), vx = Math.pow(Math.sin(Math.PI * clamp((ax - 0.008) / 0.112)), 0.5);
  return 0.015 * vy * vx * (k === 0 ? 0.55 : 1);
}
const front = (x, y) => { const ax = Math.abs(x); return pecs(ax, y) + abs(ax, y) - 0.006 * (1 - sm(0.0, 0.02, ax)) * sm(-0.4, 0.3, y); };
const back = (x, y) => { const ax = Math.abs(x); return 0.022 * Math.exp(-(((ax - 0.13) / 0.075) ** 2) - (((y - 0.15) / 0.11) ** 2)) - 0.009 * (1 - sm(0.0, 0.03, ax)); };
// a point of the trunk at angle th round it (0 = front) and height y; off: pushed out (a waistband over it)
function trunkAt(th, y, off = 0) {
  const s = Math.sin(th), c = Math.cos(th), X = prof(XY, y) + off, Z = prof(ZY, y) + off;
  const x = X * Math.sign(s) * Math.pow(Math.abs(s), 2 / EXP); let z = Z * Math.sign(c) * Math.pow(Math.abs(c), 2 / EXP);
  if (off < 0.004) z += c > 0 ? front(x, y) * sm(0.25, 0.7, c) : -back(x, y) * sm(0.3, 0.8, -c);
  return V(x, y, z);
}
function trunkGeo(t0 = -1, t1 = 1, off = 0) {
  return sculpt(d => {
    const lat = Math.asin(clamp(d.y, -1, 1)) / (Math.PI / 2), t = lerp(t0, t1, (lat + 1) / 2), p = trunkAt(Math.atan2(d.x, d.z), prof(TY, t), off);
    const k = smooth(clamp(Math.hypot(d.x, d.z) / 0.3)); p.x *= k; p.z *= k; return p;
  }, 72, 64);
}
// a point on the front (x across, y up) and its normal, for lines drawn on the trunk; side -1: the back
function onTrunk(x, y, side = 1, lift = 0.0015) {
  const X = prof(XY, y), s = clamp(Math.sign(x) * Math.pow(Math.min(1, Math.abs(x) / X), EXP / 2), -1, 1), th = side > 0 ? Math.asin(s) : Math.PI - Math.asin(s);
  const p = trunkAt(th, y), e = 0.004, px = trunkAt(th + e, y), py = trunkAt(th, y + e), n = px.sub(p).cross(py.sub(p)).normalize();
  if (n.dot(V(Math.sin(th), 0, Math.cos(th))) < 0) n.negate();
  return [p.addScaledVector(n, lift), n];
}
// a smooth stroke through [x, y] points on the trunk
function trunkLine(keys, o = {}, side = 1) {
  const pts = [], nor = [], n = Math.max(8, keys.length * 6);
  const crv = new THREE.CatmullRomCurve3(keys.map(([x, y]) => V(x, y, 0)), false, 'centripetal');
  for (let i = 0; i <= n; i++) { const q = crv.getPoint(i / n), [p, nn] = onTrunk(q.x, q.y, side, o.lift ?? 0.0015); pts.push(p); nor.push(nn); }
  return inkLine(pts, nor, o);
}

// ---- muscular arms: a tube with a radius that follows the muscles (the drawn lines read it through userData.limb.rad) -----------
const bump = (u, c, w) => Math.exp(-(((u - c) / w) ** 2));
function muscleLimb(L, rad, n = 16) {
  const pts = [], r = [];
  for (let i = 0; i < n; i++) { const u = i / (n - 1); pts.push(V(0, u * L, 0)); r.push(rad(u)); }
  const g = tube(pts, r, { seg: 20, up: V(1, 0, 0) });
  g.userData.limb = { L, r0: rad(0), r1: rad(1), bulge: 0, sx: 1, sz: 1, rad };
  return g;
}
const upperR = u => lerp(0.112, 0.09, u) + 0.024 * bump(u, 0.56, 0.24) + 0.008 * bump(u, 0.2, 0.15);
const foreR = u => lerp(0.094, 0.06, u) + 0.018 * bump(u, 0.2, 0.22) - 0.006 * bump(u, 0.95, 0.1);
// a line along a limb with a wander (a vein), or round it
function limbPath(d, fn, o, n = 22) {
  const pts = [], nor = [];
  for (let i = 0; i <= n; i++) { const [u, a] = fn(i / n), [p, q] = limbPoint(d, clamp(u, 0, 1), a, o.lift ?? 0.0012); pts.push(p); nor.push(q); }
  return inkLine(pts, nor, o);
}

// ---- the face -------------------------------------------------------------------------------------------------------------------
// expressions: the base face of world/people.js (brows, eyes, mouth, teeth) plus the comic detail drawn round it
const BF = { browIn: 0.14, browOut: 0.42, eyeH: 0.068, eyeW: 0.128, iris: 0.05, pupil: 0.016, lookX: 0, lookY: 0, lidDrop: 0.32, mw: 0.33, my: -0.6, smile: -0.04, open: 0.0, teeth: 1, skew: 0, sweat: 0, gloom: 0, wob: 0, crease: 1, tilt: 0.07, glow: 1, vein: 1 };
export const BRUTE = {
  roar: { ...BF, open: 0.2, mw: 0.35, smile: -0.05, eyeH: 0.075 },
  grit: { ...BF, open: 0.065, mw: 0.37, smile: -0.025, eyeH: 0.062 },
  smirk: { ...BF, browIn: 0.24, browOut: 0.38, eyeH: 0.07, lidDrop: 0.42, mw: 0.27, smile: 0.07, skew: 0.05, open: 0.055, tilt: 0.05, vein: 0 },
  strain: { ...BF, browIn: 0.1, browOut: 0.45, eyeH: 0.05, mw: 0.37, open: 0.11, smile: -0.06, sweat: 0.5 },
};
const LOOK = { iris: '#FFC03A', irisRim: '#C23A0A', brow: HAIR, browW: 1.55, scar: false };
const base = drawFace(LOOK);
const line = (g, pts, w, col = 'rgba(42,20,24,0.78)') => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(...pts[0]); if (pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]); else if (pts.length === 4) g.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); else g.lineTo(...pts[1]); g.stroke(); };
function drawBrute(g, E) {
  const r = srand(17), op = E.open;
  // the shadow of a shaved beard: jaw, chin and upper lip, a cool grey with grain (under the features)
  g.save(); const jaw = new Path2D(); jaw.moveTo(-0.78, -0.12); jaw.quadraticCurveTo(-0.8, -0.62, -0.42, -0.9); jaw.quadraticCurveTo(0, -1.08, 0.42, -0.9); jaw.quadraticCurveTo(0.8, -0.62, 0.78, -0.12);
  jaw.lineTo(0.6, -0.16); jaw.quadraticCurveTo(0.5, -0.5, 0.22, -0.4); jaw.quadraticCurveTo(0, -0.37, -0.22, -0.4); jaw.quadraticCurveTo(-0.5, -0.5, -0.6, -0.16); jaw.closePath();
  g.clip(jaw); g.fillStyle = 'rgba(52,58,84,0.3)'; g.fillRect(-1, -1.1, 2, 1.1);
  g.fillStyle = 'rgba(28,24,36,0.42)'; for (let i = 0; i < 1400; i++) { const x = rr(r, -0.8, 0.8), y = rr(r, -1.05, -0.12); g.fillRect(x, y, 0.009, 0.013); }
  g.restore();
  base(g, E);
  const w = 0.013;
  // forehead: three wavy lines, pulled down in the middle by the frown
  for (const [y, sp] of [[0.56, 0.36], [0.65, 0.31], [0.735, 0.24]]) for (const s of [-1, 1]) line(g, [[s * 0.06, y - 0.03 * E.crease], [s * sp * 0.5, y + 0.02], [s * sp, y - 0.012]], w * 0.9);
  // the frown between the brows, crow's feet, bags under the eyes
  if (E.crease > 0.5) for (const s of [-1, 1]) { line(g, [[s * 0.05, 0.19], [s * 0.035, 0.27], [s * 0.05, 0.36]], w * 1.1); line(g, [[s * 0.1, 0.17], [s * 0.085, 0.22]], w * 0.8); }
  for (const s of [-1, 1]) {
    for (const [dy, l] of [[0.02, 0.1], [0.07, 0.085], [-0.03, 0.08]]) line(g, [[s * 0.53, 0.05 + dy * 0.6], [s * (0.53 + l), 0.05 + dy * 1.6]], w * 0.75);
    line(g, [[s * 0.18, -0.1], [s * 0.3, -0.15], [s * 0.44, -0.085]], w * 0.8);
    // nasolabial folds, deep when he roars; the jaw muscle; hatching on the cheekbone
    line(g, [[s * 0.15, -0.27], [s * (0.3 + op * 0.4), -0.38], [s * (0.36 + op * 0.3), -0.66 - op * 0.3]], w * 1.35);
    line(g, [[s * 0.62, -0.38], [s * 0.6, -0.5], [s * 0.55, -0.64]], w * 0.8);
    for (let k = 0; k < 5; k++) line(g, [[s * (0.44 + k * 0.035), -0.16 - k * 0.01], [s * (0.4 + k * 0.035), -0.3 - k * 0.012]], w * 0.7, 'rgba(60,26,30,0.45)');
  }
  // the cleft chin and the dent of the lower lip
  line(g, [[0, -0.86 - op * 0.5], [0.012, -0.92 - op * 0.5], [0, -0.97 - op * 0.5]], w * 1.2);
  // a vein swelling on his right temple
  if (E.vein > 0.5) { const vc = 'rgba(120,40,52,0.85)'; line(g, [[0.64, 0.5], [0.6, 0.4], [0.66, 0.3], [0.62, 0.2]], w * 1.5, vc); line(g, [[0.62, 0.37], [0.54, 0.31]], w * 1.1, vc); }
  // glowing eyes: light poured over the irises
  if (E.glow > 0.01) { g.save(); g.globalCompositeOperation = 'lighter'; for (const s of [-1, 1]) { const x = s * 0.3 + E.lookX * 0.06, y = 0.045 + E.lookY, gr = g.createRadialGradient(x, y, 0, x, y, 0.2); gr.addColorStop(0, `rgba(255,214,120,${0.75 * E.glow})`); gr.addColorStop(0.35, `rgba(255,140,40,${0.3 * E.glow})`); gr.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = gr; g.fillRect(x - 0.22, y - 0.22, 0.44, 0.44); } g.restore(); }
}

// ---- the builder ------------------------------------------------------------------------------------------------------------------
export function makeBrute() {
  const hairline = th => {
    const a = Math.abs(th); let lat;
    if (a < 8) lat = lerp(27, 31, a / 8); else if (a < 30) lat = lerp(31, 44, (a - 8) / 22); else if (a < 58) lat = lerp(44, 26, (a - 30) / 28); else if (a < 78) lat = lerp(26, -8, (a - 58) / 20);
    else if (a < 104) lat = -8 + 12 * Math.sin((a - 78) / 26 * Math.PI); else lat = lerp(-8, -32, (a - 104) / 76);
    return lat;
  };
  const p = makePerson({
    dims: { hipH: 1.12, hipW: 0.13, hipDrop: -0.05, spine: 0.43, shoulder: [0.305, 0.25, -0.012], neck: [0, 0.365, 0.03], headUp: 0.165, upperArm: 0.4, foreArm: 0.36, thigh: 0.53, shin: 0.5, ankleH: 0.09 },
    HS: 0.152, skin: SKIN, hair: HAIR, hairline, stubble: true, jaw: 0.42, noseK: 1.32, earK: 1.05, look: LOOK, face: BRUTE.grit, rimColor: '#FFD2A6', faceSize: 2048,
    torso: { geo: trunkGeo(), color: SKIN }, neckR: 0.112, neckH: 0.17,
    arms: { r: [0.128, 0.1, 0.062], color: SKIN, upperGeo: L => muscleLimb(L, upperR), foreGeo: L => muscleLimb(L, foreR) },
    pants: '#2E2B36', legR: [0.135, 0.098, 0.072], shoes: { upper: '#2B2730', sole: '#17151B', accent: '#8A2C22', s: 1.5, high: true }, hand: 1.5, handChunky: 1.28,
  });
  p.face.draw = drawBrute;
  const f = p.fig, OL = p.OL, skin = p.skin, d = f.dim;
  // trapezius: from the neck down to the shoulders, and the deltoids over the shoulder balls
  for (const s of [-1, 1]) {
    const tr = part(ellipsoid(0.17, 0.085, 0.11), skin, { outline: OL }); tr.position.set(s * 0.15, 0.335, -0.035); tr.rotation.set(0.15, 0, -s * 0.42); f.chest.add(tr);
    const dl = part(ellipsoid(0.142, 0.15, 0.14), skin, { outline: OL }); dl.position.set(0, 0.035, 0); f['ua' + (s > 0 ? 'L' : 'R')].add(dl);
    tr.userData.inkWith = dl.userData.inkWith = p.torso;      // screen-space ink: the shoulder mass is one shape with the trunk
  }
  // the waist of the trousers over the trunk, a belt with a steel buckle
  const pantsM = toonMat({ color: '#2E2B36', rim: 0.12, rimColor: '#FFD2A6' });
  f.chest.add(part(trunkGeo(-1, -0.58, 0.008), pantsM, { outline: OL }));
  const belt = part(trunkGeo(-0.66, -0.56, 0.02), toonMat({ color: '#3A2620', rim: 0.15 }), { outline: OL }); f.chest.add(belt);
  const buckle = part(rbox(0.11, 0.075, 0.025, 0.01), toonMat({ color: '#B9B4AE', rim: 0.4, spec: 0.5, specSize: 0.95 }), { outline: { w: 0.004, min: 1, max: 3 } });
  const by = prof(TY, -0.61); buckle.position.set(0, by, prof(ZY, by) + 0.025); f.chest.add(buckle);
  // wraps of cloth round the wrists, the turns drawn in ink
  const wrapM = toonMat({ color: '#E6DCCB', rim: 0.15 });
  for (const n of ['L', 'R']) {
    const L = d.foreArm, wr = u => foreR(u) + 0.007, pts = [], rr0 = [];
    for (let i = 0; i < 8; i++) { const u = 0.66 + 0.34 * i / 7; pts.push(V(0, u * L, 0)); rr0.push(wr(u)); }
    const w = part(tube(pts, rr0, { seg: 20, up: V(1, 0, 0) }), wrapM, { outline: OL }); f['fa' + n].add(w);
    const dW = { L, r0: wr(0.66), r1: wr(1), bulge: 0, sx: 1, sz: 1, rad: u => wr(u) + 0.0005 };
    for (let k = 0; k < 5; k++) w.add(limbPath(dW, t => [0.68 + k * 0.064 + t * 0.07, t * TAU * 1.0 + k], { w: 0.0016, min: 0.8, max: 2.4, color: '#5A4A3E', taper: [0.1, 0.1] }, 30));
  }
  // ---- the muscles in ink ----
  const A = { w: 0.0034, min: 1.1, max: 4.2, color: INKC }, Bt = { ...A, w: 0.0022, max: 3 }, Ct = { ...A, w: 0.0016, max: 2.2, color: '#5A2A26' };
  const lines = new THREE.Group(); f.chest.add(lines);
  for (const s of [-1, 1]) {
    lines.add(trunkLine([[s * 0.02, 0.09], [s * 0.09, 0.058], [s * 0.17, 0.068], [s * 0.235, 0.11], [s * 0.272, 0.18]], { ...A, taper: [0.3, 0.4] }));        // under the pec
    lines.add(trunkLine([[s * 0.05, 0.25], [s * 0.12, 0.215], [s * 0.18, 0.2]], { ...Ct, taper: [0.4, 0.5] }));                                                 // its upper head
    lines.add(trunkLine([[s * 0.035, 0.338], [s * 0.13, 0.33], [s * 0.24, 0.338]], { ...Bt, taper: [0.4, 0.5] }));                                               // collarbone
    for (const y of [ROWS[1], ROWS[2], ROWS[3]]) lines.add(trunkLine([[s * 0.012, y + 0.004], [s * 0.06, y - 0.002], [s * 0.112, y + 0.012]], { ...Bt, taper: [0.35, 0.45] }));
    lines.add(trunkLine([[s * 0.128, 0.0], [s * 0.13, -0.12], [s * 0.118, -0.26], [s * 0.1, -0.36]], { ...Bt, taper: [0.4, 0.4] }));                            // edge of the abs
    lines.add(trunkLine([[s * 0.2, -0.2], [s * 0.16, -0.31], [s * 0.1, -0.4]], { ...A, taper: [0.3, 0.6] }));                                                     // iliac line into the belt
    for (let k = 0; k < 3; k++) { const y = -0.02 + k * 0.045; lines.add(trunkLine([[s * 0.232, y], [s * 0.255, y + 0.018], [s * 0.276, y + 0.03]], { ...Bt, taper: [0.5, 0.5] })); }      // serratus
    lines.add(trunkLine([[s * 0.06, 0.27], [s * 0.15, 0.29], [s * 0.21, 0.22], [s * 0.19, 0.09], [s * 0.1, 0.06]], { ...Bt, taper: [0.4, 0.4] }, -1));          // shoulder blade
  }
  lines.add(trunkLine([[0, 0.28], [0, 0.18], [0, 0.085]], { ...Ct, taper: [0.5, 0.3] }));                                                                         // sternum
  lines.add(trunkLine([[0, 0.0], [0, -0.18], [0, -0.38]], { ...Bt, taper: [0.3, 0.3] }));                                                                         // linea alba
  lines.add(trunkLine([[0, 0.3], [0, 0.0], [0, -0.34]], { ...Bt, taper: [0.3, 0.3] }, -1));                                                                       // spine
  // the neck: the two muscles from behind the ears down to the collarbones
  for (const s of [-1, 1]) { const pts = [], nor = []; for (let i = 0; i <= 10; i++) { const t = i / 10, a = s * lerp(1.15, 0.3, t), y = d.neck[1] + 0.13 - 0.15 * t, r = 0.112 + 0.004; pts.push(V(Math.sin(a) * r, y, Math.cos(a) * r + 0.004)); nor.push(V(Math.sin(a), 0, Math.cos(a))); } lines.add(inkLine(pts, nor, { ...Bt, taper: [0.4, 0.4] })); }
  // arms: the deltoid's V, the split of biceps and triceps, the long muscle of the forearm and two veins
  for (const n of ['L', 'R']) {
    const du = { L: d.upperArm, r0: upperR(0), r1: upperR(1), bulge: 0, sx: 1, sz: 1, rad: upperR }, df = { L: d.foreArm, r0: foreR(0), r1: foreR(1), bulge: 0, sx: 1, sz: 1, rad: foreR };
    const ua = f['ua' + n], fa = f['fa' + n];
    ua.add(limbPath(du, t => [0.3 + 0.12 * Math.sin(t * Math.PI), -0.4 + t * 2.4], { ...Bt, taper: [0.4, 0.4] }), limbPath(du, t => [0.3 + 0.12 * Math.sin(t * Math.PI), 2.6 + t * 2.4], { ...Bt, taper: [0.4, 0.4] }));
    for (const a of [0.1, Math.PI + 0.1]) ua.add(limbPath(du, t => [0.42 + 0.46 * t, a + 0.25 * Math.sin(t * Math.PI)], { ...Bt, taper: [0.45, 0.45] }));
    fa.add(limbPath(df, t => [0.04 + 0.55 * t, 1.3 - 0.6 * t], { ...Bt, taper: [0.4, 0.5] }), limbPath(df, t => [0.04 + 0.5 * t, 4.4 + 0.5 * t], { ...Bt, taper: [0.4, 0.5] }));
    for (const [a0, ph] of [[2.2, 0], [5.6, 1.7]]) fa.add(limbPath(df, t => [0.12 + 0.52 * t, a0 + 0.14 * Math.sin(t * 9 + ph)], { ...Ct, w: 0.0019, taper: [0.3, 0.3], lift: 0.0018 }));
  }
  return { ...p, faces: BRUTE };
}
