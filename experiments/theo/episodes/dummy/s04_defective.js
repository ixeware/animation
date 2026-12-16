// IV · Defective (lines 060-073): round 180,000, the last week of freshman year. In Cade's hour, on page three, Theo steps left and the
// light goes past him; for the first time Cade looks at his face. Four names on a report by lunch. That evening the token stays in
// Hollis's fist; Theo says he is done learning how to lose, and leaves. In the morning the form on the principal's desk says the janitor
// tampered with the suit, signed E. Hollis, and the school wipes him instead. At noon he mops the hallway and does not know Theo.
import { V, A, HUD, FX, HR, W, H, DEG, TAU, clamp, lerp, ease, pulse, srand, rr, mixPose, standPose, walkPose, speedLines, burstStar, glint } from './kit.js';
import { HO, HOH, TS, EVE, fileCard, cctv, wipeLine, hollisKit } from './hollis.js';

const KEY = [-0.7, 0.45, 0.55], KEYR = [0.7, 0.45, 0.55], GOLD = '#FFD33A', RED = '#C8352B', INK = '#2A2C3A', PEN = '#1F3E8C';

// ---- 2D pieces --------------------------------------------------------------------------------------------------------------------
// the wall calendar: June of freshman year (the 1st a Monday), days crossed off up to nX, the last week (22-26) ringed
function calendar(g, k, nX, ring, last) {
  if (k <= 0) return;
  g.save(); g.translate(W * 0.5, H * 0.5 + 50 * (1 - ease.out(clamp(k)))); g.rotate(-0.02); g.globalAlpha = clamp(k * 3);
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-596, -446, 1200, 900); g.fillStyle = '#FBF8EF'; g.fillRect(-600, -450, 1200, 900);
  g.fillStyle = '#22386E'; g.fillRect(-600, -450, 1200, 172);
  g.fillStyle = '#F2B92E'; g.textAlign = 'center'; g.font = '110px Anton'; g.fillText('JUNE', 0, -336);
  g.fillStyle = '#FFFFFF'; g.font = '34px Elite'; g.fillText('HARBOR HILL ACADEMY  ·  FRESHMAN YEAR', 0, -296);
  const D = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'], CW = 160, RH = 128, X0 = -560, Y0 = -212;
  g.fillStyle = '#6A6E86'; g.font = '30px Elite'; D.forEach((s, i) => g.fillText(s, X0 + CW * (i + 0.5), -232));
  g.strokeStyle = 'rgba(60,70,110,0.35)'; g.lineWidth = 2;
  for (let r = 0; r <= 5; r++) { g.beginPath(); g.moveTo(X0, Y0 + r * RH); g.lineTo(-X0, Y0 + r * RH); g.stroke(); }
  for (let i = 0; i <= 7; i++) { g.beginPath(); g.moveTo(X0 + i * CW, Y0); g.lineTo(X0 + i * CW, Y0 + 5 * RH); g.stroke(); }
  const cell = d => [X0 + CW * (d % 7), Y0 + RH * Math.floor(d / 7)];
  g.textAlign = 'left'; g.font = '46px Anton'; g.lineCap = 'round';
  for (let d = 1; d <= 30; d++) {
    const [x, y] = cell(d); g.fillStyle = d % 7 === 0 || d % 7 === 6 ? '#B0B4C8' : INK; g.fillText(String(d), x + 14, y + 54);
    const xk = clamp(nX - d + 1); if (xk <= 0) continue;      // crossed off: a red X, stroke by stroke
    const a = clamp(xk * 2), b = clamp(xk * 2 - 1); g.strokeStyle = 'rgba(200,53,43,0.85)'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(x + 36, y + 26); g.lineTo(x + 36 + (CW - 72) * a, y + 26 + (RH - 52) * a); g.stroke();
    if (b > 0) { g.beginPath(); g.moveTo(x + CW - 36, y + 26); g.lineTo(x + CW - 36 - (CW - 72) * b, y + 26 + (RH - 52) * b); g.stroke(); }
  }
  const [x0, y0] = cell(22), [x1] = cell(26), cx = (x0 + x1 + CW) / 2, cy = y0 + RH / 2;
  if (ring > 0) {      // a marker loop round the last week
    const rx = (x1 + CW - x0) / 2 + 34, ry = RH / 2 + 20, n = 64; g.strokeStyle = RED; g.lineWidth = 11; g.beginPath();
    for (let i = 0; i <= n * ring; i++) { const a = -2.9 + i / n * TAU * 1.07, w = 1 + 0.035 * Math.sin(i * 0.7); g.lineTo(cx + rx * w * Math.cos(a), cy + ry * w * Math.sin(a)); }
    g.stroke();
  }
  if (last > 0) {      // in the empty cells under it: LAST WEEK, and an arrow up to the loop
    g.globalAlpha = clamp(k * 3) * clamp(last * 3); g.fillStyle = RED; g.strokeStyle = RED; g.lineWidth = 8; g.font = '70px Marker'; g.textAlign = 'center';
    const tx = X0 + CW * 5, ty = Y0 + 4 * RH + 88; g.fillText('LAST WEEK', tx, ty);
    g.beginPath(); g.moveTo(tx - 120, ty - 62); g.lineTo(tx - 150, cy + RH / 2 + 26); g.stroke(); g.beginPath(); g.moveTo(tx - 172, cy + RH / 2 + 50); g.lineTo(tx - 150, cy + RH / 2 + 26); g.lineTo(tx - 124, cy + RH / 2 + 46); g.stroke();
  }
  g.restore();
}
// page three of Cade's speech, close: the page number circled, the line he likes best marked yellow
function speechPage(g, k, hl) {
  if (k <= 0) return;
  g.save(); g.translate(W * 0.5, H * 0.5 + 40 * (1 - ease.out(clamp(k)))); g.rotate(-0.04); g.globalAlpha = clamp(k * 3);
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-636, -386, 1280, 780); g.fillStyle = '#FBF8EE'; g.fillRect(-640, -390, 1280, 780);
  g.strokeStyle = 'rgba(214,80,80,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-640, -250); g.lineTo(640, -250); g.stroke();
  g.strokeStyle = 'rgba(120,150,210,0.35)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-640, -140 + i * 110); g.lineTo(640, -140 + i * 110); g.stroke(); }
  g.fillStyle = '#22386E'; g.font = '64px Anton'; g.textAlign = 'left'; g.fillText('GRADUATION SPEECH', -590, -285);
  g.strokeStyle = RED; g.lineWidth = 8; g.beginPath(); g.arc(520, -318, 64, 0, TAU); g.stroke(); g.fillStyle = RED; g.font = '100px Anton'; g.textAlign = 'center'; g.fillText('3', 520, -282);
  const L = ['...and a leader, Harbor Hill,', 'sees every single face.', 'I never forget a face.'];
  g.font = '66px Marker'; g.textAlign = 'left';
  if (hl > 0) { const w = g.measureText(L[1]).width; g.fillStyle = 'rgba(255,222,60,0.62)'; g.fillRect(-596, -98, (w + 20) * clamp(hl), 70); }
  g.fillStyle = INK; L.forEach((ln, i) => g.fillText(ln, -590, -158 + i * 110));
  g.restore();
}
// tally marks in ink, five to a gate, n of them in rows of `per` from (x, y)
function tallies(g, n, x, y, { per = 60, gw = 66, row = 62, color = INK } = {}) {
  g.save(); g.strokeStyle = color; g.lineWidth = 5; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / per), j = i % per, m = j % 5, bx = x + Math.floor(j / 5) * gw, by = y + r * row; g.beginPath();
    if (m < 4) { g.moveTo(bx + m * 11, by); g.lineTo(bx + m * 11 + 2, by + 42); } else { g.moveTo(bx - 6, by + 34); g.lineTo(bx + 44, by + 8); }
    g.stroke();
  }
  g.restore();
}
// the report by lunch: one event, four signatures
function report(g, k, sig) {
  if (k <= 0) return;
  g.save(); g.translate(W * 0.5, H * 0.52 + 50 * (1 - ease.out(clamp(k)))); g.rotate(0.03); g.globalAlpha = clamp(k * 3);
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-576, -426, 1160, 860); g.fillStyle = '#F8F5EA'; g.fillRect(-580, -430, 1160, 860);
  g.fillStyle = '#22386E'; g.textAlign = 'center'; g.font = '58px Anton'; g.fillText('HARBOR HILL ACADEMY', 0, -352); g.font = '38px Elite'; g.fillText('INCIDENT REPORT  ·  ROOM 0', 0, -298);
  g.fillRect(-520, -272, 1040, 4);
  g.textAlign = 'left'; g.fillStyle = INK; g.font = '44px Elite';
  g.fillText('FILED:    11:58 AM', -520, -200); g.fillText('SUBJECT:  THE TARGET', -520, -132); g.fillText('EVENT:', -520, -64);
  g.fillStyle = RED; g.font = '50px Anton'; g.fillText('TARGET EVADED A HIT', -300, -64);
  g.fillStyle = INK; g.font = '44px Elite'; g.fillText('SIGNED:', -520, 16);
  const S = [['Hog', '84px Marker', -430, 150, -0.06], ['Tally', '78px Pacifico', 70, 150, -0.03], ['Sloane', '96px Caveat', -430, 300, 0.02], ['Cade', '80px Pacifico', 70, 300, -0.05]];
  S.forEach(([name, font, x, y, rot], i) => {
    const f = clamp(sig - i); g.strokeStyle = 'rgba(60,70,110,0.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 10, y + 22); g.lineTo(x + 400, y + 22); g.stroke();
    if (f <= 0) return;
    g.save(); g.font = font; const w = g.measureText(name).width; g.beginPath(); g.rect(x - 30, y - 130, (w + 80) * f, 190); g.clip();
    g.translate(x, y); g.rotate(rot); g.fillStyle = PEN; g.fillText(name, 0, 0);
    g.strokeStyle = PEN; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-6, 16); g.quadraticCurveTo(w * 0.5, 34, w + 30, 6); g.stroke();
    g.restore();
  });
  g.restore();
}
// the principal's desk in the morning, seen from above: the wood, the low sun, a mug, the name plate, the pen, and the form.
// o: { s (zoom), cx, cy (the desk point at the centre of the frame), mark0 (0..1 a yellow mark under "Target evaded."),
//      mark1 (0..1 the same under the cause), sun (seconds: the light moves), dust }
function desk(g, o) {
  g.save(); g.fillStyle = '#6E4832'; g.fillRect(0, 0, W, H);
  g.translate(W / 2, H / 2); g.scale(o.s, o.s); g.translate(-o.cx, -o.cy);
  const r = srand(31); g.strokeStyle = 'rgba(40,20,10,0.2)'; g.lineWidth = 4;
  for (let i = 0; i < 46; i++) { const y = -1500 + i * 66 + rr(r, -12, 12); g.beginPath(); g.moveTo(-2400, y); for (let x = -2400; x <= 2400; x += 200) g.lineTo(x, y + 9 * Math.sin(x * 0.004 + i)); g.stroke(); }
  // the sun through a window: a warm slanted band
  const sx = -900 + 40 * Math.sin((o.sun ?? 0) * 0.3); g.fillStyle = 'rgba(255,214,150,0.16)'; g.beginPath(); g.moveTo(sx, -1600); g.lineTo(sx + 900, -1600); g.lineTo(sx + 1900, 1600); g.lineTo(sx + 1000, 1600); g.closePath(); g.fill();
  // a mug and its ring on the wood
  g.strokeStyle = 'rgba(60,30,15,0.2)'; g.lineWidth = 9; g.beginPath(); g.arc(-760, 300, 96, 0, TAU); g.stroke();
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(-830, -400, 118, 0, TAU); g.fill();
  g.fillStyle = '#ECE7DC'; g.beginPath(); g.arc(-840, -410, 112, 0, TAU); g.fill(); g.fillRect(-740, -440, 90, 60); g.fillStyle = '#4A2C1C'; g.beginPath(); g.arc(-840, -410, 88, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(-870, -440, 26, 0, TAU); g.fill();
  // the name plate
  g.save(); g.translate(930, -560); g.rotate(0.05); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-286, -66, 580, 140); g.fillStyle = '#3A2418'; g.fillRect(-290, -70, 580, 140);
  g.fillStyle = '#D9B45A'; g.fillRect(-260, -46, 520, 92); g.fillStyle = '#3A2418'; g.font = '58px Graduate'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PRINCIPAL', 0, 4); g.restore();
  // the form
  g.save(); g.rotate(-0.03); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-444, -574, 900, 1160); g.fillStyle = '#F8F5EA'; g.fillRect(-450, -580, 900, 1160);
  g.textAlign = 'center'; g.fillStyle = '#22386E'; g.font = '54px Anton'; g.fillText('HARBOR HILL ACADEMY', 0, -500); g.font = '34px Elite'; g.fillText('ROOM 0  ·  FORM 14-B  ·  TARGET STATUS', 0, -452); g.fillRect(-400, -428, 800, 4);
  g.textAlign = 'left'; g.fillStyle = '#6A6E86'; g.font = '36px Elite'; g.fillText('DATE:  JUNE 24', -400, -370); g.fillText('INCIDENT:', -400, -280); g.fillText('CAUSE:', -400, -110); g.fillText('SIGNED:', -400, 190);
  const mark = (x, y, w, k) => { if (k > 0) { g.fillStyle = 'rgba(255,222,60,0.55)'; g.fillRect(x - 8, y - 50, (w + 16) * clamp(k), 64); } };
  g.font = '60px Elite'; const t0 = 'Target evaded.', c1 = 'The janitor tampered', c2 = 'with the suit.';
  mark(-400, -200, g.measureText(t0).width, o.mark0 ?? 0);
  const w1 = g.measureText(c1).width, w2 = g.measureText(c2).width, m1 = o.mark1 ?? 0;
  mark(-400, -30, w1, m1 * (w1 + w2) / w1); mark(-400, 50, w2, (m1 * (w1 + w2) - w1) / w2);
  g.fillStyle = INK; g.fillText(t0, -400, -200); g.fillText(c1, -400, -30); g.fillText(c2, -400, 50);
  g.strokeStyle = 'rgba(60,70,110,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-260, 350); g.lineTo(380, 350); g.stroke();
  g.fillStyle = PEN; g.font = '120px Pacifico'; g.fillText('E. Hollis', -230, 320);
  g.fillStyle = '#6A6E86'; g.font = '32px Elite'; g.fillText('E. HOLLIS, CUSTODIAN', -250, 400);
  g.restore();
  // the pen, left where it signed
  g.save(); g.translate(470, 420); g.rotate(-0.6); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-196, 6, 400, 30); g.fillStyle = '#1C1E2A'; g.fillRect(-200, -14, 400, 30); g.fillStyle = '#D9B45A'; g.fillRect(90, -14, 20, 30); g.fillRect(-200, -14, 30, 30); g.restore();
  // dust in the sun
  if (o.dust) { const rd = srand(5); g.fillStyle = 'rgba(255,240,210,0.5)'; for (let i = 0; i < 40; i++) { const x = rr(rd, -1100, 1100) + 30 * Math.sin(o.dust * 0.4 + i), y = rr(rd, -800, 800) - 20 * o.dust * rr(rd, 0.3, 1); g.beginPath(); g.arc(x, y, rr(rd, 2, 5), 0, TAU); g.fill(); } }
  g.restore();
}
// GLITCH, as the school's log writes it: a word with its colours torn apart
function glitchWord(g, text, x, y, size, k, t) {
  if (k <= 0) return;
  g.save(); g.font = `${size}px Anton`; g.textAlign = 'center'; g.globalAlpha = clamp(k * 3); g.lineJoin = 'round';
  const j = 5 + 3 * Math.sin(t * 47);
  g.fillStyle = 'rgba(255,40,90,0.9)'; g.fillText(text, x - j, y); g.fillStyle = 'rgba(40,220,255,0.9)'; g.fillText(text, x + j, y);
  g.strokeStyle = '#1B1B2A'; g.lineWidth = 12; g.strokeText(text, x, y); g.fillStyle = '#FFFFFF'; g.fillText(text, x, y);
  const r = srand(Math.floor(t * 12));      // torn slices, a new tear every 1/12 s
  for (let i = 0; i < 2; i++) { const sy = y - size * rr(r, 0.1, 0.8), sh = rr(r, 4, 10), dx = rr(r, -18, 18); g.drawImage(g.canvas, x - size * 2.2, sy, size * 4.4, sh, x - size * 2.2 + dx, sy, size * 4.4, sh); }
  g.restore();
}

export function add(K) {
  const TL = K.TL, L = id => TL.byId.get(id), T = (id, w) => (w ? TL.wordTime(id, w) : L(id).t0);
  const HK = hollisKit(K), { toW, hollis } = HK;
  const card = (g, c, name, sub) => HUD.nameCard(g, name, sub, c.lt - 0.05, { y: H - 300 });
  const roomDay = c => { const rm = K.in(c, 'room', { near: 0.3 }); K.hands(true); return rm; };
  const roomEve = (c, hands = false) => { const rm = K.in(c, 'room', { near: 0.3 }); K.hands(hands); return rm; };
  const hallIn = c => { const h = K.in(c, 'hall', { near: 0.2 }); K.hands(false); return h; };
  // the Target at his spot, facing the door; hit: 0..1 pushed back
  const dummy = (hit = 0, face = 'deadpan', o = {}) => { const th = K.theo.at(o.x ?? 0, o.z ?? 0, 180).face(face), d = th.d; th.pose({ ...standPose(d, { lean: -2 }), head: [8 * hit, 0, 0], curlL: 0.3, curlR: 0.3 }); th.tilt(-12 * hit, 0); return th; };
  const punchPose = (d, k) => { const sh = A.dimsOf(d); return { ...standPose(d, { lean: lerp(-4, 14, k) }), hip: [0, d.hipH - 0.05, lerp(-0.05, 0.12, k)], handR: [-0.12, sh.shY - 0.02, lerp(0.15, sh.arm + 0.12, k)], elbowR: [-1, -0.3, 0], fingersR: [0, 0.2, 1], palmR: [1, 0, 0], curlR: 1, handL: [0.16, sh.shY - 0.1, 0.22], elbowL: [1, -0.6, 0], curlL: 1, footL: [d.hipW + 0.05, d.ankleH, 0.3], footR: [-d.hipW - 0.05, d.ankleH, -0.3], head: [6, 0, 0] }; };
  const talking = (c, a, b) => (Math.sin(c.t * 16) > 0 ? a : b);

  // ---- 060  Round one hundred and eighty thousand. The last week of freshman year. -----------------------------------------------
  // three more, like every hour: two fists and Hog's, the counter turning over to 180,000
  const ATT = V(0, 0, -0.98), HITS = [0.32, 0.95, 1.6];
  const r180k = c => {
    roomDay(c);
    const lt = c.lt, i = lt < 0.64 ? 0 : lt < 1.27 ? 1 : 2, h0 = HITS[i], a = K[['s1', 's3', 'hog'][i]];
    const k = ease.in(clamp((lt - h0 + 0.24) / 0.24)) * (1 - 0.35 * ease.out(clamp((lt - h0 - 0.12) / 0.3)));
    a.at(ATT.x, ATT.z - (i === 2 ? 0.12 : 0), 0).face(i === 2 ? (lt < h0 ? 'rage' : 'grin') : (lt < h0 ? 'fierce' : 'grin')).pose(punchPose(a.d, k));
    const s = lt - h0, hit = s < 0 ? 0 : (i === 2 ? 1.5 : 1) * Math.exp(-s * 6);
    dummy(clamp(hit), 'sleepy', { z: 0.1 * clamp(hit) });
    const n = 179997 + HITS.filter(h => lt >= h).length, gold = lt >= HITS[2];
    K.cam(c, [5.2, 1.15, -0.45], [0, 1.0, -0.45], 34, { shake: i === 2 ? 0.07 : 0.035, decay: 6, from: h0 });
    return K.out(c, {}, g => {
      if (s >= 0 && s < 0.09) { const [x, y] = K.px(V(0, 1.32, -0.14)); burstStar(g, x, y, i === 2 ? 170 : 110, 9 + i, { fill: '#FFFFFF', stroke: HUD.INK, lw: 7 }); }
      HUD.label(g, 'ROUND', W * 0.77, H * 0.1, 60);
      HUD.label(g, n.toLocaleString('en-US'), W * 0.77, H * 0.24, gold ? 170 + 40 * pulse(lt, HITS[2], 0.25) : 150, { color: gold ? GOLD : '#FFFFFF' });
    }, { flash: 0.3 * pulse(lt, h0, 0.06), key: KEYR });
  };
  const cal = c => K.flat(c, '#34405A', g => calendar(g, clamp(c.lt / 0.25), 21 + 2.2 * clamp((c.lt - 0.3) / 0.8), clamp((c.lt - c.word('last') + 0.1) / 0.45), clamp((c.lt - c.word('week') + 0.05) / 0.2)));
  TL.line('l060', r180k, 'the', cal);

  // ---- 061  Cade's hour. He is on page three of his speech, and the light comes the way it has come a hundred and eighty times. --
  const CD = V(0.45, 0, -3.6), BEAMTO = V(0, 1.3, -0.12);      // his chest
  const cadeBeamPose = d => { const sh = A.dimsOf(d); return { ...standPose(d, { lean: 2 }), handR: [-sh.sx, sh.shY + 0.02, sh.arm * 0.95], elbowR: [-1, -0.5, 0], fingersR: [-0.1, 0.95, 0.25], palmR: [0, 0, 1], curlR: 0.04, spreadR: 0.8, handL: [0.07, sh.shY - 0.3, 0.3], elbowL: [1, -0.7, 0], palmL: [0, 1, 0.3], curlL: 0.35, head: [24, -8, 0] }; };
  const cadeReadPose = d => { const sh = A.dimsOf(d); return { ...standPose(d, { lean: 2 }), handL: [0.07, sh.shY - 0.3, 0.3], elbowL: [1, -0.7, 0], palmL: [0, 1, 0.3], curlL: 0.35, curlR: 0.4, head: [24, -8, 0] }; };
  const cadeAt = (face, o = {}) => {
    const cd = K.cade.at(CD.x, CD.z, 0).face({ ...HR.CADE[face], lookY: o.lookY ?? -0.65, lookX: o.lookX ?? 0.15, lidDrop: o.lid ?? 0.4 }).pose(o.pose || cadeBeamPose(K.cade.d));
    if (o.cards !== false) K.give('cards', HR.makeCards, cd.fig.handL, [-0.02, 0.085, 0.03], [0.2, 0, 1.2]);
    return cd;
  };
  const beamOn = (rm, cd, c, o = {}) => { const w = cd.w('wrR'), a = V(w.x, w.y + 0.07, w.z + 0.1); rm.beam.set(a, o.to || BEAMTO, { k: o.k ?? 1, t: c.t, charge: o.charge ?? 0, hitK: o.hitK ?? 0.5, r: o.r ?? 0.1, glow: 0.35 }); return a; };
  const cadeHour = c => {
    roomDay(c); cadeAt(talking(c, 'speech', 'smug'), { pose: cadeReadPose(K.cade.d) }); dummy(0, 'sleepy');
    K.cam(c, [1.1, 1.66, 2.4], [0.25, 1.3, -3.6], 32, { push: 0.05 });
    return K.out(c, {}, g => HUD.title(g, "CADE'S HOUR", c.lt - 0.05, { y: H * 0.15, size: 120 }), { key: KEY });
  };
  const page3 = c => K.flat(c, '#DCDDE8', g => speechPage(g, clamp(c.lt / 0.2), clamp((c.lt - 0.45) / 0.8)));
  const light180 = c => {
    const rm = roomDay(c), cd = cadeAt('aim'), HT = 0.15;
    beamOn(rm, cd, c, { k: c.lt > HT ? 1 : 0, charge: clamp(c.lt / HT) });
    dummy(c.lt > HT ? 0.8 : 0, 'deadpan');
    K.cam(c, [5.6, 1.55, -1.9], [0, 1.2, -1.9], 34, { shake: 0.03, from: HT, push: 0.04 });
    const w0 = c.word('comes'), n = Math.max(1, Math.round(lerp(1, 180, ease.in(clamp((c.lt - w0) / (c.word('times') - w0))))));
    return K.out(c, { bloom: [0.35, 0.4, 1.1] }, g => {
      if (c.lt >= HT && c.lt < HT + 0.1) { const [x, y] = K.px(BEAMTO); burstStar(g, x, y, 190, 11, { fill: '#FFE7A8', stroke: HUD.INK, lw: 8 }); }
      if (c.lt > w0) { tallies(g, n, 110, 80); HUD.label(g, '×' + n, W * 0.83, H * 0.2, n >= 180 ? 160 : 120, { color: n >= 180 ? GOLD : '#FFFFFF', pop: clamp((c.lt - w0) / 0.15) }); }
    }, { flash: 0.25 * pulse(c.lt, HT, 0.08), flashColor: '#FFE2A0', key: KEY });
  };
  TL.line('l061', cadeHour, 'page', page3, 'light', light180);

  // ---- 062  You are so tired of page three. ----------------------------------------------------------------------------------------
  const tired = c => {
    const rm = roomDay(c), cd = cadeAt('speech'); beamOn(rm, cd, c, { hitK: 0.25 });
    const th = dummy(0.8, c.lt > 0.2 && c.lt < 1.25 ? 'yawn' : 'sleepy'), hd = th.w('headC');
    K.cam(c, [hd.x - 0.7, hd.y + 0.32, hd.z - 1.15], [hd.x, hd.y - 0.0, hd.z], 26, { push: 0.04 });
    return K.out(c, { bloom: [0.35, 0.4, 1.1] }, null, { key: KEY, warm: { k: 0.45, dir: [0.2, 0.1, -1] } });
  };
  TL.line('l062', tired);

  // ---- 063  You step left. For the first time in a year, he looks at your face. -------------------------------------------------------
  // one step to his own left (world -X), in slow motion; the light goes on through the place he was
  const STEP = 0.72, TSTEP = T('l063', 'left') - 0.05;
  const stepS = t => ease.inOut(clamp((t - TSTEP) / 0.42));
  const theoStep = (t, face) => {
    const s = stepS(t), th = K.theo.face(face), d = th.d, sA = clamp(s * 2), sB = clamp(s * 2 - 1), lift = Math.sin(Math.PI * s);
    th.at(-STEP * s, 0, 180).tilt(0, 0).pose({ ...standPose(d, { lean: -2 }), hip: [0, d.hipH - 0.05 * lift, 0], curlL: 0.3, curlR: 0.3, head: [0, 8 * lift, 0],
      footL: [d.hipW + 0.03 + STEP * (sA - s), d.ankleH + 0.1 * Math.sin(Math.PI * sA), 0], footR: [-d.hipW - 0.03 + STEP * (sB - s), d.ankleH + 0.07 * Math.sin(Math.PI * sB), 0] });
    return th;
  };
  const missTo = (a, t) => { const dir = BEAMTO.clone().sub(a).normalize(), s = clamp((t - TSTEP - 0.12) / 0.18); return s <= 0 ? BEAMTO.clone() : a.clone().addScaledVector(dir, lerp(BEAMTO.distanceTo(a), 40, ease.in(s))); };
  const slow = c => { const t0 = c.t - c.lt, w = TSTEP - t0; return c.lt < w ? c.t : t0 + w + (c.lt - w) * 0.5; };      // half speed from the step
  const stepLeft = c => {
    const rm = roomDay(c), cd = cadeAt('speech'), t = slow(c), a = beamOn(rm, cd, { ...c, t }, { to: missTo(cd.w('wrR'), t), hitK: stepS(t) > 0.3 ? 0 : 0.5 });
    theoStep(t, stepS(t) > 0.2 ? 'deadpan' : 'sleepy');
    K.cam(c, [-0.2, 3.3, 3.6], [-0.25, 1.0, -1.8], 40, { push: 0.03 });
    return K.out(c, { bloom: [0.35, 0.4, 1.1] }, g => {
      const s = stepS(t); if (s > 0.05 && s < 0.95) { const [x, y] = K.px(V(-STEP * s, 1.1, 0)); speedLines(g, x, y, { n: 36, inner: 0.3, reach: 0.5, alpha: 0.3 * Math.sin(Math.PI * s), color: '60,64,90', seed: 4 }); }
    }, { key: KEY });
  };
  // his hand drops, the cards go, the light dies
  const cardsFall = c => {
    const rm = roomDay(c), lt = c.lt, dk = ease.inOut(clamp(lt / 0.4)), d = K.cade.d;
    const cd = K.cade.at(CD.x, CD.z, 0).face({ ...HR.CADE.shock, lookY: lerp(-0.65, -0.2, dk), lookX: 0.15, lidDrop: lerp(0.4, 0.05, dk) }).pose(mixPose(cadeBeamPose(d), { ...standPose(d), head: [10, -8, 0] }, dk));
    const kb = 1 - ease.in(clamp(lt / 0.3)); if (kb > 0) { const w = cd.w('wrR'), a = V(w.x, w.y + 0.07, w.z + 0.1); rm.beam.set(a, a.clone().addScaledVector(BEAMTO.clone().sub(a).normalize(), 40), { k: kb, t: c.t, hitK: 0, r: 0.1, glow: 0.35 }); }
    // the cards: they leave the hand at once and fall, turning
    const hw = cd.w('wrL'), tau = Math.max(0, lt - 0.05), y = Math.max(0.01, hw.y + 0.05 - 4.9 * tau * tau * 0.3);      // paper falls slowly
    for (let i = 0; i < 3; i++) K.give('card' + i, HR.makeCards, K.set.scene, [hw.x + 0.06 * i + 0.25 * tau * (i - 1), Math.max(0.01, y - 0.04 * i), hw.z + 0.08 + 0.15 * tau], [0.2 + tau * (2 + i), tau * (1.5 - i), 1.2 + tau * 3 * (i - 1)], 0.9);
    K.cam(c, [CD.x + 1.1, 1.3, CD.z + 1.05], [CD.x + 0.12, 0.95, CD.z + 0.25], 36, { push: 0.03 });
    return K.out(c, { bloom: [0.35, 0.4, 1.1] }, null, { key: KEYR });
  };
  // Cade's eyes come up off the page to yours: the camera is where your eyes are now
  const looks = c => {
    roomDay(c); const th = dummy(0, 'deadpan', { x: -STEP }), hdT = th.w('headC'), up = ease.inOut(clamp((c.lt - 0.2) / 0.5));
    const cd = K.cade.at(CD.x, CD.z, 0), d = cd.d, e = cd.eyes(hdT);
    cd.face({ ...HR.CADE[up > 0.45 ? 'shock' : 'speech'], lookY: lerp(-0.65, 0.02, up), lookX: lerp(0.15, 0, up), lidDrop: lerp(0.4, 0, up) }).pose({ ...standPose(d), head: [lerp(24, e[0], up), lerp(-8, e[1], up), 0] });
    const hd = cd.w('headC'), cam = hd.clone().addScaledVector(hdT.clone().sub(hd).normalize(), 1.7);
    K.cam(c, cam.toArray(), [hd.x, hd.y - 0.03, hd.z], 24, { push: 0.12 });
    return K.out(c, {}, null, { key: KEY });
  };
  TL.line('l063', stepLeft, 'time', cardsFall, 'he', looks);

  // ---- 064  By lunch there are four names on a report. --------------------------------------------------------------------------
  const rep = c => K.flat(c, '#2B2F45', g => report(g, clamp(c.lt / 0.2), (c.lt - 0.3) * 2.6));
  TL.line('l064', rep);

  // ---- 065  That evening you tell the old man. The token stays in his fist. -------------------------------------------------------------
  const eveTheo = (face = 'deadpan') => K.theo.at(TS.x, TS.z, 0).tilt(0, 0).face(face).pose(K.pocket({ lean: 1 }));
  const T65 = T('l065');
  const turnTo = (t, t0) => lerp(HOH, 190, ease.inOut(clamp((t - t0) / 0.8)));
  const tell = c => {
    roomEve(c); hollis(c.t, { amp: lerp(1, 0, clamp((c.lt - 0.5) / 0.7)), lean: ease.inOut(clamp((c.lt - 0.9) / 0.6)), h: turnTo(c.t, T65 + 1.0), face: 'kind' }); eveTheo(talking(c, 'say', 'deadpan'));
    K.cam(c, [3.6, 1.25, -0.25], [0.25, 1.15, -0.2], 36, { push: 0.04 });
    return K.out(c, {}, g => HUD.label(g, 'THAT EVENING', W * 0.22, H * 0.14, 84, { pop: clamp(c.lt / 0.2) }), { set: EVE, key: KEY });
  };
  // his hand goes to the pocket for the token, and closes on it there
  const fist = c => {
    roomEve(c); const f = ease.inOut(clamp(c.lt / 0.45)), cl = lerp(0.25, 1, ease.inOut(clamp((c.lt - 0.75) / 0.45)));
    const { hl } = hollis(c.t, { amp: 0, lean: 1, h: 190, face: 'grave', fist: f, curl: cl, palm: [0, 1, 0.25] }); eveTheo('deadpan');
    // the token lies in his palm, then the fingers close over it
    const w = hl.w('wrR'), e = hl.w('elR'), dir = w.clone().sub(e).normalize(), p = w.clone().addScaledVector(dir, 0.075); p.y += 0.025;
    K.give('token', HR.makeToken, K.set.scene, [p.x, p.y, p.z], [1.35, 0.3, 0], 1.3);
    const cam = toW(hl, -0.52, 0, 0.72);
    K.cam(c, [cam.x, w.y + 0.1, cam.z], [p.x, p.y - 0.01, p.z], 30, { push: 0.04 });
    return K.out(c, {}, g => { const [x, y] = K.px(p), k = 0.9 * pulse(c.lt, 0.5, 0.45); if (k > 0.02) glint(g, x, y, 60 * k, k); }, { set: EVE, key: KEYR });
  };
  TL.line('l065', tell, 'the#2', fist);

  // ---- 066  "Then tomorrow you fall twice as well, and they'll call it a glitch." ----------------------------------------------------
  const twice = c => {
    roomEve(c); hollis(c.t, { amp: 0, lean: 1, h: 190, face: talking(c, 'talk', 'grave'), fist: 1 }); eveTheo('deadpan');
    const hd = K.hollis.w('headC');
    K.cam(c, [hd.x - 0.5, hd.y + 0.05, hd.z - 1.15], [hd.x, hd.y - 0.02, hd.z], 30, { push: 0.03 });
    return K.out(c, {}, null, { set: EVE, key: KEY });
  };
  // tomorrow, as the Room's camera will see it: the light, a perfect fall, and the log calls it a glitch
  const glitch = c => {
    const rm = roomDay(c), cd = cadeAt('aim'), HT = 0.12; beamOn(rm, cd, c, { k: c.lt > HT ? 1 - ease.in(clamp((c.lt - 0.45) / 0.2)) : 0, charge: clamp(c.lt / HT) });
    HK.fall(c.lt - 0.2, 'back', 'deadpan', V(0, 0, 0), 180);
    K.cam(c, [3.4, 3.4, 2.4], [0, 0.6, -1.2], 50, { push: 0.02 });
    const gk = clamp((c.lt - c.word('glitch') + 0.15) / 0.12);
    return K.out(c, { sat: 0.12, contrast: 1.12, exposure: 0.95 }, g => {
      cctv(g, c.t, 'CAM 01  ROOM 0', '16:12');
      glitchWord(g, 'GLITCH', W * 0.5, H * 0.5, 190, gk, c.t);
      if (gk > 0) { g.save(); g.globalAlpha = gk; g.fillStyle = 'rgba(20,22,30,0.6)'; g.fillRect(76, 204, 1000, 46); g.fillStyle = '#F2F2F2'; g.font = '30px Pixel'; g.textAlign = 'left'; g.fillText('16:12:07  TARGET DOWN  x2  ->  LOGGED: GLITCH', 90, 236); g.restore(); }
    }, { key: KEY });
  };
  TL.line('l066', twice, 'and', glitch);

  // ---- 067  "I'm done learning how to lose." ------------------------------------------------------------------------------------------
  const done = c => {
    roomEve(c); hollis(c.t, { amp: 0, lean: 1, h: 190, face: 'grave', fist: 1 }); const th = eveTheo(talking(c, 'say', 'resolve')), hd = th.w('headC');
    K.cam(c, [hd.x + 0.32, hd.y - 0.12, hd.z + 0.95], [hd.x, hd.y + 0.01, hd.z], 30, { push: 0.05 });
    return K.out(c, {}, null, { set: EVE, key: KEYR });
  };
  TL.line('l067', done);

  // ---- 068  It is the last thing you say to him. ---------------------------------------------------------------------------------------
  // he turns and walks to the open door; Hollis goes back to the floor and does not watch him go
  const leaves = c => {
    roomEve(c); hollis(c.t, { amp: lerp(0, 0.7, clamp((c.lt - 0.6) / 0.8)), lean: 1 - ease.inOut(clamp((c.lt - 0.2) / 0.6)), h: lerp(190, HOH, ease.inOut(clamp((c.lt - 0.2) / 0.9))), face: 'grave', fist: 1 - clamp((c.lt - 0.2) / 0.5) });
    const turn = ease.inOut(clamp(c.lt / 0.45)), walk = Math.max(0, c.lt - 0.4), th = K.theo.face('deadpan'), d = th.d, wp = walkPose(d, walk * 1.92, {}), base = K.pocket({ lean: 3 });
    th.at(TS.x, TS.z - 1.15 * walk, lerp(0, 180, turn)).tilt(0, 0).pose(walk > 0 ? { ...base, hip: wp.hip, footL: wp.footL, footR: wp.footR, footRotL: wp.footRotL, footRotR: wp.footRotR, kneeL: wp.kneeL, kneeR: wp.kneeR } : base);
    K.cam(c, [-0.9, 1.35, 3.9], [0.2, 1.05, -2.6], 34, { push: 0.03 });
    return K.out(c, {}, null, { set: EVE, key: KEY });
  };
  TL.line('l068', leaves);

  // ---- 069  In the morning there is a form on the principal's desk. "Target evaded. Cause: the janitor tampered with the suit. Signed, E. Hollis."
  const deskShot = (c, o) => K.flat(c, '#6E4832', g => { desk(g, { sun: c.t, dust: c.t, ...o }); if (o.title) HUD.title(g, 'NEXT MORNING', c.lt - 0.1, { y: H * 0.11, size: 100, out: 1.9 }); });
  const morning = c => deskShot(c, { s: lerp(0.5, 0.66, ease.inOut(c.u)), cx: 0, cy: -10, title: true });
  const form1 = c => deskShot(c, { s: lerp(1.5, 1.6, c.u), cx: -40, cy: -230, mark0: clamp((c.lt - 0.05) / 0.45) });
  const form2 = c => deskShot(c, { s: lerp(1.4, 1.5, c.u), cx: -30, cy: -10, mark0: 1, mark1: clamp((c.lt - c.word('janitor') + 0.15) / (c.word('suit') - c.word('janitor') + 0.35)) });
  const sign = c => deskShot(c, { s: lerp(1.6, 1.85, ease.inOut(c.u)), cx: -20, cy: 320, mark0: 1, mark1: 1 });
  TL.line('l069', morning, 'target', form1, 'cause', form2, 'signed', sign);

  // ---- 070  A former Target is still school property. So they don't recalibrate you. ---------------------------------------------------
  const property = c => K.flat(c, '#2A2420', g => { fileCard(g, clamp(c.lt / 0.3), 4); HUD.stamp(g, 'SCHOOL PROPERTY', W * 0.5, H * 0.8, clamp((c.lt - c.word('school') - 0.1) / 0.12), { size: 96, rot: -0.06 }); });
  // they recalibrate him: Hollis upright on his mop in the empty Room, and the line comes down
  const wipeH = c => {
    roomEve(c); hollis(c.t, { amp: 0, lean: 1, h: 0, face: 'kind', at: TS, bucket: false });
    K.cam(c, [0.0, 1.25, TS.z + 4.2], [0.0, 1.0, TS.z], 34, { push: 0.04 });
    const k = ease.inOut(clamp((c.lt - 0.25) / (c.dur - 0.35)));
    return K.out(c, {}, g => { wipeLine(g, k); HUD.label(g, 'RECALIBRATING ' + Math.round(k * 100) + '%', W / 2, H * 0.12, 70, { color: '#2E6E9A', ink: '#FFFFFF', pop: clamp(c.lt / 0.2) }); card(g, c, 'E. HOLLIS', 'FORMER TARGET'); }, { set: { door: 0, dim: 1, noDoor: true }, key: KEY });
  };
  TL.line('l070', property, "don't", wipeH);

  // ---- 071  At noon he is mopping the hallway. Same mop. Same corner first. --------------------------------------------------------------
  const T71 = T('l071'), HL = V(0.5, 0, 3.0), HLH = 180, CR = V(-1.3, 0, 15.9), CRH = 332;
  // students between classes, walking both ways along the lockers
  const WALK = [['s0', -1.2, 0.5, 1.2, 0], ['s2', 1.25, 9, -1.1, 180], ['s4', -0.95, 7, -1.3, 180], ['s5', 1.55, 1.5, 1.0, 0], ['s3', -1.35, 3.5, 0.9, 0], ['s1', 0.95, 13, -1.2, 180]];      // none passes the camera
  const walkers = t => { for (const [n, x, z0, v] of WALK) { const a = K[n], z = z0 + v * (t - T71); a.at(x, z, v > 0 ? 0 : 180).face('idle').pose(walkPose(a.d, Math.abs(v * (t - T71)) / 0.6 + z0, {})); } };
  const noon = c => {
    hallIn(c); hollis(c.t, { at: HL, h: HLH, face: 'kind' }); walkers(c.t);
    K.cam(c, [-1.25, 2.0, -3.6], [0.55, 1.0, 3.4], 44, { push: 0.04 });
    return K.out(c, {}, g => { HK.sheen(g, c.t); HUD.title(g, 'NOON', c.lt - 0.1, { x: W * 0.24, y: H * 0.15, size: 120 }); }, { key: KEY });
  };
  const sameMop = c => {
    hallIn(c); const { hl } = hollis(c.t, { at: HL, h: HLH, face: 'kind' }); walkers(c.t);
    const cam = toW(hl, 0.95, 0.34, 1.35), tg = toW(hl, 0, 0.06, 0.62);
    K.cam(c, cam.toArray(), tg.toArray(), 40, { push: 0.05 });
    return K.out(c, {}, g => HK.sheen(g, c.t, { alpha: 0.38 }), { key: KEYR });
  };
  const corner = c => {
    hallIn(c); hollis(c.t, { at: CR, h: CRH, face: 'kind', bucket: false });
    K.give('bucket', HR.makeBucket, K.set.scene, [CR.x + 0.55, 0, CR.z - 0.6], [0, 2.7, 0]);
    K.cam(c, [0.55, 1.95, 12.9], [-1.55, 0.55, 16.4], 44, { push: 0.05 });
    return K.out(c, {}, g => HK.sheen(g, c.t), { key: KEY });
  };
  TL.line('l071', noon, 'same', sameMop, 'same#2', corner);

  // ---- 072  "Mister Hollis." -------------------------------------------------------------------------------------------------------
  // Theo stops behind him in the corner
  const TH = V(-0.64, 0, 14.65), THH = 332;
  const theoHall = face => K.theo.at(TH.x, TH.z, THH).tilt(0, 0).face(face).pose(K.pocket({ lean: 1 }));
  const mister = c => {
    hallIn(c); hollis(c.t, { at: CR, h: CRH, face: 'kind', bucket: false }); const th = theoHall(c.lt < 0.6 ? 'say' : 'curious'), hd = th.w('headC');
    const cam = toW(th, 0.28, 0, 0.95);
    K.cam(c, [cam.x, hd.y + 0.02, cam.z], [hd.x, hd.y - 0.02, hd.z], 30, { push: 0.04 });
    return K.out(c, {}, null, { key: KEYR });
  };
  TL.line('l072', mister);

  // ---- 073  "Morning, son. You new here?" -------------------------------------------------------------------------------------------
  // he turns round on his mop, glad to see a boy, any boy; then Theo's face, after
  const T73 = T('l073'), facing = t => CRH + 180 * ease.inOut(clamp((t - T73 + 0.25) / 0.7));
  const newHere = c => {
    hallIn(c); hollis(c.t, { at: CR, h: facing(c.t), amp: 0, lean: 1, face: talking(c, 'talk', 'kind'), bucket: false }); const th = theoHall('curious');
    const hdH = K.hollis.w('headC'), cam = toW(th, 0.04, A.dimsOf(th.d).headY + 0.03, 0.32);      // through Theo's eyes
    K.cam(c, cam.toArray(), [hdH.x, hdH.y - 0.1, hdH.z], 34, { push: 0.04 });
    return K.out(c, {}, null, { key: KEY });
  };
  const END = L('l073').t1 + 0.1;
  const notKnown = c => {
    hallIn(c); hollis(c.t, { at: CR, h: CRH + 180, amp: 0, lean: 1, face: { ...HR.HOLLIS.blank, smile: 0.05, open: c.t < L('l073').t1 ? (Math.sin(c.t * 16) > 0 ? 0.05 : 0) : 0 }, bucket: false });
    const th = theoHall(c.t < END ? 'curious' : 'deadpan');
    if (c.t < END) { const hd = K.hollis.w('headC'), cam = toW(K.hollis, 0.25, 0, 0.9); K.cam(c, [cam.x, hd.y + 0.02, cam.z], [hd.x, hd.y - 0.03, hd.z], 28, { push: 0.04 }); }
    else { const hd = th.w('headC'), cam = toW(th, 0.3, 0, 1.0); K.cam({ ...c, u: clamp((c.t - END) / (c.t - c.lt + c.dur - END)) }, [cam.x, hd.y + 0.04, cam.z], [hd.x, hd.y - 0.01, hd.z], 30, { push: -0.06 }); }
    return K.out(c, {}, null, { key: c.t < END ? KEYR : KEY });
  };
  TL.line('l073', newHere, 'you', notKnown);

  // ---- sound ------------------------------------------------------------------------------------------------------------------------
  const shot = name => { const x = TL.shots.find(q => q.name === name && q.id >= 'l060' && q.id <= 'l073'); if (!x) throw new Error('sound: no shot ' + name); return x; };
  const at = (name, dt = 0) => shot(name).t0 + dt, len = name => shot(name).t1 - shot(name).t0, wd = (id, w) => TL.wordTime(id, w);
  const fx = (t, sfx, o = {}) => K.cues.push({ t: +Math.max(0, t).toFixed(3), sfx, ...o });
  const OUT = L('l073').cutOut;
  // the Room by day: air; the three hits and the counter
  fx(at('r180k'), 'air', { to: at('rep'), gain: 0.5, seed: 198 });
  HITS.forEach((h, i) => { fx(at('r180k', h - 0.2), 'whoosh', { dur: 0.22, f0: 200, f1: 900, gain: 0.35, seed: 50 + i }); fx(at('r180k', h), i === 2 ? 'impact' : 'slap', { gain: i === 2 ? 0.9 : 0.7, seed: 47 + i }); fx(at('r180k', h + 0.01), 'odometer', { dur: 0.25, gain: 0.45, seed: 3 + i }); });
  fx(at('r180k', HITS[2]), 'boom', { gain: 0.35 }); fx(at('r180k', HITS[2] + 0.02), 'ding', { gain: 0.5 });
  fx(at('cal'), 'paper', { seed: 24, gain: 0.7 }); fx(at('cal', 0.35), 'scribble', { dur: 0.35, seed: 13, gain: 0.5 }); fx(at('cal', 0.75), 'scribble', { dur: 0.35, seed: 14, gain: 0.5 }); fx(wd('l060', 'last') - 0.05, 'scribble', { dur: 0.5, seed: 15, gain: 0.55 });
  // Cade: the page, the light, the count
  fx(at('page3'), 'paper', { seed: 25, gain: 0.6 }); fx(at('page3', 0.45), 'scribble', { dur: 0.7, seed: 16, gain: 0.35 });
  fx(at('light180'), 'zap', { dur: 0.3, gain: 0.6 }); fx(at('light180', 0.15), 'beam', { dur: TSTEP - at('light180') + 0.1, seed: 236, gain: 0.7 }); fx(at('light180', 0.15), 'boom', { gain: 0.35 });
  fx(wd('l061', 'comes'), 'odometer', { dur: wd('l061', 'times') - wd('l061', 'comes'), gain: 0.4, seed: 6 }); fx(wd('l061', 'times') + 0.05, 'ding', { gain: 0.45 });
  fx(at('tired', 0.25), 'inhale', { dur: 0.9, gain: 0.35 });
  // the step: the light goes through, then nothing
  fx(TSTEP - 0.05, 'whoosh', { dur: 0.5, f0: 300, f1: 1400, gain: 0.45, seed: 52 }); fx(TSTEP + 0.15, 'freeze', { gain: 0.5 }); fx(TSTEP + 0.2, 'riser', { dur: at('cardsFall') - TSTEP, gain: 0.2 });
  fx(at('cardsFall', 0.1), 'paper', { seed: 26, gain: 0.55 }); fx(at('cardsFall', 0.65), 'tap', { gain: 0.3 }); fx(at('cardsFall', 0.75), 'tap', { gain: 0.25 });
  fx(at('looks', 0.1), 'heart', { gain: 0.7 }); fx(at('looks', 0.95), 'heart', { gain: 0.6 });
  // the report
  fx(at('rep'), 'paper', { seed: 27, gain: 0.8 }); for (let i = 0; i < 4; i++) fx(at('rep', 0.3 + i / 2.6), 'scribble', { dur: 0.34, seed: 20 + i, gain: 0.5 });
  // the evening: the mop, the token in the fist, the door
  const EVE0 = at('tell'), EVE1 = at('morning');
  fx(EVE0, 'air', { to: EVE1, gain: 0.55, seed: 199 });
  for (let t = Math.ceil(EVE0 * 1.1) / 1.1; t < at('tell', 1.2); t += 1 / 1.1) fx(t - 0.12, 'swish', { gain: 0.16, seed: 300 + Math.round(t * 7) % 40, pan: 0.2 });
  fx(at('fist', 0.45), 'click', { gain: 0.3 }); fx(at('fist', 0.75), 'pat', { gain: 0.5 });
  fx(at('glitch'), 'switch', { gain: 0.45 }); fx(at('glitch', 0.05), 'hum7', { to: at('done'), gain: 0.3 }); fx(at('glitch', 0.12), 'zap', { dur: 0.3, gain: 0.4 });
  fx(at('glitch', 0.2 + 0.62), 'thud', { seed: 18 }); fx(at('glitch', 0.2 + 0.64), 'slap', { gain: 0.5, seed: 3 }); fx(wd('l066', 'glitch') - 0.12, 'buzz', { gain: 0.45 }); fx(at('done') - 0.02, 'switch', { gain: 0.35 });
  for (let t = at('leaves', 0.45); t < at('morning') - 0.2; t += 0.5) fx(t, 'step', { gain: 0.3, seed: 410 + Math.round(t * 10) % 50 });
  for (let t = Math.ceil(at('leaves', 0.7) * 1.1) / 1.1; t < at('morning') - 0.1; t += 1 / 1.1) fx(t - 0.12, 'swish', { gain: 0.13, seed: 330 + Math.round(t * 7) % 40, pan: 0.2 });
  // the morning: an office clock; the form
  for (let t = at('morning', 0.2); t < at('property'); t += 1) fx(t, 'tick', { gain: 0.35 });
  fx(at('morning', 0.1), 'birds', { to: at('property'), gain: 0.25 });
  fx(at('form1', 0.05), 'scribble', { dur: 0.4, seed: 28, gain: 0.3 }); fx(wd('l069', 'janitor') - 0.1, 'scribble', { dur: 0.9, seed: 29, gain: 0.3 });
  // school property; the line comes down on him
  fx(at('property'), 'paper', { seed: 22, gain: 0.7 }); fx(wd('l070', 'property') + 0.05, 'thud', { gain: 0.9, seed: 14 }); fx(wd('l070', 'property') + 0.06, 'slap', { gain: 0.6 });
  fx(at('wipeH'), 'rewind', { dur: len('wipeH'), gain: 0.5 }); fx(at('wipeH', 0.2), 'zap', { dur: len('wipeH') - 0.2, gain: 0.25, seed: 227 });
  // noon in the hallway: the school talking, steps, the mop
  fx(at('noon'), 'murmur', { to: OUT, gain: 0.32 });
  for (let t = at('noon'); t < at('mister'); t += 0.37) fx(t, 'step', { gain: 0.16, seed: 460 + Math.round(t * 10) % 50, pan: Math.sin(t * 3) * 0.5 });
  for (let t = Math.ceil(at('noon') * 1.1) / 1.1; t < at('newHere'); t += 1 / 1.1) fx(t - 0.12, 'swish', { gain: at('sameMop') < t && t < at('corner') ? 0.3 : 0.16, seed: 350 + Math.round(t * 7) % 40, pan: 0.2 });
  fx(at('notKnown', 0.05), 'heart', { gain: 0.5 }); fx(END + 0.05, 'pad', { dur: OUT - END + 0.6, note: 45, gain: 0.25 });
  // music: the same tired keys until the step; then nothing but his heart; dread from the report to the door, and it leaves with him
  fx(at('r180k'), 'music', { id: 'lofi', to: TSTEP + 0.1 });
  fx(at('rep'), 'music', { id: 'mystery', to: at('leaves', 1.2) });
}
