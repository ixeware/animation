// The people around Theo. By the rule of the reference style they are drawn fuller than the hero: sculpted heads
// with ears and a nose, eyes with whites, teeth, clothes with painted detail. One builder, three people so far.
import * as THREE from 'three';
import { toonMat, part } from '../engine/toon.js';
import { tube, limb, bez, lathe, ellipsoid, rbox, cyl, sculpt, prof, box } from '../engine/geo.js';
import { Figure, Hand } from '../engine/rig.js';
import { FaceDecal, decalGeo, headTex, drop } from '../engine/faces.js';
import { canvasTex, lerp, clamp, DEG, TAU, smooth, srand, rr } from '../engine/util.js';
import { sneaker, shadeDecal } from './parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tooth = (x, period) => Math.abs((((x / period) % 1) + 1) % 1 - 0.5) * 2;

// ---- faces ------------------------------------------------------------------------------------------------------------
const B_INK = '#2A1820';
// look: { iris, irisRim, brow, scar, lash, browW }
export const drawFace = look => (g, E) => {
  const B_BROW = look.brow || '#4A3218';
  const blink = clamp(E.blink ?? 0), t = E.time ?? 0;
  if (E.gloom > 0.01) {   // dread: blue shade and hatching over the upper face
    const gr = g.createLinearGradient(0, 0.9, 0, -0.1);
    gr.addColorStop(0, `rgba(52,60,120,${0.55 * E.gloom})`); gr.addColorStop(1, 'rgba(52,60,120,0)');
    g.fillStyle = gr; g.fillRect(-1.1, -0.1, 2.2, 1.1);
    g.strokeStyle = `rgba(38,44,96,${0.55 * E.gloom})`; g.lineWidth = 0.014;
    for (let i = 0; i < 13; i++) { const x = -0.6 + i * 0.1 + (i % 2) * 0.02, l = 0.2 + ((i * 37) % 10) * 0.022; g.beginPath(); g.moveTo(x, 0.72); g.lineTo(x, 0.72 - l * E.gloom); g.stroke(); }
  }
  for (const s of [-1, 1]) {
    const ex = s * 0.3, ey = 0.045, w = E.eyeW, h = E.eyeH * (1 - blink * 0.92);
    const tilt = (E.tilt ?? 0.035) * (1 - E.gloom);   // outer corner higher when aggressive
    const top = new Path2D();
    top.moveTo(ex - s * w, ey - tilt * 0.6); top.quadraticCurveTo(ex - s * w * 0.1, ey + h * 2.1, ex + s * w, ey + tilt);
    top.quadraticCurveTo(ex + s * w * 0.1, ey - h * 1.75, ex - s * w, ey - tilt * 0.6); top.closePath();
    g.save(); g.clip(top);
    g.fillStyle = '#F6F2EC'; g.fillRect(ex - 0.3, ey - 0.3, 0.6, 0.6);
    const ix = ex + E.lookX * 0.06, iy = ey + E.lookY + (E.wob ? Math.sin(t * 46 + s) * 0.004 * E.wob : 0);
    g.fillStyle = look.iris || '#6F8CA8'; g.beginPath(); g.arc(ix, iy, E.iris, 0, TAU); g.fill();
    g.strokeStyle = look.irisRim || '#2E4258'; g.lineWidth = 0.014; g.stroke();
    g.fillStyle = '#16121C'; g.beginPath(); g.arc(ix, iy, E.pupil, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ix - 0.022, iy + 0.024, 0.014, 0, TAU); g.fill();
    // lid shadow under the upper lid
    g.fillStyle = 'rgba(60,40,70,0.28)'; g.fillRect(ex - 0.3, ey + h * (1.0 - E.lidDrop * 0.9), 0.6, 0.3);
    g.restore();
    g.strokeStyle = B_INK; g.lineWidth = look.lash ? 0.046 : 0.03; g.beginPath(); g.moveTo(ex - s * w, ey - tilt * 0.6); g.quadraticCurveTo(ex - s * w * 0.1, ey + h * 2.1, ex + s * (w + 0.02), ey + tilt + 0.012); g.stroke();
    g.lineWidth = 0.012; g.beginPath(); g.moveTo(ex + s * w, ey + tilt); g.quadraticCurveTo(ex + s * w * 0.1, ey - h * 1.75, ex - s * w * 0.75, ey - h * 0.55 - tilt * 0.3); g.stroke();
    if (E.crease > 0.3) { g.lineWidth = 0.011; g.beginPath(); g.moveTo(ex - s * 0.1, ey - h - 0.075); g.quadraticCurveTo(ex + s * 0.02, ey - h - 0.1, ex + s * 0.12, ey - h - 0.06); g.stroke(); }
    // brow: heavy block, thicker towards the nose
    const bi = E.browIn, bo = E.browOut;
    g.fillStyle = B_BROW; g.beginPath();
    const bw = look.browW ?? 1;
    g.moveTo(s * 0.115, bi + 0.05 * bw); g.quadraticCurveTo(s * 0.3, (bi + bo) / 2 + 0.03 + 0.055 * bw, s * 0.55, bo + 0.02 * bw);
    g.lineTo(s * 0.56, bo - 0.03 * bw); g.quadraticCurveTo(s * 0.3, (bi + bo) / 2 + 0.03 - 0.05 * bw, s * 0.12, bi - 0.055 * bw); g.closePath(); g.fill();
    if (s > 0 && look.scar) { g.save(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 0.022; g.beginPath(); g.moveTo(0.4, bo + 0.12); g.lineTo(0.45, bo - 0.1); g.stroke(); g.restore(); }   // scar through his left brow
  }
  if (E.gloom > 0.3) { g.strokeStyle = B_INK; g.lineWidth = 0.011; for (const y of [0.62, 0.7]) { g.beginPath(); g.moveTo(-0.2, y); g.quadraticCurveTo(0, y + 0.03, 0.2, y); g.stroke(); } }
  // nostril hints under the modelled nose
  g.strokeStyle = B_INK; g.lineWidth = 0.014;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.055, -0.335); g.quadraticCurveTo(s * 0.1, -0.35, s * 0.118, -0.3); g.stroke(); }
  // mouth
  const w = E.mw, my = E.my + (E.wob ? Math.sin(t * 38) * 0.006 * E.wob : 0), cl = E.smile - E.skew, cr = E.smile + E.skew, op = E.open;
  const lip = new Path2D();
  lip.moveTo(-w, my + cl);
  lip.bezierCurveTo(-w * 0.5, my + cl * 0.2 + 0.018, w * 0.5, my + cr * 0.2 + 0.018, w, my + cr);
  if (E.wob > 0.4) lip.bezierCurveTo(w * 0.7, my - op * 1.9, w * 0.25, my - op * 1.2, 0, my - op * 1.75), lip.bezierCurveTo(-w * 0.25, my - op * 2.2, -w * 0.7, my - op * 1.3, -w, my + cl);
  else lip.bezierCurveTo(w * 0.62, my - op * 1.55 + cr * 0.3, -w * 0.62, my - op * 1.55 + cl * 0.3, -w, my + cl);
  lip.closePath();
  if (op > 0.02) {
    g.save(); g.clip(lip);
    g.fillStyle = '#4A1620'; g.fillRect(-1, my - 0.6, 2, 1.2);
    if (E.teeth > 0.05) {
      const ty = my + Math.max(cl, cr) + 0.03, th = op * (E.wob > 0.4 ? 0.55 : 1.42) * E.teeth;
      g.fillStyle = '#FBF7EE'; g.fillRect(-w, ty - th - 0.2 + 0.2, 2 * w, -0.3); g.fillRect(-w, ty - th, 2 * w, th + 0.05);
      g.strokeStyle = 'rgba(70,50,70,0.55)'; g.lineWidth = 0.008;
      for (let i = -5; i <= 5; i++) { const x = i * w / 5.2 + 0.012; g.beginPath(); g.moveTo(x, ty + 0.05); g.lineTo(x, ty - th); g.stroke(); }
      if (E.wob < 0.4) { g.lineWidth = 0.012; g.beginPath(); g.moveTo(-w, my + (cl + cr) * 0.25 - op * 0.62); g.quadraticCurveTo(0, my - op * 0.78, w, my + (cl + cr) * 0.25 - op * 0.62); g.stroke(); }
    }
    g.restore();
  }
  g.strokeStyle = B_INK; g.lineWidth = 0.026; g.stroke(lip);
  if (E.crease > 0.3) for (const s of [-1, 1]) { g.lineWidth = 0.014; g.beginPath(); g.moveTo(s * (w + 0.035), my + (s < 0 ? cl : cr) + 0.075); g.quadraticCurveTo(s * (w + 0.075), my + (s < 0 ? cl : cr) + 0.01, s * (w + 0.04), my + (s < 0 ? cl : cr) - 0.06); g.stroke(); }
  // chin dimple line
  g.lineWidth = 0.012; g.beginPath(); g.moveTo(-0.07, my - op * 1.6 - 0.12); g.quadraticCurveTo(0, my - op * 1.6 - 0.14, 0.07, my - op * 1.6 - 0.12); g.stroke();
  if (E.sweat > 0.01) { drop(g, 0.6, 0.42 - E.sweat * 0.25, 0.06, E.sweat); drop(g, -0.63, 0.16 - E.sweat * 0.18, 0.045, E.sweat * 0.9); drop(g, 0.52, -0.2 - E.sweat * 0.1, 0.035, E.sweat * 0.8); }
};

export const BRICK = {
  strain: { browIn: 0.14, browOut: 0.39, eyeH: 0.06, eyeW: 0.135, iris: 0.07, pupil: 0.03, lookX: 0, lookY: -0.02, lidDrop: 0.45, mw: 0.33, my: -0.585, smile: 0.02, open: 0.14, teeth: 1, skew: 0.02, sweat: 0, gloom: 0, wob: 0, crease: 1 },
  grin: { browIn: 0.165, browOut: 0.37, eyeH: 0.075, eyeW: 0.135, iris: 0.07, pupil: 0.034, lookX: 0, lookY: -0.02, lidDrop: 0.35, mw: 0.36, my: -0.57, smile: 0.11, open: 0.115, teeth: 1, skew: 0.035, sweat: 0, gloom: 0, wob: 0, crease: 1 },
  bored: { browIn: 0.21, browOut: 0.35, eyeH: 0.062, eyeW: 0.135, iris: 0.07, pupil: 0.034, lookX: 0, lookY: -0.03, lidDrop: 0.5, mw: 0.2, my: -0.6, smile: -0.02, open: 0.0, teeth: 0, skew: 0.02, sweat: 0, gloom: 0, wob: 0, crease: 0.5 },
  blank: { browIn: 0.34, browOut: 0.37, eyeH: 0.115, eyeW: 0.135, iris: 0.066, pupil: 0.03, lookX: 0, lookY: -0.05, lidDrop: 0.05, mw: 0.15, my: -0.6, smile: -0.01, open: 0.03, teeth: 0, skew: 0, sweat: 0, gloom: 0, wob: 0, crease: 0 },
  fear: { browIn: 0.5, browOut: 0.36, eyeH: 0.165, eyeW: 0.15, iris: 0.046, pupil: 0.016, lookX: 0, lookY: 0, lidDrop: 0, mw: 0.2, my: -0.62, smile: -0.07, open: 0.13, teeth: 0.6, skew: 0, sweat: 1, gloom: 1, wob: 1, crease: 0 },
};
export const DEV = {
  happy: { browIn: 0.40, browOut: 0.42, eyeH: 0.1, eyeW: 0.135, iris: 0.076, pupil: 0.036, lookX: 0, lookY: -0.01, lidDrop: 0.1, mw: 0.27, my: -0.55, smile: 0.1, open: 0.085, teeth: 1, skew: 0, sweat: 0, gloom: 0, wob: 0, crease: 0, tilt: -0.01 },
  hum: { browIn: 0.42, browOut: 0.42, eyeH: 0.03, eyeW: 0.135, iris: 0.076, pupil: 0.036, lookX: 0, lookY: -0.02, lidDrop: 0.3, mw: 0.2, my: -0.56, smile: 0.085, open: 0.0, teeth: 0, skew: 0.01, sweat: 0, gloom: 0, wob: 0, crease: 0, tilt: -0.02 },
  look: { browIn: 0.45, browOut: 0.43, eyeH: 0.125, eyeW: 0.14, iris: 0.07, pupil: 0.03, lookX: 0, lookY: 0, lidDrop: 0, mw: 0.13, my: -0.58, smile: 0.0, open: 0.045, teeth: 0, skew: 0, sweat: 0, gloom: 0, wob: 0, crease: 0, tilt: 0 },
};
export const MIA = {
  calm: { browIn: 0.40, browOut: 0.415, eyeH: 0.105, eyeW: 0.145, iris: 0.082, pupil: 0.038, lookX: 0, lookY: -0.01, lidDrop: 0.22, mw: 0.11, my: -0.57, smile: 0.03, open: 0.0, teeth: 0, skew: 0.012, sweat: 0, gloom: 0, wob: 0, crease: 0, tilt: 0.012 },
  ask: { browIn: 0.44, browOut: 0.42, eyeH: 0.125, eyeW: 0.145, iris: 0.082, pupil: 0.038, lookX: 0, lookY: 0, lidDrop: 0.05, mw: 0.09, my: -0.58, smile: 0.02, open: 0.03, teeth: 0, skew: 0.02, sweat: 0, gloom: 0, wob: 0, crease: 0, tilt: 0.012 },
};
Object.assign(MIA, {
  read: { ...MIA.calm, eyeH: 0.07, lidDrop: 0.6, lookY: -0.09, smile: 0.02 },                                                              // eyes on her book
  flat: { ...MIA.calm, browIn: 0.31, browOut: 0.405, eyeH: 0.085, lidDrop: 0.42, mw: 0.1, smile: -0.035, skew: 0.03 },          // not impressed
  laugh: { ...MIA.calm, browIn: 0.45, browOut: 0.44, eyeH: 0.028, lidDrop: 0.2, mw: 0.2, smile: 0.1, open: 0.11, teeth: 1 },
  warm: { ...MIA.calm, browIn: 0.43, browOut: 0.43, eyeH: 0.118, lidDrop: 0.12, mw: 0.15, smile: 0.085, open: 0.015 },
  talk: { ...MIA.calm, browIn: 0.445, browOut: 0.43, eyeH: 0.115, lidDrop: 0.1, mw: 0.14, smile: 0.06, open: 0.07, teeth: 1 },
});

// ---- the builder ----------------------------------------------------------------------------------------------------------
const Wk = [[-1, 0], [-0.975, 0.36], [-0.87, 0.62], [-0.66, 0.755], [-0.45, 0.79], [-0.1, 0.8], [0.25, 0.8], [0.55, 0.76], [0.78, 0.63], [0.93, 0.38], [1, 0]];
const Zf = [[-1, 0.1], [-0.975, 0.7], [-0.87, 0.9], [-0.66, 0.935], [-0.45, 0.93], [-0.2, 0.915], [0.03, 0.865], [0.23, 0.93], [0.5, 0.885], [0.78, 0.67], [0.93, 0.39], [1, 0]];
const Zb = [[-1, 0.1], [-0.9, 0.38], [-0.6, 0.62], [-0.3, 0.82], [0.1, 0.96], [0.45, 0.94], [0.75, 0.74], [0.93, 0.42], [1, 0]];
// jaw: > 0 squarer and wider below the cheeks, < 0 a narrower chin
const headShape = jaw => d => {
  const t = d.y, th = Math.atan2(d.x, d.z), s = Math.sin(th), c = Math.cos(th);
  const p = lerp(3.2, 2.3, clamp((t + 0.45) / 0.8)) - (jaw < 0 ? 0.5 * smooth(clamp((0.1 - t) / 0.7)) : 0), e = 2 / p;
  const wj = 1 + jaw * smooth(clamp((0.15 - t) / 0.8)) * (jaw < 0 ? 1.5 : 1);
  const x = prof(Wk, t) * wj * Math.sign(s) * Math.pow(Math.abs(s), e), z = (c >= 0 ? prof(Zf, t) : prof(Zb, t)) * Math.sign(c) * Math.pow(Math.abs(c), e);
  return V(x, t > 0.6 ? 0.6 + (t - 0.6) * 0.8 : t, z);
};
// hair as a shell over the head: thick where the latitude is above the hairline
function hairShell(shape, hairline, thick, soft = 5) {
  return sculpt(d => {
    const lat = Math.asin(clamp(d.y, -1, 1)) / DEG, th = Math.atan2(d.x, d.z) / DEG, k = smooth(clamp((lat - hairline(th)) / soft + 0.5));
    return shape(d).multiplyScalar(lerp(0.9, thick, k));
  }, 72, 52);
}

// o: dims, HS (half the head height), skin, hair, hairline(th), jaw, look, faces (default expression), noseK, earK,
//    torso: { profile, sz, tex | color }, arms: { r: [shoulder, elbow, wrist], color | upper/fore, cuff }, pants, legR: [hip, knee, ankle], shoes, hand, hairThick, stubble
function makePerson(o) {
  const f = new Figure(o.dims), d = o.dims;
  const OL = { w: 0.0095, min: 1.4, max: 4.8 }, OLT = { w: 0.006, min: 1.1, max: 3.4 };
  const RIM = { rim: 0.22, rimColor: o.rimColor || '#DCE6FF' };
  const skin = toonMat({ color: o.skin, ...RIM, bands: [0.02, 0.32, 0.5] }), pants = toonMat({ color: o.pants, rim: 0.12, rimColor: RIM.rimColor });
  const lr = o.legR;
  const pel = part(ellipsoid(lr[0] * 1.7, lr[0] * 1.4, lr[0] * 1.28), pants, { outline: OL }); pel.position.y = -0.03; f.pelvis.add(pel);
  for (const n of ['L', 'R']) {
    f['th' + n].add(part(limb(d.thigh, lr[0], lr[1], { seg: 16 }), pants, { outline: OL }));
    f['sh' + n].add(part(limb(d.shin, lr[1], lr[2], { seg: 16, bulge: 0.008 }), pants, { outline: OL }));
    f['foot' + n].add(sneaker({ ...o.shoes, outline: OL }));
  }
  const tm = o.torso.tex ? toonMat({ map: o.torso.tex, ...RIM }) : toonMat({ color: o.torso.color, ...RIM });
  const torso = part(o.torso.geo || lathe(o.torso.profile, { seg: 40, sz: o.torso.sz ?? 0.7, uvY: true }), tm, { outline: OL }); f.chest.add(torso);
  const neckY = d.neck[1];
  const neck = part(cyl(o.neckR * 0.9, o.neckR, o.neckH ?? 0.13, 16), skin, { outline: false }); neck.position.set(0, neckY + (o.neckH ?? 0.13) * 0.46, 0.004); neck.userData.inkWith = torso; f.chest.add(neck);
  const ar = o.arms.r, up = toonMat({ color: o.arms.upper || o.arms.color, ...RIM }), fo = toonMat({ color: o.arms.fore || o.arms.color, ...RIM });
  for (const n of ['L', 'R']) {
    const ball = part(ellipsoid(ar[0] * 1.08, ar[0], ar[0] * 1.08), up, { outline: OL }); ball.userData.inkWith = torso; f['ua' + n].add(ball);      // (ink: melts into the trunk)
    f['ua' + n].add(part(o.arms.upperGeo ? o.arms.upperGeo(d.upperArm) : limb(d.upperArm, ar[0], ar[1], { seg: 16, bulge: 0.006 }), up, { outline: OL }));
    f['fa' + n].add(part(o.arms.foreGeo ? o.arms.foreGeo(d.foreArm) : limb(d.foreArm, ar[1] * 1.05, ar[2], { seg: 16, bulge: 0.005 }), fo, { outline: OL }));
    if (o.arms.cuff) { const cuff = part(cyl(ar[2] * 1.05, ar[2] * 1.1, 0.05, 16), toonMat({ color: o.arms.cuff }), { outline: OL }); cuff.position.y = d.foreArm - 0.03; f['fa' + n].add(cuff); }
    const hm = new Hand({ scale: o.hand ?? 1, color: o.handColor || o.skin, chunky: o.handChunky ?? 1.08, left: n === 'L', outline: OLT }); f['hand' + n].add(hm.group); f['hand' + n + 'Model'] = hm;
  }
  // head
  const HS = o.HS, skull = new THREE.Group(); skull.scale.setScalar(HS); skull.position.y = d.headUp; f.head.add(skull);
  if (o.bare) return { fig: f, skull, HS, OL, OLT, RIM, skin, torso, neck };      // the body only: world/comic.js draws the head
  const shape = headShape(o.jaw ?? 0), headGeo = sculpt(shape, 72, 56);
  const tex = headTex(o.skin, o.hair, o.hairline, { extra: o.stubble ? (g, w, h, X, Yl) => {
    g.strokeStyle = 'rgba(60,40,20,0.5)'; g.lineWidth = 2;
    for (let i = 0; i < 2600; i++) { const th = ((i * 137.508) % 360) - 180, lat = 90 - ((i * 0.0731) % 1) * 125; if (lat < o.hairline(th) + 3) continue; const x = X(th), y = Yl(lat); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 7); g.stroke(); }
  } : null });
  const HOL = { w: 0.0105, min: 1.6, max: 6 };
  const head = part(headGeo, toonMat({ map: tex, rim: 0.24, rimColor: RIM.rimColor, bands: [0.02, 0.32, 0.5] }), { outline: HOL }); skull.add(head);
  const face = new FaceDecal(decalGeo(headGeo, { zMin: 0.1, push: 0.006, ext: 1.1 }), drawFace(o.look), { size: o.faceSize || 1536, ext: 1.1 }); skull.add(face.mesh);
  for (const s of [-1, 1]) { const ear = part(ellipsoid(0.075, 0.2, 0.135), skin, { outline: { w: 0.009, min: 1.4, max: 5 } }); ear.position.set(s * 0.79 * (1 + (o.jaw ?? 0) * 0.2), -0.04, -0.1); ear.rotation.set(0, -s * 0.5, s * 0.1); ear.scale.setScalar(o.earK ?? 1); skull.add(ear); }
  const nk = o.noseK ?? 1;
  const noseG = sculpt(dd => { const k = (1 - dd.y) / 2; return V(dd.x * lerp(0.05, 0.125, Math.pow(k, 0.8)) * nk, -0.145 + dd.y * 0.215 * nk, 0.895 + (dd.z > 0 ? dd.z : dd.z * 0.3) * lerp(0.045, 0.185, Math.pow(k, 1.25)) * nk); }, 20, 16);
  skull.add(part(noseG, skin, { outline: { w: 0.006, min: 1.1, max: 3.2 } }));
  let hairMesh = null;
  if (o.hairThick) { hairMesh = part(hairShell(shape, o.hairline, o.hairThick), toonMat({ color: o.hair, rim: 0.32, rimColor: o.hairRim || '#6A6488' }), { outline: HOL }); skull.add(hairMesh); }
  let E = { ...o.face };
  return {
    fig: f, face, skull, HS, hair: hairMesh, E: () => E, OL, OLT, RIM, skin, shape, headGeo, torso,
    setFace(e) { E = e; },
    update(t, { blink = 0, shade = 1, cool = 1 } = {}) { shadeDecal(face, skull, shade, cool); face.update({ ...E, blink, time: Math.round(t * 30) / 30 }); },
  };
}

// ---- Brick: varsity jacket, buzz cut, a head taller than Theo -----------------------------------------------------------
function jacketTex(num = '07') {
  return canvasTex(2048, 1024, (g, w, h) => {
    const NAVY = '#263C70', GOLD = '#E9B23C', CREAM = '#F3EBD8';
    g.fillStyle = NAVY; g.fillRect(0, 0, w, h);
    const rib = (y0, y1) => { g.fillStyle = GOLD; g.fillRect(0, y0, w, y1 - y0); g.fillStyle = NAVY; const hh = (y1 - y0); g.fillRect(0, y0 + hh * 0.28, w, hh * 0.14); g.fillRect(0, y0 + hh * 0.6, w, hh * 0.14); };
    rib(h * 0.90, h); rib(0, h * 0.075);
    for (const x of [0, w]) { g.fillStyle = '#1B2B54'; g.fillRect(x - 16, h * 0.075, 32, h * 0.825); g.fillStyle = CREAM; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + (x ? -7 : 7), h * (0.16 + k * 0.125), 9, 0, TAU); g.fill(); } }
    g.save(); g.translate(w * 0.082, h * 0.36); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '230px Graduate'; g.lineJoin = 'round'; g.strokeStyle = CREAM; g.lineWidth = 26; g.strokeText('H', 0, 0); g.fillStyle = GOLD; g.fillText('H', 0, 0); g.restore();
    g.strokeStyle = '#1B2B54'; g.lineWidth = 12; g.lineCap = 'round';
    for (const s of [-1, 1]) { const x = s > 0 ? w * 0.085 : w * 0.915; g.beginPath(); g.moveTo(x - 60 * s, h * 0.69); g.lineTo(x + 30 * s, h * 0.80); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = CREAM; g.font = '150px Graduate'; g.fillText('GULLS', w * 0.5, h * 0.27);
    g.font = '330px Graduate'; g.lineWidth = 22; g.strokeStyle = GOLD; g.strokeText(num, w * 0.5, h * 0.56); g.fillText(num, w * 0.5, h * 0.56);
    // drawn folds at the sides
    g.strokeStyle = 'rgba(14,20,44,0.5)'; g.lineWidth = 9;
    for (const s of [1, -1]) { const u = x => (s > 0 ? x : 1 - x) * w; for (const [a, b, c, e] of [[0.19, 0.5, 0.24, 0.62], [0.2, 0.66, 0.26, 0.76], [0.3, 0.52, 0.34, 0.68]]) { g.beginPath(); g.moveTo(u(a), h * b); g.quadraticCurveTo(u((a + c) / 2) + 14 * s, h * (b + e) / 2 + 10, u(c), h * e); g.stroke(); } }
  }, { aniso: 8 });
}
// o: another member of his team in the same jacket: { skin, hair, look, stubble, num, faceSize }
export function makeBrick(o = {}) {
  const hairline = th => {
    const a = Math.abs(th); let lat;
    if (a < 36) lat = 36.5 - 2.5 * Math.cos(a / 36 * Math.PI); else if (a < 56) lat = lerp(39, 22, (a - 36) / 20); else if (a < 72) lat = lerp(22, -6, (a - 56) / 16);
    else if (a < 80) lat = -6; else if (a < 104) { const u = (a - 80) / 24; lat = -6 + 16 * Math.sin(u * Math.PI) - 2 * u; } else lat = lerp(-8, -30, (a - 104) / 76);
    return lat + 1.6 * tooth(th, 6);
  };
  const p = makePerson({
    dims: { hipH: 0.98, hipW: 0.105, hipDrop: -0.045, spine: 0.345, shoulder: [0.232, 0.2, -0.005], neck: [0, 0.285, 0.008], headUp: 0.155, upperArm: 0.33, foreArm: 0.29, thigh: 0.47, shin: 0.435, ankleH: 0.08 },
    HS: 0.148, skin: o.skin || '#E0A681', hair: o.hair || '#7A5A34', hairline, stubble: o.stubble ?? true, jaw: 0, look: { iris: '#6F8CA8', irisRim: '#2E4258', brow: '#4A3218', scar: true, ...(o.look || {}) }, face: BRICK.bored, rimColor: '#FFDDB0', ...(o.faceSize ? { faceSize: o.faceSize } : {}),
    torso: { profile: [[0.001, -0.385], [0.13, -0.385], [0.17, -0.37], [0.176, -0.33], [0.172, -0.24], [0.176, -0.12], [0.196, 0.0], [0.214, 0.09], [0.222, 0.16], [0.205, 0.215], [0.15, 0.255], [0.098, 0.28], [0.083, 0.305], [0.001, 0.305]], sz: 0.7, tex: jacketTex(o.num) },
    arms: { r: [0.078, 0.066, 0.056], color: '#D8CFBB', cuff: '#E0A935' }, neckR: 0.07, pants: '#2D3142', legR: [0.098, 0.072, 0.056], shoes: { upper: '#2A2C3A', sole: '#E9E4DA', accent: '#E0A935', s: 1.28, high: true }, hand: 1.12,
  });
  const collar = part(new THREE.TorusGeometry(0.08, 0.016, 10, 28), toonMat({ color: '#E0A935' }), { outline: p.OL }); collar.rotation.x = Math.PI / 2 - 0.12; collar.position.set(0, 0.296, 0.004); p.fig.chest.add(collar);
  return p;
}

// ---- Dev: Theo's best friend. Green bomber, always carrying food -------------------------------------------------------------
function bomberTex() {
  return canvasTex(2048, 1024, (g, w, h) => {
    const GREEN = '#3E8A4E', DARK = '#2C6A3C';
    g.fillStyle = GREEN; g.fillRect(0, 0, w, h);
    const rib = (y0, y1) => { g.fillStyle = DARK; g.fillRect(0, y0, w, y1 - y0); g.strokeStyle = 'rgba(12,36,22,0.6)'; g.lineWidth = 5; for (let i = 0; i < 110; i++) { const x = (i + 0.5) / 110 * w; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); } };
    rib(h * 0.88, h); rib(0, h * 0.07);
    for (const x of [0, w]) { g.fillStyle = '#245A32'; g.fillRect(x - 18, h * 0.07, 36, h * 0.81); g.fillStyle = '#D9D6CE'; g.fillRect(x - 6, h * 0.07, 12, h * 0.81); g.fillStyle = '#8D8A86'; for (let y = h * 0.07; y < h * 0.88; y += 15) g.fillRect(x - 6, y, 12, 5); }
    g.strokeStyle = 'rgba(16,48,28,0.55)'; g.lineWidth = 10; g.lineCap = 'round';
    for (const s of [1, -1]) {
      const u = x => (s > 0 ? x : 1 - x) * w;
      g.beginPath(); g.moveTo(u(0.07), h * 0.62); g.lineTo(u(0.16), h * 0.7); g.stroke();                                   // slanted pocket
      for (const [a, b, c, e] of [[0.19, 0.42, 0.25, 0.56], [0.2, 0.62, 0.27, 0.74], [0.31, 0.5, 0.35, 0.68], [0.42, 0.56, 0.47, 0.7], [0.1, 0.78, 0.2, 0.83]]) { g.beginPath(); g.moveTo(u(a), h * b); g.quadraticCurveTo(u((a + c) / 2) + 16 * s, h * (b + e) / 2 + 12, u(c), h * e); g.stroke(); }
    }
    // a pin on his chest: a slice of pizza
    g.save(); g.translate(w * 0.085, h * 0.3); g.fillStyle = '#F2C230'; g.strokeStyle = '#1B1A22'; g.lineWidth = 7; g.beginPath(); g.moveTo(-34, -34); g.lineTo(38, -20); g.lineTo(-6, 44); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#C7382E'; for (const [x, y] of [[-8, -14], [10, -6], [-4, 12]]) { g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); } g.restore();
    const r = srand(47); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${rr(r, 0.012, 0.03)})`; g.beginPath(); g.ellipse(r() * w, r() * h, rr(r, 30, 120), rr(r, 8, 26), rr(r, -0.4, 0.4), 0, TAU); g.fill(); }
  });
}
export function makeDev() {
  const hairline = th => { const a = Math.abs(th); return (a < 50 ? lerp(41, 35, a / 50) : a < 95 ? lerp(35, -2, (a - 50) / 45) : lerp(-2, -26, (a - 95) / 85)) + 3 * tooth(th + 5, 16); };
  const p = makePerson({
    dims: { hipH: 0.86, hipW: 0.1, hipDrop: -0.04, spine: 0.3, shoulder: [0.205, 0.165, 0], neck: [0, 0.24, 0.006], headUp: 0.16, upperArm: 0.275, foreArm: 0.245, thigh: 0.41, shin: 0.385, ankleH: 0.075 },
    HS: 0.158, skin: '#C68E63', hair: '#1E1A22', hairline, hairThick: 1.085, hairRim: '#4A4A66', jaw: 0.1, look: { iris: '#5A3A22', irisRim: '#2A1A10', brow: '#1E1A22', browW: 0.8 }, face: DEV.happy, noseK: 0.95,
    torso: { profile: [[0.001, -0.36], [0.14, -0.36], [0.19, -0.345], [0.2, -0.3], [0.205, -0.2], [0.205, -0.08], [0.2, 0.02], [0.198, 0.1], [0.19, 0.16], [0.165, 0.205], [0.12, 0.235], [0.085, 0.25], [0.074, 0.268], [0.001, 0.268]], sz: 0.8, tex: bomberTex() },
    arms: { r: [0.076, 0.066, 0.055], color: '#3E8A4E', cuff: '#2C6A3C' }, neckR: 0.062, pants: '#4A4F66', legR: [0.098, 0.074, 0.058], shoes: { upper: '#E9E4DA', sole: '#D8D2C4', accent: '#3E8A4E', s: 1.12 }, hand: 1.0,
  });
  const collar = part(new THREE.TorusGeometry(0.078, 0.02, 10, 28), toonMat({ color: '#2C6A3C' }), { outline: p.OL }); collar.rotation.x = Math.PI / 2 - 0.12; collar.position.set(0, 0.258, 0.004); p.fig.chest.add(collar);
  return p;
}

// ---- Mia: yellow raincoat, headphones round her neck, a notebook ------------------------------------------------------------
function coatTex() {
  return canvasTex(2048, 1024, (g, w, h) => {
    g.fillStyle = '#F2C230'; g.fillRect(0, 0, w, h);
    for (const x of [0, w]) { g.fillStyle = '#D9A81E'; g.fillRect(x - 26, 0, 52, h); g.fillStyle = '#3A3C47'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + (x ? -12 : 12), h * (0.2 + k * 0.15), 13, 0, TAU); g.fill(); } }
    g.strokeStyle = 'rgba(150,104,10,0.55)'; g.lineWidth = 10; g.lineCap = 'round';
    for (const s of [1, -1]) { const u = x => (s > 0 ? x : 1 - x) * w; g.strokeRect(u(0.07) - (s > 0 ? 0 : 150), h * 0.62, 150, 120); for (const [a, b, c, e] of [[0.2, 0.3, 0.26, 0.5], [0.22, 0.6, 0.3, 0.86], [0.36, 0.4, 0.4, 0.8], [0.45, 0.5, 0.49, 0.9]]) { g.beginPath(); g.moveTo(u(a), h * b); g.quadraticCurveTo(u((a + c) / 2) + 18 * s, h * (b + e) / 2, u(c), h * e); g.stroke(); } }
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse(w * 0.14, h * 0.3, 60, 150, 0.2, 0, TAU); g.fill(); g.beginPath(); g.ellipse(w * 0.86, h * 0.34, 50, 140, -0.2, 0, TAU); g.fill();   // wet shine
  });
}
export function makeMia() {
  // a bob: fringe over the forehead, hair down to the jaw at the sides and back
  const hairline = th => { const a = Math.abs(th); return a < 40 ? 24 + 4 * tooth(th + 4, 11) + 3 * (a / 40) : a < 62 ? lerp(27, -38, smooth((a - 40) / 22)) : -40 + 2 * tooth(th, 20); };
  const p = makePerson({
    dims: { hipH: 0.8, hipW: 0.078, hipDrop: -0.035, spine: 0.27, shoulder: [0.15, 0.135, 0], neck: [0, 0.2, 0.005], headUp: 0.15, upperArm: 0.245, foreArm: 0.22, thigh: 0.385, shin: 0.36, ankleH: 0.065 },
    HS: 0.15, skin: '#F0C9A8', hair: '#4A2E2A', hairline, hairThick: 1.12, hairRim: '#B87A5A', jaw: -0.07, look: { iris: '#4E7A5A', irisRim: '#24402C', brow: '#3A2A3C', browW: 0.55, lash: true }, face: MIA.calm, noseK: 0.7, earK: 0.8,
    torso: { profile: [[0.001, -0.62], [0.2, -0.62], [0.215, -0.6], [0.205, -0.45], [0.18, -0.25], [0.158, -0.08], [0.152, 0.02], [0.15, 0.1], [0.14, 0.15], [0.115, 0.185], [0.085, 0.205], [0.066, 0.22], [0.001, 0.22]], sz: 0.76, tex: coatTex() },
    arms: { r: [0.056, 0.05, 0.043], color: '#F2C230', cuff: '#D9A81E' }, neckR: 0.045, pants: '#34384A', legR: [0.07, 0.054, 0.045], shoes: { upper: '#C7382E', sole: '#EFE9DC', accent: '#EFE9DC', s: 0.95, high: true }, hand: 0.84,
  });
  const f = p.fig, yel = toonMat({ color: '#F2C230', rim: 0.22 }), dark = toonMat({ color: '#2B2E38', rim: 0.3, rimColor: '#C9D6F0' });
  const hood = part(ellipsoid(0.12, 0.085, 0.09), yel, { outline: p.OL }); hood.position.set(0, 0.19, -0.1); hood.rotation.x = -0.3; f.chest.add(hood);
  const band = part(new THREE.TorusGeometry(0.07, 0.012, 8, 24, Math.PI * 1.25), dark, { outline: p.OLT }); band.rotation.set(Math.PI / 2 - 0.25, 0, Math.PI * 0.875 - Math.PI); band.position.set(0, 0.225, -0.01); f.chest.add(band);
  for (const s of [1, -1]) { const cup = part(cyl(0.04, 0.04, 0.035, 16), toonMat({ color: '#E8533A' }), { outline: p.OLT }); cup.rotation.z = Math.PI / 2; cup.rotation.y = s * 0.5; cup.position.set(s * 0.072, 0.21, 0.045); f.chest.add(cup); }
  const nb = part(rbox(0.13, 0.17, 0.025, 0.006), toonMat({ color: '#3B4F8A' }), { outline: p.OLT }); nb.position.set(0, 0.075, 0.03); nb.rotation.z = 0.15; f.handR.add(nb);
  return p;
}

// ---- things they hold ---------------------------------------------------------------------------------------------------------
// a burrito in a fist (hand 1.0, chunky 1.08): put it at pos on the hand group, scale it, pose the hand with curl + thumb.
// Solved with tools/grip.mjs so that no finger goes inside it; for the left hand use x = -pos[0].
export const BURRITO_GRIP = { pos: [0.045, 0.065, 0.0514], scale: [1, 0.85, 0.85], curl: [0, 0.46, 0.5, 0.47, 0.39], thumb: [55, 10, -95, 30] };
// a burrito in foil, its axis along x. Dev's own is half unwrapped (+x end); with a label it is the one he bought for Theo.
export function makeBurrito(labelText = null) {
  const foil = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8C94A6'; g.fillRect(0, 0, w, h);
    const r = srand(labelText ? 5 : 9);
    for (let i = 0; i < 170; i++) { const x = r() * w, y = r() * h, s = rr(r, 18, 70); g.fillStyle = `rgba(${r() < 0.5 ? '236,242,255' : '62,72,98'},${rr(r, 0.14, 0.4)})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(r, -s, s), y + rr(r, -s, s)); g.lineTo(x + rr(r, -s, s), y + rr(r, -s, s)); g.closePath(); g.fill(); }
    g.strokeStyle = 'rgba(34,40,60,0.5)'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(r, -70, 70), y + rr(r, -70, 70)); g.stroke(); }
    if (labelText) {   // marker on masking tape. u runs round the tube, v along it
      g.save(); g.translate(w * 0.25, h * 0.5); g.rotate(-Math.PI / 2); g.fillStyle = '#F4E9C9'; g.fillRect(-170, -58, 340, 116); g.strokeStyle = 'rgba(120,100,60,0.6)'; g.lineWidth = 4; g.strokeRect(-170, -58, 340, 116);
      g.fillStyle = '#1B1A22'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 74px Caveat'; g.fillText(labelText, 0, 4); g.restore();
    }
  });
  const OLB = { w: 0.006, min: 1.2, max: 3.6 }, g = new THREE.Group();
  const fm = toonMat({ map: foil, rim: 0.12, rimColor: '#E8F0FF', spec: 0.12, specSize: 0.93 });
  if (labelText) {
    // rings evenly spaced along it, so that the letters on the tape keep their width
    g.add(part(tube([-0.1, -0.086, -0.064, -0.043, -0.021, 0, 0.021, 0.043, 0.064, 0.086, 0.1].map(x => V(x, 0, 0)), [0.022, 0.036, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.036, 0.022], { seg: 14, up: V(0, 0, 1), capSteps: 2 }), fm, { outline: OLB }));
  } else {
    const tort = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#C9A46A'; c.fillRect(0, 0, w, h); const r = srand(3); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(150,96,44,${rr(r, 0.25, 0.6)})`; c.beginPath(); c.ellipse(r() * w, r() * h, rr(r, 5, 16), rr(r, 4, 11), r() * 3, 0, TAU); c.fill(); } });
    g.add(part(tube([V(-0.04, 0, 0), V(0.04, 0, 0), V(0.088, 0, 0), V(0.1, 0, 0)], [0.036, 0.037, 0.035, 0.026], { seg: 14, up: V(0, 0, 1) }), toonMat({ map: tort, rim: 0.15 }), { outline: OLB }));
    const fill = part(cyl(0.026, 0.026, 0.006, 14), toonMat({ color: '#7A3B22' }), { outline: false }); fill.rotation.z = Math.PI / 2; fill.position.x = 0.1; g.add(fill);
    for (const [y, z, c] of [[0.008, 0.006, '#6FA84A'], [-0.009, -0.004, '#D9442E'], [0.0, -0.014, '#F2D46A']]) { const b = part(ellipsoid(0.006, 0.009, 0.008), toonMat({ color: c }), { outline: false }); b.position.set(0.103, y, z); g.add(b); }
    g.add(part(tube([V(-0.1, 0, 0), V(-0.086, 0, 0), V(-0.05, 0, 0), V(-0.025, 0, 0), V(-0.008, 0, 0), V(0.0, 0, 0)], [0.022, 0.036, 0.04, 0.041, 0.043, 0.048], { seg: 14, up: V(0, 0, 1) }), fm, { outline: OLB }));
  }
  return g;
}

// ---- poses that fit any build ---------------------------------------------------------------------------------------------
export function standPose(d, { armOut = 0.05, lean = 2, feet = 0.015 } = {}) {
  const shY = d.hipH + d.spine + d.shoulder[1], arm = (d.upperArm + d.foreArm) * 0.965, hx = d.shoulder[0] + armOut;
  return {
    hip: [0, d.hipH, 0], hipRot: [0, 0, 0], chest: [lean, 0, 0], head: [0, 0, 0],
    handL: [hx, shY - arm, 0.03], handR: [-hx, shY - arm, 0.03], elbowL: [0.5, -0.2, -1], elbowR: [-0.5, -0.2, -1],
    footL: [d.hipW + feet, d.ankleH, 0.01], footR: [-d.hipW - feet, d.ankleH, -0.01], footRotL: [0, 10, 0], footRotR: [0, -10, 0], curlL: 0.45, curlR: 0.45,
  };
}
// a walk cycle, ph 0..1 (left heel lands at 0). Around x = z = 0; the caller moves the root by stride * 2 per cycle.
export function walkPose(d, ph, { stride = 0.3, swing = 0.16, lean = 3, bob = 0.012 } = {}) {
  const foot = p => {
    p = ((p % 1) + 1) % 1;
    if (p < 0.6) { const u = p / 0.6; return { z: lerp(stride, -stride, u), y: d.ankleH, pitch: u < 0.12 ? lerp(-16, 0, u / 0.12) : u > 0.75 ? lerp(0, 26, (u - 0.75) / 0.25) : 0 }; }
    const s = (p - 0.6) / 0.4, e = s * s * (3 - 2 * s);
    return { z: lerp(-stride, stride, e), y: d.ankleH + 0.075 * Math.sin(Math.PI * s), pitch: lerp(26, -16, e) };
  };
  const L = foot(ph), R = foot(ph + 0.5), sw = Math.sin(TAU * ph), shY = d.hipH + d.spine + d.shoulder[1], arm = (d.upperArm + d.foreArm) * 0.95, hx = d.shoulder[0] + 0.045;
  return {
    hip: [0, d.hipH - 0.012 + bob * Math.cos(2 * TAU * ph + 0.4), 0], hipRot: [0, -5 * sw, 0], chest: [lean, 7 * sw, 0], head: [0, -4 * sw, 0],
    handL: [hx, shY - arm + 0.02 * Math.abs(sw), 0.03 - swing * Math.cos(TAU * ph)], handR: [-hx, shY - arm + 0.02 * Math.abs(sw), 0.03 + swing * Math.cos(TAU * ph)],
    elbowL: [0.5, -0.2, -1], elbowR: [-0.5, -0.2, -1], curlL: 0.5, curlR: 0.5,
    footL: [d.hipW + 0.01, L.y, L.z], footR: [-d.hipW - 0.01, R.y, R.z], footRotL: [L.pitch, 6, 0], footRotR: [R.pitch, -6, 0],
  };
}

// ---- more faces for the three of them --------------------------------------------------------------------------------------
Object.assign(MIA, {
  smile: { ...MIA.calm, eyeH: 0.09, lidDrop: 0.2, mw: 0.16, smile: 0.085, open: 0.02 },
  laugh: { ...MIA.calm, browIn: 0.44, browOut: 0.44, eyeH: 0.034, lidDrop: 0.2, mw: 0.21, smile: 0.1, open: 0.11, teeth: 1 },
  cold: { ...MIA.calm, browIn: 0.3, browOut: 0.4, eyeH: 0.075, lidDrop: 0.45, mw: 0.1, smile: -0.04, open: 0 },
  worry: { ...MIA.calm, browIn: 0.5, browOut: 0.38, eyeH: 0.14, lidDrop: 0, mw: 0.1, smile: -0.04, open: 0.05 },
  shock: { ...MIA.calm, browIn: 0.52, browOut: 0.46, eyeH: 0.17, iris: 0.062, pupil: 0.024, lidDrop: 0, mw: 0.12, smile: -0.02, open: 0.13 },
});
Object.assign(DEV, {
  deadpan: { ...DEV.look, eyeH: 0.07, lidDrop: 0.5, mw: 0.12, smile: -0.01, open: 0, lookY: -0.05 },
  chew: { ...DEV.look, eyeH: 0.06, lidDrop: 0.45, mw: 0.15, smile: 0.03, open: 0.03, lookY: -0.07 },
  sad: { ...DEV.look, browIn: 0.5, browOut: 0.38, eyeH: 0.09, lidDrop: 0.3, mw: 0.12, smile: -0.05, open: 0, lookY: -0.06 },
  yell: { ...DEV.look, browIn: 0.3, browOut: 0.46, eyeH: 0.05, lidDrop: 0.1, mw: 0.3, my: -0.6, smile: -0.02, open: 0.2, teeth: 1, sweat: 0.6 },
  shock: { ...DEV.look, browIn: 0.52, browOut: 0.48, eyeH: 0.16, iris: 0.05, pupil: 0.02, mw: 0.14, open: 0.12 },
});
Object.assign(BRICK, {
  glare: { ...BRICK.bored, browIn: 0.12, browOut: 0.4, eyeH: 0.07, lidDrop: 0.3, mw: 0.22, smile: -0.06, crease: 1 },
  shame: { ...BRICK.blank, browIn: 0.38, browOut: 0.33, eyeH: 0.09, lookY: -0.07, mw: 0.2, smile: -0.06, sweat: 0.5 },
  shout: { ...BRICK.strain, open: 0.24, mw: 0.36, eyeH: 0.08 },
  laugh: { ...BRICK.grin, eyeH: 0.03, open: 0.18, smile: 0.12 },
  set: { ...BRICK.bored, browIn: 0.16, browOut: 0.38, eyeH: 0.08, lidDrop: 0.2, mw: 0.2, smile: -0.03 },
});

// ---- the grown-ups: June (Theo's grandmother, the laundromat is hers), a teacher, the principal ---------------------------------
const FACE0 = { browIn: 0.4, browOut: 0.4, eyeH: 0.09, eyeW: 0.13, iris: 0.074, pupil: 0.034, lookX: 0, lookY: -0.01, lidDrop: 0.25, mw: 0.16, my: -0.57, smile: 0.03, open: 0, teeth: 0, skew: 0, sweat: 0, gloom: 0, wob: 0, crease: 0.4, tilt: 0 };
export const JUNE = {
  warm: { ...FACE0, browIn: 0.42, eyeH: 0.07, lidDrop: 0.3, mw: 0.2, smile: 0.09, crease: 0.7, tilt: -0.01 },
  firm: { ...FACE0, browIn: 0.34, eyeH: 0.085, mw: 0.14, smile: 0.012, crease: 0.7 },
  talk: { ...FACE0, browIn: 0.42, eyeH: 0.08, mw: 0.17, smile: 0.05, open: 0.06, teeth: 1, crease: 0.7 },
  wink: { ...FACE0, browIn: 0.42, eyeH: 0.03, lidDrop: 0.3, mw: 0.2, smile: 0.1, crease: 0.8 },
};
export const TEACH = {
  strict: { ...FACE0, browIn: 0.3, eyeH: 0.085, lidDrop: 0.3, mw: 0.13, my: -0.58, smile: -0.03, crease: 0.5, tilt: 0.02 },
  read: { ...FACE0, browIn: 0.36, eyeH: 0.07, lookY: -0.08, lidDrop: 0.5, mw: 0.13, open: 0.05, teeth: 1 },
  stunned: { ...FACE0, browIn: 0.52, browOut: 0.46, eyeH: 0.15, iris: 0.06, pupil: 0.026, lidDrop: 0, mw: 0.11, open: 0.07 },
};
export const PRINC = {
  beam: { ...FACE0, browIn: 0.44, browOut: 0.44, eyeH: 0.05, mw: 0.3, smile: 0.12, open: 0.11, teeth: 1, crease: 0.6 },
  announce: { ...FACE0, browIn: 0.47, browOut: 0.46, eyeH: 0.1, lidDrop: 0.1, mw: 0.26, my: -0.59, smile: 0.04, open: 0.17, teeth: 1, crease: 0.6 },
  stunned: { ...FACE0, browIn: 0.54, browOut: 0.48, eyeH: 0.155, iris: 0.058, pupil: 0.024, lidDrop: 0, mw: 0.1, my: -0.6, smile: -0.03, open: 0.12, crease: 0.2 },
};
const ringHair = (top, side, back) => th => { const a = Math.abs(th); return a < 48 ? lerp(top, top - 4, a / 48) : a < 92 ? lerp(top - 4, side, (a - 48) / 44) : lerp(side, back, (a - 92) / 88); };
// round glasses in front of the eyes (skull units: the eyes are at x = +-0.3, y = 0.045)
function addGlasses(p, color = '#8A2E2E', r = 0.2) {
  const m = toonMat({ color }), g = new THREE.Group();
  for (const s of [-1, 1]) { const rim = part(new THREE.TorusGeometry(r, 0.024, 8, 28), m, { outline: false }); rim.position.set(s * 0.3, 0.045, 0.955); rim.rotation.y = s * 0.16; g.add(rim); const arm = part(box(0.02, 0.02, 0.9), m, { outline: false }); arm.position.set(s * 0.62, 0.06, 0.45); arm.rotation.y = -s * 0.36; g.add(arm); }
  const bridge = part(box(0.2, 0.024, 0.024), m, { outline: false }); bridge.position.set(0, 0.07, 0.985); g.add(bridge);
  p.skull.add(g); return g;
}
const bun = (p, color, pos, r = 0.34) => { const b = part(ellipsoid(r, r * 0.85, r), toonMat({ color, rim: 0.3, rimColor: '#FFFFFF' }), { outline: { w: 0.0105, min: 1.6, max: 6 } }); b.position.set(...pos); p.skull.add(b); return b; };
const buttons = (p, color, ys, z) => ys.forEach(y => { const b = part(cyl(0.013, 0.013, 0.008, 10), toonMat({ color }), { outline: false }); b.rotation.x = Math.PI / 2; b.position.set(0, y, z); p.fig.chest.add(b); });
export function makeJune() {
  const p = makePerson({
    dims: { hipH: 0.76, hipW: 0.1, hipDrop: -0.04, spine: 0.27, shoulder: [0.168, 0.13, 0], neck: [0, 0.2, 0.005], headUp: 0.15, upperArm: 0.24, foreArm: 0.215, thigh: 0.365, shin: 0.345, ankleH: 0.065 },
    HS: 0.152, skin: '#EFC9A6', hair: '#DAD7D2', hairline: ringHair(40, 12, -24), hairThick: 1.1, hairRim: '#FFFFFF', jaw: 0.06, look: { iris: '#6A5A3A', irisRim: '#3A2E1A', brow: '#B0ABA2', browW: 0.6 }, face: JUNE.warm, noseK: 0.85,
    torso: { profile: [[0.001, -0.42], [0.2, -0.42], [0.228, -0.38], [0.234, -0.28], [0.226, -0.15], [0.206, -0.04], [0.19, 0.05], [0.18, 0.11], [0.16, 0.16], [0.125, 0.19], [0.09, 0.205], [0.07, 0.22], [0.001, 0.22]], sz: 0.8, color: '#DDA722' },
    arms: { r: [0.068, 0.06, 0.05], color: '#DDA722', cuff: '#C28F14' }, neckR: 0.05, pants: '#6A5A78', legR: [0.09, 0.066, 0.052], shoes: { upper: '#F4F1EC', sole: '#D8D2C4', accent: '#E86A9A', s: 0.95 }, hand: 0.9,
  });
  addGlasses(p, '#8A2E2E'); bun(p, '#DAD7D2', [0, 0.72, -0.5]); buttons(p, '#7A5A12', [0.12, 0.03, -0.06, -0.15, -0.24], 0.165);
  const collar = part(new THREE.TorusGeometry(0.066, 0.02, 10, 24), toonMat({ color: '#FFFFFF' }), { outline: p.OL }); collar.rotation.x = Math.PI / 2 - 0.12; collar.position.set(0, 0.208, 0.004); p.fig.chest.add(collar);
  return p;
}
export function makeTeacher() {
  const p = makePerson({
    dims: { hipH: 0.9, hipW: 0.09, hipDrop: -0.04, spine: 0.3, shoulder: [0.17, 0.15, 0], neck: [0, 0.225, 0.005], headUp: 0.15, upperArm: 0.27, foreArm: 0.245, thigh: 0.435, shin: 0.4, ankleH: 0.07 },
    HS: 0.148, skin: '#E9BE98', hair: '#5A2E22', hairline: ringHair(38, 10, -22), hairThick: 1.09, hairRim: '#C98A6A', jaw: -0.05, look: { iris: '#4A6A8A', irisRim: '#22364A', brow: '#4A2A1E', browW: 0.55, lash: true }, face: TEACH.strict, noseK: 0.8, earK: 0.85,
    torso: { profile: [[0.001, -0.4], [0.165, -0.4], [0.185, -0.37], [0.18, -0.26], [0.158, -0.12], [0.15, -0.02], [0.16, 0.06], [0.158, 0.12], [0.145, 0.165], [0.115, 0.2], [0.085, 0.218], [0.064, 0.235], [0.001, 0.235]], sz: 0.74, color: '#2FA7A0' },
    arms: { r: [0.058, 0.05, 0.043], color: '#2FA7A0', cuff: '#1F7F7A' }, neckR: 0.045, pants: '#3A3F52', legR: [0.078, 0.058, 0.046], shoes: { upper: '#2A2C3A', sole: '#1B1C24', accent: '#2A2C3A', s: 0.95 }, hand: 0.88,
  });
  addGlasses(p, '#C7382E', 0.19); bun(p, '#5A2E22', [0, 0.92, -0.2], 0.3); buttons(p, '#F4F1EC', [0.14, 0.05, -0.04], 0.125);
  return p;
}
export function makePrincipal() {
  const p = makePerson({
    dims: { hipH: 0.93, hipW: 0.105, hipDrop: -0.045, spine: 0.32, shoulder: [0.215, 0.175, 0], neck: [0, 0.26, 0.006], headUp: 0.155, upperArm: 0.3, foreArm: 0.265, thigh: 0.445, shin: 0.415, ankleH: 0.078 },
    HS: 0.152, skin: '#9A6A48', hair: '#C9C6C0', hairline: ringHair(86, 24, -18), hairThick: 1.05, hairRim: '#FFFFFF', jaw: 0.14, look: { iris: '#3A2A1A', irisRim: '#1E140A', brow: '#8A8680', browW: 0.9 }, face: PRINC.beam, noseK: 1.05,
    torso: { profile: [[0.001, -0.4], [0.17, -0.4], [0.215, -0.38], [0.228, -0.3], [0.232, -0.16], [0.228, -0.04], [0.218, 0.05], [0.214, 0.12], [0.2, 0.18], [0.165, 0.225], [0.115, 0.255], [0.086, 0.27], [0.001, 0.27]], sz: 0.8, color: '#1F3F6E' },
    arms: { r: [0.076, 0.066, 0.056], color: '#1F3F6E', cuff: '#FFFFFF' }, neckR: 0.062, pants: '#1B2C4E', legR: [0.098, 0.074, 0.058], shoes: { upper: '#2A2420', sole: '#14100E', accent: '#2A2420', s: 1.15 }, hand: 1.05,
  });
  const shirt = part(new THREE.CircleGeometry(0.075, 3, Math.PI / 2 + Math.PI), toonMat({ color: '#FFFFFF' }), { outline: false }); shirt.position.set(0, 0.175, 0.176); shirt.rotation.x = -0.2; p.fig.chest.add(shirt);
  const tie = part(rbox(0.045, 0.24, 0.012, 0.005), toonMat({ color: '#F2B92E' }), { outline: p.OLT }); tie.position.set(0, 0.07, 0.185); tie.rotation.x = -0.06; p.fig.chest.add(tie);
  return p;
}
export { makePerson, headShape, hairShell };
