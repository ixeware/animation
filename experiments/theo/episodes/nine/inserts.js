// The drawings on paper: a truck that met the fist.
import * as D from '../../engine/mk/draw2d.js';
import { LIGHT } from '../../engine/mk/cel.js';
import { put, aim, TP, GP } from '../../engine/mk/act.js';
import { W, H, clamp, lerp, smooth as smooth0, srand, overshoot, TAU } from '../../engine/util.js';
const smooth = x => smooth0(clamp(x));

const ink = D.C2.ink;
export const K_ = {};
// a picture on plain ground -> the same without the ground (filled in from the rim)
export function cutout(cv, tol = 26) {
  const g = cv.getContext('2d', { willReadFrequently: true }), I = g.getImageData(0, 0, cv.width, cv.height), d = I.data, w = cv.width, h = cv.height, seen = new Uint8Array(w * h), st = []; const r0 = d[0], g0 = d[1], b0 = d[2], near = i => Math.abs(d[i * 4] - r0) + Math.abs(d[i * 4 + 1] - g0) + Math.abs(d[i * 4 + 2] - b0) < tol;
  const add = i => { if (!seen[i] && near(i)) { seen[i] = 1; st.push(i); } }; for (let x = 0; x < w; x++) { add(x); add((h - 1) * w + x); } for (let y = 0; y < h; y++) { add(y * w); add(y * w + w - 1); }
  while (st.length) { const i = st.pop(), x = i % w; if (x > 0) add(i - 1); if (x < w - 1) add(i + 1); if (i >= w) add(i - w); if (i < w * (h - 1)) add(i + w); }
  for (let i = 0; i < seen.length; i++) if (seen[i]) d[i * 4 + 3] = 0; g.putImageData(I, 0, 0); return cv;
}
const crop = (cv, x, y, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(cv, -x, -y); return c; };
// pictures of the film's own figures, taken once: Goran's fist and Theo in ink for the drawings, Goran as Theo sees him
export function pictures(K, snap, { EX, THEO }) {
  const { T, G, M, S, H: hall, X, C } = K, at = (scene, post) => { X.end(); M.use(scene); return { post: { near: 0.1, focus: 3, blur: 0, glow: null, vig: null, scene, ...post } }; }, V = K.V;
  // the fist from the left, side on
  K.reset(); K.mode(1); K.light({ key: [0.1, 0.62, 0.78], bg: '#FBF8F0', fog: { color: '#FBF8F0', from: 90, len: 10, k: 0 } }); K.empty.add(G.root); put(G, { yaw: 90 }, { ...GP.hitR, handR: [0, 1.7, 1.2], fingersR: [0, -0.02, 1], palmR: [0.1, -1, 0], elbowR: [-1, -0.2, 0] }); G.F.set(EX.fury); G.apply(); M.sun({ center: [0.6, 1.7, 0], size: 1.3 }); const w = G.at('handR'); aim(S.camera, [w.x - 0.18, w.y + 0.06, w.z + 2.4, w.x - 0.18, w.y, w.z, 18, 0], undefined, 0, { sway: 0 });
  K_.fist = cutout(snap(at(K.empty, { bg: '#FBF8F0', shadow: true }), W, H)); K.empty.remove(G.root);
  // Theo, whole, in ink
  K.reset(); K.mode(1); K.light({ key: [0.3, 0.55, 0.8], bg: '#FBF8F0', fog: { color: '#FBF8F0', from: 90, len: 10, k: 0 } }); K.empty.add(T.root); put(T, { yaw: 0 }, TP.pocket); T.face({ ...THEO.deadpan }).apply(1, {}); M.sun({ center: [0, 0.9, 0], size: 1.3 }); aim(S.camera, [0, 1.0, 6, 0, 0.93, 0, 19.5, 0], undefined, 0, { sway: 0 }); K_.theo = crop(cutout(snap(at(K.empty, { bg: '#FBF8F0' }), W, H)), 600, 0, 720, H); K_.chin = K.px(V(0, -1.03, 0).applyMatrix4(T.skull.matrixWorld))[1]; LIGHT.uMode.value.z = 0; K_.light = crop(cutout(snap(at(K.empty, { bg: '#FBF8F0' }), W, H)), 600, 0, 720, H); K.empty.remove(T.root);
  // Goran as he stands in Theo's eye
  K.reset(); T.root.visible = false; K.crowd('shock'); put(G, { x: 1.15, yaw: -90 }, { ...GP.guard, handL: [0.3, 1.62, 0.72], handR: [-0.24, 1.5, 0.5], head: [2, -20, 0] }); G.F.set(EX.roar); G.apply(); M.sun({ center: [0.6, 1.7, 0], size: 1.3 }); aim(S.camera, [-0.55, 1.72, 0.1, 1, 1.98, 0.02, 42, 0], undefined, 0, { sway: 0 }); K_.refl = snap(at(K.hall, { focus: 1.6, blur: 6, range: 0.3, tint: '#D9B6E8', con: 1.15 }), 900, H, [510, 0, 900, H]);
  // the blows his eye keeps: what it saw at the moment each of them landed, a star on the knuckles
  const ey = [-0.5, 1.6, 0.06], lk = (x, z) => ({ fingersLw: [x, -0.06, z], fingersRw: [x, -0.06, z] }), SEEN = [
    [{ ...GP.hitL, handLw: [0.0, 1.62, 0.12], ...lk(-1, -0.04), palmLw: [0.1, -1, 0.15] }, 'L', [1, 1.78, 0.02, 60, -8]],
    [{ ...GP.hitR, handRw: [0.0, 1.55, -0.06], ...lk(-1, 0.06), palmRw: [0.1, -1, -0.15] }, 'R', [1, 1.75, 0.02, 60, 9]],
    [{ ...GP.gutR, hip: [0, 0.98, 0.1], handRw: [-0.04, 1.42, 0.02], fingersRw: [-0.6, 1, 0], palmRw: [-1, -0.4, 0] }, 'R', [1, 1.62, 0.05, 62, -5]],
    [{ ...GP.hitL, chest: [30, -40, 0], handLw: [0.02, 1.86, 0.1], fingersLw: [-0.7, -0.8, 0], palmLw: [-0.7, 0.6, 0] }, 'L', [1, 2.0, 0.05, 64, 7]],
    [{ ...GP.guard, hip: [0, 1.28, 0.12], hipRot: [-24, 10, 0], chest: [-16, 10, 0], head: [16, -8, 0], footRw: [0.14, 1.52, 0.02], footRotR: [-88, 0, 0], kneeR: [0, 1, 0.3], handL: [0.44, 1.5, 0.2], handR: [-0.5, 1.4, 0] }, 'F', [1, 1.7, 0.03, 60, -10]]];
  K_.hits = SEEN.map(([P, S_, C1], i) => {
    K.reset(); T.root.visible = false; K.crowd('shock'); put(G, { x: S_ === 'F' ? 1.02 : 0.9, yaw: -90 }, P); G.F.set(i % 2 ? EX.roar : EX.fury); G.apply(); M.sun({ center: [0.4, 1.7, 0], size: 1.3 }); aim(S.camera, [...ey, ...C1], undefined, 0, { sway: 0 });
    const cv = snap(at(K.hall, { near: 0.03, focus: 0.7, blur: 6, range: 0.4, tint: '#D9B6E8', con: 1.15 }), 900, H, [510, 0, 900, H]), q = K.px(G.at(S_ === 'F' ? 'footR' : 'hand' + S_)); D.star(cv.getContext('2d'), q[0] - 510, q[1], 250, { fill: '#FFFBEA', lw: 20, seed: 20 + i, points: 12 }); return cv;
  });
  K.mode(0);
  // what is seen through the hole: the hall from the street, the street and the sky from the hall
  K.reset(); T.root.visible = G.root.visible = false; K.crowd('awe'); M.sun({ center: [2, 1, 0], size: 9 }); aim(S.camera, [hall.W - 0.5, 3.7, 0, 0, 3.5, 0, 90, 0], undefined, 0, { sway: 0 }); K_.room = snap(at(K.hall, { near: 0.1, focus: 3, blur: 5, range: 0.4 }), 1280, 720, [0, 0, W, H]);
  const tw = K.town; K.X2.begin(); K.X2.end(); G.root.visible = T.root.visible = false; K.light({ key: [-0.5, 0.75, 0.45], shade: '#9A8CC8', fog: { color: '#CFE0F2', from: 40, len: 260, k: 0.75 }, bg: '#CFE0F2' }); K.TW.wall.visible = false; K.TW.houses.visible = true; K.TW.update(0, {}); M.sun({ center: [1.7, 1, 24], size: 30 }); aim(S.camera, [1.7, 5.15, 0.4, 1.7, 6.6, 12, 90, 0], undefined, 0, { sway: 0 }); K_.street = snap(at(tw, { near: 0.15, far: 700 }), 1280, 720, [0, 0, W, H]);
  K.TW.breach.userData.look(K_.room, { fov: 90, tint: '#A4788C', k: 0.86 }); K.hole.userData.look(K_.street, { fov: 90 });
}
const FX = [-905, 26];
const shape = (g, pts, fill, w = 9, close = true) => { if (fill) { g.fillStyle = fill; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill(); } if (w) { const P = close ? [...pts, pts[0]] : pts; for (let i = 0; i < P.length - 1; i++) D.pen(g, [P[i], P[i + 1]], { w, seed: i * 3 + pts.length, a: 0.04, b: 0.05, wob: 2 }); } };
export function truck(g, c) {
  const k = overshoot(clamp(c.lt / 0.16), 1.6), b = D.boil(c.f, 3), sh = 16 * Math.exp(-c.lt * 9), j = (n, a) => (srand(b * 5 + n)() - 0.5) * a; D.paperBg(g); g.save(); g.translate(W / 2 + j(1, sh * 3), H / 2 + j(2, sh * 3)); g.scale(1.03 + 0.05 * c.u, 1.03 + 0.05 * c.u); g.rotate(-0.02); g.translate(-W / 2, -H / 2);
  // rays of the stop
  D.rays(g, 705, 560, { n: 46, r0: [0.16, 0.3], len: [0.1, 0.34], w: [5, 16], color: '#E9A25B', seed: b, alpha: 0.75 });
  // the lorry from the right: a box, a cab, a bonnet that folds round the fist
  const q = 1 - k, x = 40 * q, crush = clamp(k), lift = 46 * crush; g.save(); g.translate(x, 0); g.translate(1240, 820); g.rotate(0.055 * crush); g.translate(-1240, -820);
  shape(g, [[1130, 250 - lift * 0.2], [1760, 262], [1770, 742], [1130, 742]], '#D9774A', 11); for (const u of [0.2, 0.4, 0.6, 0.8]) D.pen(g, [[lerp(1130, 1760, u), 262], [lerp(1130, 1768, u), 738]], { w: 5, seed: 40 + u * 10 }); shape(g, [[1130, 420], [1764, 428], [1766, 500], [1130, 492]], '#F3DDB3', 6);
  shape(g, [[905, 330], [1118, 322], [1122, 742], [880, 742], [868, 520]], '#5F8C8B', 11); shape(g, [[932, 368], [1066, 362], [1070, 496], [908, 502]], '#EAF6F4', 8); D.pen(g, [[960, 480], [1040, 380]], { w: 7, color: '#A9C9CC', seed: 4 }); D.pen(g, [[996, 486], [1058, 408]], { w: 5, color: '#A9C9CC', seed: 5 });
  // the crushed bonnet
  shape(g, [[880, 520], [838, 470 - lift], [806, 520], [776, 446 - lift], [752, 528], [736, 520], [742, 560], [724, 590], [748, 622], [738, 660], [772, 704], [806, 676], [842, 742], [884, 742]], '#4E7675', 11); for (const p of [[[838, 474 - lift], [842, 640]], [[776, 452 - lift], [796, 650]], [[866, 540], [860, 700]], [[806, 524], [820, 672]]]) D.pen(g, p, { w: 7, seed: p[0][0] });
  for (const [wx, r] of [[960, 92], [1500, 96], [1690, 96]]) { g.fillStyle = '#3A3048'; g.beginPath(); g.arc(wx, 770, r, 0, TAU); g.fill(); g.fillStyle = '#EADBC0'; g.beginPath(); g.arc(wx, 770, r * 0.46, 0, TAU); g.fill(); D.pen(g, D.arc(wx, 770, r, r, 0, 6.4, 40), { w: 9, seed: wx }); D.pen(g, D.arc(wx, 770, r * 0.46, r * 0.46, 0, 6.4, 24), { w: 6, seed: wx + 1 }); }
  g.restore();
  // steam and bolts
  for (let i = 0; i < 5; i++) { const r = srand(i + 9), u = clamp(c.lt * 2.2 - 0.1 * i), px = 800 + 60 * i - 40 * u, py = 420 - 150 * u - 34 * i, s = (34 + 26 * r()) * u; if (s > 2) { g.fillStyle = '#FFFDF4'; g.beginPath(); g.arc(px, py, s, 0, TAU); g.fill(); D.pen(g, D.arc(px, py, s, s, r() * 6, r() * 6 + 5.2, 20), { w: 6, seed: i + b }); } }
  // the fist and the arm, from the picture of Goran's own
  if (K_.fist) { const f = K_.fist, s = 1.02, dx = -240 * q; g.drawImage(f, dx + FX[0], FX[1], f.width * s, f.height * s); }
  g.restore(); D.measure(g, [860, 950], [1800, 950], '8 TONS', { k: clamp(c.lt / 0.3 + 0.2), color: '#2B2036', back: 'rgba(255,255,255,0)', size: 104, w: 9, off: 74, side: 1, line: '#FFF8E6', lw: 0.1 });
}


// ---- the force never leaves: Theo in ink, blows go in from both sides, a warm level rises in him ------------------------------------------------------
let LV = null; const RR = srand(31), ARR = Array.from({ length: 22 }, (_, i) => ({ side: i % 2 ? 1 : -1, y: lerp(0.42, 0.88, RR()), t: 0.1 + i * 0.072 + RR() * 0.02, a: -0.3 * RR(), w: lerp(0.7, 1.25, RR()) }));
export function piles(g, c, { t2 = 1.8 } = {}) {
  const b = D.boil(c.f, 3), th = K_.theo, late = clamp((c.lt - t2) / 0.85), k = lerp(1.0, 1.1, smooth(c.lt / t2)) + 0.75 * smooth(late * 1.15), sh = c.lt > t2 ? 3 + 13 * late : 0, jx = Math.sin(c.f * 2.4) * sh, cx = W / 2 + jx, cy = H / 2 + 40, s = 0.94; D.paperBg(g); g.save(); g.translate(cx, cy); g.scale(k, k); g.rotate(-0.012 + 0.02 * c.u); g.translate(-cx, -cy + 170 * smooth(late * 1.15));
  const x0 = cx - th.width * s / 2, y0 = 34, hh = th.height * s, foot = y0 + hh * 0.965, head = y0 + hh * 0.1;
  if (late > 0) D.rays(g, cx, H * 0.46, { n: 50, r0: [0.3, 0.44], len: [0.1, 0.42], w: [5, 18], color: '#F0A347', seed: b, alpha: 0.8 * smooth(late * 2) });
  // the level: hatched, with a wavy rim, inside his outline only; above the chin it is laid over the ink, so his hair stays black
  const lv = clamp(0.05 + 0.3 * smooth(c.lt / t2) + 0.62 * Math.pow(late, 0.8)), y = lerp(foot, head, lv); LV ||= (() => { const q = document.createElement('canvas'); q.width = th.width; q.height = th.height; return q; })(); const q = LV.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, LV.width, LV.height); const yy = (y - y0) / s; q.save(); q.fillStyle = '#F6A03A'; q.beginPath(); q.moveTo(0, LV.height); for (let i = 0; i <= 24; i++) q.lineTo(i / 24 * LV.width, yy + Math.sin(i * 0.9 + c.lt * 14) * (9 + 16 * late) + Math.sin(i * 2.1 - c.lt * 9) * 6); q.lineTo(LV.width, LV.height); q.closePath(); q.clip(); q.fill(); q.strokeStyle = '#E3702A'; q.lineWidth = 7; const r = srand(b + 3); for (let i = -20; i < 44; i++) { const a = i * 30 + r() * 8; q.beginPath(); q.moveTo(a, LV.height); q.lineTo(a + 330, Math.max(yy + 26, LV.height - 620 - r() * 60)); q.stroke(); } q.fillStyle = '#FFD98A'; q.beginPath(); for (let i = 0; i <= 24; i++) q.lineTo(i / 24 * LV.width, yy + Math.sin(i * 0.9 + c.lt * 14) * (9 + 16 * late) + Math.sin(i * 2.1 - c.lt * 9) * 6); for (let i = 24; i >= 0; i--) q.lineTo(i / 24 * LV.width, yy + 20 + Math.sin(i * 0.9 + c.lt * 14) * (9 + 16 * late) + Math.sin(i * 2.1 - c.lt * 9) * 6); q.fill(); q.globalCompositeOperation = 'destination-in'; q.drawImage(th, 0, 0);
  g.drawImage(th, x0, y0, th.width * s, hh); q.globalCompositeOperation = 'multiply'; q.drawImage(K_.light, 0, 0); q.drawImage(th, 0, 0, th.width, K_.chin, 0, 0, th.width, K_.chin); q.restore(); q.globalCompositeOperation = 'destination-in'; q.drawImage(th, 0, 0); g.drawImage(LV, x0, y0, LV.width * s, hh);
  // the blows
  for (const a of ARR) { const u = (c.lt - a.t) / 0.15; if (u < 0 || u > 2.2) continue; const ty = lerp(head + 40, foot - 120, a.y), tx = cx + a.side * 70, L = 620, e = u < 1 ? 1 - u * u : 0, x = tx + a.side * L * e, yb = ty - a.a * L * e * 0.5; if (u < 1) { const dx = a.side * 250, dy = -a.a * 125, w = 46 * a.w; g.fillStyle = '#D8392F'; g.beginPath(); const nx = -dy / 279, ny = dx / 279; g.moveTo(x, yb); g.lineTo(x + dx * 0.42 + nx * w * 1.5, yb + dy * 0.42 + ny * w * 1.5); g.lineTo(x + dx * 0.4 + nx * w * 0.6, yb + dy * 0.4 + ny * w * 0.6); g.lineTo(x + dx * 1.5, yb + dy * 1.5); g.lineTo(x + dx * 0.4 - nx * w * 0.6, yb + dy * 0.4 - ny * w * 0.6); g.lineTo(x + dx * 0.42 - nx * w * 1.5, yb + dy * 0.42 - ny * w * 1.5); g.closePath(); g.fill(); g.strokeStyle = ink; g.lineWidth = 9; g.lineJoin = 'round'; g.stroke(); } else { const v = (u - 1) / 1.2; D.star(g, tx + a.side * 16, ty, 74 * (1 - v * v) * a.w, { fill: '#FFF6D8', lw: 12, seed: Math.floor(a.t * 100) }); } }
  g.restore();
  // the account at the margins
  const n = Math.round(lerp(8640, 9000, clamp(c.lt / (c.dur - 0.25)))); D.brushText(g, 'IN', 300, 200, 120, { dry: 0, fill: '#D8392F', lw: 0.1, line: '#FFF8E6' }); D.brushText(g, n.toLocaleString('en-US'), 300, 350, 150, { dry: 0, fill: ink, lw: 0.06, line: '#FFF8E6', scale: 1 + 0.05 * (c.f % 3 === 0) }); D.brushText(g, 'OUT', W - 300, 200, 120, { dry: 0, fill: '#4E7675', lw: 0.1, line: '#FFF8E6' }); D.brushText(g, '0', W - 300, 360, 190, { dry: 0, fill: ink, lw: 0.06, line: '#FFF8E6' }); D.pen(g, [[170, 445], [430, 436]], { w: 9, seed: b }); D.pen(g, [[W - 430, 450], [W - 170, 442]], { w: 9, seed: b + 2 });
}
