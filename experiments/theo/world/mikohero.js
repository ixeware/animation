// The hero as Miko draws him in "100x Gravity" (style study, episodes/mikoframe): a ball head with a drawn face and one
// wire curl on top, a short neck, a slim bare torso with the muscles drawn in thin grey lines, an armband on the left upper
// arm with a strap, grey trousers. Proportions are Theo's (same rig numbers), so poses carry over.
//   const h = makeMikoHero(); h.fig.pose(...); h.setFace(MIKO.smug); h.update(t, { shade })
import * as THREE from 'three';
import { toonMat, part } from '../engine/toon.js';
import { Figure, Hand } from '../engine/rig.js';
import { tube, ellipsoid, sculpt, prof, cyl, limb, lathe } from '../engine/geo.js';
import { FaceDecal, decalGeo } from '../engine/faces.js';
import { inkLine, limbPoint } from '../engine/drawn.js';
import { lerp, clamp, smooth, TAU } from '../engine/util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sm = (a, b, x) => smooth(clamp((x - a) / (b - a)));
export const MH = { skin: '#E9EAF1', head: '#ECEDF3', ink: '#1C1822', line: '#6F6F86', pants: '#5B5E63', band: '#C9C6C2', strap: '#2B2A30' };

// ---- the face: brows, half-moon eyes under a flat lid, a smirk. Head units, x to his left (screen right when he faces us) -------
const FACE0 = { eyeX: 0.32, eyeY: -0.03, eyeW: 0.125, eyeH: 0.2, lid: 0.5, lidTilt: 0.03, browX: 0.35, browY: 0.36, browW: 0.17, browTilt: -0.04, browArc: 0.03, browLift: 0,
  mouthX: 0.02, mouthY: -0.41, mouthW: 0.21, mouthC: 0.06, mouthSkew: 0.02, shine: 0 };
export const MIKO = {
  smug: { ...FACE0 },
  calm: { ...FACE0, lid: 0.15, mouthC: 0.02, browTilt: 0 },
};
export function drawMikoFace(g, E, ink = MH.ink) {
  g.fillStyle = ink; g.strokeStyle = ink;
  for (const s of [-1, 1]) {
    const ex = s * E.eyeX, ey = E.eyeY + (s > 0 ? -(E.eyeDY ?? 0.01) : 0), rx = E.eyeW, ry = E.eyeH * (1 - (E.blink || 0) * 0.92);
    const lidY = ey + ry - 2 * ry * E.lid;                       // the lid cuts the eye here, a little tilted down to the nose
    const tilt = -s * E.lidTilt;
    g.save(); g.beginPath();
    g.moveTo(ex - rx * 1.6, lidY + tilt * 1.6 * -1); g.lineTo(ex + rx * 1.6, lidY + tilt * 1.6); g.lineTo(ex + rx * 1.6, ey - ry * 2); g.lineTo(ex - rx * 1.6, ey - ry * 2); g.closePath(); g.clip();
    g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, TAU); g.fill();
    if (E.shine > 0) { g.fillStyle = `rgba(255,255,255,${E.shine})`; g.beginPath(); g.ellipse(ex - rx * 0.35, ey - ry * 0.2, rx * 0.18, ry * 0.15, 0, 0, TAU); g.fill(); g.fillStyle = ink; }
    g.restore();
    // the lid: a stroke a little wider than the eye
    g.lineWidth = 0.042; g.beginPath(); const hw = rx * 1.22; g.moveTo(ex - hw, lidY - tilt * 1.22 * (s > 0 ? -1 : 1) * 0); g.lineTo(ex + hw, lidY + tilt * 1.22); g.stroke();
    // brow: a thick stroke with round ends, a slight arch, tilted down towards his left (screen right)
    const bx = s * E.browX + (E.browDX ?? 0), by = E.browY + (s > 0 ? E.browLift : 0), bw = E.browW, bt = s > 0 ? (E.browTiltR ?? E.browTilt) : E.browTilt;
    g.lineWidth = E.browLW ?? 0.066; g.beginPath(); g.moveTo(bx - bw, by - bt); g.quadraticCurveTo(bx, by + E.browArc, bx + bw, by + bt); g.stroke();
  }
  // the smirk: thicker in the middle, the right end (his left) up a little more
  const mx = E.mouthX, my = E.mouthY, w = E.mouthW, c = E.mouthC, k = E.mouthSkew;
  for (const [lw, a] of [[0.05, 0.82], [0.034, 1]]) {
    g.lineWidth = lw; g.beginPath(); g.moveTo(mx - w * a, my + c * 0.6 - k); g.bezierCurveTo(mx - w * 0.45, my - c * 0.75, mx + w * 0.35, my - c * 0.75, mx + w * a, my + c * 0.6 + k); g.stroke();
  }
}

// ---- the trunk (chest frame: y up from the chest joint, +Z front): a squared section, slim, pecs and abs barely raised ------------
const XY = [[-0.3, 0.116], [-0.2, 0.114], [-0.12, 0.113], [-0.05, 0.118], [0.0, 0.124], [0.05, 0.13], [0.09, 0.133], [0.115, 0.125], [0.135, 0.1], [0.155, 0.05]];
const ZY = [[-0.3, 0.082], [-0.2, 0.079], [-0.12, 0.078], [-0.05, 0.082], [0.0, 0.087], [0.05, 0.09], [0.09, 0.087], [0.115, 0.076], [0.135, 0.058], [0.155, 0.036]];
const TY = [[-1, -0.3], [-0.6, -0.18], [0, -0.04], [0.5, 0.07], [0.85, 0.13], [1, 0.155]];
// o.trap: trapezius slopes up to the neck (the shoulder line runs into the neck, as his do, instead of a flat top round a long neck)
const XY2 = [...XY.slice(0, 7), [0.115, 0.128], [0.14, 0.106], [0.165, 0.077], [0.19, 0.046]];
const ZY2 = [...ZY.slice(0, 7), [0.115, 0.077], [0.14, 0.062], [0.165, 0.05], [0.19, 0.032]];
const TY2 = [[-1, -0.3], [-0.6, -0.18], [0, -0.04], [0.5, 0.075], [0.85, 0.15], [1, 0.19]];
// o.trap 'yoke': the trunk's top closes low and narrow, under the yoke (the neck and trapezius piece makes the shoulder line)
const XY3 = [...XY.slice(0, 7), [0.11, 0.128], [0.12, 0.118], [0.13, 0.09], [0.135, 0.05]];
const ZY3 = [...ZY.slice(0, 7), [0.11, 0.077], [0.12, 0.07], [0.13, 0.055], [0.135, 0.035]];
const TY3 = [[-1, -0.3], [-0.6, -0.18], [0, -0.04], [0.5, 0.075], [0.85, 0.125], [1, 0.135]];
let XYp = XY, ZYp = ZY, TYp = TY, WAIST = null;      // WAIST [y, k]: the trunk's half-width times k (a slimmer waist)
const XW = y => prof(XYp, y) * (WAIST ? prof(WAIST, y) : 1);
const EXP = 2.5;
let K_PEC = 1, K_ABS = 1, K_ARM = 1, K_FORE = 1, FORE_T = 1;      // relief of the pecs and the abs, thickness of the arms (set per hero before building)
const pecs = (ax, y) => K_PEC * 0.011 * sm(0.0, 0.035, y) * (1 - sm(0.07, 0.11, y)) * sm(0.006, 0.03, ax) * (1 - sm(0.1, 0.125, ax));
const absR = (ax, y) => (y > -0.02 || y < -0.15 || ax > 0.075 ? 0 : K_ABS * 0.004 * Math.pow(Math.sin(Math.PI * clamp((ax - 0.004) / 0.07)), 0.6));
const front = (x, y) => { const ax = Math.abs(x); return pecs(ax, y) + absR(ax, y); };
function trunkAt(th, y, off = 0) {
  const s = Math.sin(th), c = Math.cos(th), X = XW(y) + off, Z = prof(ZYp, y) + off;
  const x = X * Math.sign(s) * Math.pow(Math.abs(s), 2 / EXP); let z = Z * Math.sign(c) * Math.pow(Math.abs(c), 2 / EXP);
  if (off < 0.004 && c > 0) z += front(x, y) * sm(0.25, 0.7, c);
  return V(x, y, z);
}
function trunkGeo(t0 = -1, t1 = 1, off = 0) {
  return sculpt(d => {
    const lat = Math.asin(clamp(d.y, -1, 1)) / (Math.PI / 2), t = lerp(t0, t1, (lat + 1) / 2), p = trunkAt(Math.atan2(d.x, d.z), prof(TYp, t), off);
    const k = smooth(clamp(Math.hypot(d.x, d.z) / 0.3)); p.x *= k; p.z *= k; return p;
  }, 72, 64);
}
function onTrunk(x, y, lift = 0.0012) {
  const X = XW(y), s = clamp(Math.sign(x) * Math.pow(Math.min(1, Math.abs(x) / X), EXP / 2), -1, 1), th = Math.asin(s);
  const p = trunkAt(th, y), e = 0.004, px = trunkAt(th + e, y), py = trunkAt(th, y + e), n = px.sub(p).cross(py.sub(p)).normalize();
  if (n.dot(V(Math.sin(th), 0, Math.cos(th))) < 0) n.negate();
  return [p.addScaledVector(n, lift), n];
}
function trunkLine(keys, o = {}) {
  const pts = [], nor = [], n = Math.max(8, keys.length * 6);
  const crv = new THREE.CatmullRomCurve3(keys.map(([x, y]) => V(x, y, 0)), false, 'centripetal');
  for (let i = 0; i <= n; i++) { const q = crv.getPoint(i / n), [p, nn] = onTrunk(q.x, q.y, o.lift ?? 0.0012); pts.push(p); nor.push(nn); }
  return inkLine(pts, nor, o);
}
// ---- the neck and the trapezius in one piece, as Miko draws them: a round neck, straight for a little under the head, whose sides
// curve out (concave) into the shoulder line. Chest coordinates, rings from inside the head down into the trunk. Y.prof [t, rx]: the
// half-width t below yv (the depth grows by Y.zf of what the width grows). userData.w: how far each vertex follows the head (1 at
// yv and up, falling to 0 over Y.wT below it: the neck shears under the ball as he cocks it, the flare stays on the shoulders), dw
// its change with height (to turn the normals). Y.band: the head's shadow painted on the neck top (aShade), its lower edge at
// y + slope * x, soft (m)
function yokeGeo(Y) {
  const r = Y.r, yv = Y.yv, sz = Y.sz ?? 0.92, zf = Y.zf ?? 0.25, seg = Y.seg ?? 72, top = Y.top ?? 0.3, P = Y.prof, tEnd = P[P.length - 1][0];
  const wT = Y.wT ?? 0.03, wP = Y.wP ?? 2.2, [b0, b1] = Y.backW || [yv - 0.005, yv + 0.02];      // backW: where the neck leans back (Y.back), above the flare
  const ys = [top + 0.012];
  for (let y = top; y > yv + 0.03; y -= 0.02) ys.push(y);
  for (let y = yv + 0.03; y > yv - tEnd - 1e-6; y -= 0.0012) ys.push(y);
  const rings = ys.map((y, i) => {
    if (i === 0) return [y, 0.002, 0.002];
    const t = Math.max(0, yv - y), rx = t <= 0 ? r : prof(P, t); return [y, rx, r * sz + zf * (rx - r)];
  });
  const last = rings[rings.length - 1], yb = yv - tEnd;
  rings.push([yb - 0.01, last[1] * 0.7, last[2] * 0.7], [yb - 0.02, 0.002, 0.002]);
  const n = rings.length, pos = new Float32Array(n * seg * 3), shade = new Float32Array(n * seg), w = new Float32Array(n * seg), dw = new Float32Array(n * seg), wb = new Float32Array(n * seg), dwb = new Float32Array(n * seg), lw = new Float32Array(n * seg), idx = [];
  const B = Y.band;
  for (let i = 0; i < n; i++) {
    const [y, rx, rz] = rings[i], u = clamp((y - (yv - wT)) / wT), ww = y >= yv ? 1 : 1 - Math.pow(1 - u, wP), dww = y >= yv || u <= 0 ? 0 : wP * Math.pow(1 - u, wP - 1) / wT;
    const ub = clamp((y - b0) / (b1 - b0)), wbb = smooth(ub), dwbb = ub <= 0 || ub >= 1 ? 0 : 6 * ub * (1 - ub) / (b1 - b0);
    for (let j = 0; j < seg; j++) {
      const a = j / seg * TAU, k = i * seg + j, x = rx * Math.sin(a);
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = rz * Math.cos(a); w[k] = ww; dw[k] = dww; wb[k] = wbb; dwb[k] = dwbb;
      lw[k] = Math.sign(x) * smooth(clamp((Math.abs(x) - r * 0.9) / (Y.liftW ?? 0.07))) * (y < yv + 0.004 ? 1 : 0);      // the shoulder line lifts with a raised arm
      if (B) { const e = B.y + (B.slope || 0) * x; shade[k] = smooth(clamp((y - e + B.soft) / (2 * B.soft))); }
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
  if (B) g.setAttribute('aShade', new THREE.BufferAttribute(shade, 1));
  g.computeVertexNormals();
  g.userData.w = w; g.userData.dw = dw; g.userData.wb = wb; g.userData.dwb = dwb; g.userData.lw = lw;
  return g;
}

// slim arms with a little muscle: radius along the limb (the drawn lines read it through userData.limb.rad)
const bump = (u, c, w) => Math.exp(-(((u - c) / w) ** 2));
function muscleLimb(L, rad, n = 16) {
  const pts = [], r = [];
  for (let i = 0; i < n; i++) { const u = i / (n - 1); pts.push(V(0, u * L, 0)); r.push(rad(u)); }
  const g = tube(pts, r, { seg: 22, up: V(1, 0, 0) });
  g.userData.limb = { L, r0: rad(0), r1: rad(1), bulge: 0, sx: 1, sz: 1, rad };
  return g;
}
const upperR = u => K_ARM * (lerp(0.05, 0.038, u) + 0.007 * bump(u, 0.55, 0.22));
const foreR = u => K_FORE * (lerp(0.042, 0.042 - 0.013 * FORE_T, u) + 0.006 * bump(u, 0.2, 0.2));      // FORE_T: taper to the wrist
function limbPath(d, fn, o, n = 18) {
  const pts = [], nor = [];
  for (let i = 0; i <= n; i++) { const [u, a] = fn(i / n), [p, q] = limbPoint(d, clamp(u, 0, 1), a, o.lift ?? 0.001); pts.push(p); nor.push(q); }
  return inkLine(pts, nor, o);
}

// the armband: light grey cloth with dark glyphs printed round it
function bandTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = MH.band; g.fillRect(0, 0, 512, 64);
  g.fillStyle = '#4A4850'; g.font = 'bold 34px sans-serif'; g.textBaseline = 'middle';
  for (let x = 6; x < 512; x += 96) g.fillText('ollo', x, 33);
  g.fillStyle = 'rgba(60,58,66,0.55)'; g.fillRect(0, 0, 512, 5); g.fillRect(0, 59, 512, 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t;
}

export function makeMikoHero({ R = 0.18, o = {} } = {}) {
  [XYp, ZYp, TYp] = o.trap === 'yoke' ? [XY3, ZY3, TY3] : o.trap ? [XY2, ZY2, TY2] : [XY, ZY, TY];
  WAIST = o.waist || null;
  K_PEC = o.pecs ?? 1; K_ABS = o.abs ?? 1; K_ARM = o.arm ?? 1; K_FORE = o.fore ?? K_ARM; FORE_T = o.foreTaper ?? 1;
  const f = new Figure({ hipH: 0.80, hipW: 0.07, hipDrop: -0.035, spine: 0.27, shoulder: [0.132, 0.085, -0.004], neck: [0, o.neckY ?? 0.205, 0.004], headUp: R * 0.94,
    upperArm: 0.235, foreArm: 0.215, thigh: 0.385, shin: 0.36, ankleH: 0.065 });
  const OL = o.OL || { w: 0.0085, min: 1.4, max: 4.6 }, OLT = o.OLT || { w: 0.006, min: 1.1, max: 3.4 }, HOL = o.HOL || { w: 0.0125, min: 2.2, max: 7.5 };
  const RIM = { rim: o.rim ?? 0.2, rimColor: o.rimColor || '#FFB27A', rimAll: o.rimAll ?? 0, rimEdge: o.rimEdge ?? 0.66 };
  const bands = o.bands || [-0.3, 0.05, 0.62];
  const skin = toonMat({ color: o.skin || MH.skin, ...RIM, bands }), pantsM = toonMat({ color: o.pants || MH.pants, ...RIM, bands });
  // pelvis, legs (out of frame in the study, but whole)
  const pel = part(ellipsoid(0.118, 0.1, 0.09), pantsM, { outline: OL }); pel.position.y = -0.03; f.pelvis.add(pel);
  for (const n of ['L', 'R']) {
    f['th' + n].add(part(limb(0.385, 0.066, 0.052, { seg: 16 }), pantsM, { outline: OL }));
    f['sh' + n].add(part(limb(0.36, 0.052, 0.046, { seg: 16 }), pantsM, { outline: OL }));
  }
  // bare trunk, the trousers' waist over its lower part
  const trunk = part(trunkGeo(), skin, { outline: OL }); f.chest.add(trunk);
  const waist = part(trunkGeo(-1, -0.49, 0.006), pantsM, { outline: OL }); waist.userData.inkEdge = true; pel.userData.inkWith = waist; f.chest.add(waist);
  // neck: o.neck [top, bottom] radii; o.neckShade darkens its top, where the head shades it (vertex colours)
  const NK = o.neck || [0.043, 0.05], neckG = cyl(NK[0], NK[1], 0.13, 20);
  let neckM = skin;
  if (o.neckShade) {
    const pos = neckG.attributes.position, col = new Float32Array(pos.count * 3);
    const [s0, s1] = o.neckShadeY || [-0.02, 0.05];
    for (let i = 0; i < pos.count; i++) { const k = lerp(1, o.neckShade, sm(s0, s1, pos.getY(i))); col[i * 3] = col[i * 3 + 1] = k; col[i * 3 + 2] = Math.min(1, k * 1.04); }
    neckG.setAttribute('color', new THREE.BufferAttribute(col, 3)); neckM = toonMat({ color: o.skin || MH.skin, ...RIM, bands, vertexColors: true });
  }
  let neck, yoke = null;
  if (o.yoke) {
    const g = yokeGeo({ r: NK[0], ...o.yoke });
    neck = part(g, toonMat({ color: o.skin || MH.skin, ...RIM, bands, shadeAttr: !!o.yoke.band }), { outline: OL }); neck.position.set(0, 0, 0.004);
    // lift: [right side (-x, his right), left side (+x)] in m, or by default each side rises with that arm's shrug
    const lk = o.yoke.liftK ?? 1, lift = o.yoke.lift ? () => o.yoke.lift : fig => [(fig.shrugR || 0) * lk, (fig.shrugL || 0) * lk];      // liftK: the trapezius line moves less than the shoulder joint
    yoke = { g, rest: g.attributes.position.array.slice(), last: '', k: o.yoke.follow ?? 0.67, back: o.yoke.back ?? 0, lift };
  } else if (o.neckFlare) {      // drawn: a short straight neck whose sides curve out into the shoulders (chest coordinates)
    const r = NK[0], P = [[0.001, 0.29], [r, 0.285], [r, 0.2], [r * 1.03, 0.178], [r * 1.12, 0.165], [r * 1.32, 0.153], [r * 1.7, 0.142], [r * 2.2, 0.134], [0.001, 0.12]];
    neck = part(lathe(P, { seg: 32, sz: 0.92 }), skin, { outline: OL }); neck.position.set(0, 0, 0.004);
  } else { neck = part(neckG, neckM, { outline: OL }); neck.position.set(0, 0.2, 0.004); }
  neck.userData.inkWith = trunk; if (o.neckShadow) neck.userData.inkShadow = true; f.chest.add(neck);
  // arms: shoulder balls, muscled tubes, hands
  for (const n of ['L', 'R']) {
    const D = o.delt ?? 1, delt = part(ellipsoid(0.056 * D, 0.05 * D, 0.055 * D), skin, { outline: o.deltInk === false ? false : OL }); delt.userData.inkWith = trunk; f['ua' + n].add(delt);
    const ua = part(muscleLimb(0.235, upperR), skin, { outline: OL }), fa = part(muscleLimb(0.215, foreR), skin, { outline: OL });
    ua.userData.inkJoin = { to: trunk, r: 0.08 }; fa.userData.inkJoin = { to: ua, r: 0.05 };      // screen-space ink: no seam at shoulder or elbow
    f['ua' + n].add(ua); f['fa' + n].add(fa);
    const hm = new Hand({ scale: o.hand ?? 1.0, color: o.skin || MH.skin, chunky: 1.22, left: n === 'L', outline: OLT }); f['hand' + n].add(hm.group); f['hand' + n + 'Model'] = hm;
    for (const m of hm.group.children) m.traverse(x => { if (x.isMesh && x.material.userData && x.material.userData.u) { x.material = skin; } });
  }
  // armband on the left upper arm, with a strap end and a buckle on its outside
  const bandM = toonMat({ map: bandTex(), ...RIM, bands }), strapM = toonMat({ color: MH.strap, rim: 0.12, bands });
  const band = part(tube([V(0, 0.105, 0), V(0, 0.15, 0)], [upperR(0.45) + 0.004, upperR(0.64) + 0.004], { seg: 24, cap: [false, false], up: V(1, 0, 0) }), bandM, { outline: OL });
  band.material.side = THREE.DoubleSide; band.userData.inkEdge = true; f.uaL.add(band);
  const buckle = part(cyl(0.011, 0.011, 0.012, 14), strapM, { outline: OLT }); buckle.rotation.z = Math.PI / 2; buckle.position.set(upperR(0.55) + 0.01, 0.128, 0.0); f.uaL.add(buckle);
  const strap = part(tube([V(upperR(0.55) + 0.012, 0.128, 0), V(upperR(0.55) + 0.045, 0.112, -0.004), V(upperR(0.55) + 0.075, 0.09, -0.006)], 0.0055, { seg: 8, sx: 1, sz: 0.45 }), strapM, { outline: OLT });
  f.uaL.add(strap);
  // head: a ball, the face drawn on, the wire curl
  const skull = new THREE.Group(); skull.scale.setScalar(R); skull.position.y = f.dim.headUp; f.head.add(skull);
  const headGeo = new THREE.SphereGeometry(1, 72, 54);
  const headMat = toonMat({ color: o.head || MH.head, ...RIM, rim: o.headRim ?? RIM.rim, bands: o.headBands || bands });
  const headM = part(headGeo, headMat, { outline: HOL }); if (o.headEdge) headM.userData.inkEdge = true; skull.add(headM);      // headEdge: the line round the head is closed, also over the neck
  const face = new FaceDecal(decalGeo(headGeo, { zMin: 0.12, push: 0.004, ext: 1.08 }), (g, E) => drawMikoFace(g, E), { size: 2048, ext: 1.08 });
  skull.add(face.mesh);
  // the curl: a dark wire up from the crown that winds into one loop
  const curlPts = [], N = 60;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    if (t < 0.3) { const u = t / 0.3; curlPts.push(V(0.06 + 0.02 * u, 0.98 + 0.22 * u, 0.02 - 0.03 * u)); }
    else { const u = (t - 0.3) / 0.7, a = -0.3 + u * TAU * 1.05, r = 0.17 * (1 - 0.45 * u); curlPts.push(V(0.08 - 0.12 + Math.cos(a) * r * 0.85 + 0.12 * (1 - u * 0.3), 1.2 + 0.11 + Math.sin(a) * r, -0.01)); }
  }
  let wire = new THREE.Mesh(tube(curlPts, 0.022, { seg: 8 }), new THREE.MeshBasicMaterial({ color: MH.ink }));
  if (o.curl === 'spiral') {      // his: a thick tapering spiral, 1.25 turns, rising from the crown a little right of the middle
    const c = o.curlC || [-0.15, 1.18], th0 = -44 * Math.PI / 180, turns = 1.25, r0 = 0.265, r1 = 0.07, pts = [], rad = [], n = 70;
    for (let i = 0; i <= n; i++) { const t = i / n, th = th0 + t * turns * TAU, r = lerp(r0, r1, Math.pow(t, 0.9)); pts.push(V(c[0] + Math.cos(th) * r, c[1] + Math.sin(th) * r, 0.09 - 0.02 * t)); rad.push(lerp(0.031, 0.021, t)); }
    pts.unshift(V(0.04, 0.9, 0.06));      // the root inside the skull
    rad.unshift(0.031);
    wire = part(tube(pts, rad, { seg: 12 }), toonMat({ color: o.curlColor || '#2E2436', bands: [-0.2, 0.2, 0.6] }), { outline: { w: 0.004, min: 1.2, max: 2.4, color: '#120E16' } });
  }
  skull.add(wire);
  // muscles in thin grey lines
  const LN = o.LN || { w: 0.0022, min: 1.0, max: 3.4, color: MH.line }, LT = o.LT || { ...LN, w: 0.0017, max: 2.6 };
  const lines = new THREE.Group(); f.chest.add(lines);
  for (const s of [-1, 1]) {
    lines.add(trunkLine([[s * 0.012, 0.012], [s * 0.05, 0.0], [s * 0.088, 0.01], [s * 0.114, 0.04]], { ...LN, taper: [0.35, 0.45] }));       // under the pec
    const CB = o.clav ? (o.clav[s < 0 ? 'R' : 'L'] || o.clav.keys.map(([x, y]) => [s * x, y])) : [[s * 0.03, 0.118], [s * 0.07, 0.112], [s * 0.1, 0.117]];
    lines.add(trunkLine(CB, { ...(o.clav ? { ...LN, w: o.clav.w ?? 0.0028, max: 6, ...(o.clav.color ? { color: o.clav.color } : {}) } : LT), taper: [0.45, 0.5] }));                                // collarbone
    for (const y of o.absRows || [-0.035, -0.075]) lines.add(trunkLine([[s * 0.012, y], [s * 0.035, y - 0.004], [s * 0.055, y + 0.004]], { ...LT, taper: [0.45, 0.5] }));
    const IL = o.belly ? o.belly.map(([x, y]) => [s * x, y]) : [[s * 0.098, -0.05], [s * 0.085, -0.11], [s * 0.058, -0.16]];
    lines.add(trunkLine(IL, { ...(o.belly ? LT : LN), taper: [0.4, 0.5] }));                                                                      // iliac line (o.belly: his, down and out)
    if (o.flank !== false) lines.add(trunkLine([[s * 0.119, -0.01], [s * 0.121, -0.04], [s * 0.118, -0.07]], { ...LT, taper: [0.5, 0.5] }));     // flank
  }
  lines.add(trunkLine(o.sternum || [[0, 0.075], [0, 0.03]], { ...LT, taper: [0.5, 0.4] }));                                                                   // sternum
  lines.add(trunkLine(o.navel || [[-0.008, -0.098], [0, -0.11], [0.008, -0.098]], { ...LT, taper: [0.2, 0.2] }));                                       // navel
  for (const n of ['L', 'R']) {
    const du = { L: 0.235, r0: upperR(0), r1: upperR(1), bulge: 0, sx: 1, sz: 1, rad: upperR }, df = { L: 0.215, r0: foreR(0), r1: foreR(1), bulge: 0, sx: 1, sz: 1, rad: foreR };
    f['ua' + n].add(limbPath(du, t => [0.35 + 0.45 * t, 0.3 + 0.2 * Math.sin(t * Math.PI)], { ...LT, taper: [0.45, 0.45] }));
    f['fa' + n].add(limbPath(df, t => [0.05 + 0.4 * t, 1.2 - 0.4 * t], { ...LT, taper: [0.4, 0.5] }), limbPath(df, t => [0.06 + 0.3 * t, 4.3 + 0.4 * t], { ...LT, taper: [0.4, 0.5] }));
  }
  // the trunk's top and the lines on it go down (or up) with the yoke's shoulder line, as far as the yoke's flare does at that x
  const lifted = [];
  if (yoke) {
    const r = NK[0], lw = o.yoke.liftW ?? 0.07, of = (x, y) => Math.sign(x) * smooth(clamp((Math.abs(x) - r * 0.9) / lw)) * sm(0.04, 0.1, y);
    for (const m of [trunk, ...lines.children]) for (const k of ['position', 'aPrev', 'aNext']) {      // a drawn line's neighbours too (its direction)
      const a = m.geometry.attributes[k]; if (!a) continue;
      const w = new Float32Array(a.count);
      for (let i = 0; i < a.count; i++) w[i] = of(a.getX(i), a.getY(i));
      if (w.some(v => v !== 0)) lifted.push({ m, a, rest: a.array.slice(), w });
    }
  }
  // the yoke's neck follows the head's centre (chest coordinates, as far as it moved from rest), its normals turned by the shear
  const _q = new THREE.Quaternion(), _v = new THREE.Vector3();
  function shearYoke() {
    if (!yoke) return;
    const d = f.dim; _q.copy(f.chest.quaternion).invert();
    _v.copy(f.J.headC).sub(f.chest.position).applyQuaternion(_q).sub(V(d.neck[0], d.neck[1] + d.headUp, d.neck[2]));
    const dx = _v.x * yoke.k, dz = _v.z * yoke.k, bk = yoke.back;      // back: the neck above the flare a little behind the ball, so the head's whole circle shows over it
    const [lL, lR] = yoke.lift(f);      // how far each side's shoulder line rises (m): with the shrug of that arm
    const lk = lL.toFixed(6) + ',' + lR.toFixed(6);
    if (lk !== yoke.lastLift) {
      yoke.lastLift = lk;
      for (const L of lifted) {
        const A = L.a.array;
        for (let i = 0; i < L.w.length; i++) { const l = L.w[i]; A[i * 3 + 1] = L.rest[i * 3 + 1] + (l < 0 ? -l * lL : l * lR); }
        L.a.needsUpdate = true; L.m.geometry.computeBoundingSphere();
      }
    }
    const key = [dx, dz, lL, lR].map(v => v.toFixed(6)).join();
    if (key === yoke.last) return;
    yoke.last = key;
    const P = yoke.g.attributes.position, R0 = yoke.rest, U = yoke.g.userData, w = U.w, wb = U.wb, lw = U.lw;
    for (let i = 0; i < P.count; i++) {
      const k = i * 3, l = lw[i];
      P.array[k] = R0[k] + dx * w[i]; P.array[k + 1] = R0[k + 1] + (l < 0 ? -l * lL : l * lR); P.array[k + 2] = R0[k + 2] + dz * w[i] - bk * wb[i];
    }
    P.needsUpdate = true; yoke.g.computeVertexNormals(); yoke.g.computeBoundingSphere();
  }
  let E = { ...MIKO.smug };
  return {
    fig: f, face, skull, R, headMat, skin, pantsM, wire, band, lines, OL, HOL, neck,
    E: () => E, setFace(e) { E = e; },
    update(t, { blink = 0, shade = 1 } = {}) { face.mat.color.setScalar(shade); face.update({ ...E, blink }); shearYoke(); },
  };
}
