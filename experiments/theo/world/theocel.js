// Theo as a painted cel figure: the 2.5D look. What makes him ours stays (world/theo.js): the ball of a head, short black
// spikes, heavy lids, the plaster on his cheek, the charcoal track jacket with a wide orange stripe. What is new is how he is
// drawn. He is built to read as one drawing from any side:
//   * the jacket, its shoulders and its stand collar are ONE surface (stacked sections): the shoulder line runs into the collar
//     in one curve, nothing meets at an edge; the head sits on the collar;
//   * a sleeve is two tapered tubes that share the elbow's sphere: no ball, no seam, a point at a bent elbow; the cuff and the
//     hand grow out of it;
//   * every part is coloured from a palette (engine/cel.js): two flat tones with a crisp edge and a warm light that grades over
//     them; the outline is the screen-space ink (engine/ink.js), one even line round every part; the zip, the stripe's edges,
//     the pockets and the folds are thin drawn lines.
//   const h = makeTheoCel(); h.fig.pose(P); h.setFace(THEO.smirk); h.palette(PAL.dusk); h.update(t, { wind }); h.shade(camera)
import * as THREE from 'three';
import { celRig, celMat, celPart, paint, tone, pulled, decalMat } from '../engine/cel.js';
import { sections, surface, limbGeo, limbLine, makeCelHand, range, linspace, sm } from '../engine/celbody.js';
import { Figure } from '../engine/rig.js';
import { tube, prof, bump, bez, ellipsoid } from '../engine/geo.js';
import { FaceDecal, decalGeo, headTex } from '../engine/faces.js';
import { lerp, clamp, smooth, TAU, DEG, noise1 } from '../engine/util.js';
import { drawTheoFace, THEO } from './theo.js';
import { inkLine as inkLineOf } from '../engine/drawn.js';

export { THEO };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- palettes: per material { c: [lit, shadow], ...tones (engine/cel.js tone()) }; all: tones of every material ----------------
export const PAL = {
  // blue hour on the street: a cool sky light from above, lavender shadows, a warm light from the lamps and headlights
  dusk: {
    all: { key: [-0.45, 0.55, 0.7], at: 0.12, soft: 0.003, warmK: 0 },
    head: { c: ['#E7E3E8', '#A7A4C6'], at: -0.02, w: ['#FFF4DE', '#D9B8B4'] }, skin: { c: ['#E4DEE2', '#A39FBF'], w: ['#FFF4DE', '#D9B8B4'] },
    jacket: { c: ['#3B3D4E', '#252637'], w: ['#B08E78', '#6E5A5E'] }, stripe: { c: ['#F0862A', '#A8502F'], w: ['#FFC46E', '#D97A3A'] }, trim: { c: ['#262733', '#1A1A25'], w: ['#7A6660', '#4A3E44'] },
    white: { c: ['#E4E6EE', '#9C9DBD'], w: ['#FFF4DE', '#D9B8B4'] }, pants: { c: ['#2D2F42', '#1D1E2D'], w: ['#8E7667', '#5A4A50'] }, shoe: { c: ['#ECEDF2', '#A4A5C4'], w: ['#FFF4DE', '#D9B8B4'] },
    sole: { c: ['#F0862A', '#A8502F'], w: ['#FFC46E', '#D97A3A'] }, hair: { c: ['#2B2740', '#211D30'], at: 2, w: ['#7A6672', '#3A2F3C'] },
    line: '#14121C', ink: '#15121C', headDrop: [0.0, -0.1],
  },
};

// in the beam of headlights: every lit tone warm and bright, the shadows stay the dusk's; the key is set per shot (towards the lamps)
PAL.beam = {
  all: { key: [1, 0.1, 0.3], at: 0.06, soft: 0.003, warmK: 0 },
  head: { c: ['#FFF4DC', '#A19DC3'], at: 0.0 }, skin: { c: ['#FFF2D8', '#9F9BC0'] },
  jacket: { c: ['#575061', '#252637'] }, stripe: { c: ['#FFB44C', '#A04C30'] }, trim: { c: ['#4B444E', '#191923'] }, white: { c: ['#FFF6E0', '#9A9BBD'] },
  pants: { c: ['#494455', '#1B1C2B'] }, shoe: { c: ['#FFF6E0', '#A0A1C2'] }, sole: { c: ['#FFB44C', '#A04C30'] }, hair: { c: ['#3A3148', '#241F31'], at: 2 },
  line: '#14121C', ink: '#15121C', headDrop: [0.0, -0.1],
};
const _ca = new THREE.Color(), _cb = new THREE.Color();
const mixHex = (a, b, k) => '#' + _ca.set(a).lerp(_cb.set(b), k).getHexString();
// a palette between two (k 0: a, 1: b): colours, steps and keys go over together (the light of a shot that changes)
export function mixPal(a, b, k) {
  const o = { ...a, all: { ...a.all, ...(a.all.key && b.all.key ? { key: a.all.key.map((x, i) => lerp(x, b.all.key[i], k)) } : {}), at: lerp(a.all.at ?? 0, b.all.at ?? 0, k) } };
  for (const m of Object.keys(a)) { const A = a[m], Bm = b[m]; if (!A || !A.c || !Bm) continue; o[m] = { ...A, c: [mixHex(A.c[0], Bm.c[0], k), mixHex(A.c[1], Bm.c[1], k)], ...(A.at != null || Bm.at != null ? { at: lerp(A.at ?? a.all.at ?? 0, Bm.at ?? b.all.at ?? 0, k) } : {}) }; }
  return o;
}

// ---- the shape (chest coordinates: y up from the chest joint, +Z front, +X his left) ---------------------------------------------
export const SHAPE = {
  // the jacket's half-width and half-depth by height: a hem gathered by its band, a boxy body, sloping shoulders, the collar
  BX: [[-0.335, 0.124], [-0.31, 0.128], [-0.27, 0.126], [-0.18, 0.121], [-0.08, 0.124], [0.0, 0.133], [0.05, 0.142], [0.082, 0.147], [0.1, 0.144], [0.114, 0.133], [0.128, 0.11],
    [0.141, 0.087], [0.152, 0.073], [0.162, 0.066], [0.172, 0.063], [0.215, 0.061]],
  BZ: [[-0.335, 0.096], [-0.31, 0.099], [-0.2, 0.094], [-0.05, 0.093], [0.05, 0.096], [0.09, 0.091], [0.115, 0.08], [0.13, 0.069], [0.148, 0.06], [0.165, 0.056], [0.215, 0.054]],
  hem: -0.296,                                             // below this the hem's ribbed band
  collar: 0.157,                                           // above this the stand collar, ribbed like the hem
  stripe: [-0.002, 0.066],                                 // the orange stripe across the chest (chest y from, to)
  arm: { sh: 0.05, el: 0.043, wr: 0.036, bi: 0.003, fo: 0.004, cuff: [0.8, 1.0], stripe: [0.2, 0.47] },
  liftX: [0.03, 0.15], liftY: [0.0, 0.08],                 // the shoulder line rides up with a shrug
  follow: 0.35,
};
const BODY_YS = [...range(-0.335, 0.03, 0.0095), ...range(0.03, 0.172, 0.003), ...range(0.172, 0.215, 0.008), 0.215];

export function makeTheoCel({ R = 0.186, o = {} } = {}) {
  const rig = celRig(), P0 = PAL.dusk, SH = SHAPE, PULL = o.headPull ?? 0.06;
  const f = new Figure({ hipH: o.hipH ?? 0.84, hipW: 0.07, hipDrop: -0.035, spine: 0.27, shoulder: [0.152, 0.088, -0.006], neck: [0, 0.2, 0.004], headUp: R * 0.9,
    upperArm: 0.235, foreArm: 0.215, thigh: 0.385, shin: 0.36, ankleH: 0.065 });
  const pc = k => P0[k].c, mk = (k, oo = {}) => celMat(rig, { lit: pc(k)[0], shade: pc(k)[1], headShadow: 0, ...oo });
  const M = { head: mk('head'), skin: mk('skin'), jacket: mk('jacket', { headShadow: 1 }), stripe: mk('stripe', { headShadow: 1 }), trim: mk('trim'), white: mk('white'), pants: mk('pants'), shoe: mk('shoe'), sole: mk('sole'),
    hair: mk('hair') };
  const lines = [], L = m => { lines.push(m); return m; };
  const LN = { w: 0.0034, min: 1.4, max: 5, color: P0.line }, LT = { w: 0.0024, min: 1.1, max: 3.6, color: P0.line }, LB = { w: 0.0046, min: 1.8, max: 7, color: P0.line };

  // ---- jacket: body + shoulders + stand collar, one surface; the stripe is a band of its rings in another colour --------------------
  const X = y => prof(SH.BX, y), Z = y => prof(SH.BZ, y), E = y => lerp(2.7, 2.0, sm(0.08, 0.15, y)), B = surface(X, Z, E);
  const trunkG = sections(BODY_YS, X, Z, E, { seg: 112, dome: [0.012, 0.006] });
  {      // material groups by ring: rings whose lower edge lies in the stripe are orange
    const seg = 112, capSteps = 4, ys = BODY_YS, nRings = ys.length + 2 * capSteps, yOf = i => ys[clamp(i - capSteps, 0, ys.length - 1)];
    let start = 0, cur = -1;
    for (let i = 0; i < nRings - 1; i++) {
      const y = (yOf(i) + yOf(i + 1)) / 2, mi = y > SH.stripe[0] && y < SH.stripe[1] ? 1 : y < SH.hem || y > SH.collar ? 2 : 0;
      if (mi !== cur) { if (cur >= 0) trunkG.addGroup(start, i * seg * 6 - start, cur); start = i * seg * 6; cur = mi; }
    }
    trunkG.addGroup(start, (nRings - 1) * seg * 6 - start, cur);
  }
  const trunk = celPart(trunkG, [M.jacket, M.stripe, M.trim]); f.chest.add(trunk);
  let rest = trunkG.attributes.position.array.slice(); const NV = rest.length / 3, wN = new Float32Array(NV), wL = new Float32Array(NV);
  const liftW = (x, y) => sm(SH.liftX[0], SH.liftX[1], Math.abs(x)) * sm(SH.liftY[0], SH.liftY[1], y);
  for (let i = 0; i < NV; i++) { const x = rest[i * 3], y = rest[i * 3 + 1]; wN[i] = sm(0.15, 0.2, y); wL[i] = liftW(x, y) * (x > 0 ? 1 : -1); }
  const lineG = new THREE.Group(); f.chest.add(lineG);
  const bl = (keys, oo, back = false) => { const m = L(B.line(keys, oo, 0, null, back)), k = keys[keys.length >> 1]; m.userData.liftS = k[0] > 0 ? 1 : -1; m.userData.liftW = liftW(k[0], k[1]); lineG.add(m); return m; };
  const hemY = SH.hem, colY = SH.collar;
  const ring = (y, x0, x1, n = 9) => linspace(x0, x1, n).map(x => [x, y]);
  for (const back of [false, true]) {
    bl(ring(SH.stripe[0], -0.128, 0.128), { ...LN, taper: [0, 0] }, back); bl(ring(SH.stripe[1], -0.136, 0.136), { ...LN, taper: [0, 0] }, back);      // the stripe's edges
    bl(ring(hemY, -0.124, 0.124), { ...LN, taper: [0, 0] }, back);                                                                                         // the hem band
    bl(ring(colY, -0.068, 0.068), { ...LN, taper: [0, 0] }, back);                                                                                          // the collar's seam
  }
  bl([[0.002, 0.212], [0.002, 0.1], [0.0025, -0.1], [0.002, -0.33]], { ...LB, taper: [0, 0] });                                         // the zip
  for (const s of [-1, 1]) {
    bl([[s * 0.062, -0.17], [s * 0.078, -0.205], [s * 0.09, -0.245]], { ...LT, taper: [0.1, 0.2] });                                    // pocket slits
    bl([[s * 0.118, -0.06], [s * 0.1, -0.075], [s * 0.078, -0.078]], { ...LT, taper: [0.1, 0.6] });                                     // a fold at the waist
    bl([[s * 0.12, -0.13], [s * 0.104, -0.14], [s * 0.088, -0.137]], { ...LT, taper: [0.1, 0.6] });
    bl([[s * 0.115, 0.118], [s * 0.106, 0.096], [s * 0.104, 0.074]], { ...LT, taper: [0.2, 0.5] });                                     // the sleeve's seam at the armpit
  }
  // the zip's puller: a small tab under the collar
  const tab = celPart(ellipsoid(0.006, 0.012, 0.004), M.white); tab.position.copy(B.on(0.002, 0.118, 0.004)[0]); tab.userData.inkSkip = true; f.chest.add(tab);

  // ---- trousers and sneakers ----------------------------------------------------------------------------------------------------
  const pel = celPart(ellipsoid(0.108, 0.1, 0.084), M.pants); pel.position.y = -0.035; f.pelvis.add(pel);
  const legs = {};
  for (const n of ['L', 'R']) {
    const thR = u => lerp(0.07, 0.056, u), shR = u => lerp(0.056, 0.05, u) + 0.004 * bump(u, 0.95, 0.12);
    const th = celPart(limbGeo(0.385, thR, { seg: 24 }), M.pants), sh = celPart(limbGeo(0.36, shR, { seg: 24 }), M.pants);
    th.userData.inkJoin = { to: pel, r: 0.12 }; sh.userData.inkJoin = { to: th, r: 0.075 };
    f['th' + n].add(th); f['sh' + n].add(sh);
    const thL = new THREE.Group(), shL = new THREE.Group(); f['th' + n].add(thL); f['sh' + n].add(shL);
    thL.add(L(limbLine(0.385, thR, 0.9, 0.55, 0.95, 0.5, { ...LT, taper: [0.3, 0.5] })));           // a fold above the knee
    shL.add(L(limbLine(0.36, shR, 1.3, 0.7, 0.98, -0.5, { ...LT, taper: [0.3, 0.4] })));            // ...and where the leg breaks on the shoe
    // a sneaker: a rounded block, the toe forward (+Z of the foot), an orange sole
    const shoe = celPart(sections(range(-0.05, 0.016, 0.006), y => 0.048, y => 0.102 - 0.024 * sm(-0.02, 0.016, y), y => 3.2, { seg: 40, dome: [0.004, 0.014], zc: y => 0.046 }), M.shoe);
    const sole = celPart(sections(range(-0.064, -0.047, 0.004), y => 0.05, y => 0.106, y => 3.4, { seg: 40, dome: [0.004, 0.002], zc: y => 0.046 }), M.sole);
    sole.userData.inkWith = shoe; shoe.userData.inkEdge = true; f['foot' + n].add(shoe, sole);
    legs[n] = { th, sh, shoe, sole, thL, shL };
  }

  // ---- sleeves: two tubes that share the elbow, the orange stripe round the upper arm, a ribbed cuff; hands ---------------------------
  const A = SH.arm, upR = u => lerp(A.sh, A.el, Math.pow(u, 0.8)) + A.bi * bump(u, 0.45, 0.25), foR = u => lerp(A.el, A.wr, u) + A.fo * bump(u, 0.25, 0.22) + 0.003 * sm(A.cuff[0] - 0.06, A.cuff[0], u) - 0.02 * sm(0.975, 1.0, u);
  const arms = {};
  const grouped = (g, n, seg, capSteps, u0, u1) => {      // a limb's rings between u0 and u1 take the second material
    // tube(): capSteps - 1 rings of a cap, n rings, the other cap's capSteps - 1 rings; then the two poles' fans
    const rings = n + 2 * (capSteps - 1), uOf = i => clamp((i - (capSteps - 1)) / (n - 1), 0, 1), inB = u => (u > u0 && u < u1 ? 1 : 0); let start = 0, cur = -1;
    g.clearGroups();
    for (let i = 0; i < rings - 1; i++) { const mi = inB((uOf(i) + uOf(i + 1)) / 2); if (mi !== cur) { if (cur >= 0) g.addGroup(start, i * seg * 6 - start, cur); start = i * seg * 6; cur = mi; } }
    const quads = (rings - 1) * seg * 6; g.addGroup(start, quads - start, cur);
    g.addGroup(quads, seg * 3, inB(0.0001)); g.addGroup(quads + seg * 3, seg * 3, inB(0.9999)); return g;
  };
  for (const n of ['L', 'R']) {
    const uaG = limbGeo(0.235, upR, { seg: 32, n: 30, capSteps: 9 }), faG = limbGeo(0.215, foR, { seg: 32, n: 30, capSteps: 9 });
    const ua = celPart(grouped(uaG, 30, 32, 9, A.stripe[0], A.stripe[1]), [M.jacket, M.stripe]), fa = celPart(grouped(faG, 30, 32, 9, A.cuff[0], 2), [M.jacket, M.trim]);
    fa.userData.inkJoin = { to: ua, r: 0.06 }; ua.userData.inkJoin = { to: trunk, r: o.armJoin ?? 0.05 };
    f['ua' + n].add(ua); f['fa' + n].add(fa);
    const uaL = new THREE.Group(), faL = new THREE.Group(); f['ua' + n].add(uaL); f['fa' + n].add(faL);
    for (const u of A.stripe) uaL.add(L(ringLine(0.235, upR, u, LN)));
    faL.add(L(ringLine(0.215, foR, A.cuff[0], LN)));
    for (const a of [0.4, 1.5, 2.6, 3.7, 4.8, 5.9]) faL.add(L(limbLine(0.215, foR, a, A.cuff[0] + 0.03, 0.985, 0, { ...LT, taper: [0.1, 0.1] })));      // the cuff's ribs
    faL.add(L(limbLine(0.215, foR, 0.6, 0.08, 0.42, 0.5, { ...LT, taper: [0.3, 0.5] })), L(limbLine(0.215, foR, 3.6, 0.1, 0.36, -0.4, { ...LT, taper: [0.3, 0.5] })));      // folds at the elbow
    const hand = makeCelHand(M.skin, { left: n === 'L', scale: o.hand ?? 1.04, lines: LT, L, forearm: fa });
    f['hand' + n].add(hand.group); f['hand' + n + 'Model'] = hand;
    arms[n] = { ua, fa, uaL, faL, hand };
  }
  // a closed line round a limb at u
  function ringLine(Lm, rad, u, st) {
    const pts = [], nor = [], r = rad(u) + 0.001; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU; pts.push(V(Math.cos(a) * r, u * Lm, -Math.sin(a) * r)); nor.push(V(Math.cos(a), 0, -Math.sin(a))); }
    return inkLineOf(pts, nor, { ...st, taper: [0, 0] });
  }

  // ---- head: a ball, the hairline painted on it, the face drawn on it, a cap of hair and its spikes ------------------------------------
  const skull = new THREE.Group(); skull.scale.setScalar(R); skull.position.y = f.dim.headUp; f.head.add(skull);
  const tooth = (x, period) => Math.abs((((x / period) % 1) + 1) % 1 - 0.5) * 2;
  const headGeo = new THREE.SphereGeometry(1, 96, 72);
  const headM = pulled(celPart(headGeo, M.head), PULL); headM.userData.inkEdge = true; skull.add(headM);
  const face = new FaceDecal(decalGeo(headGeo, { zMin: 0.12, push: 0.004, ext: 1.08 }), drawTheoFace, { size: 2048, ext: 1.08 });
  face.mesh.material.dispose(); face.mesh.material = face.mat = decalMat(rig, face.tex, { pull: PULL }); skull.add(face.mesh);
  // the hair: a cap over the crown and the back of the head whose rim is cut into teeth (the fringe over the forehead, the
  // jags at the temples and the nape), and spikes that grow out of it. One inked shape; its edge is drawn on the ball
  const hairG = new THREE.Group(); skull.add(hairG);
  const ext = ph => {      // how far down from the crown the hair reaches at azimuth ph (deg, 0 = front), in degrees
    const a = Math.abs(ph), base = a < 60 ? lerp(50, 58, a / 60) : a < 110 ? lerp(58, 96, (a - 60) / 50) : lerp(96, 116, (a - 110) / 70);
    return base + (a < 70 ? 13 : 7) * (tooth(ph + 11, a < 70 ? 34 : 26) - 0.5) * 2 * (a < 70 ? 1 : 0.7);
  };
  {
    const NR = 30, NS = 144, pos = [], idx = [];
    for (let i = 0; i <= NR; i++) for (let j = 0; j < NS; j++) {
      const u = i / NR, ph = (j / NS) * 360 - 180, pol = u * ext(ph) * DEG, r = lerp(1.07, 1.016, smooth(clamp((u - 0.55) / 0.45))), a = ph * DEG;
      pos.push(r * Math.sin(pol) * Math.sin(a), r * Math.cos(pol), r * Math.sin(pol) * Math.cos(a));
    }
    for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) { const a = i * NS + j, b = i * NS + (j + 1) % NS, c = a + NS, d = b + NS; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    hairG.userData.capGeo = g;
  }
  M.hair.side = THREE.DoubleSide;
  const cap = pulled(celPart(hairG.userData.capGeo, M.hair), PULL + 0.004); cap.userData.inkEdge = true; hairG.add(cap);
  const spikes = [];
  // [base direction, tip direction, length, root radius] in head units
  const defs = [[[0.0, 1, 0.0], [0.12, 1, -0.12], 0.6, 0.3], [[0.42, 0.88, 0.2], [0.75, 0.75, 0.5], 0.5, 0.27], [[-0.4, 0.9, 0.18], [-0.8, 0.72, 0.42], 0.46, 0.26],
    [[0.75, 0.62, -0.15], [1, 0.42, -0.1], 0.46, 0.27], [[-0.74, 0.64, -0.18], [-1, 0.4, -0.12], 0.44, 0.26], [[0.2, 0.86, -0.45], [0.35, 0.8, -0.8], 0.5, 0.28],
    [[-0.26, 0.84, -0.48], [-0.5, 0.7, -0.85], 0.46, 0.27], [[0.0, 0.55, -0.84], [0, 0.25, -1], 0.42, 0.26], [[0.62, 0.36, -0.7], [0.9, 0.1, -0.78], 0.36, 0.23], [[-0.64, 0.34, -0.7], [-0.92, 0.06, -0.76], 0.36, 0.23]];
  defs.forEach(([b, tdir, len, r0], i) => {
    const Bp = V(...b).normalize().multiplyScalar(0.9), tip = V(...tdir).normalize().multiplyScalar(len), ctrl = V(...b).normalize().multiplyScalar(len * 0.55);
    const m = pulled(celPart(tube(bez(V(0, 0, 0), ctrl, tip, 9), u => r0 * Math.pow(1 - u, 0.8) + 0.004, { seg: 12, cap: [false, true], capSteps: 2 }), M.hair), PULL + 0.004);
    m.position.copy(Bp); m.userData.inkWith = cap; hairG.add(m); spikes.push({ m, ph: i * 1.7, len });
  });

  let Ef = { ...THEO.neutral }, lastShear = '', hero = null;
  const _q = new THREE.Quaternion(), _v = new THREE.Vector3();
  hero = {
    fig: f, rig, M, face, skull, R, trunk, pel, arms, legs, lines, lineG, headM, cap, spikes, shape: SH, hairG,
    setFace(e) { Ef = e; }, E: () => Ef,
    palette(p) {
      for (const k of Object.keys(M)) { const e = p[k] || P0[k]; paint(M[k], e.c[0], e.c[1]); tone(M[k], { warmK: 0, warm2K: 0, wave: [0, 0, 0, 0], at: 0, soft: 0.003, ...(p.all || {}), ...e }); }
      const seen = new Set(); for (const m of lines) { if (seen.has(m.material)) continue; seen.add(m.material); m.material.uniforms.uColor.value.set(p.line || P0.line); }
      hero.pal = p; return p;
    },
    // the lamps' and headlights' warm light on every material: lit and shadow colours are the material's own, warmed
    warm({ k = 1, dir = [-1, 0.2, 0.3], ramp = [0.6, 0.64], hair = 1 } = {}) {
      const p = hero.pal || P0;
      for (const kk of Object.keys(M)) { const e = p[kk] || P0[kk], w = e.w || e.c; tone(M[kk], { warmLit: w[0], warmShade: w[1], warmK: kk === 'hair' ? k * hair : k, warmDir: dir, warmRamp: ramp }); }
    },
    // per frame, once the camera stands: what is drawn in screen space (the head's drop shadow on the collar and shoulders)
    shade(camera) { camera.updateMatrixWorld(true); rig.headDrop(camera, f.world('headC'), skull.scale.x, (hero.pal || P0).headDrop ?? null, 0.01); },
    // wind: 0..1 on the hair (from the front of the head), blink 0..1
    update(t = 0, { wind = 0, blink = 0, windDir = [0, 0, -1] } = {}) {
      _q.copy(f.chest.quaternion).invert(); _v.copy(f.J.headC).sub(f.chest.position).applyQuaternion(_q);
      const follow = SH.follow, dx = (_v.x - f.dim.neck[0]) * follow, dz = (_v.z - f.dim.neck[2]) * follow, lL = f.shrugL || 0, lR = f.shrugR || 0;
      const key = [dx, dz, lL, lR].map(x => x.toFixed(5)).join();
      if (key !== lastShear) {
        lastShear = key; const Pp = trunkG.attributes.position.array;
        for (let i = 0; i < NV; i++) { const w = wL[i]; Pp[i * 3] = rest[i * 3] + dx * wN[i]; Pp[i * 3 + 1] = rest[i * 3 + 1] + (w > 0 ? lL * w : -lR * w); Pp[i * 3 + 2] = rest[i * 3 + 2] + dz * wN[i]; }
        trunkG.attributes.position.needsUpdate = true; trunkG.computeVertexNormals(); trunkG.computeBoundingSphere();
        for (const m of lineG.children) m.position.y = (m.userData.liftS > 0 ? lL : lR) * (m.userData.liftW || 0);
      }
      const k = 0.04 + wind * 0.4;
      spikes.forEach(({ m, ph, len }) => { const q = len * (0.05 + wind * 0.55), a = noise1(t * (2.2 + wind * 9) + ph, 3) * q, b = noise1(t * (2.6 + wind * 9) + ph * 2, 5) * q; m.rotation.set(windDir[2] * wind * 0.5 * len * 1.7 + a, b * 0.6, -windDir[0] * wind * 0.5 * len * 1.7 + b); });
      face.update({ ...Ef, blink });
      f.root.updateMatrixWorld(true);
    },
  };
  hero.palette(P0);
  return hero;
}
