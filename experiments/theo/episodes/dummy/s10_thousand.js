// X · One against a thousand (lines 130-138). The hands come out of the pockets. The thousand come down out of the stands. He has
// fought every one of them 720 times and knows what they will do before they do. He does not run, he walks: a touch on an elbow, a
// heel behind a heel, a shoulder turned an inch, and they go down the way he taught them to fall, unhurt. Three never left their seats
// (Dev, Mia, Brick). Sixty seconds, a trail of 993 on the grass behind him, and one left: Crane.
//
// The field as the hook left it (K.afterHook): glass along z = 0, the crater by the spot, the bus wreck, smoke. Story time tau runs
// per shot (photo.js: PLAN, theoAt, thousand): the leap of the hook's last shot, the landing, the walk along the trail to BOY at
// WALK_T, every one of them going down where the oracle's photograph has him lying. The music stops at 130: steps and breath only,
// until the trail.
import { V, A, HUD, HR, FX, W, H, DEG, TAU, clamp, lerp, ease, srand, mixPose, standPose, walkPose, SPOT, speedLines, burstStar, glint } from './kit.js';
import { fight2D } from './fx2d.js';
import { RED, GOLD, INK, punchPose, runPose } from './four.js';
import { PLAN, LEAP0, LEAP_T, WALK_T, CRANE_AT, BOY, theoAt, thousand, standAt } from './photo.js';
import { hollisKit } from './hollis.js';
import { sketchPage, warmth } from './s03_hands.js';
import { studentSeats } from '../../world/stadium.js';

const KEY = [-0.7, 0.45, 0.55], KEYR = [0.7, 0.45, 0.55];
const SEATS = studentSeats(), CYAN = '#86EEFF';
const STRAYS = PLAN.filter(p => p && p.kind === 2).sort((a, b) => a.tf - b.tf);      // the ones hit by the power of others

// ---- 2D ---------------------------------------------------------------------------------------------------------------------------
// a dotted line from a to b, drawn up to k (0..1), bent sideways by `bend`; a ring and a number where it ends
export function dotted(g, a, b, k, { bend = 0.2, color = CYAN, n = null, alpha = 1 } = {}) {
  if (k <= 0) return;
  const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bend, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend, e = clamp(k), N = 48;
  g.save(); g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = 14; g.lineCap = 'round'; g.setLineDash([1, 26]); g.shadowColor = color; g.shadowBlur = 16;
  g.beginPath();
  for (let i = 0; i <= N * e; i++) { const u = i / N, x = (1 - u) ** 2 * a[0] + 2 * (1 - u) * u * mx + u * u * b[0], y = (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * my + u * u * b[1]; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke(); g.setLineDash([]);
  if (e >= 1) { g.lineWidth = 7; g.beginPath(); g.arc(b[0], b[1], 36, 0, TAU); g.stroke(); if (n) { g.shadowBlur = 0; HUD.label(g, n, b[0] + 50, b[1] - 44, 58, { color, ink: INK }); } }
  g.restore();
}
// an image into a box, cropped to fill it (mirrored if flip)
export function cover(g, img, x, y, w, h, flip = false) {
  const s = Math.max(w / img.width, h / img.height), sw = w / s, sh = h / s, sx = (img.width - sw) / 2, sy = (img.height - sh) / 2;
  g.save(); if (flip) { g.translate(x + w, y); g.scale(-1, 1); g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h); } else g.drawImage(img, sx, sy, sw, sh, x, y, w, h); g.restore();
}
// a measuring bracket between two screen points and its words
function bracket(g, a, b, k, text) {
  if (k <= 0) return;
  g.save(); g.globalAlpha = clamp(k * 3); g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.lineCap = 'round'; g.shadowColor = INK; g.shadowBlur = 8;
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * 22, ny = dx / L * 22;
  g.beginPath(); g.moveTo(a[0] + nx, a[1] + ny); g.lineTo(a[0] - nx, a[1] - ny); g.moveTo(b[0] + nx, b[1] + ny); g.lineTo(b[0] - nx, b[1] - ny); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  g.restore();
  HUD.label(g, text, (a[0] + b[0]) / 2 + nx * 4, (a[1] + b[1]) / 2 + ny * 4 - 10, 64, { color: '#FFFFFF', ink: INK, pop: ease.out(clamp(k * 2)) });
}
// the stopwatch at the top of the frame
export function stopwatch(g, s, k) {
  if (k <= 0) return;
  const m = Math.floor(s / 60), r = s - m * 60, txt = `${m}:${String(Math.floor(r)).padStart(2, '0')}.${Math.floor((r % 1) * 10)}`;
  HUD.label(g, txt, W / 2, 170, 150, { color: s >= 60 ? GOLD : '#FFFFFF', ink: INK, pop: ease.out(clamp(k * 3)) });
}

// ---- add ----------------------------------------------------------------------------------------------------------------------------
export function add(K) {
  const TL = K.TL, L = id => TL.byId.get(id);
  const HK = hollisKit(K), F2 = fight2D(K);
  // a point h (radians) ahead f, to the left l and at height y from p
  const rel = (p, h, f, l, y) => [p.x + f * Math.sin(h) + l * Math.cos(h), y, p.z + f * Math.cos(h) - l * Math.sin(h)];
  const R = a => V(...a);
  const toW = (a, x, y, z) => { const r = a.fig.root.position, cs = Math.cos(a.rot), sn = Math.sin(a.rot); return V(r.x + x * cs + z * sn, r.y + y, r.z - x * sn + z * cs); };
  const bump = (t, a, w) => (t < a || t > a + w ? 0 : Math.sin(Math.PI * (t - a) / w));

  // the field as the hook left it, the thousand at story time tau; o.clear: [[x, z, r]] keeps them out of a close shot
  const field = (c, tau, o = {}) => {
    const st = K.in(c, 'stadium', { near: o.near ?? 0.3, key: o.key }), th = theoAt(tau), cl = o.clear;
    const sp = K.afterHook(st, c.t, { spot: o.spot ?? 0, bus: 0.5, board: 1 });
    K.crowd((p, t, q, se) => { thousand(p, t, q, se, tau, th); if (cl && q.on !== false) for (const [x, z, r] of cl) if (Math.hypot(q.x - x, q.z - z) < r) { q.on = false; break; } });
    // the power of others: a burst where each of the scattered ones is hit
    for (const P of STRAYS) { if (P.tf > tau) break; if (tau - P.tf < 0.9) FX.burst(st.cloud, tau, V(P.F.x, 1.05, P.F.z), { t0: P.tf, n: 9, speed: 5, size: 0.42, life: 0.55, up: 0.6, heat: 1.3, cool: 4, seed: P.i, ink: 0 }); }
    // o.dust: a puff of dust where each one hits the grass (not inside the clear circles, where nobody is drawn)
    if (o.dust) for (const P of PLAN) { if (!P || P.kind === 2) continue; const a = tau - P.tf - 0.35; if (a < 0 || a > 0.9 || (cl && cl.some(([x, z, r]) => Math.hypot(P.F.x - x, P.F.z - z) < r))) continue;
      FX.burst(st.cloud, tau, V(P.F.x, 0.05, P.F.z), { t0: P.tf + 0.35, n: 4, speed: 2.4, size: 0.4, life: 0.85, up: 0.25, seed: P.i + 7 }); }
    return { st, sp: { ...sp, cheer: 0 }, th };
  };
  // Theo on his way at tau, hands out of his pockets at last (o.h, o.at: hold him somewhere else; o.pose: on top of the walk)
  const walker = (tau, face = 'deadpan', o = {}) => {
    const th = theoAt(tau), x = o.at ? o.at.x : th.x, z = o.at ? o.at.z : th.z, h = o.h ?? th.h;
    const a = K.theo.at(x, z, h / DEG).tilt(0, 0).face(face, o.fo), d = a.d;
    const k = o.stand ? 0 : clamp(th.s / 0.35) * clamp((WALK_T + 0.25 - tau) / 0.5);
    const P = mixPose(standPose(d, { lean: -1 }), walkPose(d, th.s / 1.2, { stride: 0.36, swing: 0.12, lean: 3 }), k);
    a.pose({ ...P, curlL: 0.5, curlR: 0.5, ...(o.pose || {}) }); K.hands(true);
    return { a, th: { ...th, x, z, h }, d };
  };
  // a comic figure going down backwards the way he was taught: down into a squat, back onto the grass, arms out to slap it, chin in
  const breakfall = (a, tau, at, hDeg, face = 'shock') => {
    const d = a.d, sh = A.dimsOf(d), sq = ease.inOut(clamp(tau / 0.3)), u = ease.inOut(clamp((tau - 0.22) / 0.45));
    const base = { ...standPose(d, { lean: 6 * sq }), hip: [0, d.hipH - 0.28 * sq * (1 - u), 0.06 * sq], kneeL: [0.2, 0, 1], kneeR: [-0.2, 0, 1],
      footL: [d.hipW + 0.04, d.ankleH, 0.06 + 0.25 * u], footR: [-d.hipW - 0.04, d.ankleH, 0.06 + 0.25 * u],
      handL: [sh.sx + 0.1 + 0.35 * u, sh.shY - 0.25 - 0.2 * u, 0.25 - 0.45 * u], handR: [-sh.sx - 0.1 - 0.35 * u, sh.shY - 0.25 - 0.2 * u, 0.25 - 0.45 * u],
      elbowL: [1, -0.3, 0], elbowR: [-1, -0.3, 0], curlL: 0.1, curlR: 0.1, palmL: [0, -1, 0], palmR: [0, -1, 0], head: [22 * u, 0, 0] };
    const hr = hDeg * DEG;
    a.at(at.x - Math.sin(hr) * 0.55 * u, at.z - Math.cos(hr) * 0.55 * u, hDeg, 0.16 * u).tilt(-86 * u, 0).face(face).pose(base);
    return a;
  };
  // thrown past him and down on his front (or his back): u 0..1, the whole body pivots at the feet
  const topple = (a, at, hDeg, u, dir = 1, face = 'shock') => {
    const d = a.d, sh = A.dimsOf(d), k = ease.in(clamp(u));
    a.at(at.x, at.z, hDeg, 0.15 * k).tilt(-dir * 88 * k, 0).face(face).pose({ ...standPose(d, { lean: 0 }), kneeL: [0.2, 0, 1], kneeR: [-0.2, 0, 1],
      footL: [d.hipW + 0.05, d.ankleH + 0.1 * k, 0.1], footR: [-d.hipW - 0.05, d.ankleH + 0.18 * k, -0.05],
      handL: [sh.sx + 0.45 * k, sh.shY - 0.1, 0.1 * dir], handR: [-sh.sx - 0.45 * k, sh.shY - 0.05, 0.1 * dir], elbowL: [1, -0.2, 0], elbowR: [-1, -0.2, 0], curlL: 0.2, curlR: 0.2, head: [dir * 18 * k, 0, 0] });
    return a;
  };
  // sitting on a stand seat (the step of row r; feet on the step below), facing the field
  const seated = (a, i, o = {}) => {
    const se = SEATS[i], d = a.d, Y = y => y - d.hipH + 0.5;      // a standing height in this sitting frame
    a.at(se.x, se.z, 0, se.y - 0.45).tilt(0, 0).face(o.face ?? 'idle', o.fo).pose({ ...standPose(d, { lean: o.lean ?? 8 }), hip: [0, 0.5, -0.04],
      footL: [d.hipW + 0.03, d.ankleH, 0.42], footR: [-d.hipW - 0.03, d.ankleH, 0.4], kneeL: [0.15, 0.3, 1], kneeR: [-0.15, 0.3, 1], ...(o.pose ? o.pose(Y, d) : {}) });
    return a;
  };
  const DEV = 789, MIA = 793, BRICK = 797;
  const devPose = (Y, d) => ({ handL: [0.1, Y(d.hipH + 0.3), 0.3], handR: [-0.1, Y(d.hipH + 0.3), 0.3], palmL: [-1, 0, 0], palmR: [1, 0, 0], curlL: 0.3, curlR: 0.3, elbowL: [1, -0.5, 0], elbowR: [-1, -0.5, 0], head: [10, 0, 0] });
  const miaPose = (sh, up) => Y => ({ handL: [0.1, Y(sh.shY - 0.36), 0.3], handR: [-0.04, Y(sh.shY - 0.33), 0.31], elbowL: [1, -0.6, 0], elbowR: [-1, -0.6, 0], curlL: 0.7, curlR: 0.8, head: [up ? 4 : 30, 0, 0] });
  const brickPose = sh => Y => ({ handL: [-0.13, Y(sh.shY - 0.3), 0.2], handR: [0.13, Y(sh.shY - 0.27), 0.22], elbowL: [1, -0.5, 0.4], elbowR: [-1, -0.5, 0.4], curlL: 0.6, curlR: 0.6, palmL: [0, 0, -1], palmR: [0, 0, -1], head: [-2, 0, 0] });
  // all three in their seats (o: which faces)
  const three = (o = {}) => {
    const dv = seated(K.dev, DEV, { face: o.dev ?? 'idle', pose: devPose });
    const tin = toW(dv, 0, 0.5 + 0.3 - 0.06, 0.3); K.give('lunch', HR.makeLunch, K.set.scene, [tin.x, tin.y, tin.z]);
    const msh = A.dimsOf(K.mia.d), m = seated(K.mia, MIA, { face: o.mia ?? 'focus', pose: miaPose(msh, o.miaUp) });
    const nb = toW(m, 0.03, msh.shY - K.mia.d.hipH + 0.5 - 0.33, 0.33), eye = m.w('headC');
    const book = K.give('notebook', HR.makeNotebook, K.set.scene, [nb.x, nb.y, nb.z], [0, 0, 0], 1.35); book.lookAt(eye);
    seated(K.brick, BRICK, { face: o.brick ?? { ...HR.STUDENT.warm }, lean: 2, pose: brickPose(A.dimsOf(K.brick.d)) });
    return { dv, m, tin, nb };
  };
  const replay = (name, n, a = 0, speed = 1) => {
    const fn = c => { const s = TL.shots.find(x => x.name === name); return TL.frame(Math.min(s.t0 + a + c.lt * speed, s.t1 - 0.01), c.f); };
    Object.defineProperty(fn, 'name', { value: n }); return fn;
  };

  // ---- 130  Your hands come out of your pockets. -------------------------------------------------------------------------------------
  // the hook's own shot, and then the hands, open, for the first time in the film
  const freeHands = c => {
    const { sp } = field(c, -14 + c.lt, { spot: 0, near: 0.2 });
    const a = K.theo.at(SPOT.x, SPOT.step, 90).tilt(0, 0).face(c.lt < 0.45 ? 'deadpan' : 'resolve'), d = a.d, k = ease.inOut(clamp((c.lt - 0.1) / 0.6));
    a.pose({ ...standPose(d, { lean: -2, armOut: 0.07 }), curlL: lerp(0.95, 0.35, k), curlR: lerp(0.95, 0.35, k) }); K.hands(true);
    const hp = a.w('wrR');
    K.cam(c, [hp.x + 0.35, 0.5, hp.z + 2.0], [hp.x - 0.1, 1.35, hp.z - 0.5], 36, { push: 0.07, shake: 0.03, decay: 5, from: 0.55 });
    return K.out(c, { blur: 4, range: 0.3 }, g => { F2.ring(g, K.px(a.w('wrR')), c.lt - 0.55, { r1: 520, life: 0.4, lw: 14 }); F2.ring(g, K.px(a.w('wrL')), c.lt - 0.6, { r1: 460, life: 0.4, lw: 12 }); }, { key: KEY, set: sp });
  };
  TL.line('l130', replay('handsOut', 'handsAgain', 0), 'pockets', freeHands);

  // ---- 131  A thousand heroes come down from the stands. ------------------------------------------------------------------------------
  // the hook's last shot goes on (the sky fills with them), then they hit the grass in two walls, north and south of him
  const landsAt = (st, i) => LEAP0 + st.hc.people[i].ph + 0.02 * SEATS[i].row + LEAP_T;
  const landing = c => {
    const tau = -8.9 + c.lt, { st, sp } = field(c, tau, { spot: 0 });
    walker(tau);
    for (let i = 500; i < 1000; i += 2) { const P = PLAN[i]; if (!P) continue; const tl = landsAt(st, i); if (tau > tl && tau < tl + 1.1) FX.burst(st.cloud, tau, V(P.L.x, 0.05, P.L.z), { t0: tl, n: 7, speed: 4.2, size: 0.62, life: 1.0, up: 0.2, seed: i }); }
    K.cam(c, [5.5, 1.1, 4.5], [-2.0, 1.4, -8.0], 40, { push: 0.05, shake: 0.03 + 0.09 * Math.exp(-Math.max(0, c.lt - 0.35) * 3) * (c.lt > 0.35 ? 1 : 0) });
    return K.out(c, {}, g => { F2.impact(g, c.t, c.t - c.lt + 0.35, V(-2.0, 1.0, -8.0), 17); }, { key: KEY, set: sp });
  };
  const leapSky = c => {
    const tau = -10.7 + c.lt, { sp } = field(c, tau, { spot: 0 });
    const a = K.theo.at(SPOT.x, SPOT.step, 90).tilt(0, 0).face('resolve'), d = a.d; a.pose({ ...standPose(d, { lean: -3 }), curlL: 0.95, curlR: 0.95 }); K.hands(true);
    K.cam(c, [2.0, 0.3, -0.15], [-0.4, 1.75, -2.2], 38, { push: 0.06, ease: ease.out, shake: 0.02 + 0.03 * clamp(c.lt / 0.8) });
    return K.out(c, {}, g => speedLines(g, W * 0.5, H * 0.62, { n: 70, inner: 0.55, reach: 0.7, alpha: 0.32 * clamp(c.lt / 0.3), seed: 31 + Math.floor(c.t * 15) }), { key: KEYR, set: sp });
  };
  TL.line('l131', leapSky, 'come', landing);

  // ---- 132  You have fought every one of them seven hundred and twenty times. You know what they will do before they have decided. --
  // over his shoulder: the wall of them closing in, a tag on every head
  const tagged = c => {
    const tau = -6.4 + c.lt, { sp, th } = field(c, tau, { spot: 0 });
    walker(tau);
    K.cam(c, [1.0, 6.2, 3.6], [-0.9, 0.4, -7.5], 42, { push: 0.06 });
    return K.out(c, {}, g => {
      const near = [];
      for (let i = 0; i < 1000; i++) {
        const s = standAt(i, tau); if (!s || s.down > 0) continue;
        const q = K.px(V(s.x, 2.2, s.z)); if (q[2] >= 1 || q[0] < 40 || q[0] > W - 40 || q[1] < 60 || q[1] > H - 40) continue;
        near.push({ q, i, d: Math.hypot(s.x - th.x, s.z - th.z) });
      }
      near.sort((a, b) => a.d - b.d);
      const shown = [];
      for (const n of near) { if (shown.length >= 24) break; if (shown.some(m => Math.hypot(m.q[0] - n.q[0], m.q[1] - n.q[1]) < 90)) continue; shown.push(n); }
      shown.forEach((n, r) => { const k = clamp((c.lt - 0.1 - r * 0.05) / 0.12); if (k > 0) HUD.label(g, '720', n.q[0], n.q[1], 46 + 30 * clamp(1 - n.d / 16), { color: '#FFFFFF', ink: INK, pop: ease.out(k) }); });
    }, { key: KEY, set: sp });
  };
  // every one of them: six faces, then twenty-four, then ninety-six
  const MUGS = ['s0', 's1', 's2', 's3', 's4', 's5'];
  K.preps.push(snap => {
    K.mugs = MUGS.map((n, j) => {
      const c0 = { lt: 0, dur: 1, u: 0, t: L('l132').t0, f: 0 }, { sp } = field(c0, -6, { clear: [[0, 6, 3]] });
      const a = K[n].at(0, 6, 180).tilt(0, 0).face(['fierce', 'strain', 'fierce', 'grin', 'strain', 'fierce'][j]), d = a.d;
      a.pose({ ...punchPose(d, 0), head: [-4, [-8, 6, -4, 8, -6, 4][j], 0] });
      const hd = a.w('headC');
      K.cam(c0, [hd.x + 0.12, hd.y + 0.03, hd.z - 0.9], [hd.x, hd.y - 0.04, hd.z], 30);
      return snap(K.out(c0, {}, null, { key: KEY, set: sp }), 480, 540, [(W - 960) / 2, 0, 960, 1080]);
    });
  });
  const mosaic = c => K.flat(c, '#0E0C14', g => {
    const T0 = [0, 0.5, 0.95], lv = c.lt < T0[1] ? 0 : c.lt < T0[2] ? 1 : 2;
    const zl = 1 + 0.14 * ease.out(clamp((c.lt - T0[lv]) / 0.4)) + 0.05 * c.u;      // each grid punches in
    g.save(); g.translate(W / 2, H / 2); g.scale(zl, zl); g.translate(-W / 2, -H / 2);
    // each grid is dealt over the one before it (never an empty frame between them)
    for (let l = Math.max(0, lv - 1); l <= lv; l++) {
      const cols = [3, 6, 12][l], rows = [2, 4, 8][l], cw = W / cols, ch = H / rows, gap = [6, 4, 2][l];
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
        const n = r * cols + q, j = (r * 5 + q * 3 + l) % 6, k = l < lv ? 1 : clamp((c.lt - T0[l] - n * [0.06, 0.01, 0.0025][l]) / 0.08 + 0.5);
        if (k <= 0) continue;
        g.save(); g.globalAlpha = k; cover(g, K.mugs[j], q * cw + gap, r * ch + gap, cw - 2 * gap, ch - 2 * gap, (r + q) % 2 === 1); g.restore();
        if (l < 2) HUD.label(g, '720', (q + 1) * cw - [78, 44][l], (r + 1) * ch - [48, 28][l], [70, 38][l], { color: '#FFFFFF', ink: RED, pop: l < lv ? 1 : ease.out(k) });
      }
    }
    g.restore();
    const fl = Math.max(0, ...[0.5, 0.95, 1.0].map(a => c.lt >= a ? 1 - (c.lt - a) / 0.1 : 0));      // two frames of white on each new grid and the title
    if (fl > 0) { g.save(); g.fillStyle = `rgba(255,255,255,${0.5 * fl})`; g.fillRect(0, 0, W, H); g.restore(); }
    const j = c.lt > 1.0 ? 20 * Math.exp(-(c.lt - 1.0) / 0.12) : 0, sr = srand(c.f * 7 + 3);
    if (c.lt > 1.0) HUD.title(g, '720 EACH', c.lt - 1.0, { x: W / 2 + j * (sr() - 0.5), y: H * 0.5 + j * (sr() - 0.5), size: 230 });
  });
  // the one in front of him: the dotted line is where his fist will go, drawn before he has decided to throw it
  const ONE = 's1', TP = -2.6, th0 = theoAt(TP), P1 = R(rel(th0, th0.h, 1.55, 0.08, 0)), H1 = th0.h / DEG + 180;
  const oneAt = (lt, k) => { const at = K[ONE].at(P1.x, P1.z, H1).tilt(0, 0), d = at.d; at.face(lt < 1.2 ? 'fierce' : 'strain').pose(punchPose(d, k)); return at; };
  const predict = c => {
    const tau = TP + c.lt, { sp } = field(c, tau, { spot: 0, clear: [[P1.x, P1.z, 1.7], [th0.x, th0.z, 1.3]] });
    const { a: th } = walker(tau, 'deadpan', { h: th0.h, at: th0, stand: true });
    const one = oneAt(c.lt, 0.3 * ease.in(clamp((c.lt - 2.0) / 0.4)));
    const hd = th.w('headC');
    K.cam(c, rel(hd, th0.h, -1.45, -0.55, hd.y + 0.22), [P1.x, 1.45, P1.z], 30, { push: 0.04 });
    return K.out(c, {}, g => {
      dotted(g, K.px(one.w('wrR')), K.px(hd), clamp((c.lt - 0.25) / 0.55), { bend: -0.22, n: '1' });
      dotted(g, K.px(one.w('anL')), K.px(R(rel(th0, th0.h, 0.25, 0.05, 0.75))), clamp((c.lt - 0.85) / 0.5), { bend: 0.3, n: '2' });
    }, { key: KEY, set: sp });
  };
  const decided = c => {
    const tau = TP + 2.41 + c.lt, { sp } = field(c, tau, { spot: 0, clear: [[P1.x, P1.z, 1.7], [th0.x, th0.z, 1.3]] });
    const k = ease.out(clamp(c.lt / 0.22)), slip = ease.inOut(clamp(c.lt / 0.16)), td = K.theo.d;
    walker(tau, 'deadpan', { h: th0.h, at: th0, stand: true, pose: { hip: [0, td.hipH - 0.03 * slip, -0.08 * slip], chest: [-16 * slip, 0, 0], head: [-8 * slip, 0, 0] } });
    const step = R(rel(th0, th0.h, 1.55 - 0.5 * k, 0.08, 0)), one = K[ONE].at(step.x, step.z, H1).tilt(0, 0).face('strain'); one.pose(punchPose(one.d, lerp(0.3, 1, k)));
    const mid = R(rel(th0, th0.h, 0.6, 0.04, 0));
    K.cam(c, rel(mid, th0.h, 0, -2.7, 1.45), [mid.x, 1.38, mid.z], 32, { shake: 0.05, decay: 6, from: 0.18 });
    return K.out(c, {}, g => {
      const p = K.px(one.w('wrR')), a = clamp(1 - Math.abs(c.lt - 0.22) / 0.12);
      if (a > 0 && p[2] < 1) { speedLines(g, p[0], p[1], { n: 40, inner: 0.12, reach: 0.5, alpha: 0.5 * a, seed: 41 + Math.floor(c.t * 30) }); burstStar(g, p[0], p[1], 70 * a, 43, { alpha: a }); }
    }, { key: KEY, set: sp });
  };
  TL.line('l132', tagged, 'seven', mosaic, 'you#2', predict, 'decided', decided);

  // ---- 133  You don't run. You walk. --------------------------------------------------------------------------------------------------
  const dontRun = c => {
    const tau = -1.6 + c.lt, { sp } = field(c, tau, { spot: 0, clear: [[3.2, -4.4, 1.6]] });
    walker(tau, 'deadpan', { h: Math.PI / 2, stand: true });
    K.cam(c, [3.2, 1.0, -4.4], [-0.6, 1.2, 1.0], 36, { push: 0.04, shake: 0.01 + 0.025 * c.u });
    return K.out(c, {}, g => speedLines(g, W * 0.42, H * 0.45, { n: 60, inner: 0.6, reach: 0.6, alpha: 0.22 * c.u, seed: 51 + Math.floor(c.t * 15) }), { key: KEY, set: sp });
  };
  const walk = c => {
    const tau = 0.3 + c.lt, t0 = theoAt(tau), cp = rel(t0, t0.h, 3.0, 0.3, 0.9), { sp } = field(c, tau, { spot: 0, clear: [[cp[0], cp[2], 1.8]] });      // nobody falls into the lens
    const { th } = walker(tau);
    K.cam(c, cp, [th.x, 1.25, th.z], 32);
    return K.out(c, {}, null, { key: KEY, set: sp });
  };
  TL.line('l133', dontRun, 'you#2', walk);

  // ---- 134  A touch on an elbow. A heel behind a heel. A shoulder turned one inch. ------------------------------------------------------
  // slow: he walks at half speed through each of them
  const elbow = c => {
    const tau = 3.0 + c.lt * 0.55, lt = c.lt, thx = theoAt(tau), h = thx.h;
    const s2a = R(rel(thx, h, 3.0, 1.2, 0)), s2b = R(rel(thx, h, 0.85, 0.72, 0)), s2c = R(rel(thx, h, -0.6, 1.3, 0));
    const { st, sp } = field(c, tau, { spot: 0, clear: [[thx.x, thx.z, 2.6]] });
    const tch = bump(lt, 0.42, 0.42), sh = A.dimsOf(K.theo.d);
    if (lt > 1.2) FX.burst(st.cloud, c.t, V(s2c.x, 0.05, s2c.z), { t0: c.t - lt + 1.2, n: 9, speed: 3.2, size: 0.5, life: 0.9, up: 0.2, seed: 61 });
    walker(tau, 'deadpan', { pose: { handL: [sh.sx + 0.25 * tch, sh.shY - 0.32 + 0.22 * tch, 0.03 + 0.4 * tch], elbowL: [1, -0.3, 0], curlL: [0.6, 0.05, 0.1, 0.9, 0.9], palmL: [0.4, 0, 1] } });
    const a = K.s2, d = a.d;
    if (lt < 0.62) {
      const u = clamp(lt / 0.5), p = s2a.clone().lerp(s2b, ease.out(u)); a.at(p.x, p.z, h / DEG + 180 - 25, 0).tilt(0, 0).face('fierce').pose(lt < 0.42 ? runPose(d, lt * 2.4) : punchPose(d, clamp((lt - 0.42) / 0.12)));
    } else {
      const u = clamp((lt - 0.62) / 0.6), p = s2b.clone().lerp(s2c, ease.out(u)); topple(a, p, h / DEG + 180 - 25 + 140 * ease.inOut(u), clamp((lt - 0.8) / 0.45), 1);
    }
    K.cam(c, rel(thx, h, 2.4, -0.6, 1.4), rel(thx, h, 0.5, 0.35, 1.2), 34, { shake: 0.045, decay: 5, from: 0.62 });
    return K.out(c, {}, g => { if (F2.impact(g, c.t, c.t - lt + 0.62, K.s2.w('elR'), 63)) return; if (lt < 0.62) F2.crackle(g, K.s2.w('wrR'), c.t, 1, { col: '120,200,255', n: 6, size: 0.3 }); if (tch > 0.6) { const [x, y] = K.px(K.s2.w('elR')); g.save(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 7; g.globalAlpha = tch; g.beginPath(); g.arc(x, y, 30 + 50 * (1 - tch), 0, TAU); g.stroke(); g.restore(); } }, { key: KEY, set: sp });
  };
  const heel = c => {
    const tau = 9.0 + c.lt * 0.6, lt = c.lt, thx = theoAt(9.0), h = thx.h;
    const P3 = R(rel(thx, h, 0.62, -0.1, 0)), CAM = rel(thx, h, 0.7, -2.4, 0.3);
    const { sp } = field(c, tau, { spot: 0, clear: [[thx.x, thx.z, 2.6], [CAM[0], CAM[2], 2.2]] });
    const k = ease.inOut(clamp((lt - 0.3) / 0.35)), push = ease.out(clamp((lt - 0.62) / 0.2)), sh = A.dimsOf(K.theo.d), d = K.theo.d;
    walker(tau, 'deadpan', { at: thx, h, stand: true, pose: { hip: [0, d.hipH - 0.05 * k, 0.12 * k], footR: [-d.hipW - 0.05, d.ankleH, 0.8 * k], footRotR: [0, -10, 0], kneeR: [-0.2, 0, 1],
      handR: [-sh.sx + 0.08, sh.shY - 0.22, 0.2 + 0.32 * push], palmR: [0, 0, 1], curlR: 0.15, elbowR: [-1, -0.3, 0], chest: [6 * k, 0, 0] } });
    const a = K.s3, ad = a.d;
    if (lt < 0.72) a.at(P3.x, P3.z, h / DEG + 180, 0).tilt(0, 0).face(lt < 0.5 ? 'fierce' : 'shock').pose(punchPose(ad, 0));
    else breakfall(a, (lt - 0.72) * 1.3, P3, h / DEG + 180, 'shock');
    const hb = (h / DEG + 180) * DEG; if (lt > 1.22) FX.burst(K.set.cloud, c.t, V(P3.x - Math.sin(hb) * 1.2, 0.05, P3.z - Math.cos(hb) * 1.2), { t0: c.t - lt + 1.22, n: 9, speed: 3.2, size: 0.5, life: 0.9, up: 0.2, seed: 65 });
    const ty = lerp(0.32, 0.8, ease.inOut(clamp((lt - 0.7) / 0.5)));
    K.cam(c, CAM, rel(thx, h, 0.7, 0, ty), 36, { shake: 0.04, decay: 5, from: 0.66 });
    return K.out(c, {}, g => { if (F2.impact(g, c.t, c.t - lt + 0.66, a.w('chest'), 67)) return; if (lt < 0.72) F2.crackle(g, a.w('wrR'), c.t, 1, { col: '255,140,60', n: 6, size: 0.3 }); }, { key: KEY, set: sp });
  };
  // the near miss slows almost to a stop: story time runs at 1 - 0.85 bump
  const ramp = lt => { const a = 0.7, w = 0.6, e = clamp((lt - a) / w); return lt - 0.85 * (w / Math.PI) * (1 - Math.cos(Math.PI * e)); };
  const shoulder = c => {
    const lt = ramp(c.lt), tau = 15 + lt * 0.8, thx = theoAt(15 + 0.6), h = thx.h;
    const { st, sp } = field(c, tau, { spot: 0, clear: [[thx.x, thx.z, 2.6]] });
    const turn = ease.inOut(clamp((lt - 0.45) / 0.25)), d = K.theo.d;
    const { a: th } = walker(tau, 'deadpan', { at: thx, h, stand: true, pose: { chest: [2, 14 * turn, 0], hipRot: [0, 5 * turn, 0], head: [0, -6 * turn, 0] } });
    const hd = th.w('headC'), a = K.s4, ad = a.d;
    const s4a = R(rel(thx, h, 2.2, -0.55, 0)), s4b = R(rel(thx, h, 0.62, -0.3, 0)), s4c = R(rel(thx, h, -1.4, 0.15, 0));
    let fist = null;
    if (lt < 0.95) { const u = clamp(lt / 0.55), p = s4a.clone().lerp(s4b, ease.out(u)); a.at(p.x, p.z, h / DEG + 180 + 10, 0).tilt(0, 0).face('fierce').pose(lt < 0.5 ? runPose(ad, lt * 2.2) : punchPose(ad, clamp((lt - 0.5) / 0.3))); fist = a.w('wrR'); }
    else { const u = clamp((lt - 0.95) / 0.7), p = s4b.clone().lerp(s4c, ease.out(u)); topple(a, p, h / DEG + 180 + 10, clamp((lt - 1.1) / 0.5), -1); }
    if (fist) FX.column(st.cloud, tau * 3, fist, { rate: 30, rise: 0.5, spread: 0.06, size: 0.2, life: 0.22, heat: 1.4, ink: 0, cool: 0.5, seed: 4, lean: [0, 0] });
    K.cam(c, rel(thx, h, 1.3, 0.5, hd.y + 0.02), [hd.x, hd.y - 0.04, hd.z], 28, { shake: 0.035, decay: 5, from: 1.32 });
    return K.out(c, {}, g => { if (fist) F2.ring(g, K.px(fist), c.lt - 0.72, { r1: 300, life: 0.5, lw: 9 }); if (fist) bracket(g, K.px(fist), K.px(R(rel(thx, h, 0.08, -0.17, hd.y - 0.12))), bump(c.lt, 0.75, 0.9) * 1.5, '1 INCH'); }, { key: KEY, set: sp });
  };
  TL.line('l134', elbow, 'a#2', heel, 'a#4', shoulder);

  // ---- 135  They fall the way you taught them to fall. Nobody is hurt. That is the frightening part. --------------------------------------
  const fallWay = c => {
    const tau = 22 + c.lt, { sp } = field(c, tau, { spot: 1, dust: true });
    walker(tau);
    const p0 = theoAt(22.6);
    K.cam(c, rel(p0, p0.h, -5, 3.2, 4.2), rel(p0, p0.h, 2.5, 0, 0.7), 34, { push: 0.04, shake: 0.012 });
    return K.out(c, {}, null, { key: KEY, set: sp });
  };
  // the Room, years ago: his own fall; then one of them on the grass, the same fall, the same frame
  const roomFall = c => {
    K.in(c, 'room', { near: 0.3 });
    HK.fall(c.lt + 0.05, 'back', 'resolve', V(0, 0, 0), 90);
    K.cam(c, [-0.3, 1.0, 3.4], [-0.3, 0.72, 0], 34);
    return K.out(c, { sat: 0.35, tint: [0.92, 0.96, 1.08] }, g => HUD.label(g, 'THE ROOM', 210, 110, 64, { color: '#FFFFFF', ink: INK }), { set: { door: 0, dim: 0 }, key: KEY });
  };
  const T5 = 26, th5 = theoAt(T5), H5 = th5.h / DEG + 180 + 25, P5 = R(rel(th5, th5.h, 1.2, 0.5, 0));
  const C5 = (() => { const hr = H5 * DEG, mid = V(P5.x - Math.sin(hr) * 0.8, 0, P5.z - Math.cos(hr) * 0.8); return { mid, cam: [mid.x - Math.cos(hr) * 3.4, 1.0, mid.z + Math.sin(hr) * 3.4] }; })();
  const fieldFall = c => {
    const tau = T5 + c.lt, { sp } = field(c, tau, { spot: 0, clear: [[P5.x, P5.z, 2.2], [C5.cam[0], C5.cam[2], 2.2]] });
    walker(tau);
    breakfall(K.s5, c.lt + 0.05, P5, H5, 'shock');
    if (c.lt > 0.6) FX.burst(K.set.cloud, c.t, V(C5.mid.x, 0.05, C5.mid.z), { t0: c.t - c.lt + 0.6, n: 10, speed: 3, size: 0.45, life: 0.9, up: 0.2, seed: 69 });
    K.cam(c, C5.cam, [C5.mid.x, 0.72, C5.mid.z], 34, { shake: 0.035, decay: 6, from: 0.6 });
    return K.out(c, {}, null, { key: KEY, set: sp });
  };
  // he sits up where he went down and looks himself over: nothing
  const unhurt = c => {
    const tau = T5 + 0.84 + c.lt, { sp } = field(c, tau, { spot: 0, clear: [[P5.x, P5.z, 2.6]] });
    walker(tau);
    const a = K.s5, d = a.d, sh = A.dimsOf(d), hr = H5 * DEG, at = V(P5.x - Math.sin(hr) * 0.95, 0, P5.z - Math.cos(hr) * 0.95), lk = ease.inOut(clamp((c.lt - 0.15) / 0.3));
    a.at(at.x, at.z, H5, 0.13 - d.hipH).tilt(0, 0).face(c.lt < 0.45 ? 'shock' : 'worry').pose({ ...standPose(d, { lean: -10 }), hip: [0, d.hipH, 0],
      footL: [0.13, d.hipH - 0.09, 0.62], footR: [-0.13, d.hipH - 0.09, 0.55], kneeL: [0.2, 1, 0.5], kneeR: [-0.2, 1, 0.5],
      handR: [-0.28, d.hipH - 0.1, -0.3], palmR: [0, -1, 0], curlR: 0.2, elbowR: [-1, -0.2, -0.5],
      handL: [0.1, sh.shY - 0.32 + 0.1 * lk, 0.2 + 0.12 * lk], palmL: [0, 1, 0.3], curlL: 0.3, elbowL: [1, -0.4, 0], head: [16 + 10 * lk, 8 * lk, 0] });
    const hd = a.w('headC');
    K.cam(c, [hd.x + Math.sin(hr) * 2.0 - Math.cos(hr) * 0.6, 0.55, hd.z + Math.cos(hr) * 2.0 + Math.sin(hr) * 0.6], [hd.x, hd.y - 0.3, hd.z], 34, { push: 0.04 });
    return K.out(c, {}, null, { key: KEY, set: sp });
  };
  // over his shoulder as he walks on: one of them still standing in front of him, and afraid
  const T6 = 31, th6 = theoAt(T6 + 1.0), P6 = R(rel(th6, th6.h, 2.6, 0.9, 0)), H6 = Math.atan2(th6.x - P6.x, th6.z - P6.z) / DEG;
  const frightening = c => {
    const tau = T6 + c.lt * 0.8, t6 = theoAt(tau), cp = rel(t6, t6.h, -0.8, 0.45, 0), { sp } = field(c, tau, { spot: 0, clear: [[P6.x, P6.z, 2.0], [cp[0], cp[2], 1.8]] });
    const { a: th } = walker(tau, 'deadpan');
    const back = 0.35 * ease.inOut(clamp(c.lt / c.dur)), hr = H6 * DEG, a = K.s0, d = a.d;
    a.at(P6.x - Math.sin(hr) * back, P6.z - Math.cos(hr) * back, H6, 0).tilt(0, 0).face(c.lt < 0.6 ? 'worry' : 'shock').pose({ ...standPose(d, { lean: -6 }), handL: [0.32, d.hipH + 0.35, 0.3], handR: [-0.3, d.hipH + 0.3, 0.32], curlL: 0.3, curlR: 0.3, elbowL: [1, -0.4, 0], elbowR: [-1, -0.4, 0], head: [6, 0, 0] });
    const hd = th.w('headC'), ah = a.w('headC');
    K.cam(c, rel(hd, theoAt(tau).h, -0.8, 0.45, hd.y + 0.1), [ah.x, ah.y - 0.05, ah.z], 22, { push: 0.06 });
    return K.out(c, { blur: 4, range: 0.3 }, null, { key: KEY, set: sp });
  };
  TL.line('l135', fallWay, 'you', roomFall, 'them', fieldFall, 'nobody', unhurt, 'that', frightening);

  // ---- 136  Three of them never left their seats. A boy with warm hands. A girl with a notebook. And one who sat down first. ------------
  const threeSeats = c => {
    const tau = 36 + c.lt, { sp } = field(c, tau, { spot: 1 });
    walker(tau); three();
    K.cam(c, [-7.0, 4.15, -33.7], [-15.2, 3.6, -35.1], 38, { push: 0.05 });
    return K.out(c, {}, null, { key: KEY, set: sp });
  };
  const warmHands = c => {
    const tau = 39 + c.lt, { sp } = field(c, tau, { spot: 1 });
    walker(tau); const { dv, tin } = three({ dev: c.lt < 0.8 ? 'idle' : 'warm' });
    const hd = dv.w('headC');
    K.cam(c, [hd.x + 0.55, hd.y - 0.12, hd.z + 1.25], [hd.x + 0.05, hd.y - 0.28, hd.z], 32, { push: 0.04 });
    return K.out(c, {}, g => { const [x, y] = K.px(V(tin.x, tin.y + 0.06, tin.z)); warmth(g, x, y, clamp(c.lt / 0.3), c.t); }, { key: KEY, set: sp });
  };
  const notebook = c => {
    const tau = 41 + c.lt, { sp } = field(c, tau, { spot: 1 });
    walker(tau); const { m } = three({ mia: 'focus', miaUp: c.lt > c.dur - 0.5 });
    const eye = m.w('headC');
    K.cam(c, [eye.x + 0.62, eye.y + 0.02, eye.z + 1.05], [eye.x + 0.25, eye.y - 0.16, eye.z], 34, { push: 0.04 });
    return K.out(c, {}, g => sketchPage(g, W * 0.72, H * 0.42, clamp((c.lt - 0.1) / 0.25), clamp((c.lt - 0.2) / (c.dur - 0.5))), { key: KEY, set: sp });
  };
  const satFirst = c => {
    const tau = 43 + c.lt, { sp } = field(c, tau, { spot: 1 });
    walker(tau); three({ brick: c.lt < 0.9 ? { ...HR.STUDENT.idle } : { ...HR.STUDENT.warm } });
    const hd = K.brick.w('headC');
    K.cam(c, [hd.x - 0.45, hd.y - 0.1, hd.z + 1.35], [hd.x, hd.y - 0.22, hd.z], 32, { push: 0.05 });
    return K.out(c, {}, null, { key: KEY, set: sp });
  };
  TL.line('l136', threeSeats, 'a', warmHands, 'a#2', notebook, 'and', satFirst);

  // ---- 137  Sixty seconds. Nine hundred and ninety-three on the grass. ------------------------------------------------------------------
  const sixty = c => {
    const tau = 56.2 + c.lt, { sp } = field(c, tau, { spot: 1 });
    const { th } = walker(tau);
    K.cam(c, rel(th, th.h, 1.4, -0.9, 0.38), rel(th, th.h, 0.3, 0, 0.35), 40, { shake: 0.03, decay: 5, from: 0.84 });
    return K.out(c, {}, g => { stopwatch(g, Math.min(60, 58.95 + c.lt * 1.25), clamp(c.lt / 0.1)); const a = clamp(1 - Math.abs(c.lt - 0.9) / 0.15); if (a > 0) glint(g, W / 2 + 150, 120, 150 * a, a, 0.3); }, { key: KEY, set: sp });
  };
  const trail = c => {
    const tau = 57 + c.lt, { sp } = field(c, tau, { spot: 0, near: 1, dust: true });
    walker(tau);
    const k = ease.inOut(clamp(c.lt / c.dur));
    const p0 = [BOY.x + 2.8, 1.6, BOY.z + 2.2], p1 = [BOY.x + 15, 26, BOY.z + 13], t0 = [BOY.x - 2.5, 0.9, BOY.z - 2.5], t1 = [-7, 0, -3];
    K.cam(c, p0.map((v, i) => lerp(v, p1[i], k)), t0.map((v, i) => lerp(v, t1[i], k)), lerp(40, 38, k));
    const n = Math.round(993 * ease.out(clamp((c.lt - 0.05) / 1.5)));
    return K.out(c, {}, g => {
      HUD.label(g, n.toLocaleString('en-US'), W * 0.5, H * 0.17, 190, { color: '#FFFFFF', ink: INK, pop: ease.out(clamp(c.lt / 0.15)) });
      if (c.lt > 1.6) HUD.label(g, 'ON THE GRASS', W * 0.5, H * 0.29, 60, { color: GOLD, ink: INK, pop: ease.out(clamp((c.lt - 1.6) / 0.15)) });
    }, { key: KEY, set: sp });
  };
  TL.line('l137', sixty, 'nine', trail);

  // ---- 138  One left. -------------------------------------------------------------------------------------------------------------------
  const oneLeft = c => {
    const tau = 60 + c.lt, { sp } = field(c, tau, { spot: 1 });
    const { a: th, th: t } = walker(tau);
    const ch = Math.atan2(BOY.x - CRANE_AT.x, BOY.z - CRANE_AT.z) / DEG, cr = K.crane.at(CRANE_AT.x, CRANE_AT.z, ch).tilt(0, 0).face('stern');
    cr.pose({ ...standPose(cr.d, { lean: -2 }), curlL: 0.8, curlR: 0.8 });
    const hd = th.w('headC'), ct = cr.w('chest');
    K.cam(c, rel(hd, t.h, -1.3, -0.45, hd.y + 0.05), [ct.x, ct.y + 0.15, ct.z], 26, { push: 0.08 });
    return K.out(c, { blur: 4, range: 0.3 }, g => F2.aura(g, cr, c.t, 0.7 * ease.inOut(clamp((c.lt - 0.25) / 0.8)), { n: 16 }), { key: KEYR, set: sp });
  };
  TL.line('l138', oneLeft);

  // ---- sound ------------------------------------------------------------------------------------------------------------------------
  const shot = name => { const x = TL.shots.find(q => q.name === name && q.id >= 'l130' && q.id <= 'l138'); if (!x) throw new Error('sound: no shot ' + name); return x; };
  const at = (name, dt = 0) => shot(name).t0 + dt, len = name => shot(name).t1 - shot(name).t0;
  const fx = (t, sfx, o = {}) => K.cues.push({ t: +Math.max(0, t).toFixed(3), sfx, ...o });
  const END = L('l138').cutOut, r = srand(130);
  // the music drives the whole chapter (tools/sound.py music_walk, 120 bpm: the march falls on his steps)
  const mk = x => +(x - at('handsAgain')).toFixed(3);
  fx(at('handsAgain'), 'music', { id: 'walk', to: END, marks: {
    pockets: mk(TL.wordTime('l130', 'pockets')), leap: mk(at('leapSky')), land: mk(at('landing', 0.9)), mosaic: mk(at('mosaic', 1.0)), run: mk(at('dontRun')),
    walk: mk(at('walk', 0.1)), elbow: mk(at('elbow', 1.2)), heel: mk(at('heel', 1.2)), slow: mk(at('shoulder', 0.72)), shoulder: mk(at('shoulder', 1.9)),
    fall: mk(at('fallWay', 0.1)), fright: mk(at('frightening')), seats: mk(at('threeSeats')), sixty: mk(at('sixty', 0.1)), grass: mk(TL.wordTime('l137', 'grass')),
    one: mk(at('oneLeft')) } });
  fx(at('handsAgain'), 'air', { to: END, gain: 0.3, seed: 230 });
  fx(at('handsAgain', 0.15), 'inhale', { dur: 0.9, gain: 0.5 }); fx(at('handsAgain', 0.7), 'swish', { gain: 0.3, seed: 231 });
  fx(at('freeHands', 0.25), 'heart', { gain: 0.6 });
  fx(at('leapSky'), 'whoosh', { dur: 1.0, f0: 300, f1: 1600, gain: 0.6, seed: 232 });
  for (let i = 0; i < 18; i++) fx(at('landing', 0.35 + i * 0.065 + r() * 0.03), 'thud', { gain: 0.35 + 0.4 * r(), seed: 40 + i });
  fx(at('landing', 0.9), 'boom', { gain: 0.5 });
  for (let i = 0; i < 14; i++) fx(at('tagged', 0.12 + i * 0.09), 'blip', { gain: 0.18, seed: 60 + i });
  for (let i = 0; i < 6; i++) fx(at('mosaic', i * 0.06), 'click', { gain: 0.35, seed: 70 + i });
  fx(at('mosaic', 0.5), 'odometer', { dur: 0.9, gain: 0.3 }); fx(at('mosaic', 1.0), 'thud', { gain: 0.8, seed: 79 }); fx(at('mosaic', 1.01), 'slap', { gain: 0.5 });
  fx(at('predict', 0.1), 'heart', { gain: 0.5 }); fx(at('predict', 0.9), 'heart', { gain: 0.45 });
  fx(at('predict', 0.25), 'scribble', { dur: 0.55, gain: 0.25 }); fx(at('predict', 0.85), 'scribble', { dur: 0.5, gain: 0.25 });
  fx(at('decided', 0.05), 'whoosh', { dur: 0.3, f0: 600, f1: 2400, gain: 0.55, seed: 233 });
  for (let i = 0; i < 10; i++) fx(at('dontRun', i * 0.12 + r() * 0.05), 'step', { gain: 0.3 + 0.2 * r(), seed: 90 + i });
  for (const s of ['walk', 'fallWay', 'sixty', 'trail']) for (let t = 0.1; t < len(s); t += 0.5) fx(at(s, t), 'step', { gain: 0.5, seed: 100 + Math.round(t * 10) });
  fx(at('elbow', 0.5), 'tap', { gain: 0.6 }); fx(at('elbow', 0.6), 'whoosh', { dur: 0.4, f0: 500, f1: 1500, gain: 0.4, seed: 234 }); fx(at('elbow', 1.2), 'thud', { gain: 0.8, seed: 120 });
  fx(at('heel', 0.45), 'step', { gain: 0.7, seed: 121 }); fx(at('heel', 0.72), 'swish', { gain: 0.4, seed: 122 }); fx(at('heel', 1.2), 'thud', { gain: 0.85, seed: 123 }); fx(at('heel', 1.21), 'slap', { gain: 0.4 });
  fx(at('shoulder', 0.1), 'flame', { dur: 0.9, gain: 0.5, seed: 235 }); fx(at('shoulder', 0.72), 'freeze', { gain: 0.35 }); fx(at('shoulder', 1.45), 'whoosh', { dur: 0.35, f0: 400, f1: 1800, gain: 0.5, seed: 236 });
  fx(at('shoulder', 1.9), 'thud', { gain: 0.8, seed: 124 });
  for (let i = 0; i < 6; i++) fx(at('fallWay', 0.1 + i * 0.17 + r() * 0.05), 'thud', { gain: 0.3 + 0.3 * r(), seed: 125 + i });
  fx(at('roomFall'), 'rewind', { dur: 0.25, gain: 0.3 }); fx(at('roomFall', 0.6), 'slap', { gain: 0.6 });
  fx(at('fieldFall', 0.6), 'slap', { gain: 0.6 }); fx(at('fieldFall', 0.62), 'thud', { gain: 0.6, seed: 131 });
  fx(at('unhurt', 0.3), 'pat', { gain: 0.5 }); fx(at('unhurt', 0.55), 'pat', { gain: 0.45 });
  fx(at('frightening'), 'heart', { gain: 0.55 }); fx(at('frightening', 0.75), 'heart', { gain: 0.55 }); fx(at('frightening', 1.5), 'heart', { gain: 0.5 });
  for (let i = 0; i < 8; i++) fx(at('threeSeats', 0.2 + i * 0.28 + r() * 0.1), 'thud', { gain: 0.15 + 0.1 * r(), seed: 140 + i });
  fx(at('warmHands', 0.1), 'steam', { dur: len('warmHands') - 0.1, gain: 0.25 });
  fx(at('notebook', 0.2), 'scribble', { dur: 1.0, gain: 0.35 });
  fx(at('satFirst', 0.85), 'creak', { gain: 0.4 });
  fx(at('sixty', 0.84), 'ring', { n: 1, gain: 0.6 });
  fx(at('oneLeft', 0.2), 'heart', { gain: 0.7 }); fx(at('oneLeft', 0.95), 'heart', { gain: 0.7 });
}
