// VII · Sixty-one years (lines 093-100): four habits, one movement each, the movement that comes back at the stadium. Hog's big one
// always lands, so he never has to keep his feet and his weight moves onto the front one; Theo flinches right, so Tally circles left
// until left is the only way she knows; he screams when Sloane squeezes and she shuts her eyes for it, then before it; he falls half a
// second early on a red tape X, so Cade stops aiming at him and aims at the spot. The other 996 learn where he stands; he moves the X.
// Sophomore year, junior year: the receipts fill a jar, a drawer, dryer No. 7. Every evening the token over the shoulder; he never
// misses it. Sixteen for eighty-two years.
import { V, THREE, A, HUD, CH, LM, W, H, DEG, TAU, clamp, lerp, ease, srand, rr, mixPose, standPose, walkPose, speedLines, burstStar, glint } from './kit.js';
import { TS, EVE, hollisKit } from './hollis.js';

const KEY = [-0.7, 0.45, 0.55], KEYR = [0.7, 0.45, 0.55], BOARD = '#27332F', GOLD = '#FFD33A', RED = '#E0392F', TEAL = '#17B3A6', INK = '#2A2C3A', PAPER = '#F6F1E4';
// a smooth bump: 0 before a, up and down over w seconds
const bump = (t, a, w) => { const x = (t - a) / w; return x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x); };

// ---- 2D pieces --------------------------------------------------------------------------------------------------------------------
// a coloured chalk stroke (CH draws only in white): pts revealed up to prog, a little wobble
function cline(g, pts, color, w = 9, prog = 1, alpha = 0.95) {
  const n = Math.floor((pts.length - 1) * clamp(prog)); if (n < 1) return;
  g.save(); g.strokeStyle = color; g.globalAlpha = alpha; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
  for (let i = 0; i <= n; i++) { const [x, y] = pts[i]; i ? g.lineTo(x + Math.sin(i * 2.7) * 1.2, y + Math.cos(i * 3.1) * 1.2) : g.moveTo(x, y); }
  g.stroke(); g.restore();
}
// a soft violet ring round what Sloane holds (normal blend: an additive glow vanishes on the white Room)
function tkRing(g, x, y, r, k) {
  if (k <= 0.01) return;
  g.save(); const gr = g.createRadialGradient(x, y, r * 0.45, x, y, r); gr.addColorStop(0, 'rgba(160,130,255,0)'); gr.addColorStop(0.72, `rgba(140,110,255,${0.42 * k})`); gr.addColorStop(1, 'rgba(140,110,255,0)');
  g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
}
// a pay slip: HARBOR HILL, 1 HR $9.00, a torn edge, tally marks in pencil
function receipt(g, x, y, rot = 0, s = 1, seed = 1) {
  const r = srand(seed); g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = 'rgba(20,16,30,0.22)'; g.fillRect(-35, -50, 78, 108);
  g.fillStyle = PAPER; g.beginPath(); g.moveTo(-39, -55); g.lineTo(39, -55); g.lineTo(39, 50);
  for (let i = 0; i <= 8; i++) g.lineTo(39 - i * 9.75, 50 + (i % 2 ? 6 : 0));
  g.closePath(); g.fill();
  g.fillStyle = '#7A7686'; g.font = '13px Anton'; g.textAlign = 'center'; g.fillText('HARBOR HILL', 0, -36); g.fillText('1 HR   $9.00', 0, -19); g.fillRect(-28, -12, 56, 2);
  g.strokeStyle = '#3B3A4C'; g.lineWidth = 3; g.lineCap = 'round';
  const n = 1 + Math.floor(r() * 2);
  for (let k = 0; k < n; k++) {
    const ox = -26 + k * 30, oy = 2;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(ox + i * 6, oy); g.lineTo(ox + i * 6 + 1, oy + 30); g.stroke(); }
    g.beginPath(); g.moveTo(ox - 4, oy + 24); g.lineTo(ox + 24, oy + 6); g.stroke();
  }
  g.restore();
}
// the jar on a shelf: slips pile up inside it (k 0..1 full), the newest still falling in
function jarCard(g, k, t) {
  const gr = g.createRadialGradient(W * 0.5, H * 0.45, 100, W * 0.5, H * 0.5, W * 0.7); gr.addColorStop(0, '#4A3F52'); gr.addColorStop(1, '#1C1722'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = '#5B4636'; g.fillRect(0, H * 0.86, W, H * 0.14); g.fillStyle = '#3E2F25'; g.fillRect(0, H * 0.86, W, 10);
  const cx = W * 0.5, by = H * 0.86, w = 440, h = 620, top = by - h, l = cx - w / 2, rt = cx + w / 2;
  const body = () => { g.beginPath(); g.moveTo(l + 50, top + 60); g.quadraticCurveTo(l, top + 70, l, top + 150); g.lineTo(l, by - 40); g.quadraticCurveTo(l, by, l + 40, by); g.lineTo(rt - 40, by); g.quadraticCurveTo(rt, by, rt, by - 40); g.lineTo(rt, top + 150); g.quadraticCurveTo(rt, top + 70, rt - 50, top + 60); g.closePath(); };
  const N = Math.floor(160 * clamp(k)), r = srand(5), lvl = i => by - 45 - (i / 160) * (h - 150);
  g.save(); body(); g.clip();
  for (let i = 0; i < N; i++) receipt(g, cx + rr(r, -185, 185), lvl(i) + rr(r, -30, 30), rr(r, -1.4, 1.4), 0.95, i + 1);
  g.restore();
  if (k < 1) for (let j = 0; j < 3; j++) { const f = (t * 1.7 + j / 3) % 1; receipt(g, cx + [-70, 30, 120][j] + 30 * Math.sin(f * 7 + j), lerp(top - 140, lvl(N), ease.in(f)), f * 4 + j, 0.95, 200 + j); }
  g.save(); body(); g.fillStyle = 'rgba(220,235,255,0.07)'; g.fill(); g.lineWidth = 9; g.strokeStyle = '#E8F0FF'; g.stroke(); g.restore();
  g.save(); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineCap = 'round'; g.lineWidth = 14; g.beginPath(); g.moveTo(l + 42, top + 175); g.lineTo(l + 42, by - 120); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(l + 74, top + 200); g.lineTo(l + 74, top + 300); g.stroke(); g.restore();
  g.fillStyle = '#C9CDD8'; g.fillRect(l + 36, top + 22, w - 72, 42); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(l + 36, top + 22, w - 72, 42);      // the rim, open
}
// a desk drawer pulled open, slips heaped over its edges (k 0..1), a few sliding off the front
function drawerCard(g, k, t) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3A2C26'); gr.addColorStop(1, '#1E1614'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const cx = W * 0.5, fy = H * 0.6, fw = 1000, fh = 260, depth = 300;
  g.fillStyle = '#6B4B36'; g.fillRect(0, fy - depth - 110, W, 46);
  g.fillStyle = '#2A1C15'; g.beginPath(); g.moveTo(cx - fw / 2, fy); g.lineTo(cx - fw / 2 + 60, fy - depth); g.lineTo(cx + fw / 2 - 60, fy - depth); g.lineTo(cx + fw / 2, fy); g.closePath(); g.fill();
  const N = Math.floor(190 * clamp(k)), r = srand(9);
  for (let i = 0; i < N; i++) receipt(g, cx + rr(r, -fw / 2 + 70, fw / 2 - 70), fy - rr(r, 10, depth - 30) - (i / 190) * 170, rr(r, -1.5, 1.5), 1.05, 400 + i);
  g.fillStyle = '#7A5338'; g.fillRect(cx - fw / 2 - 10, fy, fw + 20, fh); g.strokeStyle = '#3A2418'; g.lineWidth = 8; g.strokeRect(cx - fw / 2 - 10, fy, fw + 20, fh);
  g.fillStyle = '#D9B25A'; g.fillRect(cx - 90, fy + fh / 2 - 16, 180, 32); g.strokeStyle = '#6A4E1C'; g.lineWidth = 5; g.strokeRect(cx - 90, fy + fh / 2 - 16, 180, 32);
  for (let j = 0; j < 4; j++) { const f = (t * 1.4 + j / 4) % 1; receipt(g, cx + [-380, -120, 160, 400][j] + 40 * Math.sin(j * 3 + f * 5), lerp(fy - 30, H + 90, ease.in(f)), f * 3 + j, 1.05, 600 + j); }
}
// red floor tape in an X, drawn flat
function tapeX(g, x, y, s, k) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k * 0.55);
  for (const a of [Math.PI / 4, -Math.PI / 4]) { g.save(); g.rotate(a); g.fillStyle = '#D8322B'; g.fillRect(-s, -s * 0.15, 2 * s, s * 0.3); g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(-s, -s * 0.15, 2 * s, s * 0.06); g.restore(); }
  g.restore();
}
// the other 996: rows of chalk dots; dashed lines from them, all ending on the X (k: the dots, a: the lines)
function others996(g, k, a) {
  CH.write(g, '996', W * 0.1, H * 0.1, { size: 110, prog: clamp(k * 3) });
  const cols = 42, rows = 24, x0 = 140, x1 = W - 140, y0 = 200, y1 = 640, X = [W * 0.5, H * 0.86];
  const at = i => [lerp(x0, x1, (i % cols) / (cols - 1)), lerp(y0, y1, Math.floor(i / cols) / (rows - 1))], n = Math.floor(996 * clamp(k));
  g.save(); g.fillStyle = 'rgba(240,240,230,0.85)'; for (let i = 0; i < n; i++) { const [x, y] = at(i); g.beginPath(); g.arc(x, y, 5.5, 0, TAU); g.fill(); } g.restore();
  if (a > 0) {
    const r = srand(21); g.save(); g.setLineDash([10, 12]); g.strokeStyle = 'rgba(240,240,230,0.5)'; g.lineWidth = 3;
    for (let j = 0; j < 40; j++) { const [x, y] = at(Math.floor(rr(r, 0, 995))), p = clamp(a * 1.6 - j / 40 * 0.6); if (p <= 0) continue; g.beginPath(); g.moveTo(x, y); g.lineTo(lerp(x, X[0], p), lerp(y, X[1] - 20, p)); g.stroke(); }
    g.restore();
  }
  tapeX(g, X[0], X[1], 80, clamp(a * 3));
  CH.write(g, 'WHERE YOU STAND', X[0] + 400, X[1] - 6, { size: 56, prog: clamp(a * 2 - 0.6) });
}
// Theo's scream: a spiky white balloon
function screamBubble(g, x, y, k, s = 1) {
  if (k <= 0) return; const sc = s * ease.out(clamp(k * 1.4)); g.save(); g.translate(clamp(x, 170, W - 170), clamp(y, 150, H - 150)); g.scale(sc, sc);
  burstStar(g, 0, 0, 150, 5, { points: 14, fill: '#FFFFFF', stroke: INK, lw: 7, inner: 0.72 });
  g.fillStyle = RED; g.font = '62px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('AAAH!', 0, 4); g.restore();
}
// a ONE WAY sign, the arrow to the left
function oneWay(g, x, y, k) {
  if (k <= 0) return; const s = ease.out(clamp(k)); g.save(); g.translate(x, y); g.rotate(-0.06); g.scale(s, s);
  g.fillStyle = '#16161C'; g.fillRect(-250, -72, 500, 144); g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.strokeRect(-236, -58, 472, 116);
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(-210, 0); g.lineTo(-125, -46); g.lineTo(-125, -24); g.lineTo(205, -24); g.lineTo(205, 24); g.lineTo(-125, 24); g.lineTo(-125, 46); g.closePath(); g.fill();
  g.fillStyle = '#16161C'; g.font = '42px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ONE WAY', 45, 2); g.restore();
}
// a red crosshair
function crosshair(g, x, y, s = 1, a = 1) {
  g.save(); g.globalAlpha = a; g.strokeStyle = RED; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 46 * s, 0, TAU); g.stroke();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.beginPath(); g.moveTo(x + dx * 28 * s, y + dy * 28 * s); g.lineTo(x + dx * 68 * s, y + dy * 68 * s); g.stroke(); }
  g.restore();
}

// ---- 3D props -----------------------------------------------------------------------------------------------------------------------
const canvas = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
const decal = (map, size, o = {}) => {
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, opacity: o.opacity ?? 1 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat); m.rotation.x = -Math.PI / 2; m.userData.inkSkip = true; m.renderOrder = o.order ?? 2;
  const grp = new THREE.Group(); grp.add(m); grp.userData.mat = mat; return grp;
};
// the spot: red floor tape in an X (a stage mark)
const makeTapeX = () => decal(canvas(256, 256, (g, w) => { g.translate(w / 2, w / 2); for (const a of [Math.PI / 4, -Math.PI / 4]) { g.save(); g.rotate(a); g.fillStyle = '#D8322B'; g.fillRect(-118, -17, 236, 34); g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(-118, -17, 236, 6); g.restore(); } }), 0.55, { order: 3 });
// sixty years of a beam on the same spot: a dark burn round the X
const makeScorch = () => decal(canvas(256, 256, (g, w) => {
  const c = w / 2, r = srand(77), halo = g.createRadialGradient(c, c, 20, c, c, c); halo.addColorStop(0, 'rgba(60,40,48,0.6)'); halo.addColorStop(1, 'rgba(60,40,48,0)'); g.fillStyle = halo; g.fillRect(0, 0, w, w);
  g.strokeStyle = 'rgba(38,24,30,0.55)'; g.lineCap = 'round';      // soot streaks
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + rr(r, -0.15, 0.15), l = rr(r, 0.62, 0.95) * c; g.lineWidth = rr(r, 4, 11); g.beginPath(); g.moveTo(c + Math.cos(a) * 30, c + Math.sin(a) * 30); g.lineTo(c + Math.cos(a) * l, c + Math.sin(a) * l); g.stroke(); }
  const core = g.createRadialGradient(c, c, 4, c, c, c * 0.62); core.addColorStop(0, 'rgba(22,12,16,0.97)'); core.addColorStop(0.7, 'rgba(36,22,28,0.9)'); core.addColorStop(1, 'rgba(60,38,44,0.75)'); g.fillStyle = core;
  g.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, q = c * (i % 2 ? rr(r, 0.42, 0.52) : rr(r, 0.5, 0.62)); g[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * q, c + Math.sin(a) * q); } g.closePath(); g.fill();      // a jagged burn
}), 1.1, { order: 2 });
// the slips that burst out of dryer No. 7
const SLIPS = 110;
const makeSlips = () => {
  const mat = new THREE.MeshBasicMaterial({ map: canvas(84, 120, g => receipt(g, 40, 58, 0, 1, 3)), color: '#D8D2C4', side: THREE.DoubleSide, transparent: true, alphaTest: 0.3 });
  const geo = new THREE.PlaneGeometry(0.075, 0.107), grp = new THREE.Group();
  for (let i = 0; i < SLIPS; i++) { const m = new THREE.Mesh(geo, mat); m.userData.inkSkip = true; grp.add(m); }
  return grp;
};

export function add(K) {
  const TL = K.TL, L = id => TL.byId.get(id), T = (id, w) => (w ? TL.wordTime(id, w) : L(id).t0);
  const HK = hollisKit(K), { toW, hollis, sheen, token, tokTrail, tokGlint } = HK;
  const O = V(0, 0, 0), faceTo = (p, q) => Math.atan2(q.x - p.x, q.z - p.z) / DEG;
  const room = (c, o = {}) => { const rm = K.in(c, 'room', { near: o.near ?? 0.3 }); K.hands(false); return rm; };
  // Theo on his spot facing the door, hands in his pockets; o: x, z, h (heading), y, tilt, roll
  const theo = (face = 'deadpan', pose = null, o = {}) => K.theo.at(o.x ?? 0, o.z ?? 0, o.h ?? 180, o.y ?? 0).tilt(o.tilt ?? 0, o.roll ?? 0).face(face).pose(pose || K.pocket({ lean: -1 }));
  const card = (g, c, name, sub) => HUD.nameCard(g, name, sub, c.lt - 0.05, { y: H - 300 });
  const spot = (x = 0, z = 0, burn = 0) => { K.give('tapeX', makeTapeX, K.set.scene, [x, 0.006, z]); if (burn > 0.01) K.give('scorch', makeScorch, K.set.scene, [x, 0.005, z]).userData.mat.opacity = burn; };
  // knocked back by a hit at h: the env rises in 0.05 s and dies away
  const knock = (t, h) => (t < h ? 0 : ease.out(clamp((t - h) / 0.12)) * Math.exp(-(t - h) * 2.6));

  // ---- 093  Hog. You let the big one land, every time. He never has to keep his feet. Year by year, all his weight moves onto the front
  // one. ------------------------------------------------------------------------------------------------------------------------------
  const punchPose = (d, k) => { const s = A.dimsOf(d); return { ...standPose(d, { lean: lerp(-4, 14, k) }), hip: [0, d.hipH - 0.05, lerp(-0.05, 0.12, k)], handR: [-0.12, s.shY - 0.02, lerp(0.15, s.arm + 0.12, k)], elbowR: [-1, -0.3, 0], fingersR: [0, 0.2, 1], palmR: [1, 0, 0], curlR: 1, handL: [0.16, s.shY - 0.1, 0.22], elbowL: [1, -0.6, 0], curlL: 1, footL: [d.hipW + 0.05, d.ankleH, 0.3], footR: [-d.hipW - 0.05, d.ankleH, -0.3], head: [6, 0, 0] }; };
  // one big punch: wound up (w: the fist cocked past his ear, the chest turned away), thrown (k), brought back to the guard (b);
  // wsh: his weight on the front foot (the hips go over it, the back heel comes up). fy: the height the fist ends at
  const bigPose = (d, sw, wsh, fy) => {
    const s = A.dimsOf(d), P0 = punchPose(d, 0), P1 = { ...punchPose(d, 1), handR: [-0.1, fy, s.arm - 0.02] };
    const Wp = { ...P0, chest: [-8, -32, 0], hipRot: [0, -14, 0], handR: [-s.sx - 0.14, s.shY + 0.06, -0.24], elbowR: [-1, 0.3, -0.5], fingersR: [0, 1, 0], palmR: [1, 0, 0], head: [2, 14, 0] };
    const P = sw.b > 0 ? mixPose(P1, P0, sw.b) : sw.k > 0 ? mixPose(Wp, P1, sw.k) : mixPose(P0, Wp, sw.w);
    if (sw.f > 0) { P.hip = [P.hip[0], P.hip[1], P.hip[2] + 0.2 * sw.f]; P.handR = [P.handR[0], P.handR[1] - 0.04 * sw.f, P.handR[2] + 0.2 * sw.f]; P.chest = [P.chest[0] + 6 * sw.f, P.chest[1], P.chest[2]]; }      // through the target
    if (wsh > 0) { P.hip = [P.hip[0], P.hip[1] - 0.04 * wsh, P.hip[2] + 0.16 * wsh]; P.chest = [P.chest[0] + 12 * wsh, P.chest[1], P.chest[2]]; P.footR = [P.footR[0], d.ankleH + 0.07 * wsh, P.footR[2] + 0.06 * wsh]; P.footRotR = [42 * wsh, -10, 0]; }
    return P;
  };
  // the phases of one punch that lands at hit: wind-up of wd seconds, the throw 0.2 s, held 0.15 s, back to the guard in 0.35 s
  const swing = (t, hit, wd = 0.8) => {
    if (t < hit - 0.2 - wd || t > hit + 0.5) return { w: 0, k: 0, b: 0, f: 0 };
    if (t < hit - 0.2) return { w: ease.inOut(clamp((t - hit + 0.2 + wd) / wd)), k: 0, b: 0, f: 0 };
    if (t < hit + 0.15) return { w: 1, k: ease.in(clamp((t - hit + 0.2) / 0.2)), b: 0, f: ease.out(clamp((t - hit) / 0.12)) };
    const b = ease.inOut(clamp((t - hit - 0.15) / 0.35)); return { w: 1, k: 1, b, f: 1 - b };
  };
  // where Hog stands so that the big one ends on Theo's face (measured once from the two poses)
  let HG = null;
  const hogAt = () => {
    if (HG) return HG;
    theo(); const hd = K.theo.w('headC');
    K.hog.at(0, 0, 0).pose(bigPose(K.hog.d, { w: 1, k: 1, b: 0, f: 0 }, 0, hd.y - 0.02)); const w = K.hog.w('wrR');
    HG = { x: hd.x - w.x, z: hd.z - 0.13 - (w.z + 0.09), fy: hd.y - 0.02, face: hd.clone() }; return HG;
  };
  const hog = (t, hits, wsh = 0, wd = 0.8) => {
    const g = hogAt(); let sw = { w: 0, k: 0, b: 0, f: 0 };
    for (const h of hits) { const s = swing(t, h, wd); if (s.w + s.k + s.b > sw.w + sw.k + sw.b) sw = s; }
    const ws = Math.min(1, wsh + 0.3 * wsh * sw.k);
    return { a: K.hog.at(g.x, g.z, 0).face(sw.w > 0.2 && sw.b < 0.5 ? 'rage' : 'grin').pose(bigPose(K.hog.d, sw, ws, g.fy)), sw };
  };
  const theoHit = (t, hits) => { let e = 0; for (const h of hits) e = Math.max(e, knock(t, h)); theo(e > 0.3 ? 'scream' : 'deadpan', null, { z: 0.42 * e, tilt: -30 * e }); return e; };
  const hitStar = (g, e, s = 1) => { if (e > 0.45 && e < 0.98) { const w = K.hog.w('wrR'), [x, y] = K.px(V(w.x, w.y, w.z + 0.12)); burstStar(g, x, y, 130 * s, 9, { fill: '#FFFFFF', stroke: HUD.INK, lw: 6 }); } };
  const T93 = T('l093'), THIT = T('l093', 'land') + 0.02, RESET = THIT + 0.5;
  const hogWind = c => {
    room(c); hog(c.t, [THIT], 0, THIT - 0.2 - (T93 + 0.15)); theoHit(c.t, [THIT]);
    K.cam(c, [-1.15, 1.5, 1.7], [0.1, 1.45, -0.9], 38, { push: 0.06 });      // over Theo's left shoulder: Hog's face and the cocked fist
    return K.out(c, {}, g => card(g, c, 'HOG', 'THE BIG ONE'), { key: KEYR });
  };
  // it lands; the Room puts him back on his feet; Hog winds up again
  const hogLand = c => {
    room(c); const back = c.t > RESET; hog(c.t, back ? [RESET + 0.9] : [THIT], 0, 0.8);
    const e = back ? 0 : theoHit(c.t, [THIT]); if (back) theo('deadpan');
    K.cam(c, [2.6, 1.38, -0.45], [0.0, 1.3, -0.45], 34, { push: 0.03, shake: 0.05 * e, decay: 6 });      // side on: the fist meets the head
    return K.out(c, {}, g => hitStar(g, e), { key: KEY, flash: 0.6 * Math.max(bump(c.t, THIT, 0.08), bump(c.t, RESET - 0.02, 0.1)) });
  };
  // his feet at the floor: the back heel comes off as the punch goes in, the weight rolls onto the front foot
  const HF = T('l093', 'he') + 0.75;
  const hogFeet = c => {
    room(c); const { a, sw } = hog(c.t, [HF], 0.65, 0.4); theoHit(c.t, [HF]);
    K.cam(c, [-1.4, 0.28, -0.8], [g0().x, 0.32, g0().z + 0.1], 42, { push: 0.04 });
    return K.out(c, {}, g => {
      const hp = a.w('hip'), p = V(hp.x, 0.012, hp.z), [x, y] = K.px(p);      // where his weight is: under his hips
      g.save(); g.fillStyle = RED; g.strokeStyle = '#FFFFFF'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 16, 0, TAU); g.fill(); g.stroke(); g.restore();
      HUD.label(g, 'WEIGHT', x, y + 70, 54, { pop: clamp(c.lt / 0.2), color: RED });
      if (sw.k > 0.5 && sw.b < 0.5) { const [hx, hy] = K.px(a.w('anR')); HUD.label(g, '↑', hx, hy - 90, 90, { pop: 1 }); }
    }, { key: KEYR });
  };
  const g0 = () => hogAt();
  // year by year: a punch every 0.55 s, and every year more of him leans onto the front foot
  const YP = 0.55;
  const hogYears = c => {
    const t0 = c.t - c.lt, hits = Array.from({ length: 7 }, (_, i) => t0 + 0.35 + i * YP), base = ease.inOut(clamp((c.lt - 0.2) / (c.dur - 0.8)));
    room(c); const { a } = hog(c.t, hits, lerp(0.1, 0.85, base), 0.25); const e = theoHit(c.t, hits);
    K.cam(c, [-3.7, 1.0, -0.45], [0.0, 0.78, -0.5], 38, { push: 0.05 });      // the feet high enough for the numbers under them
    const front = Math.round(lerp(50, 100, base));
    return K.out(c, {}, g => {
      hitStar(g, e, 0.75);
      const fL = a.w('anL'), fR = a.w('anR'), ringAt = (p, col, w) => cline(g, Array.from({ length: 41 }, (_, i) => K.px(V(p.x + 0.2 * Math.cos(i / 40 * TAU), 0.012, p.z + 0.2 * Math.sin(i / 40 * TAU)))), col, w, 1);
      const hot = clamp((c.t - T('l093', 'front') + 0.1) / 0.2);
      ringAt(fL, hot > 0 ? RED : '#FFFFFF', 7 + 5 * hot); ringAt(fR, '#FFFFFF', 5);
      const [lx, ly] = K.px(V(fL.x, 0, fL.z)), [rx, ry] = K.px(V(fR.x, 0, fR.z));
      HUD.label(g, front + '%', lx, ly + 80, 64, { pop: 1, color: hot > 0 ? RED : '#FFFFFF' }); HUD.label(g, (100 - front) + '%', rx, ry + 80, 52, { pop: 1 });
      HUD.label(g, 'YEAR ' + (1 + Math.floor(59 * base)), W * 0.18, H * 0.14, 84, { pop: 1, color: GOLD });
    }, { key: KEY });
  };
  TL.line('l093', hogWind, 'land', hogLand, 'he', hogFeet, 'year', hogYears);

  // ---- 094  Tally. You flinch right. Always right. So she circles left. After twenty years, left is the only way she knows. -------------
  const runPose = (d, ph) => walkPose(d, ph, { stride: 0.62, swing: 0.42, lean: 20, bob: 0.03 });
  // on a circle of radius R round him; a growing = she turns left, he is on her left
  const tallyAt = (a, ph, R = 1.45, face = 'race') => { const p = V(R * Math.sin(a), 0, R * Math.cos(a)), h = Math.atan2(Math.cos(a), -Math.sin(a)) / DEG; K.tally.at(p.x, p.z, h).face(face).pose(runPose(K.tally.d, ph)); return p; };
  const flinch = fk => theo(fk > 0.3 ? 'dread' : 'deadpan', A.dodge(K.theo.d, { dir: -fk, duck: 0.15 * fk, base: K.pocket({ lean: -1 }) }));
  const zip = (g, p, t) => { const [x, y] = K.px(V(p.x, 1.0, p.z)); speedLines(g, x, y, { n: 36, inner: 0.2, reach: 0.6, alpha: 0.4, color: '40,150,150', seed: 7 + Math.floor(t * 30) }); };
  // from above, his front up the screen: his right is the screen's right
  const TOP = [[0, 4.4, 1.1], [0, 0, -0.15], 40];
  const arrowR = (g, k, y = 0) => { const [x0, y0] = K.px(V(0.3, 1.25, 0)); cline(g, [[x0, y0 + y], [x0 + 170 * k, y0 + y]], '#FFFFFF', 10, 1); if (k > 0.6) cline(g, [[x0 + 140, y0 + y - 30], [x0 + 172, y0 + y], [x0 + 140, y0 + y + 30]], '#FFFFFF', 10, 1); };
  const tallyFlinch = c => {
    room(c); const p = tallyAt(Math.PI + c.lt * TAU * 1.6, c.t * 4.2);
    const fk = Math.max(bump(c.t, T('l094', 'flinch') - 0.08, 0.4), bump(c.t, T('l094', 'right') - 0.06, 0.4)); flinch(fk);
    K.cam(c, [0.35, 1.9, 2.7], [0, 0.95, -0.5], 40, { push: 0.05 });
    return K.out(c, {}, g => { zip(g, p, c.t); if (fk > 0.2) { arrowR(g, fk); HUD.label(g, 'RIGHT', K.px(V(0.3, 1.25, 0))[0] + 110, K.px(V(0.3, 1.25, 0))[1] - 70, 64, { pop: fk }); } card(g, c, 'TALLY', 'SPEED'); }, { key: KEY });
  };
  const AR = [0.06, 0.34, 0.62];
  const alwaysRight = c => {
    room(c); const p = tallyAt(c.lt * TAU * 2.2, c.t * 5, 1.45);
    const fk = Math.max(...AR.map(a => bump(c.lt, a, 0.26))); flinch(fk);
    K.cam(c, ...TOP, { push: 0.03 });
    return K.out(c, {}, g => { zip(g, p, c.t); AR.forEach((a, i) => { if (c.lt > a) HUD.label(g, 'RIGHT', W * 0.74, H * (0.28 + 0.17 * i), 76, { pop: clamp((c.lt - a) / 0.12) }); }); }, { key: KEY });
  };
  // she goes round his left side, front to back, again and again (a teal streak behind her)
  const leftArc = s => Math.PI + Math.PI * s;
  const trail = (g, a, n = 12, w = 18, alpha = 0.7) => { const pts = []; for (let i = 0; i <= n; i++) { const b = a - i * 0.07; if (b < Math.PI) break; pts.push(K.px(V(1.45 * Math.sin(b), 0.9, 1.45 * Math.cos(b)))); } cline(g, pts, TEAL, w, 1, alpha); };
  const circlesLeft = c => {
    room(c); const s = (c.lt * 1.5) % 1, a = leftArc(s), p = tallyAt(a, c.t * 5); theo('deadpan');
    K.cam(c, ...TOP, { push: 0.03 });
    return K.out(c, {}, g => {
      trail(g, a); zip(g, p, c.t);
      const [x, y] = K.px(V(-1.9, 0, 0)); HUD.label(g, '← LEFT', x - 40, y, 84, { pop: clamp((c.lt - c.word('left') + 0.1) / 0.15) });
    }, { key: KEY });
  };
  // twenty years: the streaks wear a teal groove on his left
  const twentyYears = c => {
    room(c); const k = ease.inOut(clamp(c.lt / (c.dur - 0.3))), a = leftArc((c.lt * 4) % 1), p = tallyAt(a, c.t * 8); theo('deadpan');
    K.cam(c, ...TOP, { push: 0.03 });
    return K.out(c, {}, g => {
      const pts = []; for (let i = 0; i <= 40; i++) { const b = Math.PI + Math.PI * i / 40; pts.push(K.px(V(1.45 * Math.sin(b), 0.01, 1.45 * Math.cos(b)))); }
      cline(g, pts, TEAL, lerp(6, 46, k), 1, lerp(0.25, 0.75, k)); trail(g, a, 8, 14, 0.8); zip(g, p, c.t);
      HUD.label(g, (1 + Math.floor(19 * k)) + ' YEARS', W * 0.5, H * 0.12, 96, { pop: 1, color: GOLD });
    }, { key: KEY });
  };
  // slow, beside her: she banks left all the way round; ONE WAY
  const onlyWay = c => {
    room(c); const a = Math.PI * 1.1 + c.lt * 0.9, p = tallyAt(a, c.t * 1.6, 1.45, 'race'); theo('deadpan');
    const R2 = 3.0, b = a + 0.5;      // ahead of her: she runs at the camera, banking left
    K.cam(c, [R2 * Math.sin(b), 1.0, R2 * Math.cos(b)], [p.x, 1.15, p.z], 40, {});      // her whole head in the frame
    return K.out(c, {}, g => { zip(g, p, c.t); oneWay(g, W * 0.76, H * 0.8, clamp((c.lt - c.word('only') + 0.15) / 0.2)); }, { key: KEYR, time: c.t });
  };
  TL.line('l094', tallyFlinch, 'always', alwaysRight, 'so', circlesLeft, 'after', twentyYears, 'left#2', onlyWay);

  // ---- 095  Sloane. You scream when she squeezes, and she shuts her eyes for it. Soon she shuts them first. -------------------------
  const SL = V(1.1, 0, -2.75), SLH = faceTo(SL, O);
  const sloane = (face, sq = 0) => { const d = K.sloane.d, P = A.holdUp(d, 'R', { h: 0.42, out: 0.36, x: 0.1, palm: [0, 1, 0.2], base: standPose(d, { lean: 2 }) }); return K.sloane.at(SL.x, SL.z, SLH).face(face).pose({ ...P, curlR: lerp(0.25, 1, sq) }); };
  const lifted = (t, lift, sq, face) => theo(face, null, { y: 0.62 * lift, h: 180 - 35 * lift, tilt: -6 * lift, roll: 4 * lift, x: 0.006 * sq * Math.sin(t * 70) });
  const rings = (g, th, sq) => {
    const p = th.w('chest'), [x, y] = K.px(p), [, yt] = K.px(V(p.x, p.y + 1.0, p.z)); tkRing(g, x, y, Math.abs(y - yt) * lerp(0.9, 0.62, sq), 0.85 + 0.15 * sq);
    const hw = K.sloane.w('wrR'), [hx, hy] = K.px(V(hw.x, hw.y + 0.08, hw.z)); tkRing(g, hx, hy, 90, 0.85);
  };
  const SQ = T('l095', 'squeezes') - 0.15, SCR = SQ + 0.2;
  const sloaneSqueeze = c => {
    room(c); const lift = ease.inOut(clamp((c.lt - 0.05) / 0.7)), sq = ease.inOut(clamp((c.t - SQ) / 0.25)), scr = c.t > SCR;
    sloane('cold', sq); const th = lifted(c.t, lift, sq, scr ? 'scream' : 'deadpan');
    K.cam(c, [3.9, 1.6, 1.6], [0.55, 1.65, -1.3], 40, { push: 0.05 });
    return K.out(c, {}, g => { rings(g, th, sq); if (scr) { const [x, y] = K.px(th.w('headC')); screamBubble(g, x - 230, y - 150, (c.t - SCR) / 0.15, 0.9); } card(g, c, 'SLOANE', 'TELEKINESIS'); }, { key: KEY });
  };
  // close on her: the scream goes on, and her eyes close for it
  const eyesShut = c => {
    room(c); sloane(c.lt > c.word('shuts') - 0.1 ? 'shut' : 'cold', 1); const th = lifted(c.t, 1, 1, 'scream');
    const sl = K.sloane, hd = sl.w('headC'), f = V(Math.sin(SLH * DEG), 0, Math.cos(SLH * DEG));
    K.cam(c, [hd.x + f.x * 1.15 + 0.3, hd.y - 0.14, hd.z + f.z * 1.15], [hd.x, hd.y - 0.04, hd.z], 32, { push: 0.04 });
    return K.out(c, {}, g => { const hw = sl.w('wrR'), [hx, hy] = K.px(V(hw.x, hw.y + 0.08, hw.z)); tkRing(g, hx, hy, 150, 0.9); screamBubble(g, W * 0.12, H * 0.3, 1 - clamp((c.lt - 1.4) / 0.3), 0.8); }, { key: KEYR });
  };
  // soon: she squeezes and her eyes are shut before he makes a sound (1), then he screams (2)
  const shutFirst = c => {
    room(c); const sq = ease.inOut(clamp((c.lt - 0.1) / 0.25)), late = c.lt > c.word('first') - 0.05;
    sloane(c.lt > 0.25 ? 'shut' : 'cold', sq); const th = lifted(c.t, 1, sq, late ? 'scream' : 'deadpan');
    K.cam(c, [3.9, 1.6, 1.6], [0.55, 1.65, -1.3], 40, { push: 0.04 });
    return K.out(c, {}, g => {
      rings(g, th, sq);
      const [sx, sy] = K.px(K.sloane.w('headC')); if (c.lt > 0.3) HUD.label(g, '1', sx + 90, sy - 110, 110, { pop: clamp((c.lt - 0.3) / 0.12), color: GOLD });
      if (late) { const [x, y] = K.px(th.w('headC')); screamBubble(g, x - 230, y - 150, (c.lt - c.word('first') + 0.05) / 0.15, 0.9); HUD.label(g, '2', x + 120, y - 160, 110, { pop: clamp((c.lt - c.word('first')) / 0.12), color: GOLD }); }
    }, { key: KEY });
  };
  TL.line('l095', sloaneSqueeze, 'and', eyesShut, 'soon', shutFirst);

  // ---- 096  And Cade. You fall half a second early, on the same spot, for sixty years. He stops aiming at you. He aims at the spot. ----
  const CD = V(1.0, 0, -2.6), CDH = faceTo(CD, O), CF = V(Math.sin(CDH * DEG), 0, Math.cos(CDH * DEG));
  // aim 0 arms crossed .. 1 the right palm out at Theo; down 0 at his chest .. 1 at the floor where he stands
  const cadePose = (d, aim, down = 0) => {
    const s = A.dimsOf(d), X = A.crossed(d, { lean: -4 }); if (aim <= 0) return X;
    const P = { ...standPose(d, { lean: 2 }), handR: [-s.sx * lerp(1, 0.6, down), lerp(s.shY + 0.02, s.shY - 0.26, down), s.arm * 0.93], elbowR: [-1, -0.5, 0], fingersR: [-0.1, lerp(0.95, 0.45, down), lerp(0.25, 0.9, down)], palmR: [0, -0.45 * down, 1], curlR: 0.04, spreadR: 0.8, curlL: 0.4, head: [10 + 16 * down, 0, 0] };
    return aim >= 1 ? P : mixPose(X, P, aim);
  };
  const cade = (face, aim, down = 0) => K.cade.at(CD.x, CD.z, CDH).face(face).pose(cadePose(K.cade.d, aim, down));
  const palm = () => { const w = K.cade.w('wrR'); return V(w.x + 0.1 * CF.x, w.y + 0.07, w.z + 0.1 * CF.z); };
  const CHEST = V(0, 1.3, -0.12);
  // the fall: the hands stay in the pockets; he lies on his back with his head toward +Z
  const pocketFall = (tau, face = 'deadpan', o = {}) => {
    const th = K.theo.face(face), d = th.d, sq = ease.inOut(clamp(tau / 0.3)), u = ease.inOut(clamp((tau - 0.22) / 0.45)), dy = -0.28 * sq * (1 - u), dz = 0.06 * sq;
    const base = K.pocket({ lean: 6 * sq });
    th.at(o.x ?? 0, (o.z ?? 0) + 0.55 * u, 180, 0.16 * u).tilt(-86 * u, 0).pose({ ...base, hip: [base.hip[0], base.hip[1] + dy, base.hip[2] + dz], handL: [base.handL[0], base.handL[1] + dy, base.handL[2] + dz], handR: [base.handR[0], base.handR[1] + dy, base.handR[2] + dz],
      kneeL: [0.2, 0, 1], kneeR: [-0.2, 0, 1], footL: [d.hipW + 0.04, d.ankleH, 0.06 + 0.25 * u], footR: [-d.hipW - 0.04, d.ankleH, 0.06 + 0.25 * u], head: [22 * u, 0, 0] });
    return th;
  };
  const cadeAims = c => {
    room(c); spot(); cade('aim', ease.out(clamp(c.lt / 0.3))); theo('deadpan');
    const a = palm(); K.set.beam.set(a, a.clone().add(CF), { k: 0, charge: clamp(c.lt / 0.8), t: c.t, r: 0.09, glow: 0.45 });
    const cam = toW(K.cade, 0.9, 1.5, 1.9);      // in front of him, to his left: the palm comes up at the boy behind the camera
    K.cam(c, cam.toArray(), [CD.x, 1.4, CD.z], 34, { push: 0.04 });
    return K.out(c, {}, g => card(g, c, 'CADE', 'THE BEAM'), { key: KEY });
  };
  const TFALL = T('l096', 'fall') + 0.05, TB = TFALL + 0.5;
  const beamOver = (t, t0, len = 0.45) => { const k = bump(t, t0, len); if (k <= 0) return 0; const a = palm(); K.set.beam.set(a, a.clone().add(CHEST.clone().sub(a).multiplyScalar(2.6)), { k, t, hitK: 0, r: 0.09, glow: 0.35 }); return k; };
  const fallEarly = c => {
    room(c); spot(); cade('fire', 1); pocketFall(c.t - TFALL); const bk = beamOver(c.t, TB - 0.05);
    K.cam(c, [-5.4, 1.1, -0.3], [0.2, 0.8, -0.1], 38, { push: 0.03 });      // room on the right for him lying with his head to +Z
    return K.out(c, {}, g => HUD.label(g, '0.5 s EARLY', W * 0.5, H * 0.86, 110, { pop: clamp((c.t - TB + 0.1) / 0.15) }), { key: KEYR, flash: 0.15 * bk });
  };
  // the same spot, sixty years: from above, he drops on the X again and again; the burn darkens round it
  const SP = 0.42;
  const sameSpot = c => {
    room(c); const yr = ease.inOut(clamp(c.lt / (c.dur - 0.3))); spot(0, 0, lerp(0.08, 0.85, yr));
    const tau = ((c.lt + 0.05) % SP) / SP * 0.75; pocketFall(tau); cade('fire', 1); const bk = beamOver(c.t, c.t - ((c.lt + 0.05) % SP) + 0.2, 0.18);
    K.cam(c, [0.35, 4.6, 2.5], [0, 0, 0.6], 42, { push: 0.03 });      // Cade stays out of the frame: the beam comes in from the top
    return K.out(c, {}, g => HUD.label(g, 'YEAR ' + (1 + Math.floor(59 * yr)), W * 0.5, H * 0.12, 96, { pop: 1, color: GOLD }), { key: KEY, flash: 0.1 * bk });
  };
  // his eyes, over his shoulder: the crosshair leaves the boy and goes down to the X at his feet
  const stopsAiming = c => {
    room(c); spot(0, 0, 0.85); theo('deadpan'); const dn = ease.inOut(clamp((c.lt - c.word('aiming') + 0.1) / 0.9)); cade('aim', 1, dn);
    const cam = toW(K.cade, -0.42, 1.8, -0.8);
    K.cam(c, cam.toArray(), [0, lerp(1.05, 0.85, dn), 0], 34, {});      // head and the X both in the frame
    return K.out(c, {}, g => { const [ax, ay] = K.px(V(0, 1.15, 0)), [bx, by] = K.px(V(0, 0.01, 0)); crosshair(g, lerp(ax, bx, dn), lerp(ay, by, dn), lerp(1, 0.8, dn)); }, { key: KEYR });
  };
  // he fires at the spot; the spot is empty: Theo stands a step to the side, hands in his pockets
  const AS = T('l096', 'he#2') + 0.35;
  const aimsSpot = c => {
    room(c); spot(0, 0, 0.85); theo(c.t > AS + 0.3 ? 'smirk' : 'deadpan', null, { x: -0.8, z: 0.15, h: 205 }); cade('fire', 1, 1);
    const k = clamp((c.t - AS) / 0.08) * (1 - clamp((c.t - AS - 0.8) / 0.2)), a = palm(); if (k > 0) K.set.beam.set(a, V(0, 0.02, 0), { k, t: c.t, hitK: 1, r: 0.1, glow: 0.4 });
    K.cam(c, [-3.6, 1.6, -2.0], [0.26, 0.8, -0.96], 40, { push: 0.04, shake: 0.02 * k });      // Cade right, the X in the middle, Theo left with his face to us
    return K.out(c, {}, null, { key: KEY, flash: 0.25 * bump(c.t, AS, 0.12) });
  };
  TL.line('l096', cadeAims, 'fall', fallEarly, 'on', sameSpot, 'he', stopsAiming, 'he#2', aimsSpot);

  // ---- 097  The other nine hundred and ninety-six learn where you stand. You decide where that is. --------------------------------------
  const others = c => K.flat(c, BOARD, g => others996(g, clamp(0.1 + c.lt / 1.3), clamp((c.lt - c.word('learn') + 0.15) / 0.7)));
  // he puts his toe on the tape and slides the X half a metre: low on his shoe, then up to his face
  const X0 = V(-0.12, 0, -0.32), X1 = V(-0.62, 0, -0.36);
  const youDecide = c => {
    room(c); const m = ease.inOut(clamp((c.lt - 0.25) / 0.7)), X = X0.clone().lerp(X1, m), d = K.theo.d, base = K.pocket({ lean: -1 });
    // world -> his local frame (heading 180): x and z flip; the ankle sits 0.13 m behind the toe that is on the tape
    const reach = clamp((c.lt + 0.05) / 0.25) * (1 - ease.inOut(clamp((c.lt - 1.1) / 0.3)));
    const fl = [lerp(base.footL[0], -X.x, reach), d.ankleH + 0.03 * Math.sin(Math.PI * clamp(c.lt / 0.25)), lerp(base.footL[2], -X.z - 0.13, reach)];
    theo(c.lt > 1.05 ? 'smirk' : 'deadpan', { ...base, footL: fl, footRotL: [0, 18, 0], hip: [base.hip[0] + 0.05 * reach, base.hip[1] - 0.03 * reach, base.hip[2]] });
    spot(X.x, X.z);
    const up = u => ease.inOut(clamp((u - 0.55) / 0.45));
    K.cam(c, [-0.95, 0.3, -1.75], [-0.4, 0.1, -0.35], 38, { to: [[-0.55, 1.3, -2.2], [-0.05, 1.32, 0]], ease: up });
    return K.out(c, {}, null, { key: KEYR });
  };
  TL.line('l097', others, 'you#2', youDecide);

  // ---- 098  Sophomore year. Junior year. Your receipts fill a jar, then a drawer, then dryer number seven. -----------------------------
  // the hallway, a year in a second: they hurry past, he stands at his locker, the same
  const WALK = [['s0', -0.9, -2, 2.6], ['s1', -0.35, 5, -2.4], ['s2', 0.35, 1, 2.9], ['s3', -1.2, 6, -2.7], ['s4', 0.65, -1, 2.3], ['s5', -0.15, 3, -3.0]];
  const years = c => {
    K.in(c, 'hall', { near: 0.2 }); K.hands(false);
    const jr = c.lt > c.word('junior') - 0.05, tt = c.lt + (jr ? 7.3 : 0);
    for (const [n, x, z0, v] of WALK) { const a = K[n], z = -2.5 + ((((z0 + v * tt) + 2.5) % 8.5) + 8.5) % 8.5; a.at(x, z, v > 0 ? 0 : 180).face('idle').pose(walkPose(a.d, tt * Math.abs(v) * 0.9, {})); }
    K.theo.at(1.25, 0.9, 205).tilt(0, 0).face('deadpan').pose(K.pocket({ lean: -2 }));
    K.cam(c, [-0.55, 1.72, -4.2], [1.0, 1.3, 3.2], 40, { push: 0.06 });
    const jw = c.word('junior');
    return K.out(c, {}, g => {
      if (!jr) HUD.title(g, 'SOPHOMORE YEAR', c.lt - 0.05, { x: W * 0.32, y: H * 0.13, size: 100 });
      else HUD.title(g, 'JUNIOR YEAR', c.lt - jw + 0.05, { x: W * 0.32, y: H * 0.13, size: 100 });
    }, { key: KEY, flash: 0.45 * bump(c.lt, jw - 0.06, 0.12) });
  };
  const jar = c => K.flat(c, '#1C1722', g => jarCard(g, clamp(0.12 + c.lt / 1.9), c.t));
  const drawerShot = c => K.flat(c, '#1E1614', g => drawerCard(g, clamp(0.55 + c.lt / 0.6), c.t));
  // dryer No. 7: the door gives and the slips come out in a stream
  const D7 = V(LM.dryerX(7), 0, LM.front);
  const fly = (grp, tau) => {
    const r = srand(77), g0 = 2.6;
    grp.children.forEach((m, i) => {
      const p0 = [rr(r, -0.15, 0.15), rr(r, -0.15, 0.15)], v = [rr(r, -0.9, 0.9), rr(r, 0.2, 1.6), rr(r, 0.8, 2.2)], sp = [rr(r, -9, 9), rr(r, -9, 9), rr(r, -9, 9)];
      const u = tau - i * 0.006; if (u <= 0) { m.visible = false; return; }
      const y0 = LM.doorY + p0[1], ul = (v[1] + Math.sqrt(v[1] * v[1] + 4 * g0 * y0)) / (2 * g0), uc = Math.min(u, ul), down = u >= ul;
      m.visible = true; m.position.set(D7.x + p0[0] + v[0] * uc, down ? 0.004 + i * 0.0003 : y0 + v[1] * u - g0 * u * u, D7.z + 0.08 + v[2] * uc / (1 + 0.6 * uc));
      if (down) m.rotation.set(-Math.PI / 2, 0, sp[2]); else m.rotation.set(sp[0] * u, sp[1] * u, sp[2] * u);
    });
  };
  const dryerFull = c => {
    const lm = K.in(c, 'laundromat', { near: 0.1 }); lm.setLights('dim'); K.hands(false);
    const POP = 0.3, open = ease.out(clamp((c.lt - POP) / 0.18));
    const s = K.give('slips', makeSlips, lm.scene, [0, 0, 0]); fly(s, c.lt - POP);
    K.cam(c, [D7.x + 0.55, 0.95, D7.z + 1.75], [D7.x, 0.55, D7.z + 0.35], 40, { push: 0.05, shake: 0.012, from: POP, decay: 5 });
    return K.out(c, { bloom: [0.5, 0.45, 1.0] }, null, { set: { d7: 0.35, open }, key: [0.75, 0.25, 0.3] });
  };
  TL.line('l098', years, 'your', jar, 'drawer', drawerShot, 'dryer', dryerFull);

  // ---- 099  Every evening an old man throws a token at a stranger. You never miss it. -------------------------------------------------
  const SIT = TS, SH = 14, FRONT = V(Math.sin(SH * DEG), 0, Math.cos(SH * DEG)), LEFT = V(FRONT.z, 0, -FRONT.x);
  const roomEve = c => { const rm = K.in(c, 'room', { near: 0.3 }); K.hands(true); return rm; };
  const sitTheo = (face = 'deadpan', o = {}) => {
    const th = K.theo, d = th.d, Y = y => y + d.hipH - 0.16;
    th.at(SIT.x, SIT.z, SH, 0.16 - d.hipH).tilt(0, 0).face(face).pose({ ...standPose(d, { lean: 6 }), hip: [0, d.hipH, 0], footL: [-0.12, d.hipH - 0.08, 0.36], footR: [0.12, d.hipH - 0.06, 0.3],
      kneeL: [1, 0.4, 0.4], kneeR: [-1, 0.4, 0.4], footRotL: [0, 0, 60], footRotR: [0, 0, -60], handL: [0.17, Y(0.3), 0.26], handR: [-0.17, Y(0.3), 0.26], curlL: 0.5, curlR: 0.5,
      elbowL: [1, -0.3, 0], elbowR: [-1, -0.3, 0], head: [-6, 0, 0], ...(o.pose || {}) });
    return th;
  };
  // the evenings: Hollis flicks the token over his shoulder at TR, it is in the boy's hand at HIT (the third one in the close-up)
  const T99 = T('l099'), NM = T('l099', 'you') - 0.05, EV = [T99 + 0.35, T99 + 1.8, NM + 0.3 - 0.55].map(tr => ({ tr, hit: tr + 0.55 }));
  const evAt = t => { let e = EV[0]; for (const x of EV) if (t >= x.tr - 0.6) e = x; return e; };
  const tossK = (t, e) => (t < e.tr + 0.3 ? clamp((t - e.tr + 0.3) / 0.6) : 1 - clamp((t - e.tr - 0.3) / 0.4));
  const catchPose = (t, e, face = 'deadpan') => {
    const d = K.theo.d, s = A.dimsOf(d), ku = ease.out(clamp((t - e.hit + 0.16) / 0.14)) * (1 - ease.inOut(clamp((t - e.hit - 0.45) / 0.35)));
    return sitTheo(face, { pose: { head: [-4, 14 * ku, 0], handR: [lerp(-0.17, -0.3, ku), lerp(d.hipH + 0.14, s.headY + 0.06, ku), lerp(0.26, 0.12, ku)], elbowR: [-1, -0.4, 0],
      palmR: ku > 0.5 ? [0, 0, 1] : undefined, fingersR: ku > 0.5 ? [0, 1, 0] : undefined, curlR: t > e.hit ? 1 : lerp(0.5, 0.2, ku) } });
  };
  const handPt = () => { const w = K.theo.w('wrR'); return V(w.x, w.y + 0.06, w.z + 0.02); };
  const evening = (t, face, stick = handPt, keep = 0.5) => {
    const e = evAt(t); hollis(t, { amp: 0.6, toss: tossK(t, e), curl: 0.9, face: 'kind' });
    const s = A.dimsOf(K.hollis.d), R = toW(K.hollis, -s.sx - 0.04, s.shY + 0.24, -0.14);
    catchPose(e.hit + 0.02, e); const F = handPt(); catchPose(t, e, face);
    const p = t > e.hit + keep ? null : token(t, R, F, e.tr, e.hit, { arc: 0.16, stick, scale: 2.2 });
    return { e, R, F, p };
  };
  const everyEvening = c => {
    roomEve(c); const { e, R, F, p } = evening(c.t);
    K.cam(c, [-2.3, 1.05, -0.3], [0.25, 0.95, -0.25], 40, { push: 0.04 });
    return K.out(c, {}, g => { sheen(g, c.t); tokTrail(g, c.t, R, F, e.tr, e.hit, { arc: 0.16 }); tokGlint(g, p, 34); HUD.title(g, 'EVERY EVENING', c.lt - 0.05, { y: H * 0.13, size: 100, out: c.dur - 0.4 }); },
      { set: EVE, key: KEY, flash: 0.35 * bump(c.t, EV[1].tr - 0.55, 0.14) });
  };
  const neverMiss = c => {
    roomEve(c); const hd0 = (sitTheo('deadpan'), K.theo.w('headC')), cam = hd0.clone().addScaledVector(LEFT, 0.8).addScaledVector(FRONT, 0.85); cam.y += 0.04;
    const toCam = () => cam.clone().sub(handPt()).normalize().multiplyScalar(0.05);      // the token between his fingers, on the camera's side
    const { e, p } = evening(c.t, c.t > EV[2].hit + 0.1 ? 'resolve' : 'deadpan', () => handPt().add(toCam()), 9), hd = K.theo.w('headC');
    K.cam(c, cam.toArray(), hd.clone().addScaledVector(LEFT, -0.14).toArray(), 32, { push: 0.03 });
    return K.out(c, {}, g => {
      if (p && c.t < e.hit) tokGlint(g, p, 20, 0.8); if (c.t >= e.hit && c.t < e.hit + 0.12) { const [x, y] = K.px(handPt()); glint(g, x, y, 90, 1); }
      HUD.stamp(g, 'NEVER MISSED', W * 0.21, H * 0.16, clamp((c.t - e.hit - 0.12) / 0.15), { size: 104, color: '#E8A317', rot: -0.07 });      // top left, over the plain wall
    }, { set: EVE, key: KEY });
  };
  TL.line('l099', everyEvening, 'you', neverMiss);

  // ---- 100  You have been sixteen for eighty-two years. -----------------------------------------------------------------------------
  const sixteen = c => {
    room(c); spot(0, 0, 0.85); theo('deadpan');
    K.cam(c, [0.35, 1.0, -4.2], [0, 1.15, 0], 30, { push: 0.42 });
    const n = Math.round(82 * ease.inOut(clamp((c.lt - 0.15) / (c.word('years') - 0.1))));
    return K.out(c, {}, g => {
      HUD.label(g, 'AGE 16', W * 0.2, H * 0.36, 84, { pop: clamp((c.lt - c.word('sixteen') + 0.05) / 0.15) });      // left of him: the push brings his head up to the top
      HUD.label(g, n + ' YEARS', W * 0.2, H * 0.52, 130, { pop: clamp(c.lt / 0.2), color: GOLD });
    }, { set: EVE, key: KEY });
  };
  TL.line('l100', sixteen);

  // ---- sound ------------------------------------------------------------------------------------------------------------------------
  const shot = name => { const x = TL.shots.find(q => q.name === name && q.id >= 'l093' && q.id <= 'l100'); if (!x) throw new Error('sound: no shot ' + name); return x; };
  const at = (name, dt = 0) => shot(name).t0 + dt, len = name => shot(name).t1 - shot(name).t0, wd = (id, w) => TL.wordTime(id, w);
  const fx = (t, sfx, o = {}) => K.cues.push({ t: +Math.max(0, t).toFixed(3), sfx, ...o });
  const END = L('l100').cutOut;
  fx(at('hogWind'), 'room', { to: at('years'), gain: 0.35 });
  // Hog: the breath in, the throw, the hit; the reset; the feet; the years of it
  fx(at('hogWind', 0.15), 'inhale', { dur: 0.7, gain: 0.35 }); fx(THIT - 0.22, 'whoosh', { dur: 0.25, f0: 300, f1: 1400, gain: 0.5, seed: 31 });
  fx(THIT, 'impact', { gain: 0.9 }); fx(THIT, 'boom', { gain: 0.3 }); fx(RESET - 0.03, 'rewind', { dur: 0.2, gain: 0.3 });
  fx(HF - 0.2, 'whoosh', { dur: 0.2, f0: 300, f1: 1300, gain: 0.4, seed: 32 }); fx(HF - 0.05, 'step', { gain: 0.6, seed: 108 }); fx(HF, 'thud', { gain: 0.6 }); fx(HF + 0.02, 'squeak', { gain: 0.25 });
  for (let i = 0; i < 7; i++) { const h = at('hogYears', 0.35 + i * YP); if (h < at('tallyFlinch')) { fx(h - 0.12, 'whoosh', { dur: 0.12, f0: 400, f1: 1500, gain: 0.3, seed: 33 + i }); fx(h, 'thud', { gain: 0.5 }); } }
  for (let t = at('hogYears', 0.2); t < at('tallyFlinch') - 0.1; t += 0.06) fx(t, 'tick', { gain: 0.3 });
  // Tally: the wind of her laps; the flinches; the sign
  for (let t = at('tallyFlinch'); t < at('sloaneSqueeze') - 0.2; t += 0.32) fx(t, 'whoosh', { dur: 0.28, f0: 700, f1: 3000, gain: t < at('onlyWay') ? 0.22 : 0.12, seed: 50 + Math.round(t * 10) % 30 });
  fx(wd('l094', 'flinch') - 0.08, 'swish', { gain: 0.4 }); fx(wd('l094', 'right') - 0.06, 'swish', { gain: 0.35, seed: 182 });
  for (const a of AR) fx(at('alwaysRight', a), 'swish', { gain: 0.3, seed: 183 + Math.round(a * 10) }), fx(at('alwaysRight', a + 0.05), 'blip', { gain: 0.35 });
  fx(at('circlesLeft', 0.1), 'scribble', { dur: 0.3, gain: 0.35 }); fx(at('twentyYears'), 'odometer', { dur: len('twentyYears') - 0.2, gain: 0.4 });
  fx(at('onlyWay', 0.4), 'squeak', { gain: 0.35 }); fx(wd('l094', 'only') - 0.1, 'thud', { gain: 0.45, seed: 22 });
  // Sloane: the hum while she holds him, the squeeze, her eyes
  fx(at('sloaneSqueeze', 0.05), 'riser', { dur: 0.8, gain: 0.3 }); fx(at('sloaneSqueeze', 0.05), 'zap', { dur: at('cadeAims') - at('sloaneSqueeze') - 0.1, gain: 0.22, seed: 230 });
  fx(SQ, 'impact', { gain: 0.45 }); fx(at('eyesShut') + 0.56, 'shing', { f: 1900, gain: 0.35 }); fx(at('shutFirst', 0.25), 'shing', { f: 2200, gain: 0.35 });
  fx(wd('l095', 'first') - 0.05, 'impact', { gain: 0.4 }); fx(wd('l095', 'first') - 0.03, 'blip', { gain: 0.35 });
  // Cade: the charge, the beam over the falling boy, the drops on the spot, the crosshair, the shot at the empty X
  fx(at('cadeAims', 0.05), 'riser', { dur: 0.75, gain: 0.3, seed: 31 }); fx(TB - 0.05, 'beam', { dur: 0.5, gain: 0.5 }); fx(TFALL + 0.62, 'thud', { gain: 0.55, seed: 23 });
  for (let t = at('sameSpot', 0.31); t < at('stopsAiming'); t += SP) { fx(t, 'thud', { gain: 0.35, seed: 24 }); fx(t - 0.1, 'beam', { dur: 0.16, gain: 0.25 }); }
  fx(at('sameSpot'), 'odometer', { dur: len('sameSpot') - 0.2, gain: 0.35 });
  fx(at('stopsAiming', 0.1), 'blip', { gain: 0.4 }); fx(wd('l096', 'aiming') - 0.05, 'whoosh', { dur: 0.8, f0: 1200, f1: 500, gain: 0.2, seed: 61 });
  fx(AS - 0.05, 'beam', { dur: 0.85, gain: 0.55 }); fx(AS, 'impact', { gain: 0.5 }); fx(AS + 0.02, 'boom', { gain: 0.25 });
  // the board; the toe on the tape
  fx(at('others', 0.05), 'scribble', { dur: 1.2, gain: 0.45 }); fx(wd('l097', 'learn') - 0.1, 'scribble', { dur: 0.8, seed: 3, gain: 0.4 });
  fx(at('youDecide', 0.25), 'skid', { dur: 0.6, gain: 0.12 });
  // the years: the hallway; the slips; the dryer door
  fx(at('years'), 'murmur', { to: at('jar') + 0.1, gain: 0.35 }); fx(wd('l098', 'junior') - 0.1, 'whoosh', { dur: 0.3, gain: 0.35, seed: 62 });
  for (let i = 0; i < 6; i++) fx(at('jar', 0.1 + i * 0.33), 'paper', { gain: 0.35, seed: 13 + i });
  fx(at('drawerShot', 0.02), 'thud', { gain: 0.35, seed: 25 }); fx(at('drawerShot', 0.1), 'paper', { gain: 0.45, seed: 21 }); fx(at('drawerShot', 0.4), 'paper', { gain: 0.4, seed: 22 });
  fx(at('dryerFull', 0.28), 'lock', { gain: 0.5 }); fx(at('dryerFull', 0.3), 'fwump', { gain: 0.6 }); for (let i = 0; i < 5; i++) fx(at('dryerFull', 0.35 + i * 0.18), 'paper', { gain: 0.4, seed: 30 + i });
  // the evenings: the mop, the token, the catch
  fx(at('everyEvening'), 'air', { to: at('sixteen') + 0.1, gain: 0.5, seed: 197 });
  for (let t = at('everyEvening', 0.1); t < at('sixteen') - 0.1; t += 1 / 1.1) fx(t, 'swish', { gain: 0.14, seed: 320 + Math.round(t * 7) % 40, pan: 0.2 });
  for (const e of EV) { fx(e.tr - 0.05, 'whoosh', { dur: 0.6, f0: 900, f1: 2600, gain: 0.28, seed: 44 }); fx(e.hit, 'pat', { gain: 0.85 }); fx(e.hit + 0.03, 'chime', { gain: 0.45 }); }
  fx(EV[2].hit + 0.12, 'thud', { gain: 0.5, seed: 26 });
  // sixteen for eighty-two years
  fx(at('sixteen', 0.15), 'odometer', { dur: wd('l100', 'years') - at('sixteen') - 0.1, gain: 0.45 }); fx(at('sixteen'), 'pad', { dur: END - at('sixteen'), gain: 0.25 });
  // music: plucked strings for the four habits; the evening keys for the years; the choir for the last line
  fx(at('hogWind'), 'music', { id: 'pizz', to: at('years') + 0.1 });
  fx(at('years'), 'music', { id: 'lofi', to: at('sixteen') + 0.1 });
  fx(at('sixteen'), 'music', { id: 'after', to: END });
}
