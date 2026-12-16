// The oracle's photograph (chapters IX and XII). A stadium. A thousand heroes on the ground. One boy standing, in a jacket with a
// stripe. It is a frame of the film, not a drawing: aftermath() stages the field after the last blow, PHOTO is the helicopter that
// takes it, and usePhoto(K) has every page render it once, before its first frame, into K.photo (a canvas: the 3:2 middle of the
// frame) for the print in a hand. The full-screen photo shots film the same staging through the same lens, and so will the last
// shot of chapter XII ("It is the photograph, to the inch"): what chapter XI breaks goes into aftermath() and so into all of them.
import { V, THREE, A, HR, FX, POSES, SPOT, SD, W, H, DEG, TAU, clamp, lerp, srand, rr, ease, standPose } from './kit.js';
import { studentSeats } from '../../world/stadium.js';
import { WRECK, CRATER } from './s00_hook.js';
import { xiMarks } from './paragon.js';

export const PHOTO = { pos: V(40, 66, 80), tgt: V(-3, 0, -3), fov: 38, aspect: 1.5, time: 1200, near: 6 };
export const BOY = V(2.4, 0, -3.4), BOYH = Math.atan2(PHOTO.pos.x - BOY.x, PHOTO.pos.z - BOY.z) / DEG;      // where he stands in it, looking up at the helicopter
export const POST = { sat: 0.74, tint: [1.07, 1.0, 0.86], contrast: 1.06, vig: 0.42, bloom: [0.35, 0.5, 1.1] };      // a print: warm, a little faded
export const PAPER = '#F3EEE2', BORDER = 54;      // the white edge of the print, in pixels of the photo (1620 x 1080)

// ---- where the thousand lie ---------------------------------------------------------------------------------------------------------
// Along the way he walked (each one faced him and went down backwards, away from his line), round the spot where the fire, the bus
// and the light came down, and anywhere else on the grass. The last three never left their seats.
const TRAIL = [[0.6, -1.4], [-6, 4.6], [-15.5, 8.4], [-26, 6.5], [-31, -3], [-24, -11.5], [-12.5, -13.5], [-3.5, -9], [BOY.x, BOY.z]];
export const LAY = (() => {
  const r = srand(77), out = [], N = 997, segs = []; let L = 0;
  for (let i = 1; i < TRAIL.length; i++) { const [ax, az] = TRAIL[i - 1], [bx, bz] = TRAIL[i], d = Math.hypot(bx - ax, bz - az); segs.push({ ax, az, bx, bz, s0: L, d }); L += d; }
  const along = s => { const q = segs.find(g => s <= g.s0 + g.d) || segs[segs.length - 1], u = (s - q.s0) / q.d; return { x: lerp(q.ax, q.bx, u), z: lerp(q.az, q.bz, u), h: Math.atan2(q.bx - q.ax, q.bz - q.az) }; };
  const free = (x, z) => Math.abs(x) < 50 && Math.abs(z) < 22.5 && Math.hypot(x - BOY.x, z - BOY.z) > 2.4 && Math.hypot(x - CRATER.x, z - CRATER.z) > 2.0
    && !(Math.abs(x - WRECK.x) < 6.2 && Math.abs(z - WRECK.z) < 2.0) && out.every(q => (q.x - x) ** 2 + (q.z - z) ** 2 > 0.6);
  const gauss = () => (r() + r() + r() - 1.5) * 1.15;
  for (let tries = 0; out.length < N && tries < 60000; tries++) {
    const kind = out.length < 430 ? 0 : out.length < 640 ? 1 : 2; let x, z, rot;
    let sl = 0;
    if (kind === 0) { sl = r() * L; const a = along(sl), off = (r() < 0.5 ? -1 : 1) * (0.7 + Math.abs(gauss()) * 1.6); x = a.x + Math.cos(a.h) * off; z = a.z - Math.sin(a.h) * off; rot = Math.atan2(a.x - x, a.z - z) + (r() - 0.5) * 0.9; }
    else if (kind === 1) { const ang = r() * TAU, rad = 2.6 + 11 * Math.sqrt(r()); x = SPOT.x + Math.cos(ang) * rad; z = SPOT.z + Math.sin(ang) * rad; rot = Math.atan2(-Math.cos(ang), -Math.sin(ang)) + (r() - 0.5) * 0.7; }
    else { x = rr(r, -49, 49); z = rr(r, -22, 22); rot = r() * TAU; }
    if (!free(x, z)) continue;
    out.push({ x, z, rot, dir: r() < (kind < 2 ? 0.8 : 0.6) ? 1 : -1, kind, s: sl });
  }
  return out;
})();

// ---- how they got there (chapter X) -------------------------------------------------------------------------------------------------
// Story time tau, in seconds. The leap of the hook's last shot (s00 `round`) starts at LEAP0 + ph + 0.02 row and lasts LEAP_T; they land
// at 0.45 x, 0.3 z of their seats. He starts walking at 0 from the spot of the step and is at BOY at WALK_T. Each one jogs from where
// he landed to a place D m short of where he will lie, waits there facing him, dashes in and goes down as he passes; the ones lying
// anywhere else on the grass stand where they will lie, throw what they have at him and are hit by the power of others.
// SEATED: the three who never left their seats (Dev, Mia, Brick: drawn as themselves in chapter X).
export const LEAP0 = -12.7, LEAP_T = 4.2, WALK_T = 58, SEATED = [789, 793, 797];
const smooth01 = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const lerpAngle = (a, b, k) => a + ((((b - a + Math.PI) % TAU) + TAU) % TAU - Math.PI) * k;
const hash = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const TRAIL_L = TRAIL.slice(1).reduce((L, [x, z], i) => L + Math.hypot(x - TRAIL[i][0], z - TRAIL[i][1]), 0);
const WALK = [[SPOT.x, SPOT.step], ...TRAIL.slice(1)];
const WSEG = (() => { const out = []; let L = 0; for (let i = 1; i < WALK.length; i++) { const [ax, az] = WALK[i - 1], [bx, bz] = WALK[i], d = Math.hypot(bx - ax, bz - az); out.push({ ax, az, bx, bz, s0: L, d }); L += d; } out.L = L; return out; })();
export const WALK_L = WSEG.L;
const wpt = s => { s = clamp(s, 0, WALK_L); const q = WSEG.find(g => s <= g.s0 + g.d) || WSEG[WSEG.length - 1], u = (s - q.s0) / q.d; return { x: lerp(q.ax, q.bx, u), z: lerp(q.az, q.bz, u) }; };
// how far along his way he is at tau: a steady walk, a second to get going and a second to stop; and when he is at s
const V0 = WALK_L / (WALK_T - 1);
export const walkS = tau => tau <= 0 ? 0 : tau >= WALK_T ? WALK_L : tau < 1 ? V0 * tau * tau / 2 : tau > WALK_T - 1 ? WALK_L - V0 * (WALK_T - tau) ** 2 / 2 : V0 * (tau - 0.5);
const walkTau = s => s < V0 / 2 ? Math.sqrt(2 * Math.max(0, s) / V0) : s > WALK_L - V0 / 2 ? WALK_T - Math.sqrt(2 * Math.max(0, WALK_L - s) / V0) : s / V0 + 0.5;
// where he is at tau and which way he faces (radians, 0 = +Z): on the spot facing east until he turns to go; at the end, facing Crane
export const CRANE_AT = V(13, 0, 1.5);
export function theoAt(tau) {
  const s = walkS(tau), p = wpt(s), a = wpt(s - 1.2), b = wpt(s + 1.2);
  let h = Math.atan2(b.x - a.x, b.z - a.z);
  if (tau < 0.4) h = lerpAngle(Math.PI / 2, Math.atan2(WALK[1][0] - WALK[0][0], WALK[1][1] - WALK[0][1]), smooth01((tau + 0.9) / 1.3));
  if (tau > WALK_T - 0.6) h = lerpAngle(h, Math.atan2(CRANE_AT.x - BOY.x, CRANE_AT.z - BOY.z), smooth01((tau - WALK_T + 0.6) / 1.4));
  return { x: p.x, z: p.z, h, s, moving: tau > 0 && tau < WALK_T };
}
const TL_LAND = LEAP0 + 1.18 + LEAP_T;      // the last one down
// PLAN[i] for student i: L where he lands, W where he waits, F (a LAY entry) where he lies, D the length of his dash, tf when he falls
export const PLAN = (() => {
  const seats = studentSeats(), land = seats.map(se => ({ x: se.x * 0.45, z: se.z * 0.3 }));
  const jobs = LAY.map((l, j) => {
    let tf;
    if (l.kind === 0) tf = walkTau(l.s / TRAIL_L * WALK_L) + (hash(j) - 0.5) * 0.5;
    else if (l.kind === 1) tf = -5 + 6.5 * (Math.hypot(l.x - SPOT.x, l.z - SPOT.z) - 2.6) / 11 + (hash(j) - 0.5) * 1.2;
    else tf = -3 + (WALK_T - 2) * hash(j, 2);
    return { j, tf };
  }).sort((a, b) => a.tf - b.tf);
  const free = new Set(seats.map((_, i) => i).filter(i => !SEATED.includes(i))), out = new Array(seats.length).fill(null);
  for (const { j, tf } of jobs) {
    const l = LAY[j]; let best = -1, bd = 1e9;
    for (const i of free) { const d = Math.hypot(land[i].x - l.x, land[i].z - l.z); if (d < bd) { bd = d; best = i; } }
    free.delete(best);
    const D = l.kind === 2 ? 0 : 3 + 3 * hash(j, 3), W = { x: clamp(l.x - Math.sin(l.rot) * D, -52, 52), z: clamp(l.z - Math.cos(l.rot) * D, -25, 25) };
    const tmin = TL_LAND + 0.5 + Math.hypot(W.x - land[best].x, W.z - land[best].z) / 9 + D / 7;      // never faster than a sprint
    out[best] = { i: best, j, L: land[best], W, F: l, D, tf: Math.max(tf, tmin), kind: l.kind, cast: hash(j, 4) };
  }
  return out;
})();
// the crowd's pose for student p at story time tau (o: his pose record, already on his seat), th = theoAt(tau)
export function thousand(p, t, o, se, tau, th) {
  const P = PLAN[p.i];
  if (!P) { o.on = false; return; }
  const t0 = LEAP0 + p.ph + 0.02 * se.row, uL = (tau - t0) / LEAP_T;
  if (uL <= 0) return POSES.rise(p, t, o, 1, 1);
  if (uL < 1) { const e = ease.inOut(uL); o.x = lerp(se.x, P.L.x, e); o.z = lerp(se.z, P.L.z, e); o.y = lerp(se.y, 0, e) + 7.5 * Math.sin(uL * Math.PI); return POSES.leap(p, t, o, uL); }
  o.y = 0;
  const tl = t0 + LEAP_T, tj = tl + 0.35, vj = 3.6, dJ = Math.hypot(P.W.x - P.L.x, P.W.z - P.L.z), ta = tj + dJ / vj, td = Math.max(tl, P.tf - P.D / 7);
  const jogAt = tt => { const k = dJ < 1e-3 ? 1 : clamp((tt - tj) / (ta - tj)); return { x: lerp(P.L.x, P.W.x, k), z: lerp(P.L.z, P.W.z, k) }; };
  if (tau >= P.tf) { o.x = P.F.x; o.z = P.F.z; o.rot = P.F.rot; return POSES.fall(p, t, o, (tau - P.tf) / 0.7, P.F.dir); }
  if (tau >= td && P.D > 0) {      // the dash in
    const a = jogAt(Math.min(td, ta)), u = clamp((tau - td) / (P.tf - td)); o.x = lerp(a.x, P.F.x, u); o.z = lerp(a.z, P.F.z, u);
    o.rot = lerpAngle(Math.atan2(P.F.x - a.x, P.F.z - a.z), P.F.rot, smooth01((u - 0.7) / 0.3));
    return POSES.run(p, t, o, 7, P.cast > 0.5 ? 1 : 0);
  }
  const face = (x, z) => Math.atan2(th.x - x, th.z - z);
  if (tau < tj) { o.x = P.L.x; o.z = P.L.z; o.rot = face(o.x, o.z); POSES.stand(p, t, o); o.hip = lerp(0.5, 0.8, smooth01((tau - tl) / 0.35)); o.lean = 0.3; return; }
  if (tau < ta) { const a = jogAt(tau); o.x = a.x; o.z = a.z; o.rot = Math.atan2(P.W.x - P.L.x, P.W.z - P.L.z); return POSES.run(p, t, o, vj, 0); }
  o.x = P.W.x; o.z = P.W.z; o.rot = face(o.x, o.z); POSES.rise(p, t, o, 1, P.kind === 2 ? 1 : P.cast);      // waiting for him, power lit
}
// where student i stands at tau once he has landed (for the drawn layer: tags, bolts)
export function standAt(i, tau) {
  const P = PLAN[i]; if (!P) return null;
  if (tau >= P.tf) return { x: P.F.x, z: P.F.z, down: clamp((tau - P.tf) / 0.7) };
  const tj = LEAP0 + 0.5 + LEAP_T + 0.35, dJ = Math.hypot(P.W.x - P.L.x, P.W.z - P.L.z), ta = tj + dJ / 3.6, td = P.tf - P.D / 7;
  const jog = tt => { const k = dJ < 1e-3 ? 1 : clamp((tt - tj) / (ta - tj)); return { x: lerp(P.L.x, P.W.x, k), z: lerp(P.L.z, P.W.z, k) }; };
  if (tau >= td && P.D > 0) { const a = jog(Math.min(td, ta)), u = clamp((tau - td) / (P.tf - td)); return { x: lerp(a.x, P.F.x, u), z: lerp(a.z, P.F.z, u), down: 0 }; }
  return { ...jog(tau), down: 0 };
}

// ---- Crane after chapter XI: on his knees in the glass, just west of the trench, facing the boy (in the photograph too: from the
// helicopter he is one more of them on the ground) ---------------------------------------------------------------------------------------
export const KNEEL = V(-1.75, 0, 0.2), KNEELH = Math.atan2(BOY.x - KNEEL.x, BOY.z - KNEEL.z) / DEG;
export const KNEEL_CLEAR = 1.55;      // the lying ones whose hips are this close to him are not in the aftermath: he went down where they lay
export const BROKEN = { ...HR.CRANE.calm, browIn: 0.5, browOut: 0.37, eyeH: 0.068, lidDrop: 0.44, smile: -0.05, crease: 0.5 };
// upright on both knees, the shins flat behind him, slumped (slump 0..1); hands: 0 hanging, 1 holding something up in front of his
// chest (the print), look: head pitch added (negative: up)
export function kneelPose(d, { slump = 1, hands = 0, look = 0, turn = 0, sit = 0.6 } = {}) {
  const s = A.dimsOf(d), a = (12 + 24 * sit) * DEG, kz = 0.06, ky = 0.06;      // the thighs lean back by a: he sits back toward his heels
  const hy = ky + d.thigh * Math.cos(a), hz = kz - d.thigh * Math.sin(a), lean = 10 + 20 * slump, c = Math.cos(lean * DEG), sn = Math.sin(lean * DEG);
  const shY = hy + (d.spine + d.shoulder[1]) * c, shZ = hz + (d.spine + d.shoulder[1]) * sn;
  const rest = [lerp(hy, ky, 0.5) + 0.08, lerp(hz, kz, 0.5) + 0.05], up = [shY - 0.2, shZ + 0.3];      // on his thighs, or up in front of his chest
  const hY = lerp(rest[0], up[0], hands), hZ = lerp(rest[1], up[1], hands), hx = lerp(d.hipW + 0.06, 0.11, hands), hold = hands > 0.5;
  return { ...standPose(d, {}), hip: [0, hy, hz], chest: [lean, turn, 0], head: [16 * slump + look, turn * 0.5, 0],
    footL: [d.hipW + 0.03, d.ankleH * 0.75, kz - d.shin + 0.02], footR: [-d.hipW - 0.03, d.ankleH * 0.75, kz - d.shin + 0.04],
    kneeL: [0.1, -0.3, 1], kneeR: [-0.1, -0.3, 1], footRotL: [78, 4, 0], footRotR: [78, -4, 0],
    handL: [hx, hY, hZ], handR: [-hx, hY, hZ], elbowL: [1, -0.4, 0.3], elbowR: [-1, -0.4, 0.3],
    fingersL: hold ? [-0.2, -0.3, 1] : [0, -0.3, 1], fingersR: hold ? [0.2, -0.3, 1] : [0, -0.3, 1], palmL: hold ? [-1, 0, 0.3] : [0, -1, 0.2], palmR: hold ? [1, 0, 0.3] : [0, -1, 0.2],
    curlL: lerp(0.2, 0.6, hands), curlR: lerp(0.2, 0.6, hands) };
}

// ---- the field after the last blow --------------------------------------------------------------------------------------------------
const wreck = st => { const b = st.bus.root; b.visible = true; b.scale.set(1, 1, 0.78); b.rotation.set(0, -1.25, Math.PI / 2 - 0.08, 'YXZ'); b.position.copy(WRECK); };
// stages it in the stadium (c: the shot's ctx, its time is not used: the photograph does not move) and returns the stadium's options
// o.time: the smoke's clock (default the photograph's frozen moment); o.clear: [[x, z, r]] lying ones kept out of a close shot
export function aftermath(K, c, o = {}) {
  const st = K.in(c, 'stadium', { near: o.near ?? PHOTO.near }), T = o.time ?? PHOTO.time, cl = o.clear;
  st.crater.group.visible = true; st.crater.group.position.copy(CRATER); wreck(st);
  K.crowd((p, t, q) => { const l = PLAN[p.i]; if (!l) return POSES.sit(p, T, q); q.x = l.F.x; q.y = 0; q.z = l.F.z; q.rot = l.F.rot; POSES.fall(p, T, q, 1, l.F.dir);
    if (Math.hypot(q.x - KNEEL.x, q.z - KNEEL.z) < KNEEL_CLEAR) q.on = false; else if (cl) for (const [x, z, r] of cl) if (Math.hypot(q.x - x, q.z - z) < r) { q.on = false; break; } });
  K.theo.at(BOY.x, BOY.z, BOYH).tilt(0, 0).face('deadpan', { blink: 0 }).pose({ ...K.pocket({ lean: -1 }), head: [-30, 0, 0] });
  K.crane.at(KNEEL.x, KNEEL.z, KNEELH).tilt(0, 0).face(BROKEN, { blink: 0 }).pose(kneelPose(K.crane.d));
  // what is still smoking, thin now: the wreck, the spot, the stump of the scoreboard
  FX.column(st.cloud, T, V(WRECK.x, 1.6, WRECK.z), { rate: 4, rise: 3.6, spread: 1.6, size: 1.6, life: 6, seed: 23, lean: [0.14, 0.04], tone: FX.TONES.dark, tone2: FX.TONES.soot });
  FX.column(st.cloud, T, V(CRATER.x, 0.2, CRATER.z), { rate: 3, rise: 3.2, spread: 0.8, size: 1.1, life: 5, seed: 11, lean: [0.12, 0.05] });
  FX.column(st.cloud, T, V(SD.board.x + 1, 6.5, 2), { rate: 3, rise: 4, spread: 3, size: 2.4, life: 7, seed: 37, lean: [0.1, 0.06], tone: FX.TONES.dark });
  xiMarks(K, st, { trench: 1, bite: 1 });      // chapter XI: the torn fifty-yard line, the bite out of the south student stand
  return { glass: 1, heat: 0.04, cut: 1, cutGlow: 0, cheer: 0, smash: 1, lights: 0 };      // the scoreboard gone, the floodlights out
}

// ---- the photo, full frame ----------------------------------------------------------------------------------------------------------
// the corners of the print's picture: far points along the helicopter lens's 3:2 frame, so any camera at PHOTO.pos finds them on screen
const CORNERS = (() => {
  const f = PHOTO.tgt.clone().sub(PHOTO.pos).normalize(), r = new THREE.Vector3().crossVectors(f, V(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
  const tv = Math.tan(PHOTO.fov * DEG / 2), th = tv * PHOTO.aspect;
  return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => PHOTO.pos.clone().addScaledVector(f.clone().addScaledVector(r, sx * th).addScaledVector(u, sy * tv), 400));
})();
// the vertical field of view that shows the picture `k` times the frame's width (k 1: the picture just fills the frame)
export const fillFov = (k = 1) => 2 * Math.atan(Math.tan(PHOTO.fov * DEG / 2) * PHOTO.aspect * (H / W) / k) / DEG;
// the print's white edge and the desk round it, wherever they are in the frame
function printEdge(g, K, o) {
  const q = CORNERS.map(p => K.px(p)), bw = BORDER / (H * PHOTO.aspect), bh = BORDER / H;
  const out = q.map((p, i) => { const a = q[i ^ 1], b = q[3 - i]; return [p[0] + (p[0] - a[0]) * bw + (p[0] - b[0]) * bh, p[1] + (p[1] - a[1]) * bw + (p[1] - b[1]) * bh]; });
  if (out.every(([x, y]) => x < -2 || x > W + 2 || y < -2 || y > H + 2) && out[0][0] < 0 && out[0][1] < 0 && out[2][0] > W && out[2][1] > H) return;      // all picture
  const poly = (pts, rev) => { const p = rev ? [...pts].reverse() : pts; g.moveTo(p[0][0], p[0][1]); for (const [x, y] of p.slice(1)) g.lineTo(x, y); g.closePath(); };
  g.save();
  g.fillStyle = o.desk || '#1B1720'; g.beginPath(); g.rect(0, 0, W, H); poly(out, true); g.fill('evenodd');
  g.save(); g.beginPath(); g.rect(0, 0, W, H); poly(q, true); g.clip('evenodd');
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 36; g.shadowOffsetX = 12; g.shadowOffsetY = 18; g.fillStyle = PAPER; g.beginPath(); poly(out); g.fill();
  g.restore(); g.restore();
}
// paper and film: a fixed grain, a few specks and one hair of a scratch (they do not crawl: it is a print)
let GRAIN = null;
function paper(g, k) {
  if (k <= 0) return;
  if (!GRAIN) { GRAIN = document.createElement('canvas'); GRAIN.width = GRAIN.height = 256; const gg = GRAIN.getContext('2d'), r = srand(5), im = gg.createImageData(256, 256);
    for (let i = 0; i < im.data.length; i += 4) { const v = r() < 0.5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = Math.floor(r() * 70); } gg.putImageData(im, 0, 0); }
  g.save(); g.globalAlpha = 0.22 * k; g.fillStyle = g.createPattern(GRAIN, 'repeat'); g.fillRect(0, 0, W, H);
  const r = srand(9); g.globalAlpha = 0.35 * k; g.fillStyle = '#FFF8EA'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(rr(r, 0, W), rr(r, 0, H), rr(r, 1, 3.2), 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(255,250,235,0.3)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W * 0.63, -10); g.bezierCurveTo(W * 0.6, H * 0.3, W * 0.67, H * 0.6, W * 0.62, H + 10); g.stroke();
  g.restore();
}
// the photo, filmed through the helicopter's lens: `aim` and `fov` as the shot wants (the print's own picture is PHOTO.tgt, PHOTO.fov);
// frozen in time. over(g) draws on the picture (marker rings); the print's edge and the desk cover what is outside it
export function photoShot(K, c, aim, fov, over = null, o = {}) {
  const pc = { ...c, t: PHOTO.time }, set = aftermath(K, pc, o);
  K.cam(pc, PHOTO.pos.toArray(), aim.toArray ? aim.toArray() : aim, fov, { hand: 0 });
  return K.out(pc, { ...POST, ...(o.post || {}) }, g => { if (over) over(g); printEdge(g, K, o); paper(g, o.grain ?? 1); }, { set, time: PHOTO.time, grain: 0, focus: o.focus || [-6, -2], shadowBox: o.shadowBox ?? 64 });
}
// every page takes the photograph once, before its first frame: K.photo, 1620 x 1080
export function usePhoto(K) {
  if (K.photoOn) return; K.photoOn = true;
  K.preps.push(snap => { const w = Math.round(H * PHOTO.aspect), fr = photoShot(K, { lt: 0, dur: 1, u: 0, t: PHOTO.time, f: 0 }, PHOTO.tgt, PHOTO.fov); K.photo = snap(fr, w, H, [(W - w) / 2, 0, w, H]); });
}

// ---- the print ----------------------------------------------------------------------------------------------------------------------
// its back: a lab's grey line along the edge, and a hand in violet ink (kDate, kPlace 0..1 write them)
export function printBack(g, w, h, kDate = 1, kPlace = 1) {
  g.save(); g.fillStyle = '#EEE7D8'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(120,112,100,0.35)'; g.font = `${Math.round(h * 0.028)}px Elite`; g.textAlign = 'left'; g.textBaseline = 'middle';
  for (let x = w * 0.04; x < w * 0.96; x += w * 0.31) g.fillText('· 0 0 4 1 7 ·  N N 1 ·', x, h * 0.05);
  const r = srand(3); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(150,130,100,${rr(r, 0.04, 0.1)})`; g.beginPath(); g.arc(rr(r, 0, w), rr(r, 0, h), rr(r, 2, 9), 0, TAU); g.fill(); }
  const write = (txt, size, x, y, k, rot) => { if (k <= 0) return; g.save(); g.font = `${size}px Caveat`; const tw = g.measureText(txt).width; g.beginPath(); g.rect(x - 20, y - size, (tw + 40) * clamp(k), size * 2); g.clip(); g.translate(x, y); g.rotate(rot); g.fillStyle = '#3C2A6E'; g.fillText(txt, 0, 0); g.restore(); };
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  write('June 26', Math.round(h * 0.2), w * 0.16, h * 0.42, kDate, -0.05);
  write('Harbor Hill Stadium', Math.round(h * 0.13), w * 0.16, h * 0.66, kPlace, -0.035);
  write('4:12 pm', Math.round(h * 0.09), w * 0.66, h * 0.84, kPlace * 2 - 1, -0.03);
  g.restore();
}
// the print as a prop: 20 cm wide, the photo on the front (with its white edge), the back written on; +Z is the front's normal
export const PRINT_W = 0.2;
export function makePrint(K) {
  const img = K.photo, cw = img.width + 2 * BORDER, ch = img.height + 2 * BORDER;
  const cv = (draw) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const front = cv(g => { g.fillStyle = PAPER; g.fillRect(0, 0, cw, ch); g.drawImage(img, BORDER, BORDER); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 3; g.strokeRect(BORDER, BORDER, img.width, img.height); });
  const back = cv(g => printBack(g, cw, ch));
  const w = PRINT_W, h = w * ch / cw, grp = new THREE.Group();
  for (const [map, ry] of [[front, 0], [back, Math.PI]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false, color: new THREE.Color(0.94, 0.94, 0.94) })); m.rotation.y = ry; grp.add(m); }
  grp.userData.h = h; return grp;
}
// the print drawn flat (2D inserts): centre x, y, width pw, turned by rot; back 0..1 turns it over (a flip about its vertical axis)
export function drawPrint(g, img, x, y, pw, rot = 0, { back = 0, kDate = 1, kPlace = 1, shadow = 1 } = {}) {
  const cw = img.width + 2 * BORDER, ch = img.height + 2 * BORDER, s = pw / cw, sx = Math.cos(Math.PI * clamp(back));
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * Math.abs(sx) + 1e-4, s);
  if (shadow) { g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 30 / s; g.shadowOffsetY = 14 / s; }
  g.fillStyle = PAPER; g.fillRect(-cw / 2, -ch / 2, cw, ch); g.shadowColor = 'transparent';
  if (sx >= 0) g.drawImage(img, -cw / 2 + BORDER, -ch / 2 + BORDER); else { g.translate(-cw / 2, -ch / 2); printBack(g, cw, ch, kDate, kPlace); }
  g.restore();
}

// ---- the oracle (a flashback, drawn) ------------------------------------------------------------------------------------------------
// A dark room, a woman in a hood, eyes like two lamps; her hand holds out the print. o.eyes 0..1 opens them, o.reach 0..1 brings the
// hand forward, o.take 0..1 a man's hand (navy cuff) comes in from the right and closes on the print
export function oracle(g, t, img, { eyes = 1, reach = 0, take = 0, k = 1 } = {}) {
  g.save();
  const bg = g.createRadialGradient(W * 0.42, H * 0.42, 40, W * 0.42, H * 0.5, W * 0.75); bg.addColorStop(0, '#3A2258'); bg.addColorStop(0.55, '#1C1030'); bg.addColorStop(1, '#08050E'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // motes going up
  const r = srand(13); for (let i = 0; i < 60; i++) { const ph = (r() + t * rr(r, 0.04, 0.12)) % 1, x = rr(r, 0, W) + 30 * Math.sin(t * 0.7 + i), y = H * (1.05 - ph * 1.1); g.globalAlpha = 0.6 * Math.sin(ph * Math.PI); g.fillStyle = i % 3 ? '#C9A8FF' : '#FFE9B0'; g.beginPath(); g.arc(x, y, rr(r, 1.5, 4), 0, TAU); g.fill(); }
  g.globalAlpha = 1;
  // the hood and the cloak
  const cx = W * 0.4, cy = H * 0.4;
  g.fillStyle = '#140B22'; g.strokeStyle = '#05030A'; g.lineWidth = 10; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(cx - 520, H + 20); g.bezierCurveTo(cx - 430, cy + 260, cx - 300, cy + 200, cx - 250, cy + 40); g.bezierCurveTo(cx - 260, cy - 190, cx - 120, cy - 330, cx + 10, cy - 335);
  g.bezierCurveTo(cx + 150, cy - 330, cx + 270, cy - 200, cx + 250, cy + 40); g.bezierCurveTo(cx + 300, cy + 200, cx + 430, cy + 260, cx + 520, H + 20); g.closePath(); g.fill(); g.stroke();
  // the hollow of the hood
  const hg = g.createRadialGradient(cx, cy - 20, 10, cx, cy - 20, 200); hg.addColorStop(0, '#000000'); hg.addColorStop(1, '#0B0614'); g.fillStyle = hg;
  g.beginPath(); g.ellipse(cx, cy - 10, 165, 210, 0, 0, TAU); g.fill();
  // the eyes
  const e = clamp(eyes), fl = 0.9 + 0.1 * Math.sin(t * 13);
  for (const s of [-1, 1]) {
    const ex = cx + s * 62, ey = cy - 30;
    const gl = g.createRadialGradient(ex, ey, 2, ex, ey, 120); gl.addColorStop(0, `rgba(190,240,255,${0.65 * e * fl})`); gl.addColorStop(1, 'rgba(120,80,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(ex, ey, 120, 0, TAU); g.fill();
    g.fillStyle = '#F4FDFF'; g.beginPath(); g.ellipse(ex, ey, 34, 15 * e + 0.5, s * 0.12, 0, TAU); g.fill();
  }
  // her hand and the print
  const hx = lerp(cx + 120, cx + 330, reach), hy = lerp(cy + 330, cy + 170, reach), pw = lerp(300, 520, reach);
  if (img) drawPrint(g, img, hx + pw * 0.38, hy - pw * 0.2, pw, lerp(0.12, -0.05, reach));
  g.fillStyle = '#B9A6D8'; g.strokeStyle = '#140B22'; g.lineWidth = 7;
  g.beginPath(); g.ellipse(hx, hy, 70, 46, -0.4, 0, TAU); g.fill(); g.stroke();
  for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(hx + 40 + i * 6, hy - 50 + i * 26, 34, 12, -0.25, 0, TAU); g.fill(); g.stroke(); }
  g.fillStyle = '#140B22'; g.beginPath(); g.moveTo(hx - 70, hy + 20); g.lineTo(hx - 260, hy + 260); g.lineTo(hx - 120, hy + 300); g.lineTo(hx - 20, hy + 40); g.closePath(); g.fill();
  // his hand comes for it
  if (take > 0) {
    const kx = lerp(W + 300, hx + pw * 0.62, take), ky = lerp(H + 200, hy - pw * 0.05, take);
    g.fillStyle = '#1E2E5C'; g.strokeStyle = '#05030A'; g.lineWidth = 8; g.beginPath(); g.moveTo(kx + 40, ky + 20); g.lineTo(kx + 420, ky + 300); g.lineTo(kx + 330, ky + 420); g.lineTo(kx - 20, ky + 120); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#F6F4EE'; g.beginPath(); g.moveTo(kx + 10, ky + 40); g.lineTo(kx + 70, ky - 10); g.lineTo(kx + 120, ky + 60); g.lineTo(kx + 50, ky + 120); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#E2B28E'; g.beginPath(); g.ellipse(kx - 30, ky + 30, 80, 52, 0.5, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(kx - 96, ky - 10, 40, 16, 0.9, 0, TAU); g.fill(); g.stroke();
  }
  g.restore();
}
