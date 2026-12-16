// VI · What hands know (lines 084-092): evening again. Theo sits where he always sits; Hollis mops where he always mops and does not
// know him. Then the hand goes to the pocket and the token comes over the shoulder; Theo catches it; Hollis never noticed he threw it.
// The chalk: 1953, a surgeon takes out the part of H.M.'s brain that makes new memories; years later he learns to draw in a mirror,
// better every day, and every day sure he has never tried it. They can wipe what a man knows, not what his hands know. So Theo stops
// learning how to lose and starts teaching them how to win, wrong. Sixty-one years and a thousand students.
import { V, A, HUD, CH, HR, W, H, TAU, clamp, lerp, ease, pulse, srand, standPose, glint } from './kit.js';
import { HO, HOH, TS, EVE, wipeLine, hollisKit } from './hollis.js';

const KEY = [-0.7, 0.45, 0.55], KEYR = [0.7, 0.45, 0.55], BOARD = '#27332F', GOLD = '#FFD33A', RED = '#E0392F', PINK = '#FF8FA3', INK = '#2A2C3A';

// ---- 2D pieces --------------------------------------------------------------------------------------------------------------------
// a coloured chalk stroke (CH draws only in white): pts revealed up to prog, a little wobble
function cline(g, pts, color, w = 9, prog = 1, alpha = 0.95) {
  const n = Math.floor((pts.length - 1) * clamp(prog)); if (n < 1) return;
  g.save(); g.strokeStyle = color; g.globalAlpha = alpha; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
  for (let i = 0; i <= n; i++) { const [x, y] = pts[i]; i ? g.lineTo(x + Math.sin(i * 2.7) * 1.2, y + Math.cos(i * 3.1) * 1.2) : g.moveTo(x, y); }
  g.stroke(); g.restore();
}
const ring = (cx, cy, rx, ry, a0 = -2.6, turns = 1.08, n = 64) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + i / n * TAU * turns, w = 1 + 0.04 * Math.sin(i * 0.8); return [cx + rx * w * Math.cos(a), cy + ry * w * Math.sin(a)]; });
// a five-pointed star, point up: R outer, r inner radius
const starPts = (cx, cy, R, r) => Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; return [cx + q * Math.cos(a), cy + q * Math.sin(a)]; });
// the line a man draws round the star he only sees in a mirror: along the middle of the track, off it by amp (and on day one, off the
// track altogether three times)
function trace(cx, cy, amp, seed, big = 0) {
  const mid = starPts(cx, cy, 165, 68), rs = srand(seed), a = rs() * TAU, b = rs() * TAU, bumps = [rs(), rs(), rs()], out = [];
  for (let s = 0; s < 10; s++) for (let j = 0; j < 16; j++) {
    const t = (s * 16 + j) / 160, [x0, y0] = mid[s], [x1, y1] = mid[s + 1], u = j / 16, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
    let o = amp * (0.6 * Math.sin(TAU * t * 7 + a) + 0.4 * Math.sin(TAU * t * 17 + b));
    for (const q of bumps) o += big * Math.exp(-((t - q) ** 2) / 0.0006);
    out.push([x0 + dx * u - (dy / L) * o, y0 + dy * u + (dx / L) * o]);
  }
  out.push(out[0]); return out;
}
// a white speech bubble with two lines in ink
function bubble(g, x, y, l1, l2, k) {
  if (k <= 0) return;
  const s = lerp(0.4, 1, ease.out(clamp(k * 1.6))) * (1 + 0.08 * Math.sin(clamp(k * 1.6) * Math.PI)), w = 330, h = 128;
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = clamp(k * 4);
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 40); g.moveTo(-60, h / 2 - 4); g.lineTo(-96, h / 2 + 46); g.lineTo(-18, h / 2 - 4); g.fill(); g.stroke();
  g.fillStyle = '#FFFFFF'; g.fillRect(-58, h / 2 - 10, 38, 12);
  g.fillStyle = INK; g.textAlign = 'center'; g.font = '46px Marker'; g.fillText(l1, 0, -8); g.fillText(l2, 0, 42);
  g.restore();
}

// 1953: a head in profile (looking left), the brain in it, and deep and low the small curl that makes new memories (pink).
// o: draw (0..1), cut (0..1: ringed red, then gone, a dashed ghost left), label (0..1: arrow and words), zoom (0..1 into the head)
function hm(g, o) {
  const cx = W * 0.62, cy = H * 0.5, rx = 250, ry = 240, d = o.draw;
  g.save();
  if (o.zoom) { const z = 1 + 0.42 * ease.inOut(o.zoom), fx = cx + 30, fy = cy + 40; g.translate(fx, fy); g.scale(z, z); g.translate(-fx, -fy); }
  if (!o.zoom || o.zoom < 0.5) {      // the year, left, leaves the frame as the head comes close
    g.save(); g.globalAlpha = 1 - clamp((o.zoom || 0) * 2);
    CH.write(g, '1953', W * 0.2, H * 0.3, { size: 200, prog: clamp(d * 2.2) });
    CH.write(g, 'H.M.', W * 0.2, H * 0.5, { size: 86, prog: clamp(d * 2.2 - 0.7) });
    g.restore();
  }
  const sk = CH.arc(cx, cy - 30, rx, ry, 0.55, -Math.PI - 0.32, 48), f0 = sk[sk.length - 1];
  const face = [[0, 0], [-22, 46], [-66, 112], [-18, 134], [-28, 168], [-12, 186], [-26, 206], [-4, 250], [58, 282], [150, 292], [168, 400]].map(([x, y]) => [f0[0] + x, f0[1] + y]);
  const b0 = sk[0], back = [b0, [b0[0] - 8, b0[1] + 80], [b0[0] - 26, b0[1] + 200]];
  CH.lines(g, [sk, face, back], { prog: clamp(d * 1.6 - 0.15), w: 10, seed: 3 });
  const bp = clamp(d * 1.8 - 0.75);
  if (bp > 0) {
    CH.loop(g, cx + 20, cy - 70, rx * 0.74, ry * 0.6, { prog: bp, w: 7, seed: 5, tilt: 0.06 });
    CH.lines(g, [CH.curve([cx - 100, cy - 150], [cx - 20, cy - 100], [cx + 40, cy - 175]), CH.curve([cx + 60, cy - 70], [cx + 120, cy - 20], [cx + 175, cy - 95]), CH.curve([cx - 130, cy - 50], [cx - 60, cy], [cx - 10, cy - 40])], { prog: bp, w: 6, seed: 9 });
  }
  // the curl: a seahorse lying low in the middle of the brain
  const hx = cx + 30, hy = cy + 40, curl = [...Array.from({ length: 24 }, (_, i) => { const t = i / 23, a = lerp(-0.3, 4.4, t), r = lerp(44, 12, t); return [hx + r * Math.cos(a), hy + r * Math.sin(a) * 0.82]; })];
  const tail = [[hx + 44, hy - 4], [hx + 80, hy - 30], [hx + 118, hy - 22]], cut = o.cut || 0, gone = clamp(cut * 2.2 - 1.1);
  const pk = clamp(d * 2 - 1.2);
  if (pk > 0 && gone < 1) { g.save(); g.globalAlpha = 1 - gone; cline(g, curl, PINK, 13, pk); cline(g, tail, PINK, 13, pk); g.restore(); }
  if (gone > 0) { g.save(); g.globalAlpha = gone; g.setLineDash([16, 14]); cline(g, curl, '#C9D3CC', 5, 1, 0.8); cline(g, tail, '#C9D3CC', 5, 1, 0.8); g.restore(); }
  if (cut > 0) cline(g, ring(hx + 30, hy - 6, 120, 78), RED, 10, clamp(cut * 2.2));
  if (o.label > 0) {
    // top left of the zoomed frame, clear of the face (lower down the words ran over the lines of his neck); the arrow into the ring
    CH.arrow(g, [cx - 340, cy - 175], [hx - 100, hy - 10], { prog: clamp(o.label * 2), w: 8, bend: 0.2 });
    CH.write(g, 'MAKES NEW', cx - 555, cy - 192, { size: 60, prog: clamp(o.label * 4 - 1) });
    CH.write(g, 'MEMORIES', cx - 555, cy - 125, { size: 60, prog: clamp(o.label * 4 - 2) });
  }
  g.restore();
}

// the mirror test: the eye sees the star only in the mirror; a board hides the hand that draws it
function mirrorRig(g, k) {
  const p = s => clamp(k * 3 - s);
  CH.write(g, 'YEARS LATER', W * 0.2, H * 0.14, { size: 72, prog: p(0) });
  const mx0 = W * 0.42, mx1 = W * 0.72, my0 = H * 0.16, my1 = H * 0.5, mcx = (mx0 + mx1) / 2, mcy = (my0 + my1) / 2;
  // the table, the mirror on its stand, the star in it upside down
  CH.lines(g, [[[W * 0.08, H * 0.86], [W * 0.92, H * 0.86]], [[mx0, my0], [mx1, my0], [mx1, my1], [mx0, my1], [mx0, my0]], [[mcx, my1], [mcx, H * 0.6]]], { prog: p(0.2), w: 9, seed: 2 });
  const inv = (pts, cx, cy) => pts.map(([x, y]) => [x, 2 * cy - y]);
  CH.lines(g, [inv(starPts(mcx, mcy, 110, 46), mcx, mcy), inv(starPts(mcx, mcy, 80, 33), mcx, mcy)], { prog: p(0.8), w: 5, seed: 4 });
  CH.write(g, 'MIRROR', W * 0.86, H * 0.2, { size: 60, prog: p(1) }); CH.arrow(g, [W * 0.84, H * 0.25], [mx1 + 20, H * 0.3], { prog: p(1.1), w: 7, bend: 0.2 });
  // the paper on the table with the star, flat; the board over it; the hand with a pencil coming in under the board
  const sx = W * 0.57, sy = H * 0.8, flat = pts => pts.map(([x, y]) => [x, sy + (y - sy) * 0.32]);
  CH.lines(g, [flat(starPts(sx, sy, 140, 58)), flat(starPts(sx, sy, 104, 43))], { prog: p(0.6), w: 5, seed: 6 });
  CH.lines(g, [[[W * 0.36, H * 0.68], [W * 0.8, H * 0.68]], [[W * 0.36, H * 0.7], [W * 0.8, H * 0.7]]], { prog: p(1), w: 9, seed: 8 });
  for (let i = 0; i < 9; i++) CH.line(g, [[W * 0.38 + i * 90, H * 0.68], [W * 0.38 + i * 90 + 40, H * 0.7]], { prog: p(1.3), w: 4, seed: 30 + i });
  CH.lines(g, [[[W * 0.94, H * 0.95], [W * 0.75, H * 0.82], [W * 0.62, H * 0.795]]], { prog: p(1.5), w: 12, seed: 10 });
  // the eye, and what it sees: the mirror
  const ex = W * 0.18, ey = H * 0.42;
  CH.lines(g, [CH.curve([ex - 70, ey], [ex, ey - 50], [ex + 70, ey]), CH.curve([ex - 70, ey], [ex, ey + 50], [ex + 70, ey])], { prog: p(0.4), w: 8, seed: 12 });
  if (p(0.5) > 0) { g.save(); g.fillStyle = '#F6F2E8'; g.globalAlpha = p(0.5); g.beginPath(); g.arc(ex + 18, ey, 20, 0, TAU); g.fill(); g.restore(); }
  CH.dashes(g, [[ex + 90, ey - 10], [mx0 - 20, mcy]], { prog: p(1.2), w: 6, dash: 26, gap: 20 });
}

// three days of it: the track (two outlines), his line wobbling less every day; bub (0..1): on every day, the same words
function dayPanels(g, k, bub) {
  const X = [W * 0.19, W * 0.5, W * 0.81], y0 = H * 0.56, AMP = [26, 11, 3], BIG = [70, 0, 0];
  X.forEach((x, i) => {
    const pk = clamp(k * 2.4 - i * 0.7); if (pk <= 0) return;
    CH.lines(g, [[[x - 270, y0 - 300], [x + 270, y0 - 300], [x + 270, y0 + 360], [x - 270, y0 + 360], [x - 270, y0 - 300]]], { prog: clamp(pk * 2.5), w: 6, seed: 20 + i });
    CH.write(g, 'DAY ' + (i + 1), x, y0 + 318, { size: 66, prog: clamp(pk * 2.5 - 0.3) });
    CH.lines(g, [starPts(x, y0 + 40, 195, 82), starPts(x, y0 + 40, 136, 56)], { prog: clamp(pk * 2.5 - 0.5), w: 4, seed: 30 + i });
    cline(g, trace(x, y0 + 40, AMP[i], 40 + i, BIG[i]), PINK, 7, clamp(pk * 1.5 - 0.45));
  });
  X.forEach((x, i) => bubble(g, x + 60, y0 - 210, 'NEVER TRIED', 'THIS BEFORE.', clamp(bub * 3 - i)));
}

// the playbook: how to win (Hog's punch lands, every time); wrong: the stamp, and the front foot all his weight is on, ringed
function playbook(g, k, wrong) {
  const p = s => clamp(k * 2.5 - s);
  CH.write(g, 'HOW TO WIN', W * 0.5, H * 0.15, { size: 120, prog: p(0) });
  const hx = W * 0.34, hy = H * 0.52;
  CH.stick(g, { head: [hx + 60, hy - 230], r: 60, neck: [hx + 48, hy - 166], hip: [hx - 10, hy + 70], hands: [[hx + 360, hy - 160], [hx + 80, hy - 50]], feet: [[hx + 190, hy + 330], [hx - 170, hy + 310]] }, { prog: p(0.3), w: 13, seed: 3 });
  const tx = W * 0.7, ty = H * 0.56;
  CH.stick(g, { head: [tx + 40, ty - 190], r: 42, neck: [tx + 32, ty - 146], hip: [tx + 16, ty + 40], hands: [[tx - 30, ty - 30], [tx + 60, ty - 20]], feet: [[tx - 30, ty + 280], [tx + 70, ty + 280]] }, { prog: p(0.7), w: 9, seed: 7 });
  CH.lines(g, [[[tx - 50, ty - 250], [tx - 10, ty - 210]], [[tx - 60, ty - 200], [tx - 14, ty - 196]], [[tx - 40, ty - 150], [tx - 8, ty - 176]]], { prog: p(1.1), w: 7, seed: 11 });
  CH.write(g, 'IT LANDS', tx + 120, ty - 300, { size: 64, prog: p(1.3) });
  if (wrong > 0) {
    cline(g, ring(hx + 190, hy + 318, 130, 62), RED, 11, clamp(wrong * 2.5));
    HUD.stamp(g, 'WRONG', W * 0.5, H * 0.52, clamp(wrong * 4), { size: 230, rot: -0.14 });
  }
}

export function add(K) {
  const TL = K.TL, L = id => TL.byId.get(id), T = (id, w) => (w ? TL.wordTime(id, w) : L(id).t0);
  const HK = hollisKit(K), { toW, hollis, sheen, token, tokTrail, tokGlint } = HK;
  const roomEve = (c, hands = false) => { const rm = K.in(c, 'room', { near: 0.3 }); K.hands(hands); return rm; };
  const SIT = TS, SH = 14, FRONT = V(Math.sin(SH * Math.PI / 180), 0, Math.cos(SH * Math.PI / 180)), LEFT = V(FRONT.z, 0, -FRONT.x);
  // Theo on the floor where he always sits, cross-legged, facing the old man's back. o: lean, pose (on top), face
  const sitTheo = (face = 'deadpan', o = {}) => {
    const th = K.theo, d = th.d, Y = y => y + d.hipH - 0.16;
    th.at(SIT.x, SIT.z, SH, 0.16 - d.hipH).tilt(0, 0).face(face).pose({ ...standPose(d, { lean: o.lean ?? 6 }), hip: [0, d.hipH, 0], footL: [-0.12, d.hipH - 0.08, 0.36], footR: [0.12, d.hipH - 0.06, 0.3],
      kneeL: [1, 0.4, 0.4], kneeR: [-1, 0.4, 0.4], footRotL: [0, 0, 60], footRotR: [0, 0, -60], handL: [0.17, Y(0.3), 0.26], handR: [-0.17, Y(0.3), 0.26], curlL: 0.5, curlR: 0.5,
      elbowL: [1, -0.3, 0], elbowR: [-1, -0.3, 0], head: [-6, 0, 0], ...(o.pose || {}) });
    return th;
  };

  // ---- 084  Evening. You sit where you always sit. He mops where he always mops, and does not know you. -------------------------------
  const evening = c => {
    roomEve(c, true); hollis(c.t); sitTheo();
    K.cam(c, [-3.6, 1.5, 2.8], [0.2, 0.75, -0.7], 40, { push: 0.05 });
    return K.out(c, {}, g => { sheen(g, c.t); HUD.title(g, 'EVENING', c.lt - 0.05, { y: H * 0.13, size: 100, out: c.dur - 0.3 }); }, { set: EVE, key: KEY });
  };
  const sitSpot = c => {
    roomEve(c, true); hollis(c.t); const th = sitTheo('deadpan'), hd = th.w('headC');
    const cam = SIT.clone().addScaledVector(FRONT, 1.9).addScaledVector(LEFT, -0.7); cam.y = 0.8;
    K.cam(c, cam.toArray(), [SIT.x, 0.62, SIT.z], 38, { push: 0.04 });
    return K.out(c, {}, null, { set: EVE, key: KEYR });
  };
  const mopsAlways = c => {
    roomEve(c, true); hollis(c.t, { face: 'kind' }); sitTheo();
    K.cam(c, [-0.3, 0.45, 3.4], [0.62, 0.95, 1.24], 44, { push: 0.03 });
    return K.out(c, {}, g => sheen(g, c.t, { alpha: 0.35 }), { set: EVE, key: KEY });
  };
  // he stops, turns round, looks at the boy on the floor the way you look at a stranger, polite, and nods
  const turnK = c => ease.inOut(clamp((c.lt - 0.02) / 0.42));
  const stranger = c => {
    roomEve(c, true); const k = turnK(c), nod = pulse(c.lt, 0.6, 0.25);
    hollis(c.t, { amp: 0, lean: 0, h: lerp(HOH, 190, k), face: 'kind' });
    sitTheo('deadpan');
    const cam = SIT.clone().addScaledVector(FRONT, -0.15).addScaledVector(LEFT, -0.5); cam.y = 1.0;
    K.cam(c, cam.toArray(), [HO.x, 1.42 - 0.03 * nod, HO.z], 24, { push: 0.03 });
    return K.out(c, {}, null, { set: EVE, key: KEYR });
  };
  const theoLook = c => {
    roomEve(c, true); hollis(c.t, { amp: 0, lean: 0, h: 190, face: 'kind' });
    const th = sitTheo({ ...K.theo.faces.deadpan, lookY: 0.35, lookX: 0.15 }, { pose: { head: [-14, 4, 0] } }), hd = th.w('headC');
    const cam = hd.clone().addScaledVector(FRONT, 0.8).addScaledVector(LEFT, 0.26); cam.y += 0.02;
    K.cam(c, cam.toArray(), [hd.x, hd.y + 0.02, hd.z], 32, { push: 0.04 });
    return K.out(c, {}, null, { set: EVE, key: KEY });
  };
  TL.line('l084', evening, 'where', sitSpot, 'he', mopsAlways, 'and', stranger, 'know', theoLook);

  // ---- 085  Then his hand goes to his pocket, and a token comes over his shoulder. ---------------------------------------------------
  // the right hand leaves the pole, goes into the pocket, comes out with the token; then it flicks it back over the shoulder
  const T85 = T('l085'), P0 = T85 + 0.1, P1 = P0 + 0.45, P2 = P1 + 0.3, P3 = P2 + 0.35;
  const TR = T('l085', 'shoulder') - 0.1, HIT = T('l086', 'catch') + 0.05;
  const fistK = t => (t < P0 ? 0 : t < TR - 0.3 ? ease.inOut(clamp((t - P0) / 0.35)) : 1 - clamp((t - TR + 0.3) / 0.3));
  const pocketK = t => (t < P2 ? ease.inOut(clamp((t - P0) / (P1 - P0))) : 1 - ease.inOut(clamp((t - P2) / (P3 - P2))));
  const tossK = t => clamp((t - TR + 0.3) / 0.6);
  const hollisT = (t, face = 'kind') => hollis(t, { amp: 0.6, fist: fistK(t), pocket: pocketK(t), toss: tossK(t), curl: 0.9, face });
  const inHand = () => { const w = K.hollis.w('wrR'), o = toW(K.hollis, -0.86, 0, 0.51).sub(toW(K.hollis, 0, 0, 0)); return V(w.x + 0.035 * o.x, w.y - 0.07, w.z + 0.035 * o.z); };
  const tokenInHand = (t, s = 1.4) => { if (t < P2 + 0.1 || t >= TR) return null; const p = inHand(); K.give('token', HR.makeToken, K.set.scene, [p.x, p.y, p.z], [0.3, 0.6, 0], s); return p; };
  const pocketHand = c => {
    roomEve(c, true); hollisT(c.t); sitTheo(); const p = tokenInHand(c.t, 2.1);
    const w = K.hollis.w('wrR'), cam = toW(K.hollis, -1.1, 0.95, 0.4);
    K.cam(c, cam.toArray(), [w.x, w.y - 0.04, w.z], 28, { push: 0.04 });
    return K.out(c, {}, g => { if (p) tokGlint(g, p, 40, c.t < P2 + 0.5 ? 1 : 0.6); }, { set: EVE, key: KEYR });
  };
  // the catch: where his hand will be when it closes on the token (his right, by his ear)
  let FC = null;
  const catchK = t => ease.out(clamp((t - HIT + 0.16) / 0.14));
  const catchPose = (t, face = 'deadpan') => {
    const d = K.theo.d, sh = A.dimsOf(d), ku = catchK(t);
    return sitTheo(face, { pose: { head: [-4, 14 * ku, 0], handR: [lerp(-0.17, -0.3, ku), lerp(d.hipH + 0.14, sh.headY + 0.06, ku), lerp(0.26, 0.12, ku)], elbowR: [-1, -0.4, 0],
      palmR: ku > 0.5 ? [0, 0, 1] : undefined, fingersR: ku > 0.5 ? [0, 1, 0] : undefined, curlR: t > HIT ? 1 : lerp(0.5, 0.2, ku) } });
  };
  const handPt = () => { const w = K.theo.w('wrR'); return V(w.x, w.y + 0.06, w.z + 0.02); };
  const catchPt = () => { if (!FC) { catchPose(HIT + 1); FC = handPt(); } return FC; };
  const flight = (c, o = {}) => { const R = HK.toW(K.hollis, -A.dimsOf(K.hollis.d).sx - 0.04, A.dimsOf(K.hollis.d).shY + 0.24, -0.14); return { R, p: c.t < TR ? tokenInHand(c.t) : token(c.t, R, catchPt(), TR, HIT, { arc: 0.16, stick: handPt, ...o }) }; };
  const overShoulder = c => {
    roomEve(c, true); hollisT(c.t, 'kind'); catchPt(); catchPose(c.t); const { R, p } = flight(c, { scale: 2.2 });
    K.cam(c, [-2.3, 1.05, -0.3], [0.25, 0.95, -0.25], 40, { push: 0.04 });
    return K.out(c, {}, g => { tokTrail(g, c.t, R, catchPt(), TR, HIT, { arc: 0.16 }); tokGlint(g, p, 34); }, { set: EVE, key: KEY });
  };
  TL.line('l085', pocketHand, 'and', overShoulder);

  // ---- 086  You catch it. He never noticed he threw it. ----------------------------------------------------------------------------
  const caught = c => {
    roomEve(c, true); hollisT(c.t); catchPt(); const th = catchPose(c.t, c.t > HIT + 0.15 ? 'resolve' : 'deadpan'), hd = th.w('headC'), tau = c.t - HIT;
    const { p } = flight(c);
    const cam = hd.clone().addScaledVector(LEFT, 0.8).addScaledVector(FRONT, 0.85); cam.y += 0.04;
    K.cam(c, cam.toArray(), hd.clone().addScaledVector(LEFT, -0.14).toArray(), 32, { push: 0.03 });
    return K.out(c, {}, g => { if (tau < 0.05) tokGlint(g, p, 20, 0.8); if (tau >= 0 && tau < 0.12) { const [x, y] = K.px(handPt()); glint(g, x, y, 90, 1); } }, { set: EVE, key: KEY });
  };
  // he mops on, calm; behind him the boy on the floor turns the token over in his hand
  const neverNoticed = c => {
    roomEve(c, true); hollis(c.t, { face: 'kind' });
    const d = K.theo.d, Y = y => y + d.hipH - 0.16;
    sitTheo('resolve', { pose: { handR: [-0.06, Y(0.66), 0.3], elbowR: [-1, -0.5, 0], palmR: [0, 1, 0], fingersR: [0, 0, 1], curlR: 0.35, head: [14, 0, 0] } });
    const hp = handPt(); K.give('token', HR.makeToken, K.set.scene, [hp.x, hp.y, hp.z], [1.3, 0.4, 0], 1.5);
    K.cam(c, [-0.6, 1.3, 3.8], [0.35, 1.0, -0.1], 40, { push: 0.03 });
    return K.out(c, {}, g => { sheen(g, c.t); tokGlint(g, hp, 22, 0.55 + 0.35 * Math.sin(c.t * 5)); }, { set: EVE, key: KEYR });
  };
  TL.line('l086', caught, 'he', neverNoticed);

  // ---- 087  In nineteen fifty-three, a surgeon removed the part of a man's brain that makes new memories. -----------------------------
  const y1953 = c => K.flat(c, BOARD, g => hm(g, { draw: clamp(0.2 + c.lt / 1.6) }));
  const removed = c => K.flat(c, BOARD, g => hm(g, { draw: 1, zoom: clamp(c.lt / 0.6), cut: clamp((c.lt - 0.15) / 0.9), label: clamp((c.lt - c.word('makes') + 0.15) / 0.6) }));
  TL.line('l087', y1953, 'removed', removed);

  // ---- 088  Years later, they taught him to draw in a mirror. He got better every day. Every day he swore he had never tried it before.
  const mirror = c => K.flat(c, BOARD, g => mirrorRig(g, clamp(0.15 + c.lt / 1.9)));
  const better = c => K.flat(c, BOARD, g => dayPanels(g, clamp(0.12 + c.lt / 1.5), 0));
  const never = c => K.flat(c, BOARD, g => dayPanels(g, 1, clamp((c.lt - 0.1) / 1.5)));
  TL.line('l088', mirror, 'he', better, 'every#2', never);

  // ---- 089  They can wipe what a man knows. They cannot wipe what his hands know. ----------------------------------------------------
  // the line comes down over his face and leaves white; on his hands it stops, and they go on mopping
  const wipeMind = c => {
    // from under his chin (at eye level the cap hides his eyes as he mops); grave: the kind smile under the white moustache read as bared teeth
    roomEve(c, true); hollis(c.t, { face: 'grave', amp: 0.8 }); sitTheo();
    const hd = K.hollis.w('headC'), nk = K.hollis.w('neck');
    K.cam(c, [hd.x - 0.2, hd.y - 0.38, hd.z + 0.95], [hd.x, hd.y - 0.08, hd.z], 30, { push: 0.03 });
    const [, ny] = K.px(nk), y = lerp(-20, ny + 30, ease.inOut(clamp((c.lt - 0.1) / 1.0)));
    return K.out(c, {}, g => wipeLine(g, (y + 20) / (H + 40)), { set: EVE, key: KEY });
  };
  const handsKnow = c => {
    roomEve(c, true); const { hl } = hollis(c.t, { face: 'kind' }); sitTheo();
    const hand = hl.w('wrL');
    K.cam(c, [1.03, 1.25, 2.8], [0.55, 1.05, 0.85], 38, { push: 0.03 });      // on the line from the boy through him: his body hides the boy
    const [, hy] = K.px(hand), stop = hy - 70, y = Math.min(lerp(-20, stop + 60, ease.inOut(clamp((c.lt - 0.05) / 0.75))), stop) + (c.lt > 0.8 ? 6 * Math.sin(c.lt * 40) * Math.exp(-(c.lt - 0.8) * 3) : 0);
    return K.out(c, {}, g => {
      wipeLine(g, (y + 20) / (H + 40));
      HUD.label(g, '"HANDS REMEMBER."', W * 0.76, H * 0.78, 84, { pop: clamp((c.lt - c.word('hands') + 0.05) / 0.2), color: GOLD, rot: -0.04 });
    }, { set: EVE, key: KEYR });
  };
  TL.line('l089', wipeMind, 'they#2', handsKnow);

  // ---- 090  So you stop learning how to lose. -----------------------------------------------------------------------------------------
  // up on his feet, the token shut in his fist; LEARNING HOW TO LOSE, struck through
  const stopLose = c => {
    roomEve(c, false); hollis(c.t, { face: 'kind' });      // the left hand stays in the pocket, only the fist shows
    // the fist comes up in front of his chest, knuckles to the camera (at his side, seen from the thumb, it read as a pointing hand)
    const th = K.theo, d = th.d, up = ease.out(clamp((c.lt + 0.1) / 0.4)), hy = d.hipH + d.spine;
    th.at(SIT.x, SIT.z, SH).tilt(0, 0).face('resolve').pose({ ...K.pocket({ lean: -2 }), head: [-8, 0, 0], curlR: 1,
      handR: [lerp(-0.21, -0.12, up), lerp(d.hipH + 0.04, hy - 0.06, up), lerp(0.1, 0.25, up)], elbowR: [-1, -0.7, -0.1], fingersR: [0.15, 0.25, 1], palmR: [1, 0.1, 0] });
    th.raw.pockets(false, 'R'); K.fist('R');
    const cam = SIT.clone().addScaledVector(FRONT, 1.45).addScaledVector(LEFT, 0.25); cam.y = 0.55;
    K.cam(c, cam.toArray(), [SIT.x, 1.3, SIT.z], 38, { push: 0.04 });
    const st = clamp((c.lt - c.word('stop') - 0.05) / 0.35);
    return K.out(c, {}, g => {
      HUD.label(g, 'LEARNING HOW TO LOSE', W * 0.5, H * 0.14, 90, { pop: clamp(c.lt / 0.15 + 0.3) });
      if (st > 0) { g.save(); g.strokeStyle = RED; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * 0.5 - 410, H * 0.14 - 4); g.lineTo(W * 0.5 - 410 + 820 * st, H * 0.14 - 4 - 20 * st); g.stroke(); g.restore(); }      // from the label's left edge
    }, { set: EVE, key: KEY });
  };
  TL.line('l090', stopLose);

  // ---- 091  You start teaching them how to win. Wrong. --------------------------------------------------------------------------------
  const teachWin = c => K.flat(c, BOARD, g => playbook(g, clamp(0.15 + c.lt / 1.4), 0));
  const wrong = c => K.flat(c, BOARD, g => playbook(g, 1, clamp(c.lt / 0.25)));
  TL.line('l091', teachWin, 'wrong', wrong);

  // ---- 092  You have sixty-one years and a thousand students. -------------------------------------------------------------------------
  // the Room by day, days going by like a strobe round him; then the thousand in the stands
  const sixtyOne = c => {
    K.in(c, 'room', { near: 0.3 }); K.hands(false);
    K.theo.at(0, 0, 180).tilt(0, 0).face('resolve').pose(K.pocket({ lean: -1 }));
    const a = lerp(-0.45, 0.05, c.lt / c.dur), cyc = 0.5 + 0.5 * Math.sin(c.lt * 11);
    K.cam(c, [3.0 * Math.sin(a), 1.5, -3.0 * Math.cos(a)], [0, 1.12, 0], 36);
    const n = Math.round(61 * ease.inOut(clamp((c.lt - 0.1) / (c.dur - 0.35))));
    return K.out(c, {}, g => HUD.label(g, n + (n === 1 ? ' YEAR' : ' YEARS'), W * 0.5, H * 0.15, 150, { color: GOLD, pop: clamp(c.lt / 0.12 + 0.3) }), { set: { door: 0.5 + 0.5 * Math.sin(c.lt * 7), dim: cyc }, key: KEY });
  };
  const thousand = c => {
    K.in(c, 'stadium', { near: 0.5 });
    const u = ease.inOut(clamp(c.lt / c.dur)), x = lerp(-6, 5, u);
    K.cam(c, [x, 2.5, 27.2], [x * 0.4, 5.2, 37], 32);
    return K.out(c, {}, g => HUD.label(g, '1,000 STUDENTS', W * 0.5, H * 0.15, 140, { color: GOLD, pop: clamp((c.lt - 0.05) / 0.15) }), { key: KEY });
  };
  TL.line('l092', sixtyOne, 'and', thousand);

  // ---- sound ------------------------------------------------------------------------------------------------------------------------
  const shot = name => { const x = TL.shots.find(q => q.name === name && q.id >= 'l084' && q.id <= 'l092'); if (!x) throw new Error('sound: no shot ' + name); return x; };
  const at = (name, dt = 0) => shot(name).t0 + dt, len = name => shot(name).t1 - shot(name).t0, wd = (id, w) => TL.wordTime(id, w);
  const fx = (t, sfx, o = {}) => K.cues.push({ t: +Math.max(0, t).toFixed(3), sfx, ...o });
  const END = L('l092').cutOut;
  // the Room in the evening: air, the mop (one swish a stroke) wherever he mops
  fx(at('evening'), 'air', { to: at('y1953') + 0.2, gain: 0.55, seed: 198 }); fx(at('wipeMind') - 0.2, 'air', { to: at('teachWin') + 0.2, gain: 0.5, seed: 199 });
  const mopping = [[at('evening'), at('stranger')], [at('pocketHand'), at('y1953')], [at('wipeMind'), at('teachWin')]];
  for (const [a, b] of mopping) for (let t = Math.ceil(a * 1.1) / 1.1; t < b - 0.1; t += 1 / 1.1) fx(t - 0.12, 'swish', { gain: 0.15, seed: 310 + Math.round(t * 7) % 40, pan: 0.2 });
  fx(at('stranger', 0.1), 'step', { gain: 0.3, seed: 412 }); fx(at('stranger', 0.45), 'step', { gain: 0.3, seed: 415 }); fx(at('stranger', 0.95), 'tap', { gain: 0.25 });
  // the pocket, the token out, over the shoulder, caught
  fx(P0 + 0.3, 'foil', { gain: 0.3 }); fx(P2 + 0.15, 'tap', { gain: 0.3 }); fx(P2 + 0.2, 'shing', { f: 2600, gain: 0.25 });
  fx(TR - 0.05, 'whoosh', { dur: HIT - TR + 0.05, f0: 900, f1: 2600, gain: 0.3, seed: 44 }); fx(HIT, 'pat', { gain: 0.9 }); fx(HIT + 0.03, 'chime', { gain: 0.5 });
  // the chalk: 1953, the part that is gone; the mirror; three days; the same words three times
  fx(at('y1953', 0.05), 'scribble', { dur: 1.2, gain: 0.5 }); fx(at('y1953', 1.3), 'scribble', { dur: 0.8, seed: 3, gain: 0.45 });
  fx(at('removed', 0.2), 'scribble', { dur: 0.5, seed: 4, gain: 0.5 }); fx(at('removed', 0.65), 'zap', { dur: 0.5, gain: 0.25, seed: 227 }); fx(wd('l087', 'makes') - 0.1, 'scribble', { dur: 0.6, seed: 5, gain: 0.45 });
  fx(at('mirror', 0.05), 'scribble', { dur: 1.6, seed: 6, gain: 0.5 });
  for (let i = 0; i < 3; i++) fx(at('better', 0.05 + i * 0.45), 'scribble', { dur: 0.5, seed: 7 + i, gain: 0.45 });
  for (let i = 0; i < 3; i++) fx(at('never', 0.1 + i * 0.5), 'blip', { gain: 0.45 });
  // the wipe that stops at the hands
  fx(at('wipeMind', 0.1), 'rewind', { dur: 1.0, gain: 0.45 }); fx(at('wipeMind', 0.15), 'zap', { dur: 0.9, gain: 0.22, seed: 228 });
  fx(at('handsKnow', 0.05), 'rewind', { dur: 0.75, gain: 0.4, seed: 48 }); fx(at('handsKnow', 0.8), 'buzz', { gain: 0.35 }); fx(wd('l089', 'hands') - 0.02, 'shing', { f: 1500, gain: 0.55 });
  // up; struck through; the playbook and the stamp
  fx(at('stopLose', 0.02), 'thud', { gain: 0.45, seed: 20 }); fx(wd('l090', 'stop') + 0.05, 'scribble', { dur: 0.35, seed: 13, gain: 0.55 });
  fx(at('teachWin', 0.05), 'scribble', { dur: 1.2, seed: 14, gain: 0.5 }); fx(at('wrong', 0.02), 'thud', { gain: 0.9, seed: 21 }); fx(at('wrong', 0.03), 'slap', { gain: 0.6 });
  // the years go by; the thousand
  fx(at('sixtyOne', 0.1), 'odometer', { dur: len('sixtyOne') - 0.3, gain: 0.55 }); for (let t = at('sixtyOne', 0.1); t < at('thousand'); t += 0.14) fx(t, 'tick', { gain: 0.5 });
  fx(at('thousand'), 'murmur', { to: END, gain: 0.5 }); fx(at('thousand', 0.02), 'boom', { gain: 0.4 });
  // music: the evening keys; the chalk; the choir for the hands; plucked strings for the plan; the clock for the years
  fx(at('evening'), 'music', { id: 'lofi', to: at('y1953') + 0.1 });
  fx(at('y1953'), 'music', { id: 'mystery', to: at('wipeMind') + 0.1 });
  fx(at('wipeMind'), 'music', { id: 'after', to: at('teachWin') + 0.1 });
  fx(at('teachWin'), 'music', { id: 'pizz', to: at('sixtyOne') + 0.05 });
  fx(at('sixtyOne'), 'music', { id: 'hook', to: END });
}
