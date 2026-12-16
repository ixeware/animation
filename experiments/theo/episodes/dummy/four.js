// The four of the Honor Roll, what they do over and over, for the chapters after the Room (VIII on): Hog's big one, Tally's run,
// Cade's palm; and the 2D bits that go with them (rings, the scream balloon, the crosshair) and the red tape X with its burn.
// Chapter VII (s07_years.js) keeps its own copies of these.
import { V, THREE, A, CH, W, H, TAU, clamp, lerp, ease, srand, rr, mixPose, standPose, walkPose, burstStar } from './kit.js';

export const RED = '#E5342B', GOLD = '#FFD45A', TEAL = '#17B3A6', INK = '#16131F';
// a soft sine bump that rises at a and is gone after w seconds
export const bump = (t, a, w) => (t < a || t > a + w ? 0 : Math.sin(Math.PI * (t - a) / w));

// ---- 2D -------------------------------------------------------------------------------------------------------------------------
export function cline(g, pts, color, w = 9, prog = 1, alpha = 0.95) {
  const n = Math.floor((pts.length - 1) * clamp(prog)); if (n < 1) return;
  g.save(); g.strokeStyle = color; g.globalAlpha = alpha; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
  for (let i = 0; i <= n; i++) { const [x, y] = pts[i]; i ? g.lineTo(x + Math.sin(i * 2.7) * 1.2, y + Math.cos(i * 3.1) * 1.2) : g.moveTo(x, y); }
  g.stroke(); g.restore();
}
// the violet of Sloane's grip round a point
export function tkRing(g, x, y, r, k) {
  if (k <= 0.01) return;
  g.save(); const gr = g.createRadialGradient(x, y, r * 0.45, x, y, r); gr.addColorStop(0, 'rgba(160,130,255,0)'); gr.addColorStop(0.72, `rgba(140,110,255,${0.42 * k})`); gr.addColorStop(1, 'rgba(140,110,255,0)');
  g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
}
// a spiky balloon kept inside the frame; text 'AAAH!' by default (red), or '...' for the scream that does not come
export function balloon(g, x, y, k, s = 1, text = 'AAAH!', color = RED) {
  if (k <= 0) return; const sc = s * ease.out(clamp(k * 1.4)); g.save(); g.translate(clamp(x, 170, W - 170), clamp(y, 150, H - 150)); g.scale(sc, sc);
  burstStar(g, 0, 0, 150, 5, { points: 14, fill: '#FFFFFF', stroke: INK, lw: 7, inner: 0.72 });
  g.fillStyle = color; g.font = '62px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 4); g.restore();
}
export function crosshair(g, x, y, s = 1, a = 1) {
  g.save(); g.globalAlpha = a; g.strokeStyle = RED; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 46 * s, 0, TAU); g.stroke();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.beginPath(); g.moveTo(x + dx * 28 * s, y + dy * 28 * s); g.lineTo(x + dx * 68 * s, y + dy * 68 * s); g.stroke(); }
  g.restore();
}
// a ring on the floor round p (world), projected with px
export function floorRing(g, px, p, r, color, w = 6) { cline(g, Array.from({ length: 41 }, (_, i) => px(V(p.x + r * Math.cos(i / 40 * TAU), 0.012, p.z + r * Math.sin(i / 40 * TAU)))), color, w, 1); }

// ---- 3D props ---------------------------------------------------------------------------------------------------------------------
export const canvasTex = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
export const decal = (map, size, o = {}) => {
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, opacity: o.opacity ?? 1 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat); m.rotation.x = -Math.PI / 2; m.userData.inkSkip = true; m.renderOrder = o.order ?? 2;
  const grp = new THREE.Group(); grp.add(m); grp.userData.mat = mat; return grp;
};
// the spot: red floor tape in an X
export const makeTapeX = () => decal(canvasTex(256, 256, (g, w) => { g.translate(w / 2, w / 2); for (const a of [Math.PI / 4, -Math.PI / 4]) { g.save(); g.rotate(a); g.fillStyle = '#D8322B'; g.fillRect(-118, -17, 236, 34); g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(-118, -17, 236, 6); g.restore(); } }), 0.55, { order: 3 });
// a dark burn: a jagged core and soot streaks
export const makeScorch = () => decal(canvasTex(256, 256, (g, w) => {
  const c = w / 2, r = srand(77), halo = g.createRadialGradient(c, c, 20, c, c, c); halo.addColorStop(0, 'rgba(60,40,48,0.6)'); halo.addColorStop(1, 'rgba(60,40,48,0)'); g.fillStyle = halo; g.fillRect(0, 0, w, w);
  g.strokeStyle = 'rgba(38,24,30,0.55)'; g.lineCap = 'round';
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + rr(r, -0.15, 0.15), l = rr(r, 0.62, 0.95) * c; g.lineWidth = rr(r, 4, 11); g.beginPath(); g.moveTo(c + Math.cos(a) * 30, c + Math.sin(a) * 30); g.lineTo(c + Math.cos(a) * l, c + Math.sin(a) * l); g.stroke(); }
  const core = g.createRadialGradient(c, c, 4, c, c, c * 0.62); core.addColorStop(0, 'rgba(22,12,16,0.97)'); core.addColorStop(0.7, 'rgba(36,22,28,0.9)'); core.addColorStop(1, 'rgba(60,38,44,0.75)'); g.fillStyle = core;
  g.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, q = c * (i % 2 ? rr(r, 0.42, 0.52) : rr(r, 0.5, 0.62)); g[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * q, c + Math.sin(a) * q); } g.closePath(); g.fill();
}), 1.1, { order: 2 });

// ---- poses (in the figure's own frame: +Z forward, +X its left) -------------------------------------------------------------------
export const punchPose = (d, k) => { const s = A.dimsOf(d); return { ...standPose(d, { lean: lerp(-4, 14, k) }), hip: [0, d.hipH - 0.05, lerp(-0.05, 0.12, k)], handR: [-0.12, s.shY - 0.02, lerp(0.15, s.arm + 0.12, k)], elbowR: [-1, -0.3, 0], fingersR: [0, 0.2, 1], palmR: [1, 0, 0], curlR: 1, handL: [0.16, s.shY - 0.1, 0.22], elbowL: [1, -0.6, 0], curlL: 1, footL: [d.hipW + 0.05, d.ankleH, 0.3], footR: [-d.hipW - 0.05, d.ankleH, -0.3], head: [6, 0, 0] }; };
// Hog's big one: wound up (w), thrown (k), back to the guard (b), through the target (f); wsh: his weight on the front foot; fy: the
// height the fist ends at
export const bigPose = (d, sw, wsh, fy) => {
  const s = A.dimsOf(d), P0 = punchPose(d, 0), P1 = { ...punchPose(d, 1), handR: [-0.1, fy, s.arm - 0.02] };
  const Wp = { ...P0, chest: [-8, -32, 0], hipRot: [0, -14, 0], handR: [-s.sx - 0.14, s.shY + 0.06, -0.24], elbowR: [-1, 0.3, -0.5], fingersR: [0, 1, 0], palmR: [1, 0, 0], head: [2, 14, 0] };
  const P = sw.b > 0 ? mixPose(P1, P0, sw.b) : sw.k > 0 ? mixPose(Wp, P1, sw.k) : mixPose(P0, Wp, sw.w);
  if (sw.f > 0) { P.hip = [P.hip[0], P.hip[1], P.hip[2] + 0.2 * sw.f]; P.handR = [P.handR[0], P.handR[1] - 0.04 * sw.f, P.handR[2] + 0.2 * sw.f]; P.chest = [P.chest[0] + 6 * sw.f, P.chest[1], P.chest[2]]; }
  if (wsh > 0) { P.hip = [P.hip[0], P.hip[1] - 0.04 * wsh, P.hip[2] + 0.16 * wsh]; P.chest = [P.chest[0] + 12 * wsh, P.chest[1], P.chest[2]]; P.footR = [P.footR[0], d.ankleH + 0.07 * wsh, P.footR[2] + 0.06 * wsh]; P.footRotR = [42 * wsh, -10, 0]; }
  return P;
};
// both fists cocked high for the big one (graduation day): the left comes up beside the right
export const bothFists = (P, d, k) => {
  if (k <= 0) return P; const s = A.dimsOf(d);
  return { ...P, handL: [lerp(P.handL[0], s.sx + 0.1, k), lerp(P.handL[1], s.shY + 0.12, k), lerp(P.handL[2], -0.1, k)], elbowL: [1, 0.3, -0.5], curlL: 1 };
};
export const runPose = (d, ph) => walkPose(d, ph, { stride: 0.62, swing: 0.42, lean: 20, bob: 0.03 });
// aim 0 arms crossed .. 1 the right palm out; down 0 level .. 1 at the floor
export const cadePose = (d, aim, down = 0) => {
  const s = A.dimsOf(d), X = A.crossed(d, { lean: -4 }); if (aim <= 0) return X;
  const P = { ...standPose(d, { lean: 2 }), handR: [-s.sx * lerp(1, 0.6, down), lerp(s.shY + 0.02, s.shY - 0.26, down), s.arm * 0.93], elbowR: [-1, -0.5, 0], fingersR: [-0.1, lerp(0.95, 0.45, down), lerp(0.25, 0.9, down)], palmR: [0, -0.45 * down, 1], curlR: 0.04, spreadR: 0.8, curlL: 0.4, head: [10 + 16 * down, 0, 0] };
  return aim >= 1 ? P : mixPose(X, P, aim);
};
