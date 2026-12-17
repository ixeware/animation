// XI · Paragon (lines 139-150). Crane goes up and comes out of the sky. He never set foot in the Room; Theo has never fought him once.
// The first blow tears the fifty-yard line open, the second takes the south student stand (empty: all of them are on the grass), the
// third brushes his ribs and the suit screams; the fourth comes from behind and his hand closes on the wrist without looking. It is the
// backhand he has taken 720,000 times from a thousand smaller hands: Crane taught every one of them. So he goes up a mile and comes
// back down faster than sound, low along the field from the west, through the gap the light cut in the scoreboard. A punch is a place
// and a time: Theo steps onto the place, the suit's target comes onto his fist and he holds it there. Fist meets fist; Crane goes back the
// way he came, across the whole field and through what is left of the scoreboard, and the floodlights go out.
//
// The field as chapter X left it (photo.js: all 997 where the photograph has them), with this chapter's marks added as they happen
// (paragon.js: the trench, the bite; the stadium's own smash and lights). The aftermath photograph shows all of them.
import { V, A, HUD, FX, W, H, DEG, TAU, clamp, lerp, ease, mixPose, standPose, speedLines, burstStar, inkBurst, glint, SD, POSES, srand, rr } from './kit.js';
import { hash } from '../../engine/util.js';
import { RED, GOLD, INK, punchPose, bigPose, balloon, bump, floorRing } from './four.js';
import { BOY, CRANE_AT, theoAt, thousand } from './photo.js';
import { FIRST, TRENCH, BITE, TURF, SOIL, CONCRETE, xiMarks, trenchK, vapor, makeDome, makeRing, makeArc, makeSleeve, aimY, aimX } from './paragon.js';
import { dotted, cover } from './s10_thousand.js';

const KEY = [-0.7, 0.45, 0.55], KEYR = [0.7, 0.45, 0.55];
const CYAN = '#86EEFF', TAU_X = 75;      // chapter X's story time long after the last fall: everyone lies where the photograph has him
const ROOMPOST = { sat: 0.35, tint: [0.92, 0.96, 1.08] }, PAST = { sat: 0.3, tint: [1.08, 1.0, 0.84], vig: 0.5, contrast: 1.05 };

// ---- poses (the figure's own frame: +Z forward, +X its left) --------------------------------------------------------------------------
// flying fist first: the right arm straight over the head, the left along the side, the head up (it looks where he goes once tilted)
const flyPose = d => { const s = A.dimsOf(d); return { ...standPose(d, { lean: 0 }), handR: [-0.1, s.shY + s.arm * 0.92, 0.06], elbowR: [-1, 0, 0.3], curlR: 1, fingersR: [0, 1, 0], palmR: [1, 0, 0], handL: [s.sx + 0.1, s.shY - s.arm * 0.78, -0.1], elbowL: [1, 0, -0.3], curlL: 0.6, footL: [d.hipW * 0.5, d.ankleH, -0.04], footR: [-d.hipW * 0.5, d.ankleH + 0.1, -0.18], kneeR: [-0.1, 0, 1], head: [-58, 0, 0] }; };
// crouched for the jump
const crouchPose = (d, k) => { const s = A.dimsOf(d), u = clamp(k); return { ...standPose(d, {}), hip: [0, d.hipH - 0.34 * u, -0.06 * u], chest: [26 * u, 0, 0], head: [-26 * u, 0, 0], kneeL: [0.25, 0, 1], kneeR: [-0.25, 0, 1], footL: [d.hipW + 0.08 * u, d.ankleH, 0.08], footR: [-d.hipW - 0.08 * u, d.ankleH, -0.06], handR: [-0.24, lerp(s.shY - 0.6, 0.62, u), 0.22], handL: [0.24, lerp(s.shY - 0.6, 0.66, u), 0.2], elbowL: [1, 0, 0], elbowR: [-1, 0, 0], curlL: 1, curlR: 1 }; };
// down on one knee with the fist in the ground (the first blow)
const slamPose = d => ({ ...standPose(d, {}), hip: [0, 0.56, -0.12], chest: [40, 0, 0], head: [-40, 0, 0], footL: [d.hipW + 0.1, d.ankleH, 0.4], footR: [-d.hipW - 0.04, d.ankleH + 0.03, -0.55], footRotR: [55, -8, 0],
  kneeL: [0.25, 0.3, 1], kneeR: [-0.05, -0.6, 1], handR: [-0.18, 0.06, 0.55], elbowR: [-1, -0.3, 0], curlR: 1, fingersR: [0, -1, 0.25], palmR: [0, -1, 0], handL: [0.6, 0.74, -0.3], elbowL: [1, 0.2, 0], curlL: 0.3, spreadL: 0.8 });
// a big right hook: k 0 cocked behind his right shoulder .. 1 through, across to his left
const hookPose = (d, k) => {
  const s = A.dimsOf(d), u = clamp(k), a = lerp(-2.1, 0.95, u);
  return { ...standPose(d, { lean: 6 }), hip: [0, d.hipH - 0.06, 0.08], chest: [8, lerp(-35, 40, u), 0], head: [4, lerp(-10, 22, u), 0],
    handR: [Math.sin(a) * 0.74, s.shY + 0.02, Math.cos(a) * 0.74], elbowR: [-0.6, 0.25, -0.6], curlR: 1, handL: [s.sx - 0.02, s.shY - 0.12, 0.3], elbowL: [1, -0.5, 0], curlL: 1,
    footL: [d.hipW + 0.06, d.ankleH, 0.32], footR: [-d.hipW - 0.06, d.ankleH, -0.26] };
};
// the right fist low into the ribs in front of him
const ribPose = (d, k) => { const s = A.dimsOf(d), u = clamp(k); return { ...standPose(d, { lean: lerp(4, 14, u) }), hip: [0, d.hipH - 0.08 * u, 0.12 * u], chest: [10 * u, lerp(-20, 15, u), 0], head: [8, 0, 0],
  handR: [lerp(-0.32, -0.37, u), lerp(s.shY - 0.3, s.shY - 0.52, u), lerp(0.05, 0.86, u)], elbowR: [-1, -0.4, 0], curlR: 1, handL: [s.sx - 0.04, s.shY - 0.1, 0.28], elbowL: [1, -0.5, 0], curlL: 1,
  footL: [d.hipW + 0.05, d.ankleH, 0.38 * u], footR: [-d.hipW - 0.05, d.ankleH, -0.25] }; };
// the backhand: the right fist from his left shoulder out round to his right (a curve that reaches 0.63 m ahead at k 0.5)
const BH = { p0: [0.32, 0.18], pc: [0.1, 1.05], p2: [-0.75, 0.25] };
const bhAt = u => [(1 - u) ** 2 * BH.p0[0] + 2 * u * (1 - u) * BH.pc[0] + u * u * BH.p2[0], (1 - u) ** 2 * BH.p0[1] + 2 * u * (1 - u) * BH.pc[1] + u * u * BH.p2[1]];
const backhandPose = (d, k) => { const s = A.dimsOf(d), u = clamp(k), [bx, bz] = bhAt(u); return { ...standPose(d, { lean: 8 }), hip: [0, d.hipH - 0.05, 0.08], chest: [8, lerp(30, -30, u), 0], head: [6, lerp(20, -10, u), 0],
  handR: [bx, s.shY + 0.03, bz], elbowR: [lerp(0.5, -1, u), 0.3, lerp(1, 0, u)], curlR: 1, palmR: [0, 0, -1], fingersR: [lerp(1, -1, u), 0, 0.3],
  handL: [s.sx + 0.05, s.shY - 0.25, 0.15], elbowL: [1, -0.4, 0], curlL: 0.8, footL: [d.hipW + 0.07, d.ankleH, 0.3], footR: [-d.hipW - 0.05, d.ankleH, -0.2] }; };
// thrown back the way he came: arms and legs trail ahead of him, the head back
const limpPose = (d, ph) => { const s = A.dimsOf(d); return { ...standPose(d, {}), handR: [-0.3, s.shY + 0.22, 0.5], elbowR: [-1, 0.2, 0.3], curlR: 0.4, handL: [0.36, s.shY + 0.05, 0.52], elbowL: [1, 0.2, 0.3], curlL: 0.3,
  footL: [d.hipW + 0.1, d.ankleH + 0.18, 0.38], footR: [-d.hipW - 0.08, d.ankleH + 0.05, 0.22], kneeL: [0.2, 0, 1], kneeR: [-0.2, 0, 1], head: [-34, 12 * Math.sin(ph), 0] }; };
// Theo: leaning away; ducking; turning his left side away; on guard
const swayPose = (d, k, side = 0) => ({ ...standPose(d, { lean: -10 * k }), hip: [side * 0.05 * k, d.hipH - 0.05 * k, -0.07 * k], chest: [-14 * k, 0, -8 * side * k], head: [-10 * k, 0, 0], curlL: 0.5, curlR: 0.5 });
const duckPose = (d, k) => { const s = A.dimsOf(d), u = clamp(k); return { ...standPose(d, {}), hip: [0, d.hipH - 0.36 * u, -0.05 * u], chest: [34 * u, 0, 0], head: [10 * u, 0, 0], kneeL: [0.25, 0, 1], kneeR: [-0.25, 0, 1],
  footL: [d.hipW + 0.1 * u, d.ankleH, 0.12 * u], footR: [-d.hipW - 0.1 * u, d.ankleH, -0.12 * u], handL: [0.14, s.shY - 0.2 - 0.25 * u, 0.24], handR: [-0.14, s.shY - 0.2 - 0.25 * u, 0.24], elbowL: [1, -0.5, 0], elbowR: [-1, -0.5, 0], curlL: 0.8, curlR: 0.8 }; };
const twistPose = (d, k) => { const s = A.dimsOf(d), u = clamp(k); return { ...standPose(d, { lean: -2 }), chest: [-4, 34 * u, 0], head: [0, -28 * u, 0], hip: [0.04 * u, d.hipH - 0.03, -0.03 * u],
  handL: [lerp(s.sx + 0.06, s.sx + 0.16, u), lerp(s.shY - 0.55, s.shY - 0.42, u), lerp(0.02, -0.24, u)], elbowL: [1, 0, -0.6], curlL: 0.7, handR: [-0.16, s.shY - 0.3, 0.22], elbowR: [-1, -0.5, 0], curlR: 0.8 }; };

// ---- 2D ---------------------------------------------------------------------------------------------------------------------------------
// a glowing point with a tail (what is far away and coming): p, q screen points of the head and the tail
function streak(g, p, q, r = 30, a = 1) {
  if (!p || p[2] >= 1) return;
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a;
  if (q && q[2] < 1) { const gr = g.createLinearGradient(p[0], p[1], q[0], q[1]); gr.addColorStop(0, 'rgba(255,240,200,0.9)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.strokeStyle = gr; g.lineCap = 'round'; g.lineWidth = r * 0.5; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
  const gl = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 2.4); gl.addColorStop(0, 'rgba(255,250,225,1)'); gl.addColorStop(0.18, 'rgba(255,196,96,0.85)'); gl.addColorStop(0.5, 'rgba(255,128,40,0.35)'); gl.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = gl; g.fillRect(p[0] - r * 2.4, p[1] - r * 2.4, r * 4.8, r * 4.8);
  g.restore();
}
// the alarm on the bib: a red glow that throbs and jagged red lines out of it
function alarm(g, p, k, t) {
  if (k <= 0 || p[2] >= 1) return;
  const th = 0.6 + 0.4 * Math.abs(Math.sin(t * 22)), r = 150 * k;
  g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 1.6); gr.addColorStop(0, `rgba(255,60,40,${0.85 * th})`); gr.addColorStop(1, 'rgba(255,40,30,0)'); g.fillStyle = gr; g.fillRect(p[0] - r * 2, p[1] - r * 2, r * 4, r * 4); g.restore();
  inkBurst(g, p[0], p[1], r * 0.55, r * (1.25 + 0.15 * th), Math.floor(t * 12), { n: 16, color: RED, lw: 9, alpha: 0.9 * k });
}
// a vertical rule up the right of the frame and a marker on it (feet climbed)
function ruler(g, ft, k) {
  if (k <= 0) return;
  const x = W - 170, y0 = H - 120, y1 = 120, u = clamp(ft / 5280), y = lerp(y0, y1, u);
  g.save(); g.globalAlpha = clamp(k * 3); g.strokeStyle = '#FFFFFF'; g.lineWidth = 7; g.shadowColor = INK; g.shadowBlur = 10; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke();
  for (let i = 0; i <= 10; i++) { const yy = lerp(y0, y1, i / 10); g.lineWidth = i % 5 ? 4 : 7; g.beginPath(); g.moveTo(x - (i % 5 ? 18 : 34), yy); g.lineTo(x, yy); g.stroke(); }
  g.fillStyle = GOLD; g.beginPath(); g.moveTo(x + 8, y); g.lineTo(x + 46, y - 22); g.lineTo(x + 46, y + 22); g.closePath(); g.fill(); g.restore();
  HUD.label(g, `${Math.round(ft).toLocaleString('en-US')} FT`, x - 150, y, 56, { color: '#FFFFFF', ink: INK });
  if (ft >= 5280) HUD.label(g, '1 MILE', x - 170, y1 + 90, 96, { color: GOLD, ink: INK, pop: 1 });
}
// two bars: his power, yours; at `share` the arrow from his into yours and yours fills too
function bars(g, k, share) {
  if (k <= 0) return;
  const x = 120, w = 760, h = 64, rows = [['PARAGON', 230], ['YOU', 360]];
  g.save(); g.globalAlpha = clamp(k * 4);
  rows.forEach(([name, y], i) => {
    g.fillStyle = 'rgba(14,12,22,0.75)'; g.fillRect(x, y, w, h); g.strokeStyle = '#FFFFFF'; g.lineWidth = 5; g.strokeRect(x, y, w, h);
    const f = i === 0 ? ease.out(clamp(k * 1.6)) : ease.inOut(clamp(share)); if (f > 0) { g.fillStyle = GOLD; g.fillRect(x + 6, y + 6, (w - 12) * f, h - 12); g.fillStyle = 'rgba(255,255,255,0.35)'; for (let s = 0; s < (w - 12) * f; s += 34) g.fillRect(x + 6 + s, y + 6, 12, h - 12); }
    HUD.label(g, name, x + w + 40 + (i ? 40 : 90), y + h / 2, 58, { color: i ? '#FFFFFF' : GOLD, ink: INK, align: 'left' });
  });
  if (share > 0) { const a = clamp(share * 3); g.globalAlpha = a; g.strokeStyle = '#FFFFFF'; g.fillStyle = '#FFFFFF'; g.lineWidth = 9; const ax = x + w - 60; g.beginPath(); g.moveTo(ax, 230 + h + 6); g.lineTo(ax, 360 - 22); g.stroke(); g.beginPath(); g.moveTo(ax - 22, 360 - 30); g.lineTo(ax + 22, 360 - 30); g.lineTo(ax, 360 - 2); g.closePath(); g.fill(); }
  g.restore();
}
// a clock face, the hand going round
function clockIcon(g, x, y, r, t, k) {
  if (k <= 0) return; const s = ease.out(clamp(k * 3));
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.stroke();
  g.lineCap = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * 0.55); g.stroke(); g.strokeStyle = RED; g.lineWidth = 7; const a = t * 6 - Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); g.stroke(); g.restore();
}
// a red crosshair lying on the ground round p (world), drawn with px
function groundCross(g, px, p, r, k) {
  if (k <= 0) return; const rr_ = r * (1 + 0.6 * (1 - ease.out(clamp(k * 2))));
  floorRing(g, px, p, rr_, RED, 9); floorRing(g, px, p, rr_ * 0.45, RED, 6);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = px(V(p.x + dx * rr_ * 0.6, 0.02, p.z + dz * rr_ * 0.6)), b = px(V(p.x + dx * rr_ * 1.35, 0.02, p.z + dz * rr_ * 1.35)); g.save(); g.strokeStyle = RED; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.restore(); }
}

// ---- add ----------------------------------------------------------------------------------------------------------------------------------
export function add(K) {
  const TL = K.TL, L = id => TL.byId.get(id), at = (name, dt = 0) => TL.at(name, dt);
  const rel = (p, h, f, l, y) => [p.x + f * Math.sin(h) + l * Math.cos(h), y, p.z + f * Math.cos(h) - l * Math.sin(h)];      // h in radians
  const R = a => V(...a), mid = (a, b, k = 0.5) => a.clone().lerp(b, k);
  const toL = (a, p) => { const r = a.fig.root.position, cs = Math.cos(a.rot), sn = Math.sin(a.rot), dx = p.x - r.x, dz = p.z - r.z; return [dx * cs - dz * sn, p.y - r.y, dx * sn + dz * cs]; };
  // put an actor so that joint j is at world point P (the pose and the tilt stay)
  const pin = (a, j, P, h, tp = 0, tr = 0) => { const r = a.fig.root.position.clone(), q = a.w(j); a.at(r.x + P.x - q.x, r.z + P.z - q.z, h, r.y + P.y - q.y).tilt(tp, tr); return a; };

  // ---- where it happens ---------------------------------------------------------------------------------------------------------------
  const TH0 = Math.atan2(CRANE_AT.x - BOY.x, CRANE_AT.z - BOY.z) / DEG, CH0 = TH0 + 180;            // Theo and Crane face each other (X's last shot)
  const T1P = V(BOY.x, 0, BOY.z + 1.1);                                                               // Theo after the side-step, for blows two to four
  const C2P = V(BOY.x, 0, BOY.z - 0.15), C3P = V(BOY.x, 0, T1P.z - 0.95), C4P = V(BOY.x, 0, T1P.z + 0.78);      // Crane north of him (2, 3), behind him (4)
  const DIVE = V(0.8, 0.6, 0);                                                                         // the first dive comes down along -DIVE onto FIRST
  const UIN = V(1, -0.168, 0).normalize();                                                             // the last one: from the west, through the cut in the board
  const TQ = V(BOY.x + 0.34, 0, BOY.z + 0.26);                                                         // a step off the place, before he takes it

  // the field (o: trench, bite, smash, lights, cheer as the story has them; clear: keep the lying ones out of a close shot)
  const field = (c, o = {}) => {
    const st = K.in(c, 'stadium', { near: o.near ?? 0.3, key: o.key });
    st.scene.fog.density = o.fog ?? 0.0026; xhit();      // measures with Theo's figure: before anyone is posed
    const sp = K.afterHook(st, c.t, { spot: 0, bus: 0.5, board: o.boardSmoke ?? 1 }), th = theoAt(TAU_X), cl = o.clear;
    for (const m of st.scene.children) if (m.userData && m.userData.lamp) m.visible = !o.noMasts;      // the floodlight masts (they hang in the void seen from the sky)
    K.crowd((p, t, q, se) => { thousand(p, t, q, se, TAU_X, th); if (cl && q.on !== false) for (const [x, z, r] of cl) if (Math.hypot(q.x - x, q.z - z) < r) { q.on = false; break; } });
    xiMarks(K, st, { trench: o.trench ?? 0, bite: o.bite ?? 0 });
    if ((o.bite ?? 0) >= 1) FX.column(st.cloud, c.t, V(BITE.x, 3.5, 35.5), { rate: 4, rise: 4, spread: 3, size: 2.4, life: 6, seed: 41, lean: [0.1, -0.04], tone: FX.TONES.dark, tone2: FX.TONES.dust });
    if ((o.smash ?? 0) >= 1) FX.column(st.cloud, c.t, V(SD.board.x - 1, 5, -2.5), { rate: 5, rise: 4.5, spread: 3, size: 2.8, life: 7, seed: 43, lean: [0.08, 0.04], tone: FX.TONES.dark, tone2: FX.TONES.soot });
    return { st, sp: { ...sp, cheer: o.cheer ?? 0, smash: o.smash ?? 0, lights: o.lights ?? 1, dusk: o.dusk ?? 0 } };
  };
  const theoA = (P, h, P_, face = 'deadpan', hands = true, fo) => { const a = K.theo.at(P.x, P.z, h).tilt(0, 0).face(face, fo); a.pose(P_(a.d)); if (hands) K.hands(true); return a; };
  const craneA = (P, h, P_, face = 'stern', y = 0) => { const a = K.crane.at(P.x, P.z, h, y).tilt(0, 0).face(face); a.pose(P_(a.d)); return a; };
  // Crane flying with his right fist at F along dir (unit vector); a vertical flight keeps heading hv
  const flyer = (F, dir, face = 'strain', o = {}) => {
    const a = K.crane, vert = Math.hypot(dir.x, dir.z) < 1e-3, h = vert ? (o.hv ?? 0) : Math.atan2(dir.x, dir.z) / DEG, tp = 90 + Math.asin(clamp(-dir.y, -1, 1)) / DEG;
    a.at(F.x, F.z, h, F.y).tilt(tp, o.roll ?? 0).face(face); a.pose(o.pose ? o.pose(a.d) : flyPose(a.d));
    return pin(a, o.joint || 'wrR', F, h, tp, o.roll ?? 0);
  };
  // the vapor cone round a body faster than sound: puffs of steam on a bell (paragon.js vapor), its front edge just behind the fist.
  // A translucent sheet as well veiled his body seen from behind and read as a white cone: puffs only. t: the film's time
  const cone = (F, dir, k, len = 3.6, rad = 1.25, t = 0) => { if (k > 0.01) vapor(K.set.cloud, t, F, dir, k, { len: len * 0.85, rad }); };
  const ring = (name, P, normal, r, a) => { if (a <= 0.01) return null; const o = K.give(name, makeRing, K.set.scene, [P.x, P.y, P.z]); o.quaternion.setFromUnitVectors(V(0, 0, 1), normal.clone().normalize()); o.scale.setScalar(Math.max(r, 0.01)); o.userData.mat.opacity = clamp(a); return o; };
  const sleeve = (a, glow = 0) => { const wr = a.w('wrR'), el = a.w('elR'), dir = wr.clone().sub(el).normalize(), o = K.give('sleeve', makeSleeve, K.set.scene, [wr.x, wr.y, wr.z]); o.lookAt(wr.clone().add(dir)); o.userData.glow.opacity = 0.35 * glow; o.userData.badge.scale.setScalar(1); return o; };

  // ---- the fight drawn bigger: impact frames, Crane's aura, crackles of power, a comet tail, the shock bubble --------------------------
  // two drawn frames at a hit (negative ink, then positive) with lines bursting from P (a world point); true while it draws
  const impact = (g, t, t0, P, seed = 1) => { const f = Math.floor((t - t0) * 30 + 1e-3); if (f < 0 || f > 1) return false; const p = P ? K.px(P) : [W / 2, H / 2, 0]; K.impactFrame(g, p[2] < 1 ? p[0] : W / 2, p[2] < 1 ? p[1] : H / 2, seed + f, f === 0); return true; };
  // gold light round his whole body, flame tongues licking off it (redrawn on twos) and a crackle of lightning; up: the screen direction
  // the tongues stream to (default up the screen; a flyer's tail when he moves)
  const AJ = ['headC', 'neck', 'chest', 'hip', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'knL', 'knR', 'anL', 'anR'];
  const aura = (g, a, t, k = 1, { col = '255,190,70', hot = '255,246,220', up = null, n = 24 } = {}) => {
    if (k <= 0.01) return;
    const pts = AJ.map(j => K.px(a.w(j))); if (pts.some(p => p[2] >= 1)) return;
    const ch = K.px(a.w('chest')), s0 = K.ppm(a.w('chest')); if (s0 < 3) return;
    const s = clamp(s0, 45, 240), kk = k * (s0 > 240 ? 0.85 : 1);      // close up the drawn fire keeps the size it has at about 6 m, or it covers him
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const p of pts) { const r = 0.42 * s, gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); gr.addColorStop(0, `rgba(${col},${0.17 * kk})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r); }
    // tongues off the outline: from the head, shoulders, hands, knees and feet, pointing away from his chest and along `up`
    const rnd = srand(Math.floor(t * 15) * 13 + 5); let ux = 0, uy = -1; if (up) { const m = Math.hypot(up[0], up[1]) || 1; ux = up[0] / m; uy = up[1] / m; }
    const EXT = [0, 4, 5, 8, 9, 10, 11, 12, 13];
    for (let i = 0; i < n; i++) {
      const p = pts[EXT[Math.floor(rnd() * EXT.length)]], ox = p[0] - ch[0], oy = p[1] - ch[1], om = Math.hypot(ox, oy) || 1;
      let dx = 0.55 * ox / om + 0.85 * ux, dy = 0.55 * oy / om + 0.85 * uy; const sw = rr(rnd, -0.45, 0.45), dm = Math.hypot(dx, dy) || 1; dx /= dm; dy /= dm;
      const cx = dx * Math.cos(sw) - dy * Math.sin(sw), cy = dx * Math.sin(sw) + dy * Math.cos(sw); dx = cx; dy = cy;
      const L = s * rr(rnd, 0.25, 0.7), w = s * rr(rnd, 0.035, 0.08), bx = p[0] + dx * 0.08 * s, by = p[1] + dy * 0.08 * s;
      g.fillStyle = `rgba(${i % 4 ? col : hot},${(0.38 + 0.3 * rnd()) * kk})`; g.beginPath(); g.moveTo(bx - dy * w, by + dx * w);
      g.quadraticCurveTo(bx + dx * L * 0.5 + dy * w * 1.5, by + dy * L * 0.5 - dx * w * 1.5, bx + dx * L, by + dy * L); g.quadraticCurveTo(bx + dx * L * 0.45, by + dy * L * 0.45, bx + dy * w, by - dx * w); g.closePath(); g.fill();
    }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let j = 0; j < 2; j++) { if (rnd() < 0.45) continue; const p = pts[EXT[Math.floor(rnd() * EXT.length)]]; bolt(g, p, rnd() * TAU, s * rr(rnd, 0.4, 0.9), rnd, `rgba(${hot},${0.85 * kk})`, Math.max(1.5, s * 0.012)); }
    g.restore();
  };
  // a jagged arc of lightning from p along angle ang (screen), len px
  const bolt = (g, p, ang, len, rnd, style, lw) => { g.strokeStyle = style; g.lineWidth = lw; g.beginPath(); g.moveTo(p[0], p[1]); for (let q = 1; q <= 6; q++) { const u = q / 6, j = (rnd() - 0.5) * 0.36 * len * (1 - u * 0.3); g.lineTo(p[0] + Math.cos(ang) * len * u - Math.sin(ang) * j, p[1] + Math.sin(ang) * len * u + Math.cos(ang) * j); } g.stroke(); };
  // a crackle of power round a point (Theo's fist): short bolts out of it, redrawn on twos
  const crackle = (g, P, t, k = 1, { col = '255,170,70', n = 5, size = 0.35 } = {}) => {
    if (k <= 0.01) return; const p = K.px(P); if (p[2] >= 1) return; const s = K.ppm(P), rnd = srand(Math.floor(t * 15) * 7 + 11);
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
    const r = size * s * 0.9, gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); gr.addColorStop(0, `rgba(${col},${0.5 * k})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r);
    for (let i = 0; i < n; i++) bolt(g, p, rnd() * TAU, size * s * rr(rnd, 0.5, 1.1), rnd, `rgba(255,236,200,${0.9 * k})`, Math.max(1.2, s * 0.012));
    g.restore();
  };
  // a comet's tail: fire puffs along where he has just been (path(t) gives his position), cooling to smoke as they fall behind
  const tail = (cl, t, path, { n = 36, dt = 0.012, size = 0.3, grow = 0.035, heat = 1.4, from = -1e9 } = {}) => {
    for (let i = 1; i <= n; i++) { const ti = t - i * dt; if (ti < from) break; const P = path(ti), u = i / n; cl.add(P.x, P.y, P.z, size + grow * i, { seed: hash(i * 3.7 + Math.floor(t * 15)) * 0.9 + 0.05, heat: heat * (1 - u) ** 1.3, tone: FX.TONES.soot, rot: i * 1.7 + t * 3, ink: 0, alpha: 1 - u * 0.6 }); }
  };
  // the shock bubble out of a point: radius r (m), strength k 0..1
  const behind = (P, dir) => { const a = K.px(P), b = K.px(P.clone().addScaledVector(dir, -1)); return [b[0] - a[0], b[1] - a[1]]; };
  // slow time (lines 146-148): the world drained and cold, only the glows keep their colour; debris from the blows hangs in the air
  const BT = { sat: 0.42, contrast: 1.12, tint: [0.93, 0.98, 1.09], vig: 0.5 };
  const floaters = (cl, t, C, { n = 60, r = 9, seed = 3 } = {}) => {
    for (let i = 0; i < n; i++) { const a = hash(seed * 7.1 + i * 1.37) * TAU, d = Math.sqrt(hash(seed * 3.3 + i * 2.71)) * r, h = 0.2 + 3.6 * hash(seed * 5.9 + i * 0.77), s = 0.05 + 0.14 * hash(i * 9.1 + seed);
      cl.add(C.x + Math.cos(a) * d + 0.05 * Math.sin(t * 0.7 + i), C.y + h + 0.06 * t, C.z + Math.sin(a) * d, s, { seed: hash(i * 4.4) * 0.9 + 0.05, tone: i % 3 ? SOIL : TURF, rot: i + t * 0.3 }); }
  };
  // a lamp that dies: sparks thrown out and falling (2D), age in seconds, at screen point p
  const sparks = (g, p, age, seed, { n = 30, v = 520, life = 0.9 } = {}) => {
    if (age < 0 || age > life) return; const r = srand(seed); g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const a = r() * TAU, sp = v * (0.3 + 0.7 * r()), vx = Math.cos(a) * sp, vy = Math.sin(a) * sp - 120, lf = life * (0.5 + 0.5 * r()); if (age > lf) continue;
      const x = p[0] + vx * age, y = p[1] + vy * age + 700 * age * age, k = 1 - age / lf; g.strokeStyle = `rgba(255,${190 + Math.floor(60 * r())},120,${k})`; g.lineWidth = 2 + 2.5 * r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x - vx * 0.03, y - (vy + 1400 * age) * 0.03); g.stroke(); }
    g.restore();
  };
  const dome = (P, r, k) => { if (k <= 0.01 || r <= 0.01) return null; const o = K.give('dome', makeDome, K.set.scene, [P.x, P.y, P.z]); o.scale.setScalar(r); o.userData.mat.uniforms.uK.value = k; return o; };

  // the place he will punch from and where the fists meet: his fist out west from the place, the sleeve's tip
  let XH = null;
  const xhit = () => { if (XH) return XH; const a = K.theo.at(BOY.x, BOY.z, 270).tilt(0, 0); a.pose(punchPose(a.d, 1)); const wr = a.w('wrR'), el = a.w('elR'), dir = wr.clone().sub(el).normalize(); XH = { wr, dir, tip: wr.clone().addScaledVector(dir, 0.12) }; a.off(); return XH; };
  // story clocks, read off the timeline: the first dive's distance from FIRST; the last one's distance from the meeting point; the way back
  const tFirst = () => at('firstBlow', 0.85), tHit = () => at('onePunch', 0.12), tBoard = () => TL.wordTime('l150', 'through') + 0.12;
  const table = (t, rows) => { if (t <= rows[0][0]) return rows[0][1]; for (let i = 1; i < rows.length; i++) if (t <= rows[i][0]) { const [t0, v0] = rows[i - 1], [t1, v1] = rows[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); } return rows[rows.length - 1][1]; };
  const diveS = t => table(t, [[at('neverFought', 0), 150], [at('firstBlow', 0), 46], [tFirst(), 0]]);
  const inD = t => table(t, [[at('noPower', 0), 340], [at('placeTime', 0), 262], [at('tellsTime', 0), 165], [at('suitBuilt', 0), 112], [at('eightyTwo', 0), 7], [at('onePunch', 0), 1.6], [tHit(), 0]]);
  const inF = t => xhit().tip.clone().addScaledVector(UIN, -(inD(t) + 0.1));      // his fist on the way in (it stops a hand's width short)
  const BACK = 62.9;
  const backAt = t => { const u = clamp((t - tHit()) / (tBoard() - tHit())), s = BACK * Math.pow(u, 0.85), x = xhit().tip; return V(x.x - 0.2 - s, x.y + 0.1 + s * 0.108, x.z + 0.75 * s / BACK); };

  // ---- 139  He comes out of the sky. He never set foot in the Room. You have never fought him once. ---------------------------------------
  // X's last shot goes on: he crouches and is gone straight up; a glint high up where he turns over
  const upAndGone = c => {
    const { st, sp } = field(c, { clear: [[CRANE_AT.x, CRANE_AT.z, 2.2]] }), lt = c.lt;
    theoA(BOY, TH0, d => ({ ...K.pocket({ lean: -1 }), head: [lt > 0.5 ? -24 : -4, 0, 0] }), lt > 0.5 ? 'resolve' : 'deadpan', false);
    const up = Math.max(0, lt - 0.38), y = 52 * up * up + 9 * up;
    let cr;
    if (up <= 0) cr = craneA(CRANE_AT, CH0, d => crouchPose(d, ease.inOut(clamp(lt / 0.36))), 'strain');
    else cr = flyer(V(CRANE_AT.x, 2.35 + y, CRANE_AT.z), V(0, 1, 0), 'strain', { hv: CH0 });
    const ft = V(CRANE_AT.x, 0.1, CRANE_AT.z);
    const tl0 = at('upAndGone', 0.38);
    FX.burst(st.cloud, c.t, ft, { t0: tl0, n: 44, speed: 22, size: 1.2, life: 1.1, up: 0.15, flat: 0, tone: FX.TONES.dust, tone2: FX.TONES.pale, seed: 151 });
    if (c.t > tl0) st.turf.update(c.t - tl0, ft, { speed: 15, up: 1, g: 16 });
    ring('ring1', V(CRANE_AT.x, 0.15, CRANE_AT.z), V(0, 1, 0), 0.6 + 14 * Math.max(0, lt - 0.38), 0.8 * (1 - clamp((lt - 0.38) / 0.5)));
    const cp = R(rel(BOY, TH0 * DEG, -1.6, -0.55, 1.3)), hd = cr.w('chest'), tg = V(lerp(CRANE_AT.x, hd.x, 0.7), Math.min(hd.y, 1.3 + 30 * ease.inOut(clamp((lt - 0.4) / 0.8))), lerp(CRANE_AT.z, hd.z, 0.7));
    K.cam(c, [cp.x, cp.y, cp.z], [tg.x, tg.y, tg.z], 40, { shake: lt > 0.38 ? 0.07 * Math.exp(-(lt - 0.38) * 4) : 0.008 * clamp(lt / 0.38) });
    return K.out(c, {}, g => {
      aura(g, cr, c.t, up <= 0 ? 0.35 + 0.65 * clamp(lt / 0.36) : 1, { up: up > 0 ? [0, 1] : null });
      if (lt > 0.4) { const p = K.px(hd); if (p[2] < 1) speedLines(g, p[0], p[1], { n: 50, inner: 0.35, reach: 0.8, alpha: 0.55 * bump(lt, 0.4, 0.8), seed: 3 }); }
      if (lt > 1.05) { const p = K.px(V(hd.x, hd.y + 4, hd.z)); if (p[2] < 1) glint(g, p[0], clamp(p[1], 60, H), 120 * bump(lt, 1.05, 0.55) + 30, 1); }
      impact(g, c.t, tl0, ft, 31);
    }, { key: KEY, set: sp, flash: lt > 0.38 ? 0.4 * Math.exp(-(lt - 0.38) * 9) : 0 });
  };
  // the Room: he stands at its door and does not come in
  const neverRoom = c => {
    K.in(c, 'room', { near: 0.2 });
    const cr = craneA(V(0, 0, -6.86), 0, d => ({ ...standPose(d, { lean: -2 }), curlL: 0.8, curlR: 0.8 }), 'stern');
    const k = ease.inOut(clamp((c.lt - 0.3) / 1.2)), hd = cr.w('headC');
    K.cam(c, [0.55, 0.28, -4.1], [0, lerp(0.25, hd.y - 0.15, k), -6.86], 34);
    return K.out(c, ROOMPOST, g => HUD.label(g, 'THE ROOM', 210, 110, 64, { color: '#FFFFFF', ink: INK }), { set: { door: 1, dim: 0 }, key: KEY });
  };
  // over his shoulder: the point of light coming down out of the east; the count of rounds against him
  const neverFought = c => {
    const { sp } = field(c, {}), s = diveS(c.t), F = FIRST.clone().addScaledVector(DIVE, s);
    const th = theoA(BOY, 90, d => K.pocket({ lean: -1 }), 'resolve', false); th.pose({ ...K.pocket({ lean: -1 }), head: th.eyes(F) });
    const cr = flyer(F, DIVE.clone().negate(), 'strain');
    const cp = R(rel(BOY, Math.PI / 2, -2.2, -0.45, 1.2));
    K.cam(c, [cp.x, cp.y, cp.z], [cp.x + 10, cp.y + 3.74, cp.z - 0.2], 46, { push: 0.04, shake: 0.004 + 0.02 * c.u * c.u });
    return K.out(c, {}, g => {
      aura(g, cr, c.t, 1, { up: behind(cr.w('chest'), DIVE.clone().negate()) });
      const p = K.px(cr.w('chest')), D = s; if (p[2] < 1) speedLines(g, p[0], p[1], { n: 44, inner: 0.06, reach: 0.5, alpha: 0.4, seed: 4 }); streak(g, p, null, 2400 / D);
      const k = clamp((c.lt - 0.2) / 0.2);
      if (k > 0) { HUD.label(g, 'ROUNDS VS PARAGON', W * 0.73, H * 0.8, 62, { color: '#FFFFFF', ink: INK, pop: ease.out(k) }); HUD.label(g, '0', W * 0.73, H * 0.66, 190, { color: GOLD, ink: INK, pop: ease.out(k) }); }
    }, { key: KEY, set: sp });
  };
  TL.line('l139', upAndGone, 'he#2', neverRoom, 'you', neverFought);

  // ---- 140  His first blow takes the fifty-yard line with it. The second takes a stand. -----------------------------------------------
  // he comes down at Theo's chest; Theo steps a metre south and the fist goes into the line behind him
  const firstBlow = c => {
    const tau = c.t - tFirst(), { st, sp } = field(c, { trench: trenchK(tau), clear: [[FIRST.x, FIRST.z, 2.4], [BOY.x, BOY.z + 0.5, 1.8], [8.5, 6, 3.5]] });
    const step = ease.inOut(clamp((c.lt - 0.45) / 0.3)), P = mid(V(BOY.x, 0, BOY.z), T1P, step);
    theoA(P, 90, d => swayPose(d, step, 1), 'deadpan');
    let cr;
    if (tau < 0) { const F = FIRST.clone().addScaledVector(DIVE, diveS(c.t)); cr = flyer(F, DIVE.clone().negate(), 'strain'); }
    else { cr = craneA(V(FIRST.x + 0.62, 0, FIRST.z), 270, slamPose, 'strain'); pin(cr, 'wrR', V(FIRST.x, 0.12, FIRST.z), 270); }
    if (tau >= 0) {
      st.turf.update(tau, V(FIRST.x, 0.2, FIRST.z), { speed: 17, up: 1, g: 16 });
      FX.burst(st.cloud, tau, V(FIRST.x, 0.3, FIRST.z), { n: 44, speed: 21, size: 1.5, life: 1.5, up: 0.45, tone: FX.TONES.dust, tone2: SOIL, seed: 161, rise: 0.8 });
      ring('ring1', V(FIRST.x, 0.12, FIRST.z), V(0, 1, 0), 0.8 + 24 * tau, 0.9 * (1 - clamp(tau / 0.5)));
      st.clods.update(tau, V(FIRST.x, 0.4, FIRST.z), { speed: 19, up: 1, g: 13, dir: V(0.62, 0.32, 0.72), spread: 0.9 });
      dome(V(FIRST.x, 0, FIRST.z), 1 + 30 * tau, 0.55 * (1 - clamp(tau / 0.4)));
    }
    K.cam(c, [8.5, 3.8, 6.0], [1.5, lerp(4.2, 1.0, ease.inOut(clamp(c.lt / 0.85))), -3.2], 46, { shake: tau > 0 ? 0.11 * Math.exp(-tau * 3.5) : 0.01 * clamp((tau + 0.6) / 0.6) });
    return K.out(c, {}, g => {
      if (tau < 0 && tau > -0.6) { const p = K.px(cr.w('chest')); if (p[2] < 1) speedLines(g, p[0], p[1], { n: 60, inner: 0.3, reach: 0.9, alpha: 0.5, seed: 5 }); }
      if (tau < 0.3) aura(g, cr, c.t, tau < 0 ? 1 : 1 - tau / 0.3, { up: tau < 0 ? behind(cr.w('chest'), DIVE.clone().negate()) : null });
      impact(g, c.t, tFirst(), V(FIRST.x, 0.3, FIRST.z), 41);
    }, { key: KEY, set: sp, flash: tau > 0 ? 0.7 * Math.exp(-tau * 9) : 0 });
  };
  // the tear runs both ways along the line to the walls, the turf thrown up at its front
  const fiftyLine = c => {
    const tau = c.t - tFirst(), { st, sp } = field(c, { trench: trenchK(tau), clear: [[TRENCH.x + 4.6, FIRST.z - 25.5, 2.8]] });
    theoA(T1P, 300, d => swayPose(d, 0.3, 0), 'deadpan');
    craneA(V(FIRST.x + 0.62, 0, FIRST.z), 270, d => mixPose(slamPose(d), crouchPose(d, 0.6), ease.inOut(clamp((c.lt - 0.9) / 0.5))), 'strain');
    for (const [dir, len] of [[-1, TRENCH.n], [1, TRENCH.s]]) for (let m = 1.5, i = 0; m <= len; m += 1.6, i++) {
      const t0 = 0.1 + m / TRENCH.v; if (tau < t0 || tau > t0 + 1.4) continue;
      FX.burst(st.cloud, tau, V(TRENCH.x + (i % 2 ? 0.5 : -0.5), 0.15, FIRST.z + dir * m), { t0, n: 7, speed: 6, size: 0.75, life: 1.0, up: 1, tone: i % 3 ? SOIL : TURF, tone2: FX.TONES.dust, seed: 170 + i * 2 + (dir > 0 ? 1 : 0), rise: 1.2 });
    }
    st.turf.update(tau, V(FIRST.x, 0.2, FIRST.z), { speed: 17, up: 1, g: 16 });
    const CZ = FIRST.z - 25.5, front = 0.1 + 25.5 / TRENCH.v, near = Math.exp(-Math.abs(tau - front) * 3.2);      // the tear passes the lens at tau = front
    K.cam(c, [TRENCH.x + 4.6, 1.25, CZ], [TRENCH.x - 0.6, 0.9, FIRST.z + 4], 40, { shake: 0.012 + 0.09 * near });
    return K.out(c, {}, g => { const p = K.px(V(TRENCH.x, 0.3, FIRST.z - Math.max(0, (tau - 0.1) * TRENCH.v))); if (p[2] < 1) speedLines(g, p[0], p[1], { n: 46, inner: 0.25, reach: 0.7, alpha: 0.35 * near, seed: 6 }); }, { key: KEY, set: sp });
  };
  // the second: a right hook over his head as he ducks; the air it throws goes on south
  const tSwing = () => at('secondSwing', 0.5), ARCV = 55;
  const arcAt = t => { const u = t - tSwing(); return { u, P: V(BOY.x - 0.15, 1.55 + 0.6 * Math.max(0, u), T1P.z + 0.2 + ARCV * Math.max(0, u)), s: 1.4 + 3.4 * clamp(u / 0.65) }; };
  const secondSwing = c => {
    const { sp } = field(c, { trench: 1, clear: [[BOY.x, BOY.z, 2.4]] }), k = ease.in(clamp((c.lt - 0.12) / 0.42));
    theoA(T1P, 180, d => duckPose(d, ease.inOut(clamp((c.lt - 0.08) / 0.25)) * (1 - ease.inOut(clamp((c.lt - 0.75) / 0.3)))), 'deadpan');
    craneA(C2P, 0, d => hookPose(d, k), 'strain');
    const a = arcAt(c.t); if (a.u > 0) { const o = K.give('arc', makeArc, K.set.scene, [a.P.x, a.P.y, a.P.z]); aimX(o, V(0, 0, 1)); o.scale.setScalar(a.s); o.userData.mat.opacity = 0.85; }
    K.cam(c, [6.6, 0.95, -2.85], [2.4, 1.15, -2.95], 36);
    return K.out(c, {}, g => { if (c.lt > 0.4 && c.lt < 0.62) { const p = K.px(V(BOY.x, 1.6, T1P.z)); speedLines(g, p[0], p[1], { n: 40, inner: 0.3, reach: 0.7, alpha: 0.5, seed: 9 }); } }, { key: KEY, set: sp });
  };
  // it reaches the empty student stand and takes it
  const tBite = () => tSwing() + (BITE.wallZ - 1 - (T1P.z + 0.2)) / ARCV;
  const standGone = c => {
    const tb = c.t - tBite(), { st, sp } = field(c, { trench: 1, bite: clamp(tb / 0.35), cheer: 0.6 * bump(tb, 0, 1.2) });
    theoA(T1P, 180, d => duckPose(d, 0.3), 'deadpan'); craneA(C2P, 0, d => hookPose(d, 1), 'strain');
    const a = arcAt(c.t); if (tb < 0) { const o = K.give('arc', makeArc, K.set.scene, [a.P.x, a.P.y, a.P.z]); aimX(o, V(0, 0, 1)); o.scale.setScalar(a.s); }
    if (tb >= 0) {
      const B = V(BITE.x, 3.2, 34.2);
      FX.burst(st.cloud, tb, B, { n: 50, speed: 24, size: 2.4, life: 1.8, up: 0.8, tone: FX.TONES.dust, tone2: CONCRETE, seed: 181, rise: 1.0 });
      FX.burst(st.cloud, tb, V(BITE.x, 5.5, 38), { n: 30, speed: 14, size: 2.0, life: 1.6, up: 1, tone: FX.TONES.dark, tone2: FX.TONES.dust, seed: 183, rise: 1.4 });
      st.clods.update(tb, B, { speed: 16, up: 1, g: 14, dir: V(0, 0.3, -0.6), spread: 0.8 });
      dome(B, 2 + 40 * tb, 0.5 * (1 - clamp(tb / 0.45)));
    }
    K.cam(c, [15, 3.4, 13], [3.2, 5.0, 36], 46, { shake: tb > 0 ? 0.07 * Math.exp(-tb * 3) : 0 });
    return K.out(c, {}, g => impact(g, c.t, tBite(), V(BITE.x, 3.2, 34.2), 47), { key: KEY, set: sp, flash: tb > 0 ? 0.5 * Math.exp(-tb * 8) : 0 });
  };
  TL.line('l140', firstBlow, 'fifty', fiftyLine, 'the#2', secondSwing, 'a', standGone);

  // ---- 141  The third only brushes your ribs, and the suit screams. ---------------------------------------------------------------------
  // slow: the fist slides along his left side as he turns it away; sparks off the jacket
  const ribs = c => {
    const { sp } = field(c, { trench: 1, bite: 1, clear: [[BOY.x, BOY.z + 0.5, 2.4]] }), s = c.lt * 0.45, k = ease.inOut(clamp(s / 0.55)), tw = ease.inOut(clamp((s - 0.12) / 0.35));
    const th = theoA(T1P, 180, d => twistPose(d, tw), 'deadpan');
    const st3 = mid(C2P, C3P, ease.out(clamp(s / 0.3)));
    const cr = craneA(st3, 0, d => ribPose(d, k), 'strain');
    const hit = cr.w('wrR');
    const ch = th.w('chest');
    K.cam(c, [0.6, 1.3, -3.6], [2.3, 1.0, -2.45], 36, { push: 0.05 });
    return K.out(c, { blur: 3, range: 0.4 }, g => { if (k > 0.6) { const p = K.px(hit), a = bump(s, 0.38, 0.4); if (p[2] < 1 && a > 0) { inkBurst(g, p[0], p[1], 40, 130, Math.floor(c.t * 15), { n: 14, alpha: a, color: '#FFFFFF', lw: 6 }); glint(g, p[0], p[1], 70, a, 0.3); } } aura(g, cr, c.t, 0.8); impact(g, c.t, at('ribs', 0.4 / 0.45), hit, 53); }, { key: KEY, set: sp });
  };
  // the bib throbs red and the alarm goes off: a balloon of noise; his face does not change
  const suitScreams = c => {
    const { st, sp } = field(c, { trench: 1, bite: 1, clear: [[BOY.x, BOY.z + 0.5, 2.4]] });
    const th = theoA(T1P, 180, d => twistPose(d, 1 - 0.6 * ease.inOut(clamp(c.lt / 0.8))), 'deadpan');
    craneA(mid(C3P, C2P, ease.inOut(clamp(c.lt / 0.4))), 0, d => ribPose(d, 1 - 0.7 * ease.inOut(clamp(c.lt / 0.6))), 'strain');
    const ch = th.w('chest'), hf = V(Math.sin(th.rot), 0, Math.cos(th.rot)), bib = V(ch.x + hf.x * 0.13, ch.y - 0.12, ch.z + hf.z * 0.13);
    FX.burst(st.cloud, c.lt, V(bib.x - 0.15, bib.y + 0.05, bib.z), { t0: 0.05, n: 10, speed: 3, size: 0.12, life: 0.45, up: 0.7, heat: 1.5, cool: 6, seed: 195, ink: 0 });
    const cp = R(rel(bib, th.rot + 0.9, 1.1, 0, bib.y + 0.08));
    K.cam(c, [cp.x, cp.y, cp.z], [bib.x, bib.y + 0.05, bib.z], lerp(30, 27, c.u), { shake: 0.022 });
    return K.out(c, {}, g => { const p = K.px(bib); alarm(g, p, clamp(c.lt / 0.1), c.t); balloon(g, W * 0.76, H * 0.26, clamp((c.lt - 0.15) / 0.2), 1.25, 'SKREEEE!'); }, { key: KEY, set: sp });
  };
  TL.line('l141', ribs, 'and', suitScreams);

  // ---- 142  The fourth comes from behind. Your hand goes up and closes on his wrist. Without looking. ------------------------------------
  const KC = 0.5;      // where the backhand is stopped
  const backhander = (k, face = 'strain', y = 0) => craneA(C4P, 180, d => backhandPose(d, k), face, y);
  const fromBehind = c => {
    const { sp } = field(c, { trench: 1, bite: 1, clear: [[BOY.x, T1P.z, 2.6]] });
    theoA(T1P, 180, d => ({ ...standPose(d, { lean: -1 }), curlL: 0.5, curlR: 0.5 }), 'deadpan');
    const blur = clamp(c.lt / 0.16), k = 0.5 * KC * ease.in(clamp((c.lt - 0.9) / 1.1));
    let cr;
    if (blur < 1) { const a = Math.PI * blur, P = V(BOY.x + 0.9 * Math.sin(a), 0, T1P.z - 0.085 - 0.865 * Math.cos(a)); cr = craneA(P, -180 * blur, d => backhandPose(d, 0), 'strain'); }
    else cr = backhander(k);
    K.cam(c, [7.2, 1.35, -1.9], [2.4, 1.3, -1.95], 32);
    return K.out(c, {}, g => { if (blur < 1) { const p = K.px(cr.w('chest')); speedLines(g, p[0], p[1], { n: 50, inner: 0.25, reach: 0.6, alpha: 0.6, seed: 13 }); } }, { key: KEY, set: sp });
  };
  // the hand goes up over his right shoulder and shuts on the wrist; the fist stops a finger short of his head; the air goes on
  const catchWrist = c => {
    const { st, sp } = field(c, { trench: 1, bite: 1, clear: [[BOY.x, T1P.z, 2.6]] }), lt = c.lt;
    const k = KC * lerp(0.5, 1, ease.in(clamp(lt / 0.5))), stop = lt >= 0.5, tr = stop ? 0.004 * Math.sin(lt * 70) : 0;
    const cr = backhander(k + tr, stop ? (lt > 1.1 ? 'shock' : 'strain') : 'strain'), wr = cr.w('wrR');
    const reach = ease.inOut(clamp((lt - 0.2) / 0.3));
    const th = K.theo.at(T1P.x, T1P.z, 180).tilt(0, 0).face('deadpan'), d = th.d, s0 = A.dimsOf(d), loc = toL(th, wr);
    th.pose({ ...standPose(d, { lean: -1 }), handR: [lerp(-s0.sx - 0.05, loc[0], reach), lerp(s0.shY - 0.6, loc[1], reach), lerp(0.02, loc[2], reach)], elbowR: [-0.7, 1, -0.2], curlR: stop ? 0.85 : 0.2, curlL: 0.5 }); K.hands(true);
    if (stop) { const tt = lt - 0.5; ring('ring1', wr, V(1, 0, 0), 0.2 + 5 * tt, 0.85 * (1 - clamp(tt / 0.4))); ring('ring2', V(wr.x, 0.06, wr.z), V(0, 1, 0), 0.5 + 14 * tt, 0.8 * (1 - clamp(tt / 0.5))); FX.burst(st.cloud, tt, V(wr.x, 0.15, wr.z), { n: 40, speed: 15, size: 0.8, life: 1.0, up: 0.05, flat: 1, tone: FX.TONES.dust, tone2: FX.TONES.pale, seed: 201 }); dome(wr, 0.3 + 9 * tt, 0.5 * (1 - clamp(tt / 0.3))); }
    K.cam(c, [T1P.x + 2.0, 1.75, T1P.z + 0.35], [wr.x - 0.05, wr.y - 0.08, wr.z - 0.12], 34, { shake: stop ? 0.04 * Math.exp(-(lt - 0.5) * 5) : 0 });
    return K.out(c, {}, g => { if (stop && lt < 0.75) { const p = K.px(wr); burstStar(g, p[0], p[1], 90 * (1 - (lt - 0.5) * 2), 7, { points: 10, fill: 'rgba(255,255,255,0.9)', inner: 0.5 }); } aura(g, cr, c.t, stop ? 0.9 : 0.6); impact(g, c.t, at('catchWrist', 0.5), wr, 61); }, { key: KEY, set: sp, flash: stop ? 0.35 * Math.exp(-(lt - 0.5) * 10) : 0 });
  };
  // from the front: his eyes on nothing; Crane behind him over his shoulder
  const withoutLooking = c => {
    const { sp } = field(c, { trench: 1, bite: 1, clear: [[BOY.x, T1P.z, 2.6], [BOY.x, T1P.z - 1.6, 1.6]] });
    const cr = backhander(KC + 0.004 * Math.sin(c.lt * 60), 'shock'), wr = cr.w('wrR');
    const th = K.theo.at(T1P.x, T1P.z, 180).tilt(0, 0).face('deadpan', { blink: 0 }), d = th.d, loc = toL(th, wr);
    th.pose({ ...standPose(d, { lean: -1 }), handR: loc, elbowR: [-0.7, 1, -0.2], curlR: 0.85, curlL: 0.5 }); K.hands(true);
    const hd = th.w('headC');
    K.cam(c, [hd.x - 0.18, hd.y + 0.02, hd.z - 1.35], [hd.x + 0.06, hd.y - 0.02, hd.z], 30, { push: 0.05 });
    return K.out(c, { blur: 4, range: 0.25 }, null, { key: KEYR, set: sp });
  };
  TL.line('l142', fromBehind, 'your', catchWrist, 'without', withoutLooking);

  // ---- 143  You have seen that backhand before. 720,000 times, in a thousand smaller hands. ------------------------------------------------
  // the caught moment, stopped and drained of colour; the backhand's whole path dotted in
  const backhand = c => {
    const { sp } = field(c, { trench: 1, bite: 1, clear: [[BOY.x, T1P.z, 2.6]] });
    const cr = backhander(KC, 'shock'), wr = cr.w('wrR');
    const th = K.theo.at(T1P.x, T1P.z, 180).tilt(0, 0).face('deadpan'), d = th.d; th.pose({ ...standPose(d, { lean: -1 }), handR: toL(th, wr), elbowR: [-0.7, 1, -0.2], curlR: 0.85, curlL: 0.5 }); K.hands(true);
    { const tg = [2.45, 1.4, -1.95], a = 0.5566 + lerp(-0.5, 0.42, ease.inOut(c.u)), r = lerp(2.75, 2.45, c.u);      // frozen time: the camera goes round the pair
      K.cam(c, [tg[0] + r * Math.cos(a), lerp(3.0, 2.5, ease.inOut(c.u)), tg[2] + r * Math.sin(a)], tg, lerp(36, 31, c.u)); }
    floaters(K.set.cloud, c.t * 0.1, V(2.4, 0, -1.9), { n: 36, r: 4.5, seed: 13 });
    const sh = A.dimsOf(cr.d), pts = [];
    for (let i = 0; i <= 24; i++) { const [bx, bz] = bhAt(i / 24), p = cr.fig.root.position, cs = Math.cos(cr.rot), sn = Math.sin(cr.rot); pts.push(K.px(V(p.x + bx * cs + bz * sn, sh.shY + 0.03, p.z - bx * sn + bz * cs))); }
    return K.out(c, { sat: 0.25, tint: [0.94, 0.98, 1.08] }, g => {
      const k = clamp((c.lt - 0.15) / 0.9), n = Math.floor(24 * k);
      g.save(); g.strokeStyle = CYAN; g.lineWidth = 14; g.lineCap = 'round'; g.setLineDash([1, 26]); g.shadowColor = CYAN; g.shadowBlur = 16; g.beginPath();
      for (let i = 0; i <= n; i++) { const p = pts[i]; i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); g.restore();
      if (k >= 1) { const e = pts[24]; HUD.label(g, 'BACKHAND', clamp(e[0], 300, W - 300), clamp(e[1] - 90, 120, H - 120), 92, { color: CYAN, ink: INK, pop: ease.out(clamp((c.lt - 1.05) / 0.15)) }); }
    }, { key: KEY, set: sp });
  };
  // the same backhand from six of them in the Room, dealt out until there are a thousand
  const HANDS = ['s0', 's1', 's2', 's3', 's4', 's5'];
  K.preps.push(snap => {
    K.hands6 = HANDS.map((n, j) => {
      const c0 = { lt: 0, dur: 1, u: 0, t: L('l143').t0, f: 0 };
      K.in(c0, 'room', { near: 0.2 });
      const a = K[n].at(0, -0.72, 0).tilt(0, 0).face(['fierce', 'strain', 'fierce', 'focus', 'strain', 'fierce'][j]); a.pose(backhandPose(a.d, 0.4 + 0.04 * j));
      const hd = a.w('headC'), wr = a.w('wrR');
      K.cam(c0, [0.06, hd.y - 0.06, 0.3], [lerp(hd.x, wr.x, 0.45), lerp(hd.y, wr.y, 0.4), -0.72], 44);
      return snap(K.out(c0, { sat: 0.85 }, null, { set: { door: 0, dim: 0 }, key: KEY }), 480, 540, [(W - 960) / 2, 0, 960, 1080]);
    });
  });
  const sevenTwenty = c => K.flat(c, '#0E0C14', g => {
    const T0 = [0, 0.7, 1.35, 2.0], lv = c.lt < T0[1] ? 0 : c.lt < T0[2] ? 1 : c.lt < T0[3] ? 2 : 3, C = [3, 6, 12, 24], Rw = [2, 4, 8, 16], GAP = [6, 4, 2, 1], D = [0.06, 0.012, 0.003, 0.0006];
    const zl = 1 + 0.16 * ease.out(clamp((c.lt - T0[lv]) / 0.5)) * (lv < 3 ? 1 : 0.6) + 0.04 * c.lt / len('sevenTwenty');      // each grid punches in, then the next one replaces it
    g.save(); g.translate(W / 2, H / 2); g.scale(zl, zl); g.translate(-W / 2, -H / 2);
    for (let l = Math.max(0, lv - 1); l <= lv; l++) {
      const cols = C[l], rows = Rw[l], cw = W / cols, ch = H / rows, gap = GAP[l];
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
        const n = r * cols + q, j = (r * 5 + q * 3 + l) % 6, k = l < lv ? 1 : clamp((c.lt - T0[l] - n * D[l]) / 0.08 + 0.5);
        if (k <= 0) continue;
        g.save(); g.globalAlpha = k; cover(g, K.hands6[j], q * cw + gap, r * ch + gap, cw - 2 * gap, ch - 2 * gap, (r + q) % 2 === 1); g.restore();
      }
    }
    g.restore();
    const fl = Math.max(...T0.slice(1).map(a => 1 - clamp((c.lt - a) / 0.1) - (c.lt < a ? 1 : 0)));    // two frames of white on each new grid
    if (fl > 0) { g.save(); g.fillStyle = `rgba(255,255,255,${0.55 * fl})`; g.fillRect(0, 0, W, H); g.restore(); }
    const n = Math.round(720000 * ease.inOut(clamp((c.lt - 0.1) / 2.2))), tSm = TL.wordTime('l143', 'smaller') - at('sevenTwenty', 0);
    const jit = n < 720000 ? 7 : 22 * Math.exp(-Math.max(0, c.lt - 2.3) / 0.12) + 18 * Math.exp(-Math.max(0, c.lt - tSm) / 0.1) * (c.lt > tSm ? 1 : 0), jx = jit * (hash(c.f * 1.7) - 0.5), jy = jit * (hash(c.f * 3.1 + 2) - 0.5);
    g.save(); g.fillStyle = 'rgba(10,8,16,0.35)'; g.fillRect(0, H * 0.36, W, H * 0.28); g.restore();
    HUD.label(g, n.toLocaleString('en-US'), W / 2 + jx, H * 0.47 + jy, 230 * (1 + 0.12 * Math.exp(-Math.max(0, c.lt - 2.3) / 0.15) * (c.lt > 2.3 ? 1 : 0)), { color: '#FFFFFF', ink: RED, pop: ease.out(clamp(c.lt / 0.2)) });
    const ks = clamp((c.lt - tSm + 0.35) / 0.2);
    if (ks > 0) HUD.label(g, '1,000 SMALLER HANDS', W / 2 + jx * 0.5, H * 0.6 + jy * 0.5, 84, { color: GOLD, ink: INK, pop: ease.out(ks) });
  });
  TL.line('l143', backhand, 'seven', sevenTwenty);

  // ---- 144  He never needed the Room. He taught every one of them. He was in every punch you ever took. --------------------------------------
  // years before, on this field: Crane in front of a thousand in rows, every one of them throwing his backhand with him
  const CLASS = { cols: 34, rows: 29, x0: 4, dx: 1.45, dz: 1.45 };
  const taught = c => {
    const st = K.in(c, 'stadium', { near: 0.4 }); st.scene.fog.density = 0.0026;
    const sw = u => 0.5 - 0.5 * Math.cos(Math.min(u, 1) * Math.PI), beat = t => { const ph = (t % 1.3) / 1.3; return ph < 0.55 ? sw(ph / 0.55) : 1 - sw((ph - 0.55) / 0.45); };
    K.crowd((p, t, q) => {
      const i = p.i, col = i % CLASS.cols, row = Math.floor(i / CLASS.cols);
      if (row >= CLASS.rows) { q.on = false; return; }
      q.x = CLASS.x0 + row * CLASS.dx; q.z = (col - (CLASS.cols - 1) / 2) * CLASS.dz; q.y = 0; q.rot = -Math.PI / 2;
      // the same backhand as his: the right arm out level at the shoulder (out pi/2) sweeps from across the chest (up 2.55) out past
      // the right side (up -0.12), the body turns with it and the fist is lit, so the sweep reads from the back rows too
      const u = beat(c.lt + 0.6 + p.ph * 0.06), tw = lerp(0.3, -0.3, u);
      POSES.stand(p, t, q); q.lean = 0.06 + 0.06 * Math.sin(u * Math.PI); q.armL = [0.9, 0.35]; q.face = 1;
      q.armR = [lerp(2.55, -0.12, u), Math.PI / 2]; q.rot += tw; q.head = [-0.7 * tw, 0]; q.orbR = 0.6 + 0.4 * Math.sin(u * Math.PI);
    });
    const cr = craneA(V(-2.2, 0, 0), 90, d => backhandPose(d, beat(c.lt + 0.6)), 'order');
    { const k = ease.inOut(c.u); K.cam(c, [lerp(-8.8, -6.6, k), lerp(3.9, 2.1, k), lerp(5.2, -3.6, k)], [12, lerp(0.2, 0.9, k), lerp(2.0, -2.4, k)], lerp(46, 40, k)); }      // travelling across the rows
    return K.out(c, PAST, null, { key: KEY, set: { cheer: 0 } });
  };
  // in the Room: Hog's big one into him, and Crane behind Hog throwing the same punch
  const everyPunch = c => {
    K.in(c, 'room', { near: 0.2 });
    const cyc = (c.lt + 0.15) % 1.25, sw = { w: ease.inOut(clamp(cyc / 0.4)), k: ease.in(clamp((cyc - 0.4) / 0.16)), b: ease.inOut(clamp((cyc - 0.75) / 0.4)), f: 0 }, hitK = bump(cyc, 0.55, 0.3);
    const th = K.theo.at(0, 0, 180).tilt(0, 0).face('deadpan'); th.pose({ ...K.pocket({ lean: -1 - 7 * hitK }), head: [-6 * hitK, 0, 0] });
    for (const [a, x, z] of [[K.hog, 0, -1.02], [K.crane, -0.62, -2.05]]) { a.at(x, z, 0).tilt(0, 0).face(a === K.crane ? 'strain' : 'rage'); a.pose(bigPose(a.d, sw, 0.4, 1.15)); }
    K.cam(c, [lerp(3.5, 2.7, c.u), 1.3, lerp(-1.0, -0.8, c.u)], [0, 1.25, -1.05], 38, { shake: 0.05 * hitK });
    return K.out(c, ROOMPOST, g => { HUD.label(g, 'THE ROOM', 210, 110, 64, { color: '#FFFFFF', ink: INK }); if (hitK > 0.5) { const p = K.px(th.w('chest')); if (p[2] < 1) inkBurst(g, p[0], p[1], 50, 170, Math.floor(c.t * 15), { n: 14, alpha: (hitK - 0.5) * 2, color: '#FFFFFF', lw: 6 }); } }, { set: { door: 0, dim: 0 }, key: KEY });
  };
  TL.line('l144', taught, 'he#3', everyPunch);

  // ---- 145  So he goes up. One mile. And comes back down faster than sound. ---------------------------------------------------------------
  const goesUp = c => {
    const { st, sp } = field(c, { trench: 1, bite: 1, clear: [[BOY.x, T1P.z, 2.6]] }), lt = c.lt, up = Math.max(0, lt - 0.3), y = 60 * up * up + 12 * up;
    const free = ease.out(clamp(lt / 0.25));
    let cr; if (up <= 0) cr = backhander(KC - 0.25 * free, 'strain'); else cr = flyer(V(C4P.x, 2.4 + y, C4P.z + 0.05), V(0, 1, 0), 'strain', { hv: 180 });
    const th = K.theo.at(T1P.x, T1P.z, 180).tilt(0, 0).face(lt > 0.5 ? 'resolve' : 'deadpan'), s0 = A.dimsOf(th.d); th.pose({ ...standPose(th.d, { lean: -1 }), handR: [-0.2, lerp(s0.shY + 0.3, s0.shY - 0.6, ease.inOut(clamp((lt - 0.3) / 0.6))), lerp(-0.18, 0.02, ease.inOut(clamp((lt - 0.3) / 0.6)))], curlR: 0.3, curlL: 0.5, head: [-30 * ease.inOut(clamp((lt - 0.35) / 0.4)), 0, 0] }); K.hands(true);
    FX.burst(st.cloud, lt, V(C4P.x, 0.1, C4P.z), { t0: 0.3, n: 46, speed: 20, size: 1.2, life: 1.2, up: 0.1, tone: FX.TONES.dust, tone2: SOIL, seed: 211 });
    if (lt > 0.3) { st.turf.update(lt - 0.3, V(C4P.x, 0.2, C4P.z), { speed: 16, up: 1, g: 16 }); dome(V(C4P.x, 0.5, C4P.z), 0.5 + 26 * (lt - 0.3), 0.5 * (1 - clamp((lt - 0.3) / 0.35))); }
    ring('ring1', V(C4P.x, 0.15, C4P.z), V(0, 1, 0), 0.5 + 16 * up, 0.8 * (1 - clamp(up / 0.5)));
    const hd = cr.w('chest'), ty = Math.min(hd.y, 9);
    K.cam(c, [0.9, 0.5, -1.0], [lerp(2.4, hd.x, 0.8), lerp(1.6, ty, 0.95), hd.z], 46, { shake: lt > 0.3 ? 0.08 * Math.exp(-(lt - 0.3) * 3.5) : 0 });
    const ft = Math.min(5280, Math.max(0, (lt - 0.3) / 0.75) ** 1.7 * 5280);
    return K.out(c, {}, g => { aura(g, cr, c.t, 1, { up: up > 0 ? [0, 1] : null }); impact(g, c.t, at('goesUp', 0.3), V(C4P.x, 0.5, C4P.z), 71); if (up > 0) { const p = K.px(hd); if (p[2] < 1) speedLines(g, p[0], clamp(p[1], 0, H), { n: 60, inner: 0.3, reach: 0.9, alpha: 0.5 * bump(lt, 0.3, 0.9), seed: 17 }); } ruler(g, ft, clamp((lt - 0.25) / 0.2)); }, { key: KEY, set: sp });
  };
  // down out of the mile: the chase from above, the stadium below; the cone grows round him and the boom goes off
  const DOWN = V(-0.26, -0.965, 0).normalize(), DA = V(-34, 215, -3.4);
  const machDown = c => {
    const { sp } = field(c, { trench: 1, bite: 1, fog: 0.0011, near: 2, noMasts: true }), u = c.u, P = DA.clone().addScaledVector(DOWN, 190 * Math.pow(u, 1.25));
    flyer(P, DOWN, 'strain');
    const kc = clamp((c.t - TL.wordTime('l145', 'faster') + 0.1) / 0.3), tb = c.t - TL.wordTime('l145', 'sound');
    cone(P, DOWN, kc, 4.2, 1.5, c.t);
    if (tb > 0) { ring('ring1', P.clone().addScaledVector(DOWN, -1.5), DOWN, 1.5 + 60 * tb, 0.9 * (1 - clamp(tb / 0.6))); dome(P.clone().addScaledVector(DOWN, -1), 1.5 + 70 * tb, 0.6 * (1 - clamp(tb / 0.5))); }
    const side = V(0, 0, 1), cp = P.clone().addScaledVector(DOWN, -5).addScaledVector(side, 4.5), tg = P.clone().addScaledVector(DOWN, 0.5);
    K.cam(c, [cp.x, cp.y, cp.z], [tg.x, tg.y, tg.z], 50, { shake: tb > 0 ? 0.08 * Math.exp(-tb * 3) : 0.006 + 0.01 * kc });
    return K.out(c, {}, g => {
      const p = K.px(P); if (p[2] < 1) speedLines(g, p[0], p[1], { n: 70, inner: 0.22, reach: 0.95, alpha: 0.55, seed: 19 });
      if (kc > 0) HUD.label(g, 'MACH 1', W * 0.24, H * 0.84, 150, { color: '#FFFFFF', ink: INK, pop: ease.out(kc) });
      aura(g, K.crane, c.t, 1, { up: behind(P, DOWN) }); impact(g, c.t, TL.wordTime('l145', 'sound'), P, 73);
    }, { key: KEY, set: sp, flash: tb > 0 ? 0.6 * Math.exp(-tb * 7) : 0 });
  };
  TL.line('l145', goesUp, 'and', machDown);

  // ---- 146  You have no power. He is bringing enough for both of you. ----------------------------------------------------------------------
  // high behind him: one boy on the field among the fallen, a point of light far out over the west stand
  const noPower = c => {
    const { sp } = field(c, { trench: 1, bite: 1, clear: [[9, -5.2, 3], [BOY.x, BOY.z, 1.5]] });
    theoA(BOY, 270, d => K.pocket({ lean: -1 }), 'deadpan', false);
    const F = inF(c.t);
    flyer(F, UIN, 'strain');
    K.cam(c, [lerp(9, 7.2, ease.out(c.u)), lerp(2.6, 2.1, c.u), lerp(-5.2, -4.4, c.u)], [-30, 6, -3.4], lerp(44, 38, c.u), { shake: 0.01 });
    return K.out(c, {}, g => { streak(g, K.px(F), null, 5200 / inD(c.t), 0.95); const k = clamp((c.lt - 0.15) / 0.15); if (k > 0) HUD.label(g, 'POWER: 0', W * 0.5, H * 0.16, 120, { color: '#FFFFFF', ink: INK, pop: ease.out(k) }); }, { key: KEY, set: sp });
  };
  const enough = c => {
    const { sp } = field(c, { trench: 1, bite: 1 });
    theoA(BOY, 270, d => K.pocket({ lean: -1 }), 'deadpan', false);
    const F = inF(c.t), cr = flyer(F, UIN, 'strain'); cone(F, UIN, 1, 3.8, 1.35, c.t);
    const cp = R(rel(BOY, 1.5 * Math.PI, -1.25, -0.42, 1.55));
    K.cam(c, [cp.x, cp.y, cp.z], [F.x * 0.25 + BOY.x * 0.75 - 6, 2.2, -3.4], 30);
    const share = clamp((c.t - TL.wordTime('l146', 'both') + 0.1) / 0.5);
    return K.out(c, {}, g => { streak(g, K.px(cr.w('chest')), null, 5200 / inD(c.t), 0.9); aura(g, K.crane, c.t, 1, { up: behind(F, UIN) }); bars(g, clamp(c.lt / 0.2), share); }, { key: KEY, set: sp });
  };
  TL.line('l146', noPower, 'he', enough);

  // ---- 147  A punch is only a place and a time. 82 years to learn the place. He is telling you the time. -----------------------------------
  const placeTime = c => {
    const { st, sp } = field(c, { trench: 1, bite: 1 }); floaters(st.cloud, c.t, V(BOY.x, 0, BOY.z), { n: 50, r: 10, seed: 3 });
    theoA(TQ, 270, d => K.pocket({ lean: -1 }), 'deadpan', false);
    { const a = 0.55 * ease.inOut(c.u); K.cam(c, [BOY.x - 0.6 + 0.06 * Math.sin(a), 6.4 - 1.6 * ease.inOut(c.u), BOY.z + 0.06 * Math.cos(a)], [BOY.x - 0.6, 0, BOY.z], 40); }      // straight down, turning as it drops
    const kp = clamp((c.t - TL.wordTime('l147', 'place') + 0.1) / 0.3), kt = clamp((c.t - TL.wordTime('l147', 'time') + 0.1) / 0.3);
    return K.out(c, BT, g => {
      dotted(g, [0, K.px(V(BOY.x - 30, 0, BOY.z))[1]], K.px(V(BOY.x - 0.9, 0.05, BOY.z)), clamp(c.lt / 0.8), { bend: 0.05, n: null });
      groundCross(g, K.px, V(BOY.x, 0.02, BOY.z), 0.55, kp); if (kp > 0) HUD.label(g, 'PLACE', W * 0.5, H * 0.17, 110, { color: RED, ink: INK, pop: ease.out(kp) });
      clockIcon(g, W * 0.8, H * 0.3, 90, c.t, kt); if (kt > 0) HUD.label(g, 'TIME', W * 0.8, H * 0.47, 100, { color: '#FFFFFF', ink: INK, pop: ease.out(kt) });
    }, { key: KEY, set: sp });
  };
  // at his feet: the right foot slides onto the mark; then up to his face
  const learnPlace = c => {
    const { st, sp } = field(c, { trench: 1, bite: 1, clear: [[BOY.x, BOY.z, 1.6]] }), k = ease.inOut(clamp((c.lt - 0.35) / 0.7)), P = mid(TQ, BOY, k); floaters(st.cloud, c.t, V(BOY.x, 0, BOY.z), { n: 40, r: 5, seed: 5 });
    const th = theoA(P, 270, d => ({ ...K.pocket({ lean: -1 }), footR: [-d.hipW - 0.04, d.ankleH + 0.03 * bump(c.lt, 0.35, 0.7), 0.06 * bump(c.lt, 0.35, 0.7)] }), c.lt > 1.6 ? 'resolve' : 'deadpan', false);
    const tl = ease.inOut(clamp((c.lt - 1.5) / 1.1)), hd = th.w('headC');
    K.cam(c, [BOY.x - 0.95, lerp(0.22, 1.45, tl), BOY.z + 0.55], [BOY.x, lerp(0.05, hd.y - 0.05, tl), BOY.z], lerp(34, 30, tl));
    return K.out(c, BT, g => {
      groundCross(g, K.px, V(BOY.x, 0.02, BOY.z), 0.55, 1 - tl);
      const k8 = clamp((c.lt - 0.7) / 0.15); if (k8 > 0) HUD.label(g, '82 YEARS', W * 0.5, H * 0.2, 150, { color: GOLD, ink: INK, pop: ease.out(k8) });
    }, { key: KEY, set: sp });
  };
  // over his shoulder down the field: the light coming low out of the west, the seconds left counting down
  const tellsTime = c => {
    const { st, sp } = field(c, { trench: 1, bite: 1 }); floaters(st.cloud, c.t, V(BOY.x - 6, 0, BOY.z), { n: 50, r: 9, seed: 7 });
    theoA(BOY, 270, d => K.pocket({ lean: -1 }), 'resolve', false);
    const F = inF(c.t), cr = flyer(F, UIN, 'strain'); cone(F, UIN, 1, 3.8, 1.35, c.t);
    const cp = R(rel(BOY, 1.5 * Math.PI, -1.2, -0.4, 1.55));
    K.cam(c, [cp.x, cp.y, cp.z], [BOY.x - 30, 3.2, -3.3], 32);
    const left = Math.max(0, (inD(c.t) / 343));
    return K.out(c, BT, g => { { const p = K.px(cr.w('chest')); if (p[2] < 1) speedLines(g, p[0], p[1], { n: 40, inner: 0.05, reach: 0.4, alpha: 0.35, seed: 21 }); streak(g, p, null, 5200 / inD(c.t), 0.9); aura(g, K.crane, c.t, 1, { up: behind(F, UIN) }); } HUD.label(g, `${left.toFixed(2)} s`, W * 0.5, H * 0.15, 170, { color: '#FFFFFF', ink: RED, pop: ease.out(clamp(c.lt / 0.15)) }); }, { key: KEY, set: sp });
  };
  TL.line('l147', placeTime, 'you', learnPlace, 'he', tellsTime);

  // ---- 148  The suit was built to take anything a hero can give. Today it is on your fist. ----------------------------------------------------
  // round his chest: the stripe lights up
  const stripeGlow = (g, th, k, t) => {
    if (k <= 0) return; const pts = ['shL', 'chest', 'shR'].map(j => K.px(th.w(j))); if (pts.some(p => p[2] >= 1)) return;
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [w, a] of [[60, 0.25], [30, 0.45], [12, 0.9]]) { g.strokeStyle = `rgba(255,150,46,${a * k * (0.75 + 0.25 * Math.sin(t * 9))})`; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); }
    g.restore();
  };
  const suitBuilt = c => {
    const { st, sp } = field(c, { trench: 1, bite: 1, clear: [[BOY.x, BOY.z, 1.8]] }); floaters(st.cloud, c.t, V(BOY.x, 0, BOY.z), { n: 40, r: 6, seed: 9 });
    const th = theoA(BOY, 270, d => K.pocket({ lean: -1 }), 'resolve', false), ch = th.w('chest');
    const cp = R(rel(ch, 1.5 * Math.PI, lerp(1.6, 1.2, c.u), lerp(-1.05, 0.85, ease.inOut(c.u)), ch.y + 0.08));
    K.cam(c, [cp.x, cp.y, cp.z], [ch.x, ch.y - 0.02, ch.z], 32);
    return K.out(c, BT, g => { stripeGlow(g, th, clamp((c.lt - 0.2) / 0.5), c.t); const k = clamp((c.lt - 1.1) / 0.2); if (k > 0) HUD.label(g, 'TAKES ANYTHING', W * 0.5, H * 0.86, 96, { color: '#FFFFFF', ink: INK, pop: ease.out(k) }); }, { key: KEY, set: sp });
  };
  // he raises his right fist; the glow runs from the stripe down the arm and the target's roundel pops onto his knuckles
  const guard = (d, k) => { const s = A.dimsOf(d), P = punchPose(d, 0); return { ...P, handR: [-0.13, s.shY - 0.05, 0.2], elbowR: [-1, -0.6, 0], curlR: 1, handL: [lerp(-0.05, 0.15, k), lerp(s.shY - 0.2, s.shY - 0.12, k), lerp(0.28, 0.3, k)], elbowL: [1, -0.5, 0], curlL: 1 }; };
  const onFist = c => {
    const { st, sp } = field(c, { trench: 1, bite: 1, clear: [[BOY.x, BOY.z, 1.8]] }), lt = c.lt; floaters(st.cloud, c.t, V(BOY.x, 0, BOY.z), { n: 40, r: 6, seed: 11 });
    const th = K.theo.at(BOY.x, BOY.z, 270).tilt(0, 0).face('resolve'), d = th.d, s0 = A.dimsOf(d);
    const up = ease.inOut(clamp(lt / 0.45)), P = guard(d, 1);
    th.pose({ ...P, handR: [lerp(-0.2, -0.13, up), lerp(s0.shY - 0.55, s0.shY - 0.05, up), lerp(0.06, 0.2, up)], handL: [s0.sx + 0.04, s0.shY - 0.55, 0.06], elbowL: [1, 0, -0.2], curlL: 0.6 }); K.hands(true); K.fist('R');
    const pop = clamp((lt - 0.95) / 0.12), sl = pop > 0 ? sleeve(th, clamp((lt - 0.95) / 0.3)) : null; if (sl) sl.userData.badge.scale.setScalar(ease.out(pop) * (1 + 0.25 * Math.sin(Math.PI * pop)));
    const wr = th.w('wrR'), hd = th.w('headC');
    const cp = R(rel(wr, 1.5 * Math.PI, 0.75, -0.42, wr.y + 0.12));
    K.cam(c, [cp.x, cp.y, cp.z], [lerp(wr.x, hd.x, 0.25), lerp(wr.y, hd.y, 0.3), lerp(wr.z, hd.z, 0.25)], 32);
    if (sl) sl.userData.badge.lookAt(K.pos);      // the roundel turned to us on his knuckles
    return K.out(c, { ...BT, sat: 0.6, blur: 4, range: 0.35 }, g => {
      const run = clamp((lt - 0.5) / 0.45); if (pop > 0 && pop < 1) { const p = K.px(th.w('wrR')); glint(g, p[0], p[1], 160, 1 - pop, 0.4); } if (run > 0 && run < 1) { const a = K.px(th.w('shR')), b = K.px(wr), x = lerp(a[0], b[0], run), y = lerp(a[1], b[1], run); g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 0, x, y, 120); gr.addColorStop(0, 'rgba(255,170,60,0.9)'); gr.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = gr; g.fillRect(x - 120, y - 120, 240, 240); g.restore(); }
      crackle(g, wr, c.t, clamp((lt - 1.0) / 0.3), { size: 0.3, n: 6 });
    }, { key: KEY, set: sp });
  };
  TL.line('l148', suitBuilt, 'today', onFist);

  // ---- 149  Eighty-two years. One punch. ---------------------------------------------------------------------------------------------------
  // almost stopped: Crane a few metres off, flat out, fist first, the cone round him; Theo's fist back
  const fistsSide = (c, k, o = {}) => {
    const { st, sp } = field(c, { trench: 1, bite: 1, clear: [[BOY.x - 2, BOY.z, 4.5]] });
    const th = K.theo.at(BOY.x, BOY.z, 270).tilt(0, 0).face('resolve'), d = th.d;
    th.pose(k <= 0 ? guard(d, 1) : mixPose(guard(d, 1), punchPose(d, 1), ease.out(clamp(k)))); K.hands(true); K.fist('R'); sleeve(th, 1);
    return { st, sp, th };
  };
  const eightyTwo = c => {
    const { st, sp } = fistsSide(c, 0), F = inF(c.t), cr = flyer(F, UIN, 'strain');
    cone(F, UIN, 1, 3.8, 1.35, c.t);
    FX.burst(st.cloud, c.lt, F.clone().addScaledVector(UIN, -1.2), { n: 18, speed: 2, size: 0.35, life: 2, up: 0.3, tone: FX.TONES.pale, seed: 221, rise: 0 });
    const m = mid(V(BOY.x, 1.3, BOY.z), F), dist = 1.9 + 0.55 * V(BOY.x, 1.3, BOY.z).distanceTo(F);
    K.cam(c, [m.x + 0.3, 1.25, m.z - dist], [m.x, 1.35, m.z], 40, { shake: 0.006 + 0.02 * c.u });
    return K.out(c, { sat: 0.85, bloom: [0.6, 0.45, 1.1] }, g => { aura(g, cr, c.t, 1, { up: behind(F, UIN) }); crackle(g, xhit().wr, c.t, 1, { size: 0.32, n: 6 }); const k = clamp((c.lt - 0.2) / 0.15); if (k > 0) HUD.label(g, '82 YEARS', W * 0.5, H * 0.14, 110, { color: GOLD, ink: INK, pop: ease.out(k) }); }, { key: KEY, set: sp });
  };
  // fist meets fist; the frame goes white, the ground ring goes out over the field, he is thrown back the way he came
  const onePunch = c => {
    const ti = c.t - tHit(), { st, sp } = fistsSide(c, clamp((c.lt + 0.04) / 0.16)), X = xhit().tip;
    let cr;
    if (ti < 0) { const F = inF(c.t); cr = flyer(F, UIN, 'strain'); cone(F, UIN, 1, 3.8, 1.35, c.t); }
    else { const B = backAt(c.t); K.crane.at(B.x, B.z, 90, B.y).tilt(-80, 0).face('shock').pose(limpPose(K.crane.d, ti * 8)); pin(K.crane, 'hip', B, 90, -80, 0); }
    if (ti >= 0) {
      ring('ring1', V(X.x, 0.08, X.z), V(0, 1, 0), 0.5 + 55 * ti, 0.9 * (1 - clamp(ti / 0.8)));
      ring('ring2', X, V(1, 0, 0), 0.3 + 9 * ti, 0.9 * (1 - clamp(ti / 0.4)));
      FX.burst(st.cloud, ti, V(X.x, 0.2, X.z), { n: 70, speed: 30, size: 1.1, life: 1.1, up: 0.03, flat: 1, tone: FX.TONES.dust, tone2: FX.TONES.pale, seed: 231 });
      st.clods.update(ti, V(X.x, 0.3, X.z), { speed: 22, up: 0.7, g: 12, dir: V(0.3, 0.4, -0.85), spread: 1.3 });
      dome(X, 0.5 + 130 * ti, 0.8 * (1 - clamp(ti / 0.75)));
      FX.burst(st.cloud, ti, X, { n: 24, speed: 8, size: 0.4, life: 0.6, up: 1, heat: 1.6, cool: 5, seed: 233, ink: 0 });
    }
    const m = V(X.x - 0.6, 0, X.z), back = ease.out(clamp(ti / 0.7));
    K.cam(c, [m.x + 0.4 + 2 * back, 1.15 + 1.6 * back, m.z - 4.3 - 5 * back], [m.x - 1.5 * back, 1.35 + 0.4 * back, m.z], 40, { shake: ti > 0 ? 0.14 * Math.exp(-ti * 2.6) : 0.01 });
    return K.out(c, {}, g => {
      if (ti < 0) { aura(g, K.crane, c.t, 1, { up: behind(inF(c.t), UIN) }); crackle(g, xhit().wr, c.t, 1, { size: 0.34, n: 7 }); }
      if (impact(g, c.t, tHit(), X, 81)) return;
      if (ti >= 2 / 30 && ti < 0.13) { g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H); const p = K.px(X); burstStar(g, p[0], p[1], 520, 11, { points: 16, fill: INK, inner: 0.35 }); }
      else if (ti >= 0.13 && ti < 0.36) { const p = K.px(X); inkBurst(g, p[0], p[1], 120 + 900 * ti, 300 + 1400 * ti, 23, { n: 26, alpha: 1 - ti / 0.36, lw: 10 }); }
    }, { key: KEY, set: sp, flash: ti >= 0.13 ? 0.55 * Math.exp(-(ti - 0.13) * 5) : 0 });
  };
  TL.line('l149', eightyTwo, 'one', onePunch);

  // ---- 150  He crosses the whole field and goes through what is left of the scoreboard. The lights go out. -----------------------------------
  const thrown = t => { const B = backAt(t), ph = (t - tHit()) * 6; const a = K.crane.at(B.x, B.z, 90, B.y).tilt(-80 - 25 * Math.sin(ph * 0.4), 12 * Math.sin(ph)).face('shock'); a.pose(limpPose(a.d, ph)); pin(a, 'hip', B, 90, -80 - 25 * Math.sin(ph * 0.4), 12 * Math.sin(ph)); return { a, B }; };
  const crossField = c => {
    const { st, sp } = field(c, { trench: 1, bite: 1, boardSmoke: 0.5 }), { B } = thrown(c.t);
    for (let x = 0, i = 0; x > -60; x -= 3, i++) { const tx = tHit() + (tBoard() - tHit()) * Math.pow((xhit().tip.x - 0.2 - x) / BACK, 1 / 0.85); if (c.t < tx || c.t > tx + 1.2) continue; FX.burst(st.cloud, c.t, V(x, 0.2, B.z), { t0: tx, n: 6, speed: 6, size: 0.7, life: 1.0, up: 0.5, tone: FX.TONES.dust, seed: 240 + i }); }
    theoA(BOY, 270, d => punchPose(d, 1), 'resolve'); sleeve(K.theo, 0.6);
    tail(st.cloud, c.t, backAt, { from: tHit(), n: 40, dt: 0.014, size: 0.32, grow: 0.04 });
    K.cam(c, [B.x + 3.2, B.y + 1.1, B.z - 6.4], [B.x - 0.5, B.y, B.z], 40, { shake: 0.03 });
    return K.out(c, {}, g => { const p = K.px(B); if (p[2] < 1) speedLines(g, p[0], p[1], { n: 70, inner: 0.3, reach: 0.95, alpha: 0.45, seed: 29 }); }, { key: KEY, set: sp });
  };
  const throughBoard = c => {
    const tb = c.t - tBoard(), { st, sp } = field(c, { trench: 1, bite: 1, smash: clamp(tb / 0.9), boardSmoke: 0.3 });
    if (tb < 0.15) { thrown(c.t); tail(st.cloud, c.t, backAt, { from: tHit(), n: 40, dt: 0.014, size: 0.32, grow: 0.04 }); }
    if (tb >= 0) dome(V(SD.board.x + 0.4, xhit().tip.y + 0.1 + BACK * 0.108, xhit().tip.z + 0.75), 1 + 45 * tb, 0.6 * (1 - clamp(tb / 0.5)));
    const HIT = V(SD.board.x + 0.4, xhit().tip.y + 0.1 + BACK * 0.108, xhit().tip.z + 0.75);
    if (tb >= 0) {
      st.shards.update(tb, HIT, { speed: 12, up: 0.6, g: 12, dir: V(-0.6, 0.2, 0), spread: 0.9 });
      FX.burst(st.cloud, tb, HIT, { n: 46, speed: 18, size: 2.2, life: 1.8, up: 0.6, tone: FX.TONES.dust, tone2: FX.TONES.dark, seed: 251, rise: 0.8 });
      FX.burst(st.cloud, tb, HIT, { n: 26, speed: 10, size: 0.35, life: 0.7, up: 0.8, heat: 1.6, cool: 4, seed: 253, ink: 0 });
      if (tb > 0.4) FX.column(st.cloud, c.t, V(SD.board.x - 1, 5, HIT.z), { t0: tBoard() + 0.4, rate: 6, rise: 4.5, spread: 3, size: 2.6, life: 5, seed: 255, tone: FX.TONES.dark, tone2: FX.TONES.soot });
      K.board({ off: true });
    }
    theoA(BOY, 270, d => mixPose(punchPose(d, 1), guard(d, 1), ease.inOut(clamp((c.lt - 0.6) / 0.8))), 'resolve'); sleeve(K.theo, 0.4);
    K.cam(c, [-47, 6.5, -15.5], [-59.5, 8.2, -2.8], 40, { shake: tb > 0 ? 0.1 * Math.exp(-tb * 2.5) : 0.02 });
    return K.out(c, {}, g => { if (tb < 0.1) { const p = K.px(backAt(c.t)); if (p[2] < 1) speedLines(g, p[0], p[1], { n: 50, inner: 0.2, reach: 0.8, alpha: 0.45, seed: 31 }); } impact(g, c.t, tBoard(), HIT, 91); }, { key: KEY, set: sp, flash: tb > 0 ? 0.45 * Math.exp(-tb * 7) : 0 });
  };
  // behind him, low: the smoking stump of the board; the floodlights die bank by bank
  const lightsOut = c => {
    const lk = 1 - clamp((c.lt - 0.15) / 1.1), { sp } = field(c, { trench: 1, bite: 1, smash: 1, lights: lk, dusk: ease.inOut(1 - lk), clear: [[12, -8, 3]] });
    K.board({ off: true });
    const th = theoA(BOY, 270, d => ({ ...guard(d, 1), handR: [-0.16, A.dimsOf(d).shY - 0.55, 0.1], elbowR: [-1, -0.2, 0] }), 'resolve'); K.fist('R'); sleeve(th, 0);
    K.cam(c, [12, 1.0, -8], [-60, 13.7, -10], 52, { push: 0.03 });
    const dark = 1 - lk;
    return K.out(c, { exposure: 1 - 0.5 * dark, vig: 0.3 + 0.5 * dark, sat: 1.04 - 0.45 * dark, tint: [1 - 0.14 * dark, 1 - 0.08 * dark, 1 + 0.1 * dark] }, g => {
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz], i) => {
        const v = clamp(lk * 4 - (3 - i)), on = v >= 1 ? 1 : v > 0 ? 0.5 + 0.5 * Math.sin(c.t * 90 + i) : 0; if (on <= 0) return;
        const p = K.px(V(sx * 100, 47.5, sz * 69.5)); if (p[2] >= 1) return;
        g.save(); g.globalCompositeOperation = 'lighter'; const r = 70, gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); gr.addColorStop(0, `rgba(255,255,245,${0.95 * on})`); gr.addColorStop(0.3, `rgba(255,240,200,${0.45 * on})`); gr.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = gr; g.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r); g.restore();
        glint(g, p[0], p[1], 90, on, 0.2);
      });
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz], i) => {
        const td = 0.15 + 1.1 * (1 - (3 - i) / 4), age = c.lt - td; if (age < 0 || age > 1) return;
        const p = K.px(V(sx * 100, 47.5, sz * 69.5)); if (p[2] >= 1) return;
        if (age < 0.1) glint(g, p[0], p[1], 260 * (1 - age / 0.1), 1, 0.4);
        sparks(g, p, age, 300 + i * 17, { n: 34, v: 480, life: 1.0 });
      });
    }, { key: KEY, set: sp });
  };
  TL.line('l150', crossField, 'and', throughBoard, 'the#3', lightsOut);

  // ---- sound: effects on the shots' own moments, the music on the chapter's marks (tools/sound.py music_paragon) -----------------------
  const shot = name => { const x = TL.shots.find(q => q.name === name && q.id >= 'l139' && q.id <= 'l150'); if (!x) throw new Error('sound: no shot ' + name); return x; };
  const st0 = (name, dt = 0) => shot(name).t0 + dt, len = name => shot(name).t1 - shot(name).t0;
  const fx = (t, sfx, o = {}) => K.cues.push({ t: +Math.max(0, t).toFixed(3), sfx, ...o });
  const T0 = st0('upAndGone'), END = L('l150').cutOut, rel0 = t => +(t - T0).toFixed(3);
  fx(T0, 'music', { id: 'paragon', to: END, marks: { launch: rel0(st0('upAndGone', 0.38)),
    first: rel0(tFirst()), swing: rel0(tSwing()), bite: rel0(tBite()), ribs: rel0(st0('ribs')), scream: rel0(st0('suitScreams')), behind: rel0(st0('fromBehind')),
    catch: rel0(st0('catchWrist', 0.5)), past: rel0(st0('backhand')), count: rel0(st0('sevenTwenty')), smaller: rel0(TL.wordTime('l143', 'smaller')), taught: rel0(st0('taught')),
    every: rel0(st0('everyPunch')), up: rel0(st0('goesUp', 0.3)), boom: rel0(TL.wordTime('l145', 'sound')), place: rel0(st0('noPower')), suit: rel0(st0('suitBuilt')),
    slow: rel0(st0('eightyTwo')), punch: rel0(tHit()), board: rel0(tBoard()), dark: rel0(st0('lightsOut', 0.15)) } });
  fx(T0, 'air', { to: END, gain: 0.3, seed: 260 });
  // 139: the launch, the Room's hum, the light coming down
  fx(st0('upAndGone', 0.38), 'boom', { gain: 0.7 }); fx(st0('upAndGone', 0.38), 'thud', { gain: 0.8, seed: 261 }); fx(st0('upAndGone', 0.4), 'whoosh', { dur: 0.9, f0: 300, f1: 2200, gain: 0.6, seed: 262 });
  fx(st0('neverRoom'), 'room', { to: st0('neverFought'), gain: 0.6, seed: 263 });
  fx(st0('neverFought', 0.3), 'whoosh', { dur: len('neverFought') + 0.5, f0: 2400, f1: 500, gain: 0.35, seed: 264 });
  // 140: the dive and the line; the hook and the stand
  fx(tFirst() - 0.45, 'whoosh', { dur: 0.45, f0: 800, f1: 3000, gain: 0.7, seed: 265 });
  fx(tFirst(), 'impact', { gain: 1 }); fx(tFirst(), 'boom', { gain: 0.9 }); fx(tFirst() + 0.05, 'thunder', { gain: 0.8 });
  fx(st0('fiftyLine'), 'skid', { dur: 1.3, gain: 0.7, seed: 266 }); fx(st0('fiftyLine', 0.1), 'clatter', { gain: 0.5, seed: 267 });
  for (let i = 0; i < 6; i++) fx(st0('fiftyLine', 0.1 + i * 0.2), 'thud', { gain: 0.35 + 0.05 * i, seed: 268 + i });
  fx(tSwing() - 0.18, 'swish', { gain: 0.8, seed: 275 }); fx(tSwing(), 'whoosh', { dur: 0.6, f0: 1400, f1: 300, gain: 0.6, seed: 276 });
  fx(tBite(), 'crash', { gain: 0.9 }); fx(tBite(), 'boom', { gain: 0.7 }); fx(tBite() + 0.05, 'clatter', { gain: 0.6, seed: 277 }); fx(tBite() + 0.1, 'gasp', { dur: 0.6, gain: 0.5, seed: 278 });
  // 141: slow time on the ribs, sparks off the jacket; the suit's alarm
  fx(st0('ribs'), 'freeze', { gain: 0.5 }); fx(st0('ribs', 0.2), 'whoosh', { dur: 1.4, f0: 300, f1: 900, gain: 0.4, seed: 279 }); fx(st0('ribs', 0.93), 'zap', { dur: 0.5, gain: 0.5, seed: 280 });
  for (let i = 0; i < 4; i++) fx(st0('suitScreams', 0.02 + i * 0.32), 'whistle', { gain: 0.7, seed: 281 + i });
  fx(st0('suitScreams', 0.02), 'buzz', { gain: 0.6 }); fx(st0('suitScreams', 0.05), 'zap', { dur: 0.4, gain: 0.4, seed: 285 });
  // 142: round behind him; the grip, a stopped fist's wind
  fx(st0('fromBehind'), 'whoosh', { dur: 0.3, f0: 600, f1: 2600, gain: 0.6, seed: 286 }); fx(st0('fromBehind', 0.9), 'heart', { gain: 0.6 });
  fx(st0('catchWrist', 0.35), 'swish', { gain: 0.6, seed: 287 }); fx(st0('catchWrist', 0.5), 'slap', { gain: 0.9 }); fx(st0('catchWrist', 0.5), 'impact', { gain: 0.6 }); fx(st0('catchWrist', 0.52), 'whoosh', { dur: 0.5, f0: 1600, f1: 400, gain: 0.5, seed: 288 });
  fx(st0('withoutLooking', 0.3), 'heart', { gain: 0.6 }); fx(st0('withoutLooking', 1.0), 'heart', { gain: 0.55 });
  // 143: the backhand dotted in; the count
  fx(st0('backhand'), 'rewind', { dur: 0.35, gain: 0.35 }); fx(st0('backhand', 0.15), 'scribble', { dur: 0.9, gain: 0.3 });
  for (const dt of [0, 0.7, 1.35, 2.0]) fx(st0('sevenTwenty', dt), 'click', { gain: 0.4, seed: 290 + Math.round(dt * 10) });
  fx(st0('sevenTwenty', 0.1), 'odometer', { dur: 2.2, gain: 0.35 });
  // 144: the class: a coach's whistle, a thousand arms through the air; the Room: Hog's punch, Crane's behind it
  fx(st0('taught', 0.15), 'whistle', { gain: 0.5, seed: 300 });
  for (let k = 0; k < 3; k++) fx(st0('taught', 0.55 + 1.3 * k), 'whoosh', { dur: 0.5, f0: 500, f1: 1400, gain: 0.35, seed: 301 + k });
  fx(st0('everyPunch'), 'room', { to: st0('goesUp'), gain: 0.5, seed: 305 });
  for (let k = 0; st0('everyPunch', 0.4 + 1.25 * k) < st0('goesUp') - 0.2; k++) { const t = st0('everyPunch', 0.4 + 1.25 * k); fx(t - 0.12, 'swish', { gain: 0.5, seed: 306 + k }); fx(t, 'thud', { gain: 0.8, seed: 310 + k }); fx(t + 0.01, 'slap', { gain: 0.4 }); }
  // 145: up and back down: the launch, the roar, the boom
  fx(st0('goesUp', 0.3), 'boom', { gain: 0.8 }); fx(st0('goesUp', 0.3), 'thud', { gain: 0.8, seed: 315 }); fx(st0('goesUp', 0.32), 'whoosh', { dur: 1.2, f0: 200, f1: 3000, gain: 0.6, seed: 316 });
  fx(st0('machDown'), 'flame', { dur: TL.wordTime('l145', 'sound') - st0('machDown'), gain: 0.5, seed: 317 });
  fx(TL.wordTime('l145', 'sound'), 'boom', { gain: 1 }); fx(TL.wordTime('l145', 'sound'), 'thunder', { gain: 0.9 });
  // 146-147: the roar far off, a heartbeat; the place, the clock
  fx(st0('noPower'), 'flame', { dur: st0('eightyTwo') - st0('noPower'), gain: 0.22, seed: 318 });
  fx(st0('enough', 0.2), 'heart', { gain: 0.5 }); fx(TL.wordTime('l146', 'both'), 'hum7', { dur: 0.6, gain: 0.4 });
  fx(TL.wordTime('l147', 'place') - 0.05, 'blip', { gain: 0.5 }); for (let i = 0; i < 6; i++) fx(TL.wordTime('l147', 'time') + i * 0.25, 'tick', { gain: 0.6 });
  fx(st0('learnPlace', 0.35), 'step', { gain: 0.6, seed: 320 }); fx(st0('learnPlace', 0.7), 'thud', { gain: 0.45, seed: 321 });
  for (let i = 0; st0('tellsTime', 0.1 + i * 0.22) < st0('suitBuilt'); i++) fx(st0('tellsTime', 0.1 + i * 0.22), 'tick', { gain: 0.55 });
  // 148: the stripe lights; the sleeve over the fist
  fx(st0('suitBuilt', 0.2), 'hum7', { dur: 1.4, gain: 0.5 }); fx(st0('suitBuilt', 0.3), 'chime', { gain: 0.35 });
  fx(st0('onFist', 0.12), 'foil', { gain: 0.6, seed: 322 }); fx(st0('onFist', 0.55), 'shing', { gain: 0.5 }); fx(st0('onFist', 0.6), 'zap', { dur: 0.5, gain: 0.35, seed: 323 });
  // 149: slow time, then the punch
  fx(st0('eightyTwo'), 'freeze', { gain: 0.5 });
  fx(tHit(), 'impact', { gain: 1.2 }); fx(tHit(), 'boom', { gain: 1 }); fx(tHit() + 0.02, 'thunder', { gain: 1 }); fx(tHit() + 0.04, 'crash', { gain: 0.5 });
  // 150: across the field, through the board; the lights go out bank by bank
  fx(st0('crossField'), 'whoosh', { dur: 1.5, f0: 1800, f1: 250, gain: 0.5, seed: 324 });
  fx(tBoard(), 'crash', { gain: 1 }); fx(tBoard(), 'boom', { gain: 0.8 }); fx(tBoard() + 0.05, 'glass', { dur: 1.4, gain: 0.7, seed: 325 }); fx(tBoard() + 0.1, 'clatter', { gain: 0.6, seed: 326 });
  for (let i = 0; i < 4; i++) { const t = st0('lightsOut', 0.15 + 1.1 * (1 - (3 - i) / 4)); fx(t, 'switch', { gain: 0.9 }); fx(t + 0.02, 'thud', { gain: 0.5 + 0.1 * i, seed: 330 + i }); }
}
