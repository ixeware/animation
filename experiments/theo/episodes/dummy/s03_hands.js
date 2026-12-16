// III · Hands remember (lines 042-059): Mr. Hollis mops the Room after hours and never looks up. A dodge is a defect and a defect
// gets wiped, so he teaches Theo to lose on purpose: one way to fall each evening, and every evening the token over his shoulder,
// until Theo catches it blind. Then the chalk on reading the body, a thousand of them by spring, and the three Theo lets hit him right.
import { V, A, HUD, CH, FX, HR, W, H, DEG, TAU, clamp, lerp, smooth, ease, pulse, srand, rr, HALL, standPose, walkPose, speedLines, burstStar, glint } from './kit.js';

const KEY = [-0.7, 0.45, 0.55], KEYR = [0.7, 0.45, 0.55], BOARD = '#27332F', GREEN = '#7CFFB0', GOLD = '#FFD33A';
const SEPIA = { sat: 0.25, tint: [1.08, 0.98, 0.82], contrast: 0.96 };

// ---- 2D pieces --------------------------------------------------------------------------------------------------------------------
// an index card from the Room's archive: the Target of 1986, a faded photo of a boy in the bib
function fileCard(g, k, typed) {
  if (k <= 0) return;
  g.save(); g.translate(W * 0.5, H * 0.52 + 60 * (1 - ease.out(clamp(k)))); g.rotate(-0.035); g.globalAlpha = clamp(k * 3);
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-596, -326, 1200, 660); g.fillStyle = '#EFE4C8'; g.fillRect(-600, -330, 1200, 660);
  g.strokeStyle = 'rgba(190,80,70,0.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-600, -228); g.lineTo(600, -228); g.stroke();
  g.strokeStyle = 'rgba(110,130,170,0.3)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-600, -150 + i * 78); g.lineTo(600, -150 + i * 78); g.stroke(); }
  // the photo: sepia, a white room, a thin boy with his hands at his sides and a target on his chest
  g.save(); g.translate(-330, 40); g.rotate(0.04); g.fillStyle = '#F7F1E2'; g.fillRect(-200, -230, 400, 470);
  const gr = g.createLinearGradient(0, -200, 0, 190); gr.addColorStop(0, '#D8C6A0'); gr.addColorStop(1, '#B89E74'); g.fillStyle = gr; g.fillRect(-176, -206, 352, 380);
  g.strokeStyle = 'rgba(90,64,36,0.35)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-176, 80 + i * 18); g.lineTo(176, 80 + i * 18 + (i - 2.5) * 22); g.stroke(); }
  g.fillStyle = '#5A4128'; g.beginPath(); g.arc(0, -96, 34, 0, TAU); g.fill(); g.fillRect(-14, -66, 28, 22);
  g.beginPath(); g.moveTo(-58, -46); g.lineTo(58, -46); g.lineTo(46, 64); g.lineTo(-46, 64); g.closePath(); g.fill(); g.fillRect(-42, 60, 32, 104); g.fillRect(10, 60, 32, 104);
  g.fillRect(-76, -40, 20, 100); g.fillRect(56, -40, 20, 100);
  g.fillStyle = '#E9DCC0'; g.fillRect(-34, -30, 68, 70); g.strokeStyle = '#5A4128'; g.lineWidth = 5; g.beginPath(); g.arc(0, 2, 22, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 2, 9, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,248,230,0.25)'; g.fillRect(-176, -206, 120, 380);
  g.restore();
  g.fillStyle = '#2A2C3A'; g.font = '52px Elite'; g.textAlign = 'left';
  g.fillText('ROOM 0  ·  TARGET FILE', -560, -258);
  const L = ['NAME:    R. HOLLIS', 'YEAR:    1986', 'LASTED:  365 DAYS', 'STATUS:  RETIRED'];
  g.font = '50px Elite'; L.forEach((ln, i) => { const n = Math.floor(ln.length * clamp(typed - i)); if (n > 0) g.fillText(ln.slice(0, n), -70, -110 + i * 104); });
  g.restore();
}
// the handbook: two rules typed on a page, the stamp lands on the first
function handbook(g, k, a, b, st) {
  if (k <= 0) return;
  g.save(); g.translate(W * 0.5, H * 0.52 + 50 * (1 - ease.out(clamp(k)))); g.rotate(0.025); g.globalAlpha = clamp(k * 3);
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-616, -386, 1240, 780); g.fillStyle = '#F7F3E6'; g.fillRect(-620, -390, 1240, 780);
  g.fillStyle = '#B03A30'; g.fillRect(-620, -390, 1240, 14);
  g.fillStyle = '#2A2C3A'; g.textAlign = 'center'; g.font = '64px Anton'; g.fillText('TARGET HANDBOOK', 0, -290); g.font = '34px Elite'; g.fillText('Room 0  ·  Harbor Hill Academy  ·  rev. 1961', 0, -232);
  g.strokeStyle = '#2A2C3A'; g.lineWidth = 3; g.beginPath(); g.moveTo(-540, -200); g.lineTo(540, -200); g.stroke();
  const R = [['§ 14', 'A Target that dodges', 'is DEFECTIVE.'], ['§ 15', 'A defective Target', 'is RECALIBRATED.']];
  g.textAlign = 'left';
  R.forEach(([n, l1, l2], i) => {
    const p = i ? b : a; if (p <= 0) return; const y = -100 + i * 260;
    g.globalAlpha = clamp(k * 3) * clamp(p * 4); g.fillStyle = '#B03A30'; g.font = '60px Anton'; g.fillText(n, -540, y + 30);
    g.fillStyle = '#2A2C3A'; g.font = '62px Elite'; const s1 = l1.slice(0, Math.floor(l1.length * clamp(p * 2))), s2 = l2.slice(0, Math.floor(l2.length * clamp(p * 2 - 1))); g.fillText(s1, -380, y); g.fillText(s2, -380, y + 80);
  });
  g.globalAlpha = clamp(k * 3); g.restore();
  if (st > 0) HUD.stamp(g, 'DEFECTIVE', W * 0.69, H * 0.855, st, { size: 100, rot: -0.12 });
}
// a counter that rolls down: what the Room has put in him
function rolldown(g, n, k, x, y) {
  if (k <= 0) return;
  HUD.label(g, 'ROUNDS IN YOU', x, y - 200, 74, { pop: k, color: '#FFFFFF' });
  HUD.label(g, n.toLocaleString('en-US'), x, y, 220, { pop: k, color: n > 0 ? GOLD : '#FF6B5B' });
}
// a chalk bar chart: how long each Target lasted
function tenure(g, c, kBars, kGap) {
  const X0 = 520, Y0 = 235, ROW = 100, MAX = 960;
  const rows = [['1961', 6], ['1972', 2], ['1986', 365, true], ['1994', 11], ['2003', 4], ['2015', 23], ['YOU', 41, 'you']];
  CH.write(g, 'HOW LONG A TARGET LASTS', W / 2, 140, { size: 70, prog: clamp(c.lt / 0.5) });
  rows.forEach(([yr, days, hi], i) => {
    const y = Y0 + i * ROW, p = clamp((kBars - i * 0.08) / 0.5), len = MAX * Math.min(1, days / 365) * ease.out(p);
    CH.write(g, yr, X0 - 60, y + 18, { size: 54, align: 'right', prog: clamp(p * 3), rot: 0 });
    if (len > 4) { g.save(); g.fillStyle = hi === true ? 'rgba(255,211,58,0.75)' : hi === 'you' ? 'rgba(255,140,60,0.7)' : 'rgba(246,242,232,0.55)'; g.fillRect(X0, y - 22, len, 50); g.restore(); CH.line(g, [[X0, y - 22], [X0 + len, y - 22], [X0 + len, y + 28], [X0, y + 28]], { w: 5, seed: i + 3 }); }
    if (p > 0.6) CH.write(g, hi === true ? '365 DAYS' : days + ' D', X0 + len + 24, y + 18, { size: hi === true ? 58 : 44, align: 'left', rot: 0, prog: clamp((p - 0.6) * 3) });
  });
  if (kGap > 0) {
    const y = Y0 + 6 * ROW + 70, x1 = X0 + MAX * 41 / 365;
    CH.write(g, 'HOLLIS', X0 + 160, Y0 + 2 * ROW + 20, { size: 56, prog: kGap, rot: 0 });
    CH.dashes(g, [[x1, y], [X0 + MAX, y]], { w: 6, prog: kGap }); CH.line(g, [[x1, y - 26], [x1, y + 26]], { w: 6, prog: kGap }); CH.line(g, [[X0 + MAX, y - 26], [X0 + MAX, y + 26]], { w: 6, prog: kGap, seed: 4 });
    CH.write(g, 'NOBODY CLOSE', (x1 + X0 + MAX) / 2, y + 80, { size: 60, prog: clamp(kGap * 1.4 - 0.3) });
  }
}
// a top-down chalk plan: you at A, the fall to B, their aim swings to B
function plan(g, c, kMove, kAim, kHalf) {
  const A0 = [W * 0.36, H * 0.66], B0 = [W * 0.6, H * 0.6], E = [W * 0.5, H * 0.17];
  const at = [lerp(A0[0], B0[0], ease.inOut(kMove)), lerp(A0[1], B0[1], ease.inOut(kMove))];
  CH.loop(g, E[0], E[1], 46, 46, { prog: clamp(c.lt / 0.3), w: 8, tilt: 0 }); CH.write(g, 'THEM', E[0] + 150, E[1] + 16, { size: 52, prog: clamp(c.lt / 0.4), rot: 0 });
  g.save(); g.globalAlpha = 1 - 0.6 * kMove; CH.loop(g, A0[0], A0[1], 40, 40, { prog: clamp(c.lt / 0.3), w: 6, tilt: 0 }); g.restore();
  CH.write(g, 'YOU', A0[0], A0[1] + 100, { size: 52, prog: clamp(c.lt / 0.4) });
  if (kMove > 0) { CH.arrow(g, [A0[0] + 50, A0[1] - 10], [B0[0] - 60, B0[1] + 6], { prog: kMove, w: 7, bend: 0.2 }); CH.loop(g, at[0], at[1], 40, 40, { w: 8, tilt: 0 }); }
  const aimTo = [lerp(A0[0], B0[0], ease.inOut(kAim)), lerp(A0[1], B0[1], ease.inOut(kAim))];
  CH.dashes(g, [[E[0], E[1] + 50], aimTo], { w: 6, dash: 30, gap: 22, prog: clamp(c.lt / 0.5) });
  if (kAim > 0.8) { const k = clamp((kAim - 0.8) * 5); g.save(); g.strokeStyle = '#FF6B5B'; g.lineWidth = 7; g.globalAlpha = k; g.beginPath(); g.arc(B0[0], B0[1], 70, 0, TAU); g.moveTo(B0[0] - 95, B0[1]); g.lineTo(B0[0] + 95, B0[1]); g.moveTo(B0[0], B0[1] - 95); g.lineTo(B0[0], B0[1] + 95); g.stroke(); g.restore(); CH.write(g, 'WHERE YOU CHOSE', B0[0] + 300, B0[1] + 130, { size: 50, prog: k }); }
  CH.write(g, '0.5 s EARLY', W * 0.2, H * 0.3, { size: 76, prog: kHalf });
}
// the cricket board: a bowler mid-stride, a batter, a timeline under them. o: { draw, play, moved, cross, body, zoom }
function cricket(g, o) {
  const bx = W * 0.27, by = H * 0.5, tx = W * 0.75, ty = H * 0.5;
  g.save(); if (o.zoom) { const z = 1 + 0.45 * ease.inOut(o.zoom); g.translate(bx, by); g.scale(z, z); g.translate(-bx, -by + 40 * ease.inOut(o.zoom)); }
  const HB = [bx + 120, by - 300], ball = o.play < 0.62 ? HB : [lerp(HB[0], tx - 70, clamp((o.play - 0.62) / 0.3)), lerp(HB[1], by - 40, clamp((o.play - 0.62) / 0.3))];
  // the bowler: front leg braced, the bowling arm over the top, the other arm pulled down
  CH.stick(g, { head: [bx + 10, by - 190], r: 44, neck: [bx + 8, by - 140], hip: [bx - 10, by + 40], hands: [HB, [bx + 100, by - 40]], feet: [[bx + 110, by + 250], [bx - 130, by + 220]] }, { prog: clamp(o.draw * 2), w: 10, seed: 2 });
  // the batter: side-on, the bat behind, the front foot that moves early
  const step = ease.inOut(o.moved), fx = tx - 40 - 70 * step;
  CH.stick(g, { head: [tx, by - 190], r: 42, neck: [tx, by - 140], hip: [tx + 10 - 20 * step, by + 40], hands: [[tx + 60, by - 110], [tx + 70, by - 100]], feet: [[fx, by + 250], [tx + 90, by + 250]] }, { prog: clamp(o.draw * 2 - 0.5), w: 10, seed: 6 });
  CH.line(g, [[tx + 66, by - 106], [tx + 150, by - 230]], { w: 18, prog: clamp(o.draw * 2 - 1), seed: 9 });
  if (o.draw > 0.6) { g.save(); g.fillStyle = '#F6F2E8'; g.beginPath(); g.arc(ball[0], ball[1], 15, 0, TAU); g.fill(); g.restore(); }
  if (o.cross > 0) { CH.loop(g, ball[0], ball[1], 55, 55, { prog: o.cross, w: 8, tilt: 0 }); g.save(); g.strokeStyle = '#FF6B5B'; g.lineWidth = 9; g.globalAlpha = clamp(o.cross * 2 - 0.8); g.beginPath(); g.moveTo(ball[0] - 60, ball[1] - 60); g.lineTo(ball[0] + 60, ball[1] + 60); g.moveTo(ball[0] + 60, ball[1] - 60); g.lineTo(ball[0] - 60, ball[1] + 60); g.stroke(); g.restore(); CH.write(g, 'NOT THE BALL', ball[0] + 230, ball[1] + 10, { size: 54, prog: o.cross }); }
  if (o.body > 0) { CH.loop(g, bx - 8, by + 40, 105, 70, { prog: o.body, w: 9, tilt: 0.1, seed: 4 }); CH.arrow(g, [bx + 330, by + 200], [bx + 95, by + 60], { prog: o.body, w: 9, bend: 0.2 }); CH.write(g, 'THE BODY', bx + 400, by + 250, { size: 70, prog: clamp(o.body * 1.5 - 0.3) }); }
  g.restore();
  if (o.zoom) return;
  // the timeline: the batter's mark comes before the ball's
  const L0 = W * 0.14, L1 = W * 0.86, ly = H * 0.9, m1 = lerp(L0, L1, 0.46), m2 = lerp(L0, L1, 0.62), px = lerp(L0, L1, clamp(o.play));
  CH.line(g, [[L0, ly], [L1, ly]], { w: 6, prog: clamp(o.draw * 2 - 0.8), seed: 11 });
  if (o.play > 0.46) { CH.line(g, [[m1, ly - 30], [m1, ly + 30]], { w: 7 }); CH.write(g, 'BATTER MOVES', m1, ly - 52, { size: 40, prog: clamp((o.play - 0.46) * 8), rot: 0 }); }
  if (o.play > 0.62) { CH.line(g, [[m2, ly - 30], [m2, ly + 30]], { w: 7, seed: 3 }); CH.write(g, 'BALL LEAVES THE HAND', m2 + 60, ly + 78, { size: 40, prog: clamp((o.play - 0.62) * 8), rot: 0 }); }
  if (o.play > 0) { g.save(); g.fillStyle = GOLD; g.beginPath(); g.moveTo(px, ly - 16); g.lineTo(px + 14, ly); g.lineTo(px, ly + 16); g.lineTo(px - 14, ly); g.closePath(); g.fill(); g.restore(); }
}
// a thousand little chalk figures; a sweep marks each one's hips
function thousand(g, k, n) {
  const C = 40, R = 25, x0 = W * 0.1, y0 = H * 0.26, dx = (W * 0.8) / (C - 1), dy = (H * 0.62) / (R - 1), rs = srand(8);
  g.save(); g.lineCap = 'round';
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
    const x = x0 + i * dx + rr(rs, -4, 4), y = y0 + j * dy + rr(rs, -3, 3), idx = j * C + i, on = idx < n;
    g.globalAlpha = clamp(k * 4 - (i + j) * 0.02); g.strokeStyle = '#F6F2E8'; g.lineWidth = 3; g.beginPath(); g.arc(x, y - 9, 4.5, 0, TAU); g.moveTo(x, y - 4); g.lineTo(x, y + 9); g.stroke();
    if (on) { g.fillStyle = GREEN; g.beginPath(); g.arc(x, y + 3, 4.5, 0, TAU); g.fill(); }
  }
  g.restore();
}
// the honor roll: three names climbing
function honorRoll(g, k) {
  const rows = [['DEV', 412, 96], ['MIA', 388, 71], ['BRICK', 610, 120]];
  CH.write(g, 'HONOR ROLL', W / 2, 190, { size: 96, prog: clamp(k * 3) });
  rows.forEach(([n, a, b], i) => {
    const y = 380 + i * 200, p = clamp((k - 0.15 - i * 0.12) / 0.55), r = Math.round(lerp(a, b, ease.inOut(p)));
    CH.write(g, n, W * 0.3, y, { size: 96, prog: clamp(k * 3 - i * 0.3), align: 'left', rot: 0 });
    CH.write(g, '#' + r, W * 0.62, y, { size: 96, prog: clamp(k * 3 - i * 0.3), rot: 0 });
    if (p > 0) { g.save(); g.fillStyle = GREEN; g.globalAlpha = clamp(p * 3); const ax = W * 0.75, ay = y - 30 - 20 * Math.sin(p * Math.PI); g.beginPath(); g.moveTo(ax, ay - 40); g.lineTo(ax + 36, ay + 14); g.lineTo(ax - 36, ay + 14); g.closePath(); g.fill(); g.restore(); }
  });
}
// Mia's page, drawn stroke by stroke: her, the arm out, the path of the blow in red, her notes
function sketchPage(g, x, y, k, prog) {
  if (k <= 0) return;
  g.save(); g.translate(x, y + 40 * (1 - ease.out(clamp(k)))); g.rotate(0.04); g.globalAlpha = clamp(k * 3);
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-296, -206, 600, 420); g.fillStyle = '#FBF8EE'; g.fillRect(-300, -210, 600, 420);
  g.strokeStyle = 'rgba(120,150,210,0.45)'; g.lineWidth = 2; for (let yy = -160; yy < 210; yy += 40) { g.beginPath(); g.moveTo(-300, yy); g.lineTo(300, yy); g.stroke(); }
  g.strokeStyle = 'rgba(214,80,80,0.5)'; g.beginPath(); g.moveTo(-230, -210); g.lineTo(-230, 210); g.stroke();
  const S = [
    ['#2A2C3A', 6, [[60, -150, 26]]], ['#2A2C3A', 6, [[60, -124], [66, -10], [30, 120]]], ['#2A2C3A', 6, [[66, -10], [110, 120]]], ['#2A2C3A', 6, [[62, -96], [0, -40]]], ['#2A2C3A', 6, [[62, -96], [190, -100]]],
    ['#D9362F', 5, [[-60, 40], [0, -90], [180, -110]]], ['#D9362F', 5, [[180, -110], [156, -126]]], ['#D9362F', 5, [[180, -110], [160, -90]]],
  ];
  const n = S.length, done = prog * (n + 2);
  S.forEach(([col, w, pts], i) => {
    const p = clamp(done - i); if (p <= 0) return; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
    if (pts[0].length === 3) { const [cx, cy, r] = pts[0]; g.arc(cx, cy, r, 0, TAU * p); }
    else { const m = (pts.length - 1) * p; g.moveTo(...pts[0]); for (let j = 1; j <= Math.ceil(m); j++) { const a = pts[j - 1], b = pts[j], f = Math.min(1, m - j + 1); g.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); } }
    g.stroke();
  });
  if (done > n - 2) { g.fillStyle = '#2A2C3A'; g.beginPath(); g.arc(202, -100, 15, 0, TAU); g.fill(); }
  g.fillStyle = '#2A2C3A'; g.font = '40px Caveat'; g.textAlign = 'left';
  if (done > n) g.fillText('soft. here.', -210, -140);
  if (done > n + 1) { g.fillText('chest,', -210, 120); g.fillText('not face', -210, 160); }
  g.restore();
}
// a security camera's frame: grey, lines, the time and a red dot
function cctv(g, t) {
  g.save(); g.fillStyle = 'rgba(20,24,30,0.18)'; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2);
  g.fillStyle = '#F2F2F2'; g.font = '34px Pixel'; g.textAlign = 'left'; g.fillText('CAM 04  EAST HALL', 70, 90); g.textAlign = 'right'; g.fillText('07:42:' + String(13 + Math.floor(t * 4) % 2).padStart(2, '0'), W - 70, 90);
  if (Math.floor(t * 2) % 2 === 0) { g.fillStyle = '#E8443A'; g.beginPath(); g.arc(W - 120, H - 90, 16, 0, TAU); g.fill(); g.fillStyle = '#F2F2F2'; g.textAlign = 'right'; g.fillText('REC', W - 150, H - 76); }
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 4; for (const [x, y, sx, sy] of [[60, 130, 1, 1], [W - 60, 130, -1, 1], [60, H - 60, 1, -1], [W - 60, H - 60, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * 60); g.lineTo(x, y); g.lineTo(x + sx * 60, y); g.stroke(); }
  g.restore();
}
// warm air over Dev's hands: an orange glow and a few rising curls of steam (normal blend: the Room is white)
function warmth(g, x, y, k, t) {
  if (k <= 0) return;
  g.save(); const gr = g.createRadialGradient(x, y, 0, x, y, 190); gr.addColorStop(0, `rgba(255,150,60,${0.5 * k})`); gr.addColorStop(0.5, `rgba(255,160,70,${0.22 * k})`); gr.addColorStop(1, 'rgba(255,160,70,0)'); g.fillStyle = gr; g.fillRect(x - 190, y - 190, 380, 380);
  g.strokeStyle = `rgba(255,255,255,${0.75 * k})`; g.lineWidth = 7; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const ph = (t * 0.6 + i / 3) % 1, sx = x - 50 + i * 50, sy = y - 40 - ph * 220; g.globalAlpha = Math.sin(ph * Math.PI); g.beginPath(); for (let j = 0; j <= 10; j++) { const v = j / 10; g.lineTo(sx + 16 * Math.sin(v * 6 + t * 3 + i), sy - v * 90); } g.stroke(); }
  g.restore();
}

export function add(K) {
  const TL = K.TL, L = id => TL.byId.get(id), T = (id, w) => (w ? TL.wordTime(id, w) : L(id).t0);
  const card = (g, c, name, sub) => HUD.nameCard(g, name, sub, c.lt - 0.05, { y: H - 300 });
  const eve = { door: 1, dim: 1 };
  const roomIn = (c, hands = false) => { const rm = K.in(c, 'room', { near: 0.3 }); K.hands(hands); return rm; };
  // a point in an actor's own frame (x to its left, z ahead, y up from the floor) in the world
  const toW = (a, x, y, z) => { const r = a.fig.root.position, cs = Math.cos(a.rot), sn = Math.sin(a.rot); return V(r.x + x * cs + z * sn, r.y + y, r.z - x * sn + z * cs); };

  // ---- the staging: Hollis mops with his back to the door; Theo comes in and stops behind him ------------------------------------
  const HO = V(0.55, 0, 0.85), HOH = 10, TS = V(0.02, 0, -1.3);
  const tIn = T('l042', 'when'), tArr = tIn + 4.0;
  const theoIn = (t, face = 'deadpan', pose = null) => {
    const th = K.theo.face(face), d = th.d, s = clamp((t - tIn) / (tArr - tIn)), walking = s > 0 && s < 1, z = lerp(-6.3, TS.z, s);
    const wp = walkPose(d, (t - tIn) * 2.08, {}), base = K.pocket({ lean: walking ? 4 : 1 });
    th.at(TS.x, t < tIn ? -7.6 : z, 0).tilt(0, 0).pose(pose || (walking ? { ...base, hip: wp.hip, footL: wp.footL, footR: wp.footR, footRotL: wp.footRotL, footRotR: wp.footRotR, kneeL: wp.kneeL, kneeR: wp.kneeR } : base));
    return th;
  };
  // Hollis with the mop. o: { amp (the sweep, 0 = still), lean (0 mopping .. 1 both hands on top of the upright mop), h (heading),
  // toss (0..1 the right hand flicks over the shoulder), face, look (head turned to Theo, degrees) }
  const hollis = (t, o = {}) => {
    const hl = K.hollis, d = hl.d, sh = A.dimsOf(d), amp = o.amp ?? 1, ln = o.lean ?? 0, ph = (o.ph ?? t) * TAU * 0.55;
    const mx = 0.3 * Math.sin(ph) * amp * (1 - ln), mz = lerp(0.6 + 0.05 * Math.cos(2 * ph) * amp, 0.4, ln);
    const P0 = V(lerp(mx, -0.2, ln), 0.02, mz), Q = V(lerp(0.08, -0.17, ln), lerp(sh.shY - 0.32, 1.5, ln), lerp(0.12, 0.33, ln)), u = Q.clone().sub(P0).normalize();
    const up = P0.clone().addScaledVector(u, lerp(1.08, 1.17, ln)), lo = P0.clone().addScaledVector(u, lerp(0.8, 1.09, ln));
    const tk = clamp(o.toss ?? 0), flick = Math.sin(tk * Math.PI), over = [-sh.sx - 0.04, sh.shY + 0.2, -0.14];
    const hr = [lerp(lo.x, over[0], flick), lerp(lo.y, over[1], flick), lerp(lo.z, over[2], flick)];
    hl.at(HO.x, HO.z, o.h ?? HOH).face(o.face || 'kind').pose({ ...standPose(d, { lean: lerp(14, 6, ln) }), hip: [mx * 0.12, d.hipH - 0.03, 0],
      handL: [up.x + (ln ? 0.02 : 0), up.y, up.z], handR: hr, elbowL: [1, -0.4, -0.2], elbowR: [-1, lerp(-0.6, 0.2, flick), 0], curlL: 0.85, curlR: lerp(0.85, 0.3, flick), palmR: flick > 0.3 ? [0, 0, -1] : undefined,
      head: [lerp(26, 6, ln) - 10 * flick, mx * 30 + (o.look ?? 0), 0] });
    const mop = K.give('mop', HR.makeMop, hl.fig.root, [P0.x, 0, P0.z]); mop.quaternion.setFromUnitVectors(V(0, 1, 0), u);
    K.give('bucket', HR.makeBucket, K.set.scene, [HO.x + 0.78, 0, HO.z + 0.3], [0, -0.6, 0]);
    return { hl, head: toW(hl, P0.x, 0.03, P0.z), over: toW(hl, over[0], over[1] + 0.04, over[2]) };
  };
  // the token: from R at t0 to F at t1 on an arc, then back off the face and down to the floor (o.stick: it stays at F, caught)
  const tokPos = (t, R, F, t0, t1, o = {}) => {
    if (t < t0) return null;
    if (t <= t1) { const s = (t - t0) / (t1 - t0), p = R.clone().lerp(F, s); p.y += 4 * (o.arc ?? 0.3) * s * (1 - s); return p; }
    if (o.stick) return o.stick();
    const tau = t - t1, dir = R.clone().sub(F).setY(0).normalize(), p = F.clone().addScaledVector(dir, 0.6 * tau); p.y = Math.max(0.012, F.y + 1.2 * tau - 4.9 * tau * tau); return p;
  };
  const token = (t, R, F, t0, t1, o = {}) => {
    const p = tokPos(t, R, F, t0, t1, o); if (!p) return null;
    const flying = t <= t1 || (!o.stick && p.y > 0.013), spin = flying ? t * 23 : 0;
    K.give('token', HR.makeToken, K.set.scene, [p.x, p.y, p.z], [o.stick && t > t1 ? 0.3 : spin, spin * 0.6, 0], o.scale ?? 1);
    return p;
  };
  // a gold streak behind the flying token, for when it is small on the screen
  const tokTrail = (g, t, R, F, t0, t1, o = {}) => {
    if (t < t0 || t > t1 + 0.02) return;
    const pts = []; for (let i = 0; i <= 6; i++) { const p = tokPos(Math.max(t0, t - i * 0.025), R, F, t0, t1, o); if (p) pts.push(K.px(p)); }
    g.save(); g.lineCap = 'round'; for (let i = 1; i < pts.length; i++) { g.strokeStyle = `rgba(255,214,90,${0.7 * (1 - i / pts.length)})`; g.lineWidth = 12 * (1 - i / (pts.length + 1)); g.beginPath(); g.moveTo(...pts[i - 1]); g.lineTo(...pts[i]); g.stroke(); } g.restore();
  };
  const tokGlint = (g, p, r = 26, a = 0.9) => { if (!p) return; const [x, y] = K.px(p); glint(g, x, y, r, a); };
  // Theo's face point, for the token to hit (he stands at TS facing +Z)
  const thD = () => A.dimsOf(K.theo.d), faceAt = (dx = 0, dy = 0.03, dz = 0.15) => V(TS.x + dx, thD().headY + dy, TS.z + dz);

  // ---- 042  Somebody is mopping the Room when you come in. He does not look up. --------------------------------------------------
  const mop = c => {
    roomIn(c); const { head } = hollis(c.t); theoIn(c.t);
    K.cam(c, [-0.35, 0.22, 2.55], [0.55, 0.45, 0.2], 40, { push: 0.04 });
    return K.out(c, {}, g => {      // the wet track behind the mop: a pale sheen on the floor
      g.save(); g.globalAlpha = 0.3; g.strokeStyle = '#9FB4D8'; g.lineWidth = 30; g.lineCap = 'round'; g.beginPath();
      for (let i = 0; i <= 16; i++) { const tt = c.t - i * 0.07, ph = tt * TAU * 0.55, p = toW(K.hollis, 0.3 * Math.sin(ph), 0.004, 0.6 + 0.05 * Math.cos(2 * ph)), [x, y] = K.px(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke(); g.restore();
    }, { set: { ...eve, door: clamp((c.t - tIn + 0.5) / 0.6) }, key: KEY });
  };
  const enter = c => {
    roomIn(c); hollis(c.t); theoIn(c.t);
    K.cam(c, [4.6, 1.75, 2.7], [0.2, 0.85, -2.0], 44, { push: 0.04 });
    return K.out(c, {}, null, { set: { ...eve, door: clamp((c.t - tIn + 0.5) / 0.6) }, key: KEY });
  };
  const noLook = c => {
    roomIn(c); hollis(c.t); theoIn(c.t);
    const hd = K.hollis.w('headC');
    K.cam(c, [hd.x - 0.42, hd.y - 0.3, hd.z + 1.05], [hd.x, hd.y - 0.06, hd.z], 32, { push: 0.04 });
    return K.out(c, {}, null, { set: eve, key: KEYR });
  };
  TL.line('l042', mop, 'when', enter, 'he', noLook);

  // ---- 043  "You dodged. In the hallway. Don't do that in here." ----------------------------------------------------------------
  const dodged = c => {
    roomIn(c); hollis(c.t, { face: 'talk' }); const th = theoIn(c.t), hd = th.w('headC');
    K.cam(c, [hd.x - 0.55, hd.y + 0.12, hd.z - 1.25], [HO.x, 1.1, HO.z], 36, { push: 0.04 });
    return K.out(c, {}, null, { set: eve, key: KEY });
  };
  // the hallway that morning, as the school's camera saw it: the fist going past his ear
  const SNZ = HALL.jamZ, TZH = HALL.jamZ + 0.12;
  const replay = c => {
    K.in(c, 'hall', { near: 0.2 }); K.hands(false);
    const th = K.theo.face('deadpan'); th.at(1.44, TZH, 180).tilt(0, 0).pose(A.dodge(th.d, { dir: 0.3, duck: 0.8, base: K.pocket({ lean: 3 }) }));
    const sn = K.senior, sd = sn.d, sh = A.dimsOf(sd);
    sn.at(0.9, SNZ, 90).face('grin').pose({ ...standPose(sd, { lean: 14 }), hip: [0, sd.hipH - 0.05, 0.12], handR: [-0.12, sh.shY - 0.02, sh.arm + 0.12], elbowR: [-1, -0.3, 0], fingersR: [0, 0.2, 1], palmR: [1, 0, 0], curlR: 1, handL: [0.16, sh.shY - 0.1, 0.22], elbowL: [1, -0.6, 0], curlL: 1, footL: [sd.hipW + 0.05, sd.ankleH, 0.3], footR: [-sd.hipW - 0.05, sd.ankleH, -0.3], head: [6, 0, 0] });
    K.cam(c, [-0.7, 2.75, TZH - 3.2], [1.2, 1.15, TZH + 0.2], 46, { push: 0.03 });
    return K.out(c, { sat: 0.12, contrast: 1.12, exposure: 0.95 }, g => cctv(g, c.t), { key: KEY });
  };
  const notHere = c => {
    roomIn(c); hollis(c.t, { face: c.lt < 0.9 ? 'talk' : 'grave' }); theoIn(c.t);
    const hd = K.hollis.w('headC');
    K.cam(c, [hd.x + 0.38, hd.y - 0.22, hd.z + 0.9], [hd.x, hd.y - 0.04, hd.z], 28, { push: 0.03 });
    return K.out(c, {}, null, { set: eve, key: KEYR });
  };
  TL.line('l043', dodged, 'in', replay, "don't", notHere);

  // ---- 044  Mister Hollis. Janitor. Forty years ago, he was the Target. He lasted a whole year. Nobody else came close. ------------
  const hollisCard = c => {
    roomIn(c); hollis(c.t); theoIn(c.t);
    K.cam(c, [HO.x - 1.7, 1.05, HO.z + 2.5], [HO.x + 0.1, 0.85, HO.z], 34, { push: 0.05 });
    return K.out(c, {}, g => card(g, c, 'MR. HOLLIS', 'JANITOR'), { set: eve, key: KEY });
  };
  const forty = c => K.flat(c, '#2A2420', g => fileCard(g, clamp(c.lt / 0.3), (c.lt - 0.35) * 2.2));
  const year = c => K.flat(c, BOARD, g => tenure(g, c, clamp((c.lt - 0.15) / 0.9), clamp((c.lt - c.word('nobody') + 0.1) / 0.5)));
  TL.line('l044', hollisCard, 'forty', forty, 'he#2', year);

  // ---- 045  A dryer token comes over his shoulder and hits you between the eyes. ---------------------------------------------------
  const TR1 = T('l045', 'over'), HIT1 = T('l045', 'hits') + 0.12;
  const toss1 = t => clamp((t - TR1 + 0.3) / 0.6);
  const toss = c => {
    roomIn(c); const h = hollis(c.t, { toss: toss1(c.t) }); theoIn(c.t);
    const R = h.over, p = token(c.t, R, faceAt(), TR1, HIT1, { arc: 0.32, scale: 2.2 });
    K.cam(c, [HO.x - 0.55, 1.42, HO.z + 1.55], [0.2, 1.4, -0.9], 38, { push: 0.04 });
    return K.out(c, {}, g => { tokTrail(g, c.t, R, faceAt(), TR1, HIT1, { arc: 0.32 }); tokGlint(g, p, 40); }, { set: eve, key: KEYR });
  };
  const bonk = c => {
    roomIn(c); hollis(c.t); const tau = c.t - HIT1, kh = tau < 0 ? 0 : Math.exp(-5 * tau);
    const th = theoIn(c.t, tau < 0 ? 'deadpan' : tau < 0.5 ? 'dread' : 'skeptic', { ...K.pocket({ lean: 1 - 6 * kh }), head: [-18 * kh, 0, 0] });
    const F = faceAt(), p = token(c.t, V(HO.x - 0.3, 1.6, HO.z - 0.2), F, TR1, HIT1, { arc: 0.32 });
    const hd = th.w('headC');
    K.cam(c, [hd.x - 0.3, hd.y + 0.02, hd.z + 0.95], [hd.x, hd.y + 0.02, hd.z], 30, { shake: 0.05, decay: 6, from: c.word('hits') + 0.12 });
    return K.out(c, {}, g => {
      tokGlint(g, p, 22, 0.8);
      if (tau >= 0 && tau < 0.14) { const [x, y] = K.px(F); burstStar(g, x, y, 170, 5, { fill: '#FFFFFF', stroke: HUD.INK, lw: 7 }); }
      HUD.label(g, 'TINK', W * 0.68, H * 0.28, 110, { pop: clamp(tau / 0.15), alpha: 1 - clamp((tau - 0.9) / 0.3), rot: 0.12, color: GOLD });
    }, { set: eve, key: KEY });
  };
  TL.line('l045', toss, 'hits', bonk);

  // ---- 046  "It's in the handbook. A Target that dodges is defective. Defective gets recalibrated." ---------------------------------
  const talkHB = c => {
    roomIn(c); hollis(c.t, { face: 'talk' }); theoIn(c.t, 'skeptic');
    const hd = K.hollis.w('headC');
    K.cam(c, [hd.x - 0.36, hd.y - 0.2, hd.z + 0.95], [hd.x, hd.y - 0.04, hd.z], 30, { push: 0.03 });
    return K.out(c, {}, null, { set: eve, key: KEYR });
  };
  const rule = c => K.flat(c, '#2B2F45', g => handbook(g, clamp(c.lt / 0.25), clamp((c.lt - 0.1) / 1.0), clamp((c.lt - c.word('defective#2') + 0.2) / 1.0), clamp((c.lt - c.word('defective') - 0.05) / 0.12)));
  TL.line('l046', talkHB, 'a', rule);

  // ---- 047  Recalibrated means wiped. Everything the Room ever put in you, gone. ----------------------------------------------------
  // a bright line comes down the Room and leaves nothing above it
  const wiped = c => {
    roomIn(c); K.hollis.at(30, 30, 0); theoIn(tArr + 1, 'blank' in K.theo.faces ? 'blank' : 'deadpan');
    K.cam(c, [0.0, 1.25, TS.z + 4.2], [0.0, 1.0, TS.z], 34, { push: 0.04 });
    const k = ease.inOut(clamp((c.lt - 0.25) / (c.dur - 0.35)));
    return K.out(c, {}, g => {
      const y = lerp(-20, H + 20, k);
      g.save(); g.fillStyle = 'rgba(243,244,249,0.94)'; g.fillRect(0, 0, W, y);
      const gr = g.createLinearGradient(0, y - 60, 0, y + 30); gr.addColorStop(0, 'rgba(120,220,255,0)'); gr.addColorStop(0.8, 'rgba(90,200,255,0.65)'); gr.addColorStop(1, 'rgba(90,200,255,0)'); g.fillStyle = gr; g.fillRect(0, y - 60, W, 90);
      g.fillStyle = '#5AC8FF'; g.fillRect(0, y - 3, W, 6); g.restore();
      HUD.label(g, 'RECALIBRATING ' + Math.round(k * 100) + '%', W / 2, H * 0.12, 70, { color: '#2E6E9A', ink: '#FFFFFF', pop: clamp(c.lt / 0.2) });
    }, { set: { door: 0, dim: 1, noDoor: true }, key: KEY });
  };
  const gone = c => {
    roomIn(c); K.hollis.at(30, 30, 0); K.theo.at(30, 30, 0);
    K.cam(c, [0, 4.2, 6.5], [0, 0.2, -1], 44, { push: 0.04 });
    const k = ease.inOut(clamp((c.lt - 0.2) / (c.word('gone') - 0.1)));
    return K.out(c, {}, g => rolldown(g, Math.round(41000 * (1 - k) / 7) * 7 * (k < 1 ? 1 : 0), clamp(c.lt / 0.2), W / 2, H * 0.55), { set: { dim: 1, noDoor: true }, key: KEY });
  };
  TL.line('l047', wiped, 'everything', gone);

  // ---- 048  "So you don't learn to win, kid. You learn to lose. Lose so well they never see you choose it." -----------------------
  const T48 = T('l048');
  const turnH = t => lerp(HOH, 190, ease.inOut(clamp((t - T48 - 0.1) / 0.8)));
  const hollisFacing = (t, o = {}) => hollis(t, { amp: 0, lean: ease.inOut(clamp((t - T48) / 0.6)), h: turnH(t), ...o });
  const win = c => {
    roomIn(c); hollisFacing(c.t, { face: c.lt < 1 ? 'grave' : 'talk' }); theoIn(c.t);
    K.cam(c, [3.6, 1.25, -0.25], [0.25, 1.15, -0.2], 36, { push: 0.04 });
    return K.out(c, {}, null, { set: eve, key: KEY });
  };
  const lose = c => {
    roomIn(c); hollisFacing(c.t, { face: 'talk' }); theoIn(c.t);
    const hd = K.hollis.w('headC');
    K.cam(c, [hd.x - 0.5, hd.y + 0.05, hd.z - 1.15], [hd.x, hd.y - 0.02, hd.z], 30, { push: 0.03 });
    return K.out(c, {}, null, { set: eve, key: KEY });
  };
  const choose = c => {
    roomIn(c); hollisFacing(c.t, { face: 'kind' }); const th = theoIn(c.t, c.lt < 0.8 ? 'curious' : 'resolve');
    const hd = th.w('headC');
    K.cam(c, [hd.x + 0.32, hd.y + 0.03, hd.z + 0.95], [hd.x, hd.y + 0.01, hd.z], 30, { push: 0.05 });
    return K.out(c, {}, null, { set: eve, key: KEYR });
  };
  TL.line('l048', win, 'you#2', lose, 'lose#2', choose);

  // ---- 049  Every evening, your evening, he teaches you one way to fall. ----------------------------------------------------------
  // a controlled fall: down into a squat, then back (or to his right side) onto the floor, arms out to slap it, chin in
  const fall = (tau, kind = 'back', face = 'resolve') => {
    K.hands(true);
    const th = K.theo.face(face), d = th.d, sh = A.dimsOf(d), sq = ease.inOut(clamp(tau / 0.3)), u = ease.inOut(clamp((tau - 0.22) / 0.45));
    const base = { ...standPose(d, { lean: 6 * sq }), hip: [0, d.hipH - 0.28 * sq * (1 - u), 0.06 * sq], kneeL: [0.2, 0, 1], kneeR: [-0.2, 0, 1],
      footL: [d.hipW + 0.04, d.ankleH, 0.06 + 0.25 * u], footR: [-d.hipW - 0.04, d.ankleH, 0.06 + 0.25 * u],
      handL: [sh.sx + 0.1 + 0.35 * u, sh.shY - 0.25 - 0.2 * u, 0.25 - 0.45 * u], handR: [-sh.sx - 0.1 - 0.35 * u, sh.shY - 0.25 - 0.2 * u, 0.25 - 0.45 * u],
      elbowL: [1, -0.3, 0], elbowR: [-1, -0.3, 0], curlL: 0.1, curlR: 0.1, palmL: [0, -1, 0], palmR: [0, -1, 0], head: [22 * u, 0, 0] };
    if (kind === 'back') th.at(TS.x, TS.z - 0.55 * u, 0, 0.16 * u).tilt(-86 * u, 0);
    else th.at(TS.x - 0.45 * u, TS.z, 0, 0.16 * u).tilt(0, -84 * u);
    th.pose(base);
    return th;
  };
  const fall1 = c => {
    roomIn(c, true); hollis(c.t, { amp: 0, lean: 1, h: 190, face: 'grave' }); fall(c.lt - 0.35, 'back');
    K.cam(c, [5.3, 1.35, -0.9], [0.3, 0.5, -1.3], 46, { push: 0.03 });
    return K.out(c, {}, g => HUD.label(g, 'EVENING 1', W * 0.2, H * 0.16, 84, { pop: clamp(c.lt / 0.2) }), { set: eve, key: KEY });
  };
  const fall2 = c => {
    roomIn(c, true); hollis(c.t, { amp: 0, lean: 1, h: 190, face: 'grave' }); fall(c.lt - 0.2, 'side', 'deadpan');
    K.cam(c, [-0.4, 1.05, -4.1], [-0.15, 0.6, -1.2], 40, { push: 0.03 });
    return K.out(c, {}, g => HUD.label(g, 'EVENING 2', W * 0.8, H * 0.16, 84, { pop: clamp(c.lt / 0.2) }), { set: eve, key: KEYR });
  };
  TL.line('l049', fall1, 'he', fall2);

  // ---- 050  "Half a second early. They'll aim where you're going." -------------------------------------------------------------------
  const early = c => {
    roomIn(c); hollis(c.t, { amp: 0, lean: 1, h: 190, face: 'talk' }); theoIn(tArr + 1, 'curious');
    const hd = K.hollis.w('headC');
    K.cam(c, [hd.x - 0.55, hd.y - 0.05, hd.z - 1.25], [hd.x, hd.y - 0.12, hd.z], 32, { push: 0.03 });
    return K.out(c, {}, g => HUD.label(g, '½ SECOND EARLY', W * 0.73, H * 0.2, 88, { pop: clamp((c.lt - 0.15) / 0.2), color: GOLD }), { set: eve, key: KEY });
  };
  const aimWhere = c => K.flat(c, BOARD, g => plan(g, c, clamp((c.lt - 0.2) / 0.6), clamp((c.lt - 0.45) / 0.8), clamp(c.lt / 0.4)));
  TL.line('l050', early, "they'll", aimWhere);

  // ---- 051  And every evening, the token. Round nine thousand: your ear. Round forty thousand: your palm. ----------------------------
  const T51 = T('l051'), TR2 = T51 + 0.45, HIT2 = T('l051', 'round') - 0.3;
  const token2 = c => {
    roomIn(c); const h = hollis(c.t, { toss: clamp((c.t - TR2 + 0.3) / 0.6) }); theoIn(tArr + 1);
    const p = token(c.t, h.over, faceAt(), TR2, HIT2, { arc: 0.25, scale: 2.2 });
    K.cam(c, [TS.x + 0.35, 1.62, TS.z - 0.75], [HO.x - 0.1, 1.35, HO.z], 40, { push: 0.03 });
    return K.out(c, {}, g => { tokTrail(g, c.t, h.over, faceAt(), TR2, HIT2, { arc: 0.25 }); tokGlint(g, p, 40); }, { set: eve, key: KEY });
  };
  // the ear: he has already turned his head off the line; it clips the ear
  const ear = c => {
    roomIn(c); hollis(c.t); const hit = c.word('round') + 0.75, tau = c.lt - hit, kh = tau < 0 ? 0 : Math.exp(-6 * tau);
    const th = theoIn(tArr + 1, tau < 0 ? 'deadpan' : 'skeptic', { ...K.pocket({ lean: 1 }), head: [-4 * kh, 34 * ease.inOut(clamp((c.lt - hit + 0.35) / 0.2)) + 10 * kh, -6 * kh] });
    const hd = th.w('headC'), F = V(hd.x - 0.1, hd.y + 0.0, hd.z + 0.03), p = token(c.lt, V(HO.x - 0.2, 1.7, HO.z), F, hit - 0.45, hit, { arc: 0.12 });
    K.cam(c, [hd.x - 0.8, hd.y + 0.04, hd.z + 0.85], [hd.x - 0.04, hd.y, hd.z + 0.05], 32, { shake: 0.04, decay: 6, from: hit });
    return K.out(c, {}, g => { tokGlint(g, p, 20, 0.8); HUD.label(g, 'ROUND 9,000', W * 0.24, H * 0.18, 84, { pop: clamp((c.lt - 0.1) / 0.2), color: GOLD }); if (tau >= 0 && tau < 0.12) { const [x, y] = K.px(F); burstStar(g, x, y, 130, 5, { fill: '#FFFFFF', stroke: HUD.INK, lw: 6 }); } }, { set: eve, key: KEY });
  };
  // the palm: the hand is up in time, the token smacks it and drops
  const palm = c => {
    roomIn(c, true); hollis(c.t); const hit = c.word('palm') - 0.15, tau = c.lt - hit, ku = ease.out(clamp((c.lt - hit + 0.3) / 0.22));
    const th = K.theo.face(tau < 0 ? 'deadpan' : 'curious'), d = th.d, sh = A.dimsOf(d);
    th.at(TS.x, TS.z, 0).tilt(0, 0).pose({ ...K.pocket({ lean: 1 }), handR: [lerp(-0.1, -0.06, ku), lerp(sh.shY - 0.2, sh.headY - 0.02, ku), lerp(0.09, 0.3, ku)], elbowR: [-1, -0.5, 0], palmR: [0, 0, 1], fingersR: [0, 1, 0], curlR: 0.15 });
    const hw = th.w('wrR'), F = V(hw.x, hw.y + 0.07, hw.z + 0.04), p = token(c.lt, V(HO.x - 0.2, 1.7, HO.z), F, hit - 0.4, hit, { arc: 0.1 });
    const hd = th.w('headC');
    K.cam(c, [hd.x + 0.75, hd.y - 0.02, hd.z + 0.85], [hd.x - 0.05, hd.y - 0.04, hd.z + 0.15], 32, { shake: 0.03, decay: 6, from: hit });
    return K.out(c, {}, g => { tokGlint(g, p, 20, 0.8); HUD.label(g, 'ROUND 40,000', W * 0.24, H * 0.18, 84, { pop: clamp((c.lt - 0.1) / 0.2), color: GOLD }); if (tau >= 0 && tau < 0.12) { const [x, y] = K.px(F); burstStar(g, x, y, 120, 5, { fill: '#FFFFFF', stroke: HUD.INK, lw: 6 }); } }, { set: eve, key: KEYR });
  };
  TL.line('l051', token2, 'round', ear, 'round#2', palm);

  // ---- 052  Round ninety thousand, you catch it without looking. The mop stops for one second. From him, that is applause. ----------
  const catchIt = c => {
    roomIn(c, true); hollis(c.t); const hit = c.word('catch') + 0.05, tau = c.lt - hit, ku = ease.out(clamp((c.lt - hit + 0.16) / 0.14));
    const th = K.theo.face({ ...K.theo.faces.sleepy, lookX: 0.45 }), d = th.d, sh = A.dimsOf(d);
    th.at(TS.x, TS.z, 0).tilt(0, 0).pose({ ...K.pocket({ lean: 1 }), head: [4, 18, 0], handR: [lerp(-0.1, -0.3, ku), lerp(sh.shY - 0.2, sh.headY + 0.06, ku), lerp(0.09, 0.12, ku)], elbowR: [-1, -0.4, 0], palmR: [0, 0, 1], fingersR: [0, 1, 0], curlR: tau > 0 ? 1 : 0.2 });
    const hand = () => { const w = th.w('wrR'); return V(w.x, w.y + 0.06, w.z + 0.02); };
    const p = token(c.lt, V(HO.x - 0.2, 1.7, HO.z), hand(), hit - 0.45, hit, { arc: 0.1, stick: hand });
    const hd = th.w('headC');
    K.cam(c, [hd.x + 0.8, hd.y + 0.04, hd.z + 0.85], [hd.x - 0.14, hd.y + 0.02, hd.z], 32, { push: 0.03 });      // from his left, off the token's line
    return K.out(c, {}, g => { if (tau < 0.05) tokGlint(g, p, 20, 0.8); HUD.label(g, 'ROUND 90,000', W * 0.24, H * 0.18, 84, { pop: clamp((c.lt - 0.1) / 0.2), color: GOLD }); if (tau >= 0 && tau < 0.1) { const [x, y] = K.px(hand()); glint(g, x, y, 90, 1); } }, { set: eve, key: KEY });
  };
  // the mop stops dead for one second, then goes on
  const T52s = T('l052', 'stops') + 0.05, phStop = t => (t < T52s ? t : t < T52s + 1 ? T52s : t - 1);
  const mopStops = c => {
    roomIn(c); hollis(phStop(c.t), { ph: phStop(c.t) }); theoIn(tArr + 1);
    K.cam(c, [1.25, 0.13, 2.35], [0.45, 0.2, 1.1], 34, { push: 0.02 });
    return K.out(c, {}, null, { set: eve, key: KEY });
  };
  const applause = c => {
    roomIn(c); hollis(phStop(c.t), { ph: phStop(c.t), face: c.lt < 0.5 ? 'kind' : 'wink' }); theoIn(tArr + 1);
    const hd = K.hollis.w('headC');
    K.cam(c, [hd.x - 0.4, hd.y - 0.25, hd.z + 0.92], [hd.x, hd.y - 0.06, hd.z], 28, { push: 0.03 });
    return K.out(c, {}, null, { set: eve, key: KEYR });
  };
  TL.line('l052', catchIt, 'the', mopStops, 'from', applause);

  // ---- 053  "Hands remember." -----------------------------------------------------------------------------------------------------------
  const handsTitle = c => {
    roomIn(c, true); hollis(c.t);
    const th = K.theo.face({ ...K.theo.faces.curious, lookX: -0.25, lookY: -0.1 }), d = th.d, sh = A.dimsOf(d);
    th.at(TS.x, TS.z, 0).tilt(0, 0).pose({ ...K.pocket({ lean: 1 }), head: [8, -10, 0], handR: [-0.14, sh.headY - 0.3, 0.3], elbowR: [-1, -0.6, 0], palmR: [0, 0, 1], fingersR: [0.2, 1, 0], curlR: 0.55 });
    const w = th.w('wrR'), e = th.w('elR'), dir = w.clone().sub(e).normalize(), p = w.clone().addScaledVector(dir, 0.08); p.y += 0.02;
    K.give('token', HR.makeToken, K.set.scene, [p.x, p.y, p.z], [0.25, 0.2, 0], 1.25);
    const hd = th.w('headC');
    K.cam(c, [hd.x - 0.2, hd.y - 0.05, hd.z + 1.15], [hd.x - 0.05, hd.y - 0.08, hd.z], 32, { push: 0.04 });
    return K.out(c, {}, g => { const [x, y] = K.px(p); glint(g, x, y, 40, 0.8); HUD.title(g, 'HANDS REMEMBER', c.lt - 0.1, { y: H * 0.16, size: 150 }); }, { set: eve, key: KEY });
  };
  TL.line('l053', handsTitle);

  // ---- 054  The best batters start to move before the ball leaves the bowler's hand. They are not reading the ball. They are reading the body.
  const bowler = c => K.flat(c, BOARD, g => cricket(g, { draw: clamp(c.lt / 1.2), play: clamp((c.lt - 1.3) / (c.dur - 1.6)), moved: clamp((c.lt - 1.3 - 0.46 * (c.dur - 1.6)) / 0.3), cross: 0, body: 0 }));
  const readBody = c => K.flat(c, BOARD, g => cricket(g, { draw: 1, play: 0.6, moved: 1, zoom: clamp(c.lt / 0.6), cross: clamp((c.lt - 0.3) / 0.5), body: clamp((c.lt - c.word('they#2') + 0.1) / 0.6) }));
  TL.line('l054', bowler, 'they', readBody);

  // ---- 055  By spring, you can read a thousand of them. --------------------------------------------------------------------------------
  const spring = c => K.flat(c, BOARD, g => {
    const k = clamp(c.lt / 0.5), n = Math.round(1000 * ease.inOut(clamp((c.lt - 0.4) / (c.dur - 0.7))));
    CH.write(g, 'BY SPRING', W * 0.3, 130, { size: 84, prog: k });
    thousand(g, k, n);
    CH.write(g, n.toLocaleString('en-US') + ' READ', W * 0.72, 130, { size: 84, prog: k, rot: 0 });
  });
  TL.line('l055', spring);

  // ---- 056  Dev warms your lunch in his hands and spends his hour eating it with you. ---------------------------------------------------
  // sitting on the floor of the Room by day, cross-legged, face to face
  const sit = (a, x, z, h, o = {}) => {
    const d = a.d, sh = A.dimsOf(d), hy = 0.16 - d.hipH;
    a.at(x, z, h, hy).tilt(0, 0).pose({ ...standPose(d, { lean: o.lean ?? 8 }), hip: [0, d.hipH, 0], footL: [-0.12, d.hipH - 0.08, 0.36], footR: [0.12, d.hipH - 0.06, 0.3], kneeL: [1, 0.4, 0.4], kneeR: [-1, 0.4, 0.4], footRotL: [0, 0, 60], footRotR: [0, 0, -60], ...(o.pose || {}) });
    return { sh, d };
  };
  const dev = c => {
    roomIn(c, true);
    const dv = K.dev, dd = dv.d, Y = y => y + dd.hipH - 0.16;      // a world height in the frame of a figure sitting on the floor
    sit(dv, 0.55, 0, -90, { pose: { handL: [0.1, Y(0.47), 0.33], handR: [-0.1, Y(0.47), 0.33], palmL: [-1, 0, 0], palmR: [1, 0, 0], curlL: 0.3, curlR: 0.3, elbowL: [1, -0.5, 0], elbowR: [-1, -0.5, 0], head: [16, 0, 0] } });
    dv.face(c.lt < 1.6 ? 'warm' : 'grin');
    const tin = toW(dv, 0, Y(0.4), 0.33); K.give('lunch', HR.makeLunch, K.set.scene, [tin.x, tin.y, tin.z]);
    const td = K.theo.d, TY = y => y + td.hipH - 0.16;
    sit(K.theo, -0.55, 0, 90, { lean: 4, pose: { handL: [0.17, TY(0.3), 0.26], handR: [-0.17, TY(0.3), 0.26], curlL: 0.5, curlR: 0.5, elbowL: [1, -0.3, 0], elbowR: [-1, -0.3, 0] } }); K.theo.face(c.lt < 1.6 ? 'curious' : 'smirk');
    K.cam(c, [0.1, 1.05, 2.4], [0.0, 0.55, 0.0], 36, { push: 0.04 });
    return K.out(c, {}, g => { const [x, y] = K.px(V(tin.x, tin.y + 0.06, tin.z)); warmth(g, x, y, clamp(c.lt / 0.4), c.t); card(g, c, 'DEV', 'WARM HANDS'); }, { set: { door: 0, dim: 0 }, key: KEY });
  };
  TL.line('l056', dev);

  // ---- 057  Mia draws every punch before she throws it. ---------------------------------------------------------------------------------
  const mia = c => {
    roomIn(c, true);
    const m = K.mia, d = m.d, sh = A.dimsOf(d), up = c.lt > c.dur - 0.9;
    m.at(0, -1.0, 0).face(up ? 'idle' : 'focus').pose({ ...standPose(d, { lean: 6 }), handL: [0.08, sh.shY - 0.3, 0.3], handR: [-0.04, sh.shY - 0.26, 0.31], elbowL: [1, -0.6, 0], elbowR: [-1, -0.6, 0], curlL: 0.7, curlR: 0.8, head: [up ? 6 : 30, 0, 0] });
    const nb = toW(m, 0.02, sh.shY - 0.26, 0.33), eye = m.w('headC');
    const book = K.give('notebook', HR.makeNotebook, K.set.scene, [nb.x, nb.y, nb.z], [0, 0, 0], 1.35); book.lookAt(eye);
    K.theo.at(0, 0.6, 180).face('deadpan').pose(K.pocket({ lean: 1 }));
    K.cam(c, [eye.x + 0.62, eye.y + 0.02, eye.z + 1.05], [eye.x + 0.25, eye.y - 0.14, eye.z], 34, { push: 0.04 });
    return K.out(c, {}, g => { sketchPage(g, W * 0.7, H * 0.42, clamp((c.lt - 0.15) / 0.25), clamp((c.lt - 0.3) / (c.dur - 1.2))); card(g, c, 'MIA', 'DRAWS IT FIRST'); }, { set: { door: 0, dim: 0 }, key: KEY });
  };
  TL.line('l057', mia);

  // ---- 058  Brick hits harder than anyone, and then asks: "Does it reset the hurt too?" --------------------------------------------------
  const punchPose = (d, k) => { const sh = A.dimsOf(d); return { ...standPose(d, { lean: lerp(-4, 14, k) }), hip: [0, d.hipH - 0.05, lerp(-0.05, 0.12, k)], handR: [-0.12, sh.shY - 0.06, lerp(0.15, sh.arm + 0.1, k)], elbowR: [-1, -0.3, 0], fingersR: [0, 0.2, 1], palmR: [1, 0, 0], curlR: 1, handL: [0.16, sh.shY - 0.1, 0.22], elbowL: [1, -0.6, 0], curlL: 1, footL: [d.hipW + 0.05, d.ankleH, 0.3], footR: [-d.hipW - 0.05, d.ankleH, -0.3], head: [6, 0, 0] }; };
  const BR = V(0, 0, -1.05);
  const brickHit = c => {
    const rm = roomIn(c), HT = 0.55, k = c.lt < HT ? ease.in(clamp((c.lt - HT + 0.3) / 0.3)) : 1 - 0.6 * ease.out(clamp((c.lt - HT - 0.25) / 0.5));
    K.brick.at(BR.x, BR.z, 0).face(c.lt < HT + 0.1 ? 'fierce' : 'idle').pose(punchPose(K.brick.d, k));
    const tau = c.lt - HT, slide = tau < 0 ? 0 : 0.55 * ease.out(clamp(tau / 0.4)), kh = tau < 0 ? 0 : Math.exp(-4 * tau);
    const th = K.theo.at(0, slide, 180).face(tau < 0 ? 'deadpan' : 'sleepy'); th.pose({ ...standPose(th.d, { lean: -2 - 10 * kh }), head: [10 * kh, 0, 0], curlL: 0.3, curlR: 0.3 }); th.tilt(-10 * kh, 0); K.hands(false); th.pose({ ...K.pocket({ lean: -2 - 10 * kh }), head: [10 * kh, 0, 0] });
    FX.burst(rm.cloud, c.lt, V(0, 0.05, slide), { t0: HT, n: 12, speed: 3, size: 0.25, life: 0.7, up: 0.1, flat: 0.8, seed: 3 });
    K.cam(c, [3.4, 1.25, -0.4], [0, 1.15, -0.45], 34, { shake: 0.07, decay: 4, from: HT });
    return K.out(c, {}, g => {
      if (tau >= 0 && tau < 0.5) { const [x, y] = K.px(th.w('chest')), r = 60 + 600 * tau; g.save(); g.strokeStyle = `rgba(255,255,255,${0.9 * (1 - tau / 0.5)})`; g.lineWidth = 14; g.beginPath(); g.ellipse(x, y, r * 0.45, r, 0, 0, TAU); g.stroke(); g.restore(); }
      card(g, c, 'BRICK', 'HITS HARDEST');
    }, { flash: 0.35 * pulse(c.lt, HT, 0.06), set: { door: 0, dim: 0 }, key: KEYR });
  };
  const brickAsk = c => {
    roomIn(c);
    const b = K.brick, d = b.d; b.at(BR.x, BR.z, 0).face({ ...HR.STUDENT.worry, lookY: -0.04 }).pose({ ...standPose(d, { lean: 6 }), head: [14, 0, 0], handL: [0.14, d.hipH + 0.1, 0.12], handR: [-0.2, d.hipH - 0.02, 0.06], curlL: 0.5, curlR: 0.6 });
    K.theo.at(0, 0.55, 180).face('sleepy').pose(K.pocket({ lean: -2 }));
    const hd = b.w('headC');
    K.cam(c, [hd.x - 0.35, hd.y - 0.32, hd.z + 1.0], [hd.x, hd.y - 0.06, hd.z], 30, { push: 0.04 });
    return K.out(c, {}, null, { set: { door: 0, dim: 0 }, key: KEY });
  };
  TL.line('l058', brickHit, 'and', brickAsk);

  // ---- 059  Those three, you let hit you the right way. They get better. Nobody knows why. ---------------------------------------------------
  const three = c => {
    roomIn(c);
    for (const [n, x, f] of [['dev', -1.1, 'grin'], ['mia', 0, 'idle'], ['brick', 1.15, 'idle']]) { const a = K[n]; a.at(x, -1.6, 0).face(f).pose(standPose(a.d, { lean: 2 })); }
    K.theo.at(0, 0.2, 180).face('deadpan').pose(K.pocket({ lean: 1 }));
    K.cam(c, [1.7, 2.05, 1.9], [-0.1, 1.15, -1.6], 44, { push: 0.04 });
    return K.out(c, {}, g => {
      [['dev', 0.15], ['mia', 0.35], ['brick', 0.55]].forEach(([n, d0]) => { const [x, y] = K.px(K[n].w('headC')), k = clamp((c.lt - d0) / 0.25); if (k > 0) { g.save(); g.strokeStyle = GREEN; g.lineWidth = 12; g.lineCap = 'round'; g.globalAlpha = k; g.beginPath(); g.moveTo(x - 34, y - 190); g.lineTo(x - 8, y - 160); g.lineTo(x + 40, y - 225); g.stroke(); g.restore(); } });
    }, { set: { door: 0, dim: 0 }, key: KEY });
  };
  const better = c => K.flat(c, BOARD, g => honorRoll(g, clamp(c.lt / (c.dur - 0.2))));
  const nobody = c => {
    roomIn(c); hollis(c.t, { amp: 0.8 }); const th = K.theo.at(0.1, -1.6, 20).face(c.lt < 1 ? 'deadpan' : 'smirk').pose(K.pocket({ lean: 1 }));
    K.cam(c, [1.4, 1.45, -3.6], [0.4, 1.1, -0.6], 36, { push: -0.08 });
    return K.out(c, {}, null, { set: eve, key: KEY });
  };
  TL.line('l059', three, 'they', better, 'nobody', nobody);

  // ---- sound ------------------------------------------------------------------------------------------------------------------------
  const shot = name => { const x = TL.shots.find(q => q.name === name && q.id >= 'l042' && q.id <= 'l059'); if (!x) throw new Error('sound: no shot ' + name); return x; };
  const at = (name, dt = 0) => shot(name).t0 + dt, len = name => shot(name).t1 - shot(name).t0, wd = (id, w) => TL.wordTime(id, w);
  const fx = (t, sfx, o = {}) => K.cues.push({ t: +Math.max(0, t).toFixed(3), sfx, ...o });
  const END = L('l059').cutOut, quiet = [[at('replay'), at('notHere')], [at('forty'), at('toss')], [at('rule'), at('win')], [at('aimWhere'), at('token2')], [T52s, T52s + 1], [at('handsTitle'), at('nobody')]];
  fx(at('mop'), 'air', { to: END, gain: 0.55, seed: 197 });
  // the mop: one swish a stroke, wherever Hollis is mopping in the shot
  for (let t = Math.ceil(at('mop') * 1.1) / 1.1; t < END; t += 1 / 1.1) {
    if (quiet.some(([a, b]) => t > a - 0.05 && t < b + 0.05) || (t > at('win') && t < at('token2')) || (t > at('nobody') - 0.05 && t < at('nobody') + 0.1)) continue;
    fx(t - 0.12, 'swish', { gain: 0.16, seed: 300 + Math.round(t * 7) % 40, pan: 0.2 });
  }
  // the door, his steps in
  fx(tIn - 0.45, 'creak', { seed: 106, gain: 0.45 }); for (let t = tIn + 0.2; t < tArr; t += 0.48) fx(t, 'step', { gain: 0.32, seed: 400 + Math.round(t * 10) % 50 });
  fx(at('replay'), 'switch', { gain: 0.5 }); fx(at('replay', 0.05), 'hum7', { to: at('notHere'), gain: 0.35 }); fx(at('notHere') - 0.02, 'switch', { gain: 0.4 });
  fx(at('hollisCard', 0.05), 'thud', { gain: 0.5, seed: 13 });
  // the file card and the chart
  fx(at('forty'), 'paper', { seed: 22, gain: 0.8 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) fx(at('forty', 0.38 + i * 0.455 + j * 0.08), 'key', { gain: 0.32, seed: i * 5 + j });
  fx(at('year', 0.1), 'scribble', { dur: 0.9, gain: 0.5 }); fx(wd('l044', 'nobody') - 0.05, 'scribble', { dur: 0.6, seed: 5, gain: 0.5 });
  // the token, the first time
  fx(TR1 - 0.05, 'whoosh', { dur: HIT1 - TR1 + 0.05, f0: 900, f1: 2600, gain: 0.3, seed: 37 }); fx(HIT1, 'bonk', { gain: 0.8 }); fx(HIT1 + 0.01, 'ding', { gain: 0.35 }); fx(HIT1 + 0.7, 'tap', { gain: 0.5 }); fx(HIT1 + 0.86, 'tap', { gain: 0.3 });
  // the handbook
  fx(at('rule'), 'paper', { seed: 23, gain: 0.8 }); for (let j = 0; j < 9; j++) { fx(at('rule', 0.15 + j * 0.09), 'key', { gain: 0.3, seed: 30 + j }); fx(wd('l046', 'defective#2') - 0.1 + j * 0.09, 'key', { gain: 0.3, seed: 50 + j }); }
  fx(wd('l046', 'defective') + 0.04, 'thud', { gain: 0.9, seed: 14 }); fx(wd('l046', 'defective') + 0.05, 'slap', { gain: 0.6 });
  // the wipe and what is left
  fx(at('wiped'), 'rewind', { dur: len('wiped'), gain: 0.5 }); fx(at('wiped', 0.2), 'zap', { dur: len('wiped') - 0.2, gain: 0.25, seed: 226 });
  fx(at('gone', 0.2), 'odometer', { dur: wd('l047', 'gone') - at('gone') - 0.3, gain: 0.6 }); fx(wd('l047', 'gone') - 0.05, 'boom', { gain: 0.35 });
  // the lessons: falls, the plan
  fx(at('fall1', 0.5), 'whoosh', { dur: 0.3, f0: 300, f1: 900, gain: 0.35, seed: 38 }); fx(at('fall1', 0.35 + 0.62), 'thud', { seed: 15 }); fx(at('fall1', 0.35 + 0.64), 'slap', { gain: 0.5 });
  fx(at('fall2', 0.35), 'whoosh', { dur: 0.3, f0: 300, f1: 900, gain: 0.35, seed: 39 }); fx(at('fall2', 0.2 + 0.62), 'thud', { seed: 16 }); fx(at('fall2', 0.2 + 0.64), 'slap', { gain: 0.5, seed: 2 });
  fx(at('aimWhere', 0.05), 'scribble', { dur: 0.6, seed: 6 }); fx(at('aimWhere', 0.6), 'scribble', { dur: 0.6, seed: 7 }); fx(at('aimWhere', 1.25), 'chime', { gain: 0.45 });
  // the token every evening: off the head, the ear, the palm, caught
  fx(TR2 - 0.05, 'whoosh', { dur: HIT2 - TR2 + 0.05, f0: 900, f1: 2600, gain: 0.3, seed: 40 }); fx(HIT2, 'bonk', { gain: 0.55 }); fx(HIT2 + 0.01, 'ding', { gain: 0.25 });
  const hitE = wd('l051', 'round') + 0.75, hitP = wd('l051', 'palm') - 0.15, hitC = wd('l052', 'catch') + 0.05;
  for (const [h, kind] of [[hitE, 'bonk'], [hitP, 'slap'], [hitC, 'pat']]) { fx(h - 0.4, 'whoosh', { dur: 0.42, f0: 1200, f1: 3200, gain: 0.25, seed: 41 }); fx(h, kind, { gain: kind === 'pat' ? 0.9 : 0.6 }); if (kind !== 'pat') fx(h + 0.7, 'tap', { gain: 0.35 }); }
  fx(hitC + 0.03, 'chime', { gain: 0.5 });
  // the mop stops; one second of nothing; "Hands remember."
  fx(at('handsTitle', 0.08), 'shing', { f: 1500, gain: 0.6 }); fx(at('handsTitle', 0.1), 'thud', { gain: 0.6, seed: 17 });
  // the chalk: the bowler, the body; a thousand of them
  fx(at('bowler', 0.05), 'scribble', { dur: 1.1, gain: 0.5 }); fx(at('bowler', 1.3 + 0.46 * (len('bowler') - 1.6)), 'tick', { gain: 0.8 }); fx(at('bowler', 1.3 + 0.62 * (len('bowler') - 1.6)), 'tick', { gain: 0.8 }); fx(at('bowler', 1.3 + 0.62 * (len('bowler') - 1.6)), 'whoosh', { dur: 0.35, f0: 700, f1: 2000, gain: 0.3, seed: 42 });
  fx(at('readBody', 0.3), 'scribble', { dur: 0.5, seed: 8 }); fx(wd('l054', 'they#2') - 0.1, 'scribble', { dur: 0.7, seed: 9 }); fx(wd('l054', 'body') - 0.05, 'chime', { gain: 0.45 });
  fx(at('spring', 0.05), 'scribble', { dur: 0.5, seed: 10 }); fx(at('spring', 0.4), 'odometer', { dur: len('spring') - 0.7, gain: 0.45, seed: 2 }); fx(at('spring', len('spring') - 0.3), 'chime', { gain: 0.45 });
  // the three
  fx(at('dev', 0.1), 'steam', { dur: len('dev') - 0.2, gain: 0.45 }); fx(at('dev', 0.05), 'thud', { gain: 0.45, seed: 18 });
  fx(at('mia', 0.3), 'scribble', { dur: len('mia') - 1.2, gain: 0.45, seed: 11 }); fx(at('mia', 0.05), 'thud', { gain: 0.45, seed: 19 });
  fx(at('brickHit', 0.25), 'whoosh', { dur: 0.3, f0: 150, f1: 800, seed: 43 }); fx(at('brickHit', 0.55), 'impact', { gain: 0.9, seed: 46 }); fx(at('brickHit', 0.55), 'boom', { gain: 0.35 }); fx(at('brickHit', 0.6), 'skid', { gain: 0.4 }); fx(at('brickHit', 0.05), 'thud', { gain: 0.45, seed: 20 });
  for (let i = 0; i < 3; i++) fx(at('three', 0.15 + i * 0.2), 'blip', { gain: 0.45 });
  fx(at('better', 0.05), 'scribble', { dur: 0.6, seed: 12 }); fx(at('better', 0.25), 'riser', { dur: len('better') - 0.2, gain: 0.25 });
  // music: patient keys while he learns; silence when the mop stops; the choir lands its drum on the title; chalk; the three
  fx(at('mop'), 'music', { id: 'lofi', to: T52s });
  fx(at('applause'), 'music', { id: 'after', to: at('handsTitle', 0.1 + 0.65) });
  fx(at('bowler'), 'music', { id: 'mystery', to: at('dev', 0.3) });
  fx(at('dev'), 'music', { id: 'pizz', to: END });
}
