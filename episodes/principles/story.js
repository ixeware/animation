// Beats 1–8 of SCRIPT.md, after the hook. v4 (2.12.2026, the author on v3: «сделай сцены более разнообразными и
// интересными, а то как по шаблону уже приедливые, желательно яркие»): each line has its own bright world —
// Fischer's chess as an invention on a blueprint (the back rank hops into a 960 start), Magnus at home on a sunny day under
// a RULES poster that shatters, the Banter Series final on a light online board, the fool's mate on a classroom whiteboard,
// 2.Kf2 as a king on a fashion runway, the bill paid with a black card in a teal boutique ("You can't."), Wesley So with the
// Fischer Random cup on an orange stage (Fischer's portrait drops in), and the 1–0 as a hydraulic press flattening So's king.
// Facts and numbers: SOURCES.md. The 3D sets are built on bong.js's Board; the 2D ones come from bright.js.
import { W, H, clamp, lerp, ease, seg, rgba, rng, mix, makeCanvas, qaRect } from '../../engine/js/core.js';
import { sqXZ, piecesAt } from '../../engine/js/board.js';
import { drawPiece as drawPiece2 } from '../../engine/js/pieces.js';
import { EXPR, CAST, drawChar } from '../../engine/js/characters.js';
import { badge, stamp, plate, sans, mono } from '../../engine/js/hud.js';
import { rig } from '../../engine/js/stage.js';
import { FLOOR_Y, pool } from '../../engine/js/env.js';
import { spotCone } from '../../engine/js/light.js';
import { SLIDE, SLIDE_OPTS, slide, moveOf, moveUnder, moveOver } from '../../engine/js/movefx.js';
import { ledGlow, flashTint, pieceRing } from '../../engine/js/hifx.js';
import { webcam, trophy } from '../../engine/js/witty.js';
import { priceTag, portrait } from '../../engine/js/lewis.js';
import { shockwave, burst, glint, shatterImage, dust } from '../../engine/js/fx.js';
import { confetti, bokeh } from '../../engine/js/draw.js';
import * as K from './bong.js';
import * as BR from './bright.js';
import { STARE } from './cast.js';   // also puts the hook's Fischer (fischerA) into CAST, for his portrait

const { B, obox, ab, texQuad, once, cylinder, line3, tiled, rim, tag3, hand2, standing, depth, rot3, skinOf } = K;
export const GOLD = K.GOLD, RED = K.RED, CREAM = K.CREAM, LIME = K.LIME, MAG_C = K.MAG_C, SO_C = K.SO_C, PHONE = K.PHONE;
export const CYAN = '#5FE3F0', GREEN = '#3DDC84';
const SO = K.SO;   // Carlsen–So, Banter final 2020 (ply 1 = 1.f3, 2 = 1...e5, 3 = 2.Kf2)
export const FM = await fetch('../engine/data/fools_mate.json').then(r => r.json());
export const LOOKB = { grade: BR.BRIGHT, vig: 0.2, grain: 0.03 };   // every bright shot: the light grade, a soft vignette, little grain

// Wesley So (2020): short black hair with a fringe, a round face, a dark jacket
CAST.so = { face: [0.94, 1.03, 0.86], hair: 'fringe', hairC: '#141110', brow: '#120E0C', suit: '#2C3342', suitD: '#1D222D', shirt: 'open', ears: 1.0,
  skin: { base: '#D8A87F', shade: '#C08F68', deep: '#9C6C4C', blush: '#C98270', hi: '#E8BE9A' } };
CAST.soStage = { ...CAST.so, suit: '#1E2533', suitD: '#141924', shirt: 'tie', tie: '#7A1E2A' };

export const halo = (pieces, ids, col, a) => pieces.map(p => ids.includes(p.id) && a > 0 ? { ...p, halo: col, haloA: a } : p);
// a run of moves of one game, each landing at its time, sliding d before it
export function runTo(plies, k0, lands, t, d = SLIDE) {
  let i = -1; while (i + 1 < lands.length && t >= lands[i + 1] - d) i++;
  if (i < 0) return { k: k0, pieces: piecesAt(plies, k0), m: null, lt: 0 };
  const a = lands[i] - d, k = k0 + i + 1;
  return { k, pieces: piecesAt(plies, k, slide(t - a, d), SLIDE_OPTS), m: moveOf(plies, k), lt: t - a };
}
const moveFx = (r, d = SLIDE, hold = 0.5) => ({
  under: g => { if (r.m) moveUnder(g, B, r.m, r.lt, { dur: d, hold }); },
  over: g => { if (r.m) moveOver(g, B, r.m, r.lt, { dur: d, hold }); },
});
const at = (sq, y = 0) => { const [x, z] = sqXZ(sq); return [x, y, z]; };

// ---------- webcams: Magnus blue, So orange (the final; So's tile under the press) ----------
const CAMC2 = { mag: makeCanvas(600, 720), so: makeCanvas(600, 720) };
const LOOK2 = {
  mag: { bg: ['#7EC3FF', '#2F7BE0'], name: 'MAGNUS CARLSEN', nameColor: '#CFE6FF', glow: '#7FB8FF' },
  so: { bg: ['#FFC27A', '#F07A2E'], name: 'WESLEY SO', nameColor: '#FFE0A0', glow: '#FFD27A' },
};
// So's hands over his face (the webcam's character stands at 300, 360, about 1.45 times its rig size)
function facePalm(x, u, sk) {
  if (u <= 0) return;
  const k = ease.out(clamp(u)), y = lerp(620, 318, k);
  for (const sd of [-1, 1]) {
    x.save(); x.translate(300 + sd * lerp(150, 62, k), y); x.rotate(sd * 0.32);
    const gr = x.createLinearGradient(0, -90, 0, 110); gr.addColorStop(0, sk.hi); gr.addColorStop(1, sk.shade);
    x.fillStyle = gr; x.beginPath(); x.ellipse(0, 10, 66, 98, 0, 0, 7); x.fill();
    x.strokeStyle = rgba(sk.deep, 0.55); x.lineWidth = 5;
    for (let f = -1; f <= 1; f++) { x.beginPath(); x.moveTo(f * 22, -70); x.lineTo(f * 20, 10); x.stroke(); }
    x.fillStyle = CAST.so.suit; x.fillRect(-60, 100, 120, 160);   // the sleeves
    x.restore();
  }
}
function camTex2(who, e, t, { shake = 0, zoom = 1, palm = 0 } = {}) {
  const c = CAMC2[who], x = c.getContext('2d'), L = LOOK2[who];
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 600, 720);
  webcam(x, 0, 0, 600, 720, who, e, t, { bg: L.bg, name: L.name, nameColor: L.nameColor, zoom: 1.05 * zoom, cy: 0.5, shake });
  if (palm > 0) { x.save(); x.beginPath(); x.roundRect(0, 0, 600, 676, 14); x.clip(); facePalm(x, palm, skinOf(who)); x.restore(); }
  return c;
}
const CAMPOS2 = { mag: [[0.6, 4.6, 11.2], 0.16], so: [[7.4, 4.6, 11.2], -0.16] };
// the online final in daylight colours: a sky-to-pink gradient, a white grid far under the board, a green-and-cream board
const ONLINE_SLAB = { light: '#EEEED2', dark: '#769656', frame: '#FAFAF4', side: '#C9CDB8', th: 0.45, rc: 0.35 };
function finalStage(g, t, { pieces, under = null, over = null, cams = {}, camA = 1, names = 1 } = {}) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#4FA8FF'); gr.addColorStop(0.5, '#9A8CFF'); gr.addColorStop(1, '#FF9CCB');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.save(); g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 2; g.beginPath();
  for (let i = -24; i <= 32; i += 2) { line3(g, [i, -3, -24], [i, -3, 36]); line3(g, [-24, -3, i], [32, -3, i]); }
  g.stroke(); g.restore();
  const camsDraw = () => {
    if (camA <= 0) return;
    for (const who of ['mag', 'so']) {
      const [c, ry] = CAMPOS2[who], o = cams[who] || {};
      K.camPanel(g, camTex2(who, o.e || 'neutral', t, o), c, 2.5, 3.0, ry, { glow: LOOK2[who].glow, a: camA });
    }
  };
  if (B.E[2] < 11) camsDraw();
  pool(g, B, 4, -0.4, 4, 10, '#FFFFFF', 0.22);
  B.drawSlab(g, ONLINE_SLAB);
  if (under) under(g);
  B.drawPieces(g, pieces, { focus: B.dist, dof: 1.4 });
  if (over) over(g);
  if (B.E[2] >= 11) camsDraw();
  if (names > 0) { tag3(g, 4, 0.3, 9.0, 'SO', '#FFB067', names); tag3(g, 4, 0.3, -0.9, 'CARLSEN', '#2F7BE0', names); }
}

// ---------- Fischer's chess as an invention: the board on a blueprint, a ruler and a pencil beside it ----------
const BLUE_SLAB = { light: '#F4F8FF', dark: '#86AEEB', frame: '#FFFFFF', side: '#C3D6F5', th: 0.45, rc: 0.35 };
const BPY = -0.47;   // the paper, just under the slab
function blueprintTex() {
  return once('blueprint', 1600, 1600, (x, w, h) => {
    const P = (wx, wz) => [(wx + 6) * 80, (14 - wz) * 80];   // world x -6..14, z -6..14
    const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2A74E8'); gr.addColorStop(1, '#1A56C4'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.1)'; for (let i = 0; i <= w; i += 16) { x.fillRect(i, 0, 1.5, h); x.fillRect(0, i, w, 1.5); }
    x.fillStyle = 'rgba(255,255,255,0.22)'; for (let i = 0; i <= w; i += 80) { x.fillRect(i - 1, 0, 3, h); x.fillRect(0, i - 1, w, 3); }
    x.strokeStyle = 'rgba(255,255,255,0.9)'; x.fillStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 4; x.lineCap = 'round';
    const [bx0, by0] = P(-0.75, 8.75), [bx1, by1] = P(8.75, -0.75);
    x.setLineDash([18, 12]); x.strokeRect(bx0, by0, bx1 - bx0, by1 - by0); x.setLineDash([]);
    // under the board, on the sheet: the title, the inventor, and the two rules of the shuffle
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFFFFF';
    x.font = sans(50, 900); x.letterSpacing = '4px'; x.fillText('FISCHER RANDOM CHESS', ...P(4, -1.4));
    x.font = mono(32, 700); x.letterSpacing = '3px'; x.fillText('BY R. J. FISCHER · 1996', ...P(4, -1.95));
    x.fillStyle = 'rgba(255,255,255,0.6)'; x.fillRect(...P(1.2, -2.3), 5.6 * 80, 3);
    x.fillStyle = '#FFFFFF'; x.font = mono(28, 800); x.letterSpacing = '1px';
    x.fillText('BISHOPS ON OPPOSITE COLOURS', ...P(4, -2.65)); x.fillText('KING BETWEEN THE ROOKS', ...P(4, -3.1));
  });
}
function rulerTex() {
  return once('ruler', 120, 1200, (x, w, h) => {
    x.fillStyle = '#FFE9B0'; x.fillRect(0, 0, w, h); x.fillStyle = '#4A3A20';
    for (let i = 0; i <= 120; i++) { const y = i * 10, L = i % 10 === 0 ? 52 : i % 5 === 0 ? 36 : 22; x.fillRect(0, y, L, 2.5); }
    x.font = mono(26, 800); x.textAlign = 'center'; for (let i = 0; i <= 12; i++) { x.save(); x.translate(80, i * 100); x.rotate(Math.PI / 2); x.fillText(String(i), 0, 0); x.restore(); }
  });
}
function blueprintDesk(g, t, { pieces, over = null } = {}) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2C78EC'); gr.addColorStop(1, '#174FB8'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  texQuad(g, blueprintTex(), [-6, BPY, 14], [14, BPY, 14], [-6, BPY, -6]);
  // a ruler along the left, a pencil lying at the front right
  ab(g, [-2.55, BPY, -0.6], [-1.95, BPY + 0.06, 8.6], '#F2D58E', { spec: 0.4 });
  texQuad(g, rulerTex(), [-2.55, BPY + 0.061, 8.6], [-1.95, BPY + 0.061, 8.6], [-2.55, BPY + 0.061, -0.6]);
  const pa = [7.3, BPY + 0.13, -3.9], pb = [10.3, BPY + 0.13, -2.5], d = [pb[0] - pa[0], 0, pb[2] - pa[2]], L = Math.hypot(d[0], d[2]), u = [d[0] / L, 0, d[2] / L];
  const along = k => [pa[0] + u[0] * k, pa[1], pa[2] + u[2] * k];
  cylinder(g, along(-0.35), along(0), 0.09, '#E8D2A0', { n: 12 }); cylinder(g, along(-0.5), along(-0.33), 0.03, '#3A3A3A', { n: 8 });
  cylinder(g, along(0), pb, 0.13, '#FFC21A', { n: 14, spec: 0.5 });
  cylinder(g, pb, along(L + 0.22), 0.135, '#C9CCD2', { n: 14, spec: 0.7 }); cylinder(g, along(L + 0.22), along(L + 0.5), 0.13, '#FF8FA3', { n: 14 });
  pool(g, B, 4, BPY + 0.01, 4, 9, '#FFFFFF', 0.12);
  B.drawSlab(g, BLUE_SLAB);
  B.drawPieces(g, pieces, { focus: B.dist, dof: 1.2 });
  if (over) over(g);
}
// the back rank rearranges itself into our Fischer Random start: on each wing the rook and the knight hop over each other,
// in the middle the king and the queen; the bishops stay and bob. Every piece keeps its shape all the way, nothing blinks
// (the author on the first draft: «момент где 960 там фигуры слишком странно подмигиваются» — the slot reel it replaced)
export const FR960 = 'nrbkqbrn';   // a legal 960 start: bishops on opposite colours, the king between the rooks
const TO = [1, 0, 2, 4, 3, 5, 7, 6];   // the piece on file f goes to file TO[f]: 'rnbqkbnr' becomes 'nrbkqbrn'
const HOP = [0, 0, 1, 2, 2, 3, 4, 4];  // the order they land in: a-b together, then c, d-e, f, g-h
function shufflePieces(t, land) {     // land(k): the time hop k lands
  const out = piecesAt(FM, 0).filter(p => p.t === 'p');
  for (let f = 0; f < 8; f++) for (const c of ['w', 'b']) {
    const r = c === 'w' ? 1 : 8, [x0, z] = sqXZ('abcdefgh'[f] + r), [x1] = sqXZ('abcdefgh'[TO[f]] + r), id = `R${c}${f}`, type = 'rnbqkbnr'[f];
    const stay = TO[f] === f, fly = stay ? 0.3 : 0.46, tl = land(HOP[f]) + (c === 'b' ? 0.05 : 0), t0 = tl - fly;
    if (t < t0 - 0.12) { out.push({ id, t: type, c, x: x0, z }); continue; }
    if (t < t0) { const k = Math.sin(Math.PI * (t - t0 + 0.12) / 0.12); out.push({ id, t: type, c, x: x0, z, sy: 1 - 0.1 * k, sx: 1 + 0.06 * k }); continue; }   // a crouch before the hop
    if (t < tl) {
      const u = (t - t0) / fly, dir = Math.sign(x1 - x0), h = stay ? 0.6 : dir > 0 ? 1.7 : 0.9;   // in a swap one goes high and one low, a little nearer to us, so they pass
      out.push({ id, t: type, c, x: lerp(x0, x1, ease.inOut(u)), z: z - (dir < 0 ? 0.35 : 0) * Math.sin(Math.PI * u), y: h * 4 * u * (1 - u) });
      continue;
    }
    const sq = clamp((t - tl) / 0.16);
    out.push({ id, t: type, c, x: x1, z, sy: 1 - 0.14 * Math.sin(Math.PI * sq), sx: 1 + 0.08 * Math.sin(Math.PI * sq), halo: '#FFE14D', haloA: 1 - clamp((t - tl - 0.05) / 0.7) });
  }
  return out;
}

// ---------- Magnus's RULES poster, over his head in a sunny room; on "breaks" its glass and paper shatter ----------
export const SIGN = { x0: 6.2, x1: 11.4, y0: 5.4, y1: 7.6, z: -8.9 };   // (the v3 3D sign's place, still read by story2)
const POST = { x: 220, y: 150, w: 640, h: 440 };
function rulesPoster() {
  return once('rules4', POST.w, POST.h, (x, w, h) => {
    x.fillStyle = '#FFF8E8'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#E8443A'; x.fillRect(0, 0, w, 116);
    x.font = sans(86, 900); x.letterSpacing = '16px'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFFFFF'; x.fillText('RULES', w / 2 + 8, 62);
    ['CONTROL THE CENTER', 'DEVELOP YOUR PIECES', 'CASTLE EARLY', "DON'T PUSH THE f-PAWN"].forEach((s, i) => {
      const y = 168 + i * 72;
      x.fillStyle = '#E8443A'; x.beginPath(); x.arc(64, y, 24, 0, 7); x.fill();
      x.fillStyle = '#FFFFFF'; x.font = sans(30, 900); x.letterSpacing = '0px'; x.textAlign = 'center'; x.fillText(String(i + 1), 64, y + 1);
      x.fillStyle = '#2A1E16'; x.font = sans(38, 800); x.letterSpacing = '1px'; x.textAlign = 'left'; x.fillText(s, 106, y + 2);
    });
  });
}
function posterOnWall(g, t, soT, brkT) {
  const { x, y, w, h } = POST, k = t - brkT, sw = k > 0 ? Math.sin(k * 8) * 0.06 * Math.exp(-k * 2.2) : 0;
  g.save(); g.translate(x + w / 2, y - 40); g.rotate(sw); g.translate(-(x + w / 2), -(y - 40));
  g.strokeStyle = '#6A4A2A'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 80, y - 6); g.lineTo(x + w / 2, y - 40); g.lineTo(x + w - 80, y - 6); g.stroke();
  g.save(); g.shadowColor = 'rgba(120,40,10,0.35)'; g.shadowBlur = 30; g.shadowOffsetY = 16; g.fillStyle = '#D9A25F'; g.fillRect(x - 24, y - 24, w + 48, h + 48); g.restore();
  g.fillStyle = '#C08A4A'; g.fillRect(x - 24, y + h + 12, w + 48, 12);
  if (k < 0) {
    g.drawImage(rulesPoster(), x, y, w, h);
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(x + w * 0.55, y); g.lineTo(x + w * 0.72, y); g.lineTo(x + w * 0.4, y + h); g.lineTo(x + w * 0.23, y + h); g.closePath(); g.fill();
    if (t >= soT) {   // a hairline crack on "So", before it goes
      const r = rng(5), u = clamp((t - soT) / 0.25); g.strokeStyle = 'rgba(40,30,30,0.7)'; g.lineWidth = 3;
      for (let i = 0; i < 5; i++) { let px = x + w * 0.62, py = y + h * 0.5, a = i * 1.3 + 0.2; g.beginPath(); g.moveTo(px, py); for (let j = 0; j < 4 * u; j++) { a += (r() - 0.5) * 0.8; px += Math.cos(a) * 34; py += Math.sin(a) * 34; g.lineTo(px, py); } g.stroke(); }
    }
  } else { g.fillStyle = '#F1E3C6'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, y, w, 10); }
  g.restore();
  if (k >= 0) {
    shatterImage(g, rulesPoster(), x, y, w, h, k, { cols: 5, rows: 4, power: 950, gravity: 2600, life: 1.1, seed: 8, ox: 0.62 });
    const cx = x + w * 0.62, cy = y + h * 0.5;
    [['#FFD23F', 1], ['#3DDC84', 2], ['#4FA8FF', 3], ['#FF5A8A', 4]].forEach(([c, s]) => burst(g, cx, cy, t, brkT, { n: 14, color: c, speed: 900, life: 0.9, size: 9, seed: s, kind: 'confetti', glow: false }));
  }
  qaRect(g, x, y, w, h, 'text', 'RULES');
}
function laptopBack(g) {
  g.save(); g.shadowColor = 'rgba(0,0,0,0.25)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
  const gr = g.createLinearGradient(640, 0, 1020, 0); gr.addColorStop(0, '#E6EAF0'); gr.addColorStop(1, '#C3CAD4'); g.fillStyle = gr;
  g.beginPath(); g.moveTo(660, 1190); g.lineTo(1040, 1170); g.lineTo(1060, 1460); g.lineTo(640, 1462); g.closePath(); g.fill(); g.restore();
  g.fillStyle = '#2F7BE0'; g.beginPath(); g.arc(780, 1290, 34, 0, 7); g.fill(); g.fillStyle = '#FFD23F'; g.beginPath(); g.roundRect(880, 1330, 92, 58, 10); g.fill();
  g.fillStyle = '#16120E'; g.font = sans(30, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GG', 926, 1360);
  g.fillStyle = '#FFFFFF'; g.font = sans(40, 900); g.fillText('♞', 780, 1292);
}

// ---------- the bill: a payment terminal on a white marble counter in a teal boutique ----------
export function receiptTex(rows, { head = 'RECEIPT', foot = null, paid = null, paidCol = null, w = 600 } = {}) {
  const key = 'rc:' + head + rows.map(r => r.join('|')).join('/') + (foot || '') + (paid || '') + (paidCol || '');
  const h = 150 + rows.length * 86 + (foot ? 110 : 30);
  return once(key, w, h, (x) => {
    x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,0.04)'; for (let i = 0; i < h; i += 7) x.fillRect(0, i, w, 1);   // the thermal paper's grain
    x.fillStyle = '#16140F'; x.textBaseline = 'middle';
    x.font = mono(40, 700); x.textAlign = 'center'; x.fillText(head, w / 2, 62);
    x.setLineDash([12, 10]); x.strokeStyle = '#16140F'; x.lineWidth = 3; x.beginPath(); x.moveTo(24, 112); x.lineTo(w - 24, 112); x.stroke(); x.setLineDash([]);
    rows.forEach(([l, r, col], i) => {
      const y = 160 + i * 86;
      x.font = mono(46, 800); x.textAlign = 'left'; x.fillStyle = '#16140F'; x.fillText(l, 30, y);
      x.textAlign = 'right'; x.fillStyle = col || '#16140F'; x.fillText(r, w - 30, y);
    });
    if (foot) {
      const y = 160 + rows.length * 86;
      x.setLineDash([12, 10]); x.strokeStyle = '#16140F'; x.beginPath(); x.moveTo(24, y - 40); x.lineTo(w - 24, y - 40); x.stroke(); x.setLineDash([]);
      x.font = mono(40, 800); x.textAlign = 'center'; x.fillStyle = '#16140F'; x.fillText(foot, w / 2, y + 12);
    }
    if (paid) {
      // a long word (DECLINED) goes smaller and to the left, over the move names, so the prices in the right column stay readable
      x.font = sans(84, 900); const tw = x.measureText(paid).width, fs = Math.min(84, 84 * 330 / tw), bw = Math.max(300, tw * fs / 84 + 70);
      x.save(); x.translate(tw > 330 ? w * 0.4 : w * 0.62, h * 0.42); x.rotate(-0.25); x.strokeStyle = paidCol || (paid === 'PAID' ? '#1E9E55' : '#D43A2F'); x.fillStyle = x.strokeStyle;
      x.lineWidth = 10; x.globalAlpha = 0.85; x.strokeRect(-bw / 2, -60, bw, 120); x.font = sans(fs, 900); x.textAlign = 'center'; x.fillText(paid, 0, 6); x.restore();
    }
  });
}
function screenTex(state) {
  return once('scr:' + state, 480, 400, (x, w, h) => {
    const bg = state === 'ok' ? ['#16A25A', '#0C6A3A'] : state === 'no' ? ['#E0372C', '#8E1A14'] : ['#1D2A44', '#0E1424'];
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFFFFF';
    if (state === 'idle') {
      x.font = sans(46, 900); x.fillText('TAP CARD', w / 2, h * 0.7);
      x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 10; x.lineCap = 'round';
      for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(w / 2 - 40, h * 0.36, 34 + i * 30, -0.7, 0.7); x.stroke(); }
      return;
    }
    x.lineWidth = 26; x.strokeStyle = '#FFFFFF'; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath();
    if (state === 'ok') { x.moveTo(w / 2 - 70, h * 0.36); x.lineTo(w / 2 - 15, h * 0.48); x.lineTo(w / 2 + 80, h * 0.2); }
    else { x.moveTo(w / 2 - 60, h * 0.2); x.lineTo(w / 2 + 60, h * 0.5); x.moveTo(w / 2 + 60, h * 0.2); x.lineTo(w / 2 - 60, h * 0.5); }
    x.stroke();
    x.font = sans(66, 900); x.letterSpacing = '4px'; x.fillText(state === 'ok' ? 'APPROVED' : 'DECLINED', w / 2, h * 0.78);
  });
}
function cardTex(kind) {
  return once('card:' + kind, 512, 324, (x, w, h) => {
    const black = kind === 'black', gr = x.createLinearGradient(0, 0, w, h);
    if (black) { gr.addColorStop(0, '#2A2A2E'); gr.addColorStop(0.5, '#0C0C0E'); gr.addColorStop(1, '#232326'); }
    else { gr.addColorStop(0, '#3E8FD8'); gr.addColorStop(1, '#1E4F8E'); }
    x.fillStyle = gr; x.beginPath(); x.roundRect(0, 0, w, h, 28); x.fill();
    x.fillStyle = '#D9B55A'; x.beginPath(); x.roundRect(56, 110, 84, 64, 10); x.fill();   // the chip
    x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 3; x.strokeRect(70, 122, 56, 40);
    x.font = sans(34, 800); x.letterSpacing = '6px'; x.textAlign = 'left'; x.fillStyle = black ? '#D9B55A' : '#EAF4FF';
    x.fillText(black ? 'MAGNUS CARLSEN' : 'YOU', 56, 262);
    x.font = sans(28, 900); x.textAlign = 'right'; x.fillText(black ? 'INFINITE' : 'DEBIT', w - 40, 60);
  });
}
function marbleTex() {
  return once('marble', 1200, 600, (x, w, h) => {
    x.fillStyle = '#F6F3EE'; x.fillRect(0, 0, w, h);
    const r = rng(31); x.strokeStyle = 'rgba(150,140,130,0.25)'; x.lineCap = 'round';
    for (let i = 0; i < 16; i++) { let px = r() * w, py = r() * h, a = r() * 6; x.lineWidth = 1 + r() * 3; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 14; j++) { a += (r() - 0.5) * 0.7; px += Math.cos(a) * 40; py += Math.sin(a) * 40; x.lineTo(px, py); } x.stroke(); }
  });
}
// the terminal: body leaning back (rx), its screen on the front face; the slot on top, where the receipt comes out
export const TERM = { c: [0, 1.5, 0], h: [1.05, 1.5, 0.42], rx: -0.32 };
export const termPt = ([x, y, z]) => { const p = rot3([x, y, z], { rx: TERM.rx }); return [TERM.c[0] + p[0], TERM.c[1] + p[1], TERM.c[2] + p[2]]; };
export function terminalSet(g, t, { state = 'idle', receipt = null, printU = 1, card = null, flash = 0, flashCol = '#FFFFFF' }) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3FD6C6'); gr.addColorStop(0.6, '#1FA9A3'); gr.addColorStop(1, '#0F7F86'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // the shop behind: arches of shelves in soft focus, gold lamps
  g.save(); g.filter = 'blur(6px)';
  for (let i = 0; i < 4; i++) { const x = 40 + i * 270; g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.roundRect(x, 160, 200, 760, [100, 100, 10, 10]); g.fill();
    g.fillStyle = 'rgba(255,224,150,0.5)'; for (let j = 0; j < 4; j++) g.fillRect(x + 20, 360 + j * 150, 160, 10); }
  g.restore();
  bokeh(g, t, { n: 18, color: '#FFE6A8', a: 0.22, seed: 11, yMin: 0, yMax: H * 0.55 });
  if (B.E[1] > 0) {   // the counter: white marble, a gold edge
    ab(g, [-9, -0.6, -2.2], [9, 0, 6], '#F2EFEA', { spec: 0.5 });
    texQuad(g, marbleTex(), [-9, 0.001, 6], [9, 0.001, 6], [-9, 0.001, -2.2]);
    ab(g, [-9, -0.62, -2.32], [9, 0.02, -2.2], '#D9AE4F', { spec: 0.7 });
  }
  pool(g, B, 0, 0.01, 0.5, 4.5, state === 'ok' ? GREEN : state === 'no' ? RED : '#FFFFFF', 0.2 + 0.25 * flash);
  obox(g, TERM.c, TERM.h, '#23262E', { rx: TERM.rx }, { spec: 0.45 });
  const [, hy, hz] = TERM.h;
  texQuad(g, screenTex(state), termPt([-0.82, 1.32, -hz - 0.01]), termPt([0.82, 1.32, -hz - 0.01]), termPt([-0.82, -0.05, -hz - 0.01]), { under: false });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) {   // the keypad under the screen
    const cx = -0.5 + i * 0.5, cy = -0.4 - j * 0.24;
    obox(g, termPt([cx, cy, -hz - 0.02]), [0.18, 0.08, 0.03], '#3A3E48', { rx: TERM.rx }, { spec: 0.3 });
  }
  if (receipt) {   // the strip out of the slot, leaning back with the terminal and curling away at the top
    const L = 4.2 * printU, S = termPt([0, hy + 0.02, 0.05]), up = vecRot([0, 1, 0]), back = vecRot([0, 0, 1]), hw = 0.82;
    const P = (u, v) => [S[0] + u * hw, S[1] + up[1] * v + back[1] * v * v * 0.06, S[2] + up[2] * v + back[2] * v * v * 0.06];
    if (L > 0.02) {
      const rows = receipt.height * clamp(L / 4.2), n = 6;
      for (let i = 0; i < n; i++) {   // in pieces, so it can curl
        const v0 = L * i / n, v1 = L * (i + 1) / n, s0 = rows * (1 - (i + 1) / n), s1 = rows * (1 - i / n);
        texQuad(g, receipt, P(-1, v1), P(1, v1), P(-1, v0), { src: [0, s0, receipt.width, s1 - s0], under: true });
      }
    }
  }
  if (card) card(g);
  if (flash > 0) flashTint(g, flashCol, flash * 0.3);
}
const vecRot = v => rot3(v, { rx: TERM.rx });
// the card: a thin plate flying in from the right, tapped on the screen, then held there; a hand at its edge
export function cardIn(g, t, t0, kind, sk, sleeve) {
  const u = ease.out(clamp((t - t0) / 0.32)), tap = Math.sin(Math.PI * clamp((t - t0 - 0.32) / 0.16)), back = ease.inOut(clamp((t - t0 - 0.9) / 0.5));
  const C = termPt([lerp(3.4, 0.15, u) + back * 1.2, lerp(0.2, 0.62, u), -TERM.h[2] - lerp(1.6, 0.22, u) + tap * 0.12 - back * 0.6]);
  const R = { rx: TERM.rx, ry: lerp(0.6, 0.05, u), rz: lerp(-0.5, -0.12, u) };
  const F = (x, y) => { const p = rot3([x, y, 0], R); return [C[0] + p[0], C[1] + p[1], C[2] + p[2]]; };
  const img = cardTex(kind), cw = 0.86, ch = 0.545;
  obox(g, C, [cw, ch, 0.012], kind === 'black' ? '#0C0C0E' : '#1E4F8E', R, { spec: 0.6 });
  texQuad(g, img, F(-cw, ch), F(cw, ch), F(-cw, -ch), { under: false });
  const hp = F(cw * 0.95, -ch * 0.7);   // the thumb and the palm at the card's lower right corner, the sleeve off to the right
  if (depth(...hp) < 0.8) return;
  const p = B.project(...hp), s = p.s;
  g.save(); g.lineCap = 'round';
  g.strokeStyle = sleeve; g.lineWidth = s * 0.9; g.beginPath(); g.moveTo(p.x + s * 0.4, p.y + s * 0.5); g.lineTo(p.x + s * 3.6, p.y + s * 2.6); g.stroke();
  g.strokeStyle = mix(sleeve, '#FFFFFF', 0.12); g.lineWidth = s * 0.95; g.beginPath(); g.moveTo(p.x + s * 0.55, p.y + s * 0.6); g.lineTo(p.x + s * 0.75, p.y + s * 0.72); g.stroke();
  g.restore();
  grip(g, p.x, p.y, s * 0.55, sk);
}
export function grip(g, x, y, s, sk) {   // s: about the palm's width
  g.save(); g.translate(x, y); g.rotate(0.55);
  const gr = g.createLinearGradient(0, -s, 0, s); gr.addColorStop(0, sk.hi); gr.addColorStop(1, sk.shade);
  g.fillStyle = gr; g.beginPath(); g.ellipse(s * 0.35, s * 0.15, s * 0.62, s * 0.46, 0, 0, 7); g.fill();
  for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(-s * 0.55, -s * 0.28 + i * s * 0.2, s * 0.62, s * 0.18, s * 0.09); g.fill(); }
  g.strokeStyle = rgba(sk.deep, 0.5); g.lineWidth = Math.max(1, s * 0.03);
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-s * 0.5, -s * 0.28 + i * s * 0.2); g.lineTo(s * 0.05, -s * 0.28 + i * s * 0.2); g.stroke(); }
  g.fillStyle = sk.base; g.beginPath(); g.ellipse(s * 0.1, -s * 0.42, s * 0.36, s * 0.13, -0.5, 0, 7); g.fill();   // the thumb on the card's face
  g.restore();
}

// ---------- the 2019 stage in orange: So with the cup, a sunburst LED wall behind; Fischer's portrait drops in ----------
function wallScreen() {
  return once('wall2019b', 1280, 640, (x, w, h) => {
    x.save(); x.fillStyle = '#FFB21F'; x.fillRect(0, 0, w, h); x.translate(w / 2, h * 0.55); x.fillStyle = '#FFD04A';
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 1400, a, a + Math.PI / 28); x.closePath(); x.fill(); }
    x.restore(); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = sans(46, 900); x.letterSpacing = '12px'; x.fillStyle = '#8A2A00'; x.fillText('FIDE WORLD', w / 2, h * 0.22);
    x.font = sans(110, 900); x.letterSpacing = '6px'; x.fillStyle = '#FFFFFF'; x.shadowColor = 'rgba(160,50,0,0.6)'; x.shadowOffsetY = 8; x.fillText('FISCHER RANDOM', w / 2, h * 0.46); x.shadowColor = 'transparent';
    x.font = sans(46, 900); x.letterSpacing = '12px'; x.fillStyle = '#8A2A00'; x.fillText('CHESS CHAMPIONSHIP · 2019', w / 2, h * 0.7);
    K.ledGrid(x, w, h, 6);
  });
}
const FISCHER_P = (() => { const p = portrait('fischerA', STARE, { w: 520, h: 640, bg: '#8FC6F0' }), c = makeCanvas(600, 720), x = c.getContext('2d');
  x.fillStyle = '#D9A93F'; x.fillRect(0, 0, 600, 720); x.fillStyle = '#F2CC6A'; x.fillRect(12, 12, 576, 696); x.drawImage(p, 40, 40, 520, 640);
  x.fillStyle = '#16120E'; x.fillRect(150, 620, 300, 60); x.fillStyle = '#F2CC6A'; x.font = sans(34, 900); x.letterSpacing = '6px'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('FISCHER', 300, 652);
  return c; })();
function cupStage(g, t, { e = 'happy', drop = -9, conf = -9 } = {}) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#FF9A3C'); gr.addColorStop(1, '#FF5E5B'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (B.E[1] > FLOOR_Y) tiled(g, [-16, FLOOR_Y, -6], [32, 0, 0], [0, 0, 30], { color: '#FFE3C4', grout: 'rgba(200,110,60,0.25)', tu: 3 });
  obox(g, [4, 8.6, 16.4], [6.6, 3.5, 0.2], '#FFFFFF', {}, { spec: 0.2 });
  texQuad(g, wallScreen(), [-2.3, 11.9, 16.15], [10.3, 11.9, 16.15], [-2.3, 5.6, 16.15]);
  if (t >= drop) {   // Fischer's portrait drops in on two wires over the right of the screen, bounces, swings
    const p = B.project(7.6, 10.4, 15.6);
    if (p.z > 1) {
      const u = clamp((t - drop) / 0.4), y = p.y - (1 - ease.back(u)) * 1200, sw = Math.sin((t - drop) * 6) * 0.08 * Math.exp(-(t - drop) * 1.8), s = p.s * 3.4 / 600;
      g.save(); g.strokeStyle = 'rgba(60,20,0,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(p.x - 200 * s, -10); g.lineTo(p.x - 200 * s, y); g.moveTo(p.x + 200 * s, -10); g.lineTo(p.x + 200 * s, y); g.stroke();
      g.translate(p.x, y); g.rotate(sw); g.shadowColor = 'rgba(120,30,0,0.4)'; g.shadowBlur = 30; g.shadowOffsetY = 14;
      g.drawImage(FISCHER_P, -300 * s, 0, 600 * s, 720 * s); g.restore();
      qaRect(g, p.x - 300 * s, y, 600 * s, 720 * s, 'face', 'Fischer');
    }
  }
  for (const [x, c] of [[-3, '#FFFFFF'], [11, '#FFFFFF'], [4, '#FFF2C8']]) spotCone(g, B, { top: [x, 16, 2], base: [4, FLOOR_Y, 6], r0: 0.3, r1: 3.6, a: 0.07, dust: 16, t, seed: x + 20, color: c });
  pool(g, B, 4, FLOOR_Y + 0.02, 6, 5, '#FFFFFF', 0.3);
  const p = standing(g, 'soStage', 4, 6, { e, t, k: 1.05, face: -1, hold: true });   // hold: no hands hanging at his sides, only the two on the cup (the author: «убери ебанные 4 руки»)
  if (p) {   // the cup held up in front of his chest with both hands
    const s = p.s * 1.05 / 100 * 0.82, cx = p.x, cy = p.y + 470 * s, sk = skinOf('soStage');
    trophy(g, cx, cy, s * 1.45);
    hand2(g, cx - 56 * s, cy - 28 * s, 30 * s, sk); hand2(g, cx + 56 * s, cy - 28 * s, 30 * s, sk);
    glint(g, cx - 40 * s, cy - 300 * s, t, conf + 0.1, { r: 200 * s });
  }
  confetti(g, t, conf, { n: 140, seed: 7 });
}

// ---------- the chat as speech bubbles out of the runway crowd ----------
const CHAT_KF2 = [['magnusfan', 'KING WALK'], ['so_fan', 'NO WAY'], ['blitz_goblin', 'Kf2?!?!'], ['pawnstorm', 'he is trolling lmao'], ['gm_wannabe', 'is that legal']];
const CHAT_AT = [[40, 1060, -1], [560, 1380, 1], [60, 1520, -1], [600, 1650, 1], [90, 1780, -1]];
function chatBubbles(g, t, t0) {
  CHAT_KF2.forEach(([who, s], i) => {
    const ti = t0 + 0.05 + i * 0.12; if (t < ti) return;
    const [x0, y, side] = CHAT_AT[i], u = clamp((t - ti) / 0.2);
    g.save(); g.font = sans(46, 900); const w = Math.max(300, g.measureText(s).width + 80); g.restore();
    const x = Math.min(x0, W - 40 - w);
    BR.bubble(g, x, y, w, 120, [side < 0 ? x + 60 : x + w - 60, y + 160], [s], { size: 46, sub: '@' + who, subColor: '#B0179B', scale: lerp(0.6, 1, ease.back(u)), a: clamp(u * 3), r: 34 });
  });
}

// ======================= THE FILM, beats 1–8 =======================
export function story1(T, A) {
  const { shot, cue, Kc, len, lin, glide, popW, boom, landCue, kicks, DUR } = A;
  const s = id => T.s(id), w = (id, k) => T.w(id, k).s, PI = Math.PI;
  const cam = (lt, t, sh, a, b, e = glide, o = {}) => rig(B, lt, [[0, a], [len(sh), b]], { t, e, ...o });

  // ---- 1. "Fischer hated it so much, he invented his own chess.": the board on a blueprint, the back rank hops into a 960
  // start; the hops land from the end of "invented" to "own", the stamp comes on "chess." ----
  const STOP0 = w('fischer', 'invented') + 0.35, land = k => STOP0 + k * 0.14, LAST = land(4) + 0.4;
  shot(DUR, (g, lt, t, sh) => {
    cam(lt, t, sh, Kc(0.08, 1.12, 16.4, [4, 0, 3.4]), Kc(0.02, 0.9, 13.4, [4, 0.3, 3.2]), glide, { bump: t > LAST - 0.1 && t < LAST + 0.2 ? 0.8 : 0 });
    blueprintDesk(g, t, { pieces: shufflePieces(t, land), over: g2 => {
      for (let f = 0; f < 8; f++) for (const r of [1, 8]) {
        const tl = land(HOP[f]) + (r === 8 ? 0.05 : 0);
        if (t >= tl) pieceRing(g2, B, 'abcdefgh'[TO[f]] + r, '#FFE14D', 1 - clamp((t - tl) / 0.5), 1);
      }
    } });
  }, { trans: 'whip', kb: 0, ...LOOKB, hud: (g, lt, t, sh) => {
    if (t >= LAST) stamp(g, '960', W / 2, 330, lt, LAST - sh.a, { color: '#FFE14D', size: 150, sub: 'STARTING POSITIONS', rot: -0.1 });
  } });
  cue(land(0) - 0.52, 'whoosh_soft', 0.25); cue(DUR + 0.1, 'paper', 0.3);
  for (let k = 0; k < 5; k++) cue(land(k) - 0.02, 'clack', 0.24 + k * 0.03);
  cue(LAST - 0.02, 'stamp', 0.5); cue(LAST, 'sparkle_pop', 0.3);

  // ---- 2. "Magnus doesn't enjoy it either. So he just breaks the rules.": his room on a sunny day, the RULES poster over
  // his head. Bored first (his own line from the hook), a smirk and a crack on "So", the poster shatters on "breaks" ----
  const magA = s('magnus') - 0.05, soT = w('magnus', 'So'), brkT = w('magnus', 'breaks');
  shot(magA, (g, lt, t, sh) => {
    g.save(); BR.cam2(g, lt, [[0, [540, 960, 1.0]], [len(sh), [540, 930, 1.05]]], glide);
    BR.sunnyRoom(g, t, { who: 'mag', x: 540, y: 820, s: 1.35, deskY: 1450,
      e: t >= brkT ? { ...EXPR.smug, brow: 0.5, nod: 0.6 } : t >= soT ? 'smug' : { ...EXPR.tired, lid: 0.7 },
      onWall: g2 => posterOnWall(g2, t, soT, brkT), onDesk: g2 => { BR.mug(g2, 190, 1560, '#FFFFFF'); laptopBack(g2); } });
    g.restore();
  }, { trans: 'whip', kb: 0, ...LOOKB, zoom: kicks([[brkT, 0.06]]), hud: (g, lt, t) => {
    if (t >= magA + 0.1) plate(g, 'MAGNUS CARLSEN', W / 2, 1440, { color: '#2F7BE0', size: 50, rot: -0.02, ...popW(t, magA + 0.1) });
  } });
  cue(magA - 0.04, 'whoosh_fast', 0.3); cue(magA + 0.1, 'shimmer', 0.15); cue(soT - 0.03, 'glass', 0.18); cue(brkT - 0.02, 'glass', 0.6); cue(brkT, 'hit', 0.4); cue(brkT + 0.03, 'confetti', 0.35);

  // ---- 3. "In a final, he opened with this.": the online final in daylight colours, both webcams; 1.f3 on "this", its
  // price tag ----
  const finA = s('final') - 0.05, f3T = w('final', 'this') + 0.06;
  const soAt = t => runTo(SO, 0, [f3T], t);
  shot(finA, (g, lt, t, sh) => {
    cam(lt, t, sh, Kc(-0.3, 0.4, 16.8, [4.2, 2.6, 6.0]), Kc(-0.16, 0.34, 14.2, [4.6, 2.2, 5.2]), glide, { bump: t > f3T && t < f3T + 0.3 ? 1.2 : 0 });
    const r = soAt(t), hit = t >= f3T;
    finalStage(g, t, { pieces: halo(r.pieces, ['P3'], RED, hit ? 1 : 0), cams: { mag: { e: 'smug' }, so: { e: hit ? { ...EXPR.shock, open: 0.12, brow: 0.9 } : 'neutral' } },
      under: g2 => { moveFx(r).under(g2); if (hit) ledGlow(g2, B, 'f3', RED, t, f3T, { reach: 1.5 }); },
      over: g2 => {
        moveFx(r).over(g2);
        if (t >= f3T + 0.08) { const p = B.project(...at('f3', 2.3)); if (p.z > 0.8) priceTag(g2, p.x, p.y, p.s * 0.012, '-9%', { swing: Math.sin((t - f3T) * 7) * 0.25 * Math.exp(-(t - f3T) * 2), color: '#FFD9D2' }); }
      } });
  }, { trans: 'whip', kb: 0, ...LOOKB, hud: (g, lt, t) => {
    BR.liveBar(g, 'BANTER SERIES FINAL · 2020', 190, popW(t, finA + 0.08));
  } });
  cue(finA - 0.04, 'whoosh_fast', 0.3); cue(finA + 0.05, 'notify', 0.25); landCue(f3T, false, 0.6); boom(f3T, 0.7); cue(f3T + 0.12, 'kaching', 0.35);

  // ---- 4. "The first move of the fastest checkmate in chess.": a classroom whiteboard, a magnetic board on it; the marker
  // circles f3, then plays the fool's mate in arrows and writes it out ----
  const foolA = s('fool') - 0.05, firstT = w('fool', 'first'), e5T = w('fool', 'of') + 0.02, g4T = w('fool', 'fastest') + 0.02, mateT = w('fool', 'checkmate') + 0.08;
  const foolAt = t => runTo(FM, 1, [e5T, g4T, mateT], t, 0.2);
  const WB = { x: 160, y: 190, S: 760 }, sq = n => BR.sqC(WB.x, WB.y, WB.S, n), BLUE = '#1F5FD0', MRED = '#D3262E';
  shot(foolA, (g, lt, t, sh) => {
    const T0 = mateT - foolA;
    g.save(); BR.cam2(g, lt, [[0, [540, 900, 1.0]], [T0, [545, 880, 1.05]], [len(sh), [540, 900, 1.03]]], glide);
    BR.whiteboard(g, t);
    const r = foolAt(t), mate = t >= mateT;
    const pcs = r.pieces.map(p => p.id === 'K1' && mate ? { ...p, halo: MRED, haloA: 1 } : p);
    BR.flatBoard(g, WB.x, WB.y, WB.S, pcs, { light: '#F4E9CF', dark: '#5C9A63', frame: '#2C2F36', fw: 14, fr: 10, coords: true,
      hl: mate ? { e1: 'rgba(211,38,46,0.45)' } : {},
      over: () => {
        const arr = (a, b, c, t0, wd = 16) => { const [x0, y0] = sq(a), [x1, y1] = sq(b); BR.arrow2(g, x0, y0, x1, y1, c, { w: wd, u: clamp((t - t0) / 0.22), a: 0.85 }); };
        if (t >= firstT) { const [x, y] = sq('f3'); BR.loop2(g, x, y - 20, 70, 80, BLUE, { u: clamp((t - firstT) / 0.25) }); BR.scrawl(g, 'MOVE 1', x + 150, y - 110, { size: 52, color: BLUE, u: clamp((t - firstT - 0.1) / 0.3), rot: -0.08, a: 1 - clamp((t - e5T) / 0.2) }); }
        if (t >= e5T - 0.2) arr('e7', 'e5', MRED, e5T - 0.2);
        if (t >= g4T - 0.2) arr('g2', 'g4', BLUE, g4T - 0.2);
        if (t >= mateT - 0.2) arr('d8', 'h4', MRED, mateT - 0.2, 20);
        if (mate) { arr('h4', 'e1', MRED, mateT + 0.05, 20); }
      } });
    // the move list in marker, under the captions
    const ml = (s1, x, y, col, t0) => BR.scrawl(g, s1, x, y, { size: 64, color: col, u: clamp((t - t0) / 0.2), align: 'left', rot: -0.02 });
    ml('1. f3', 170, 1020, BLUE, foolA); ml('e5', 400, 1020, MRED, e5T); ml('2. g4', 170, 1100, BLUE, g4T); ml('Qh4#', 400, 1100, MRED, mateT);
    if (t >= mateT + 0.1) {
      BR.scrawl(g, "FOOL'S MATE", 790, 1025, { size: 64, color: MRED, u: clamp((t - mateT - 0.1) / 0.3), rot: -0.06 });
      BR.loop2(g, 790, 1027, 230, 62, MRED, { u: clamp((t - mateT - 0.35) / 0.3), w: 8 });
      BR.scrawl(g, '= 2 MOVES', 790, 1108, { size: 50, color: '#1A1A1A', u: clamp((t - mateT - 0.55) / 0.25), rot: -0.04 });
    }
    g.restore();
  }, { trans: 'whip', kb: 0, ...LOOKB, zoom: kicks([[mateT, 0.05]]) });
  cue(foolA - 0.04, 'whoosh_fast', 0.3); cue(firstT, 'scribble', 0.4); landCue(e5T, false, 0.35); cue(e5T - 0.15, 'scribble', 0.25); landCue(g4T, false, 0.35); cue(g4T - 0.15, 'scribble', 0.25);
  cue(mateT - 0.3, 'revswell', 0.45); landCue(mateT, true, 0.6); boom(mateT, 0.8); cue(mateT + 0.12, 'scribble', 0.45);

  // ---- 5. "Then he walked his king out.": a fashion runway; the white king walks down the catwalk at us, the neon
  // "2. Kf2?!" lights up, the phones flash, the chat comes out of the crowd ----
  const kingA = s('king') - 0.05, kf2T = w('king', 'king') + 0.16;
  shot(kingA, (g, lt, t, sh) => {
    g.save(); BR.cam2(g, lt, [[0, [540, 1010, 1.1]], [len(sh), [540, 990, 1.0]]], x => x);
    const on = t >= kf2T, flashes = on ? 0.55 : 0.12;
    BR.runway(g, t, { neon: g2 => {
      g2.fillStyle = 'rgba(20,0,40,0.55)'; g2.beginPath(); g2.roundRect(150, 240, 780, 260, 30); g2.fill();
      BR.neonWord(g2, '2. Kf2 ?!', W / 2, 372, 150, '#FFF06A', on ? clamp((t - kf2T) / 0.15) : 0, t);
    } });
    // the king: from far up the catwalk to the front, a strut with a bob and a sway; on Kf2 it stops and poses
    const u = lerp(0.05, 0.68, ease.out(clamp((t - kingA) / (kf2T - kingA + 0.1)))), k = ease.in(u);
    const y = lerp(BR.RUN.hy, BR.RUN.yb, k), hh = lerp(80, 1300, k), step = on ? 0 : Math.abs(Math.sin((t - kingA) * 9));
    g.fillStyle = 'rgba(80,0,60,0.25)'; g.beginPath(); g.ellipse(W / 2, y + 4, hh * 0.22, hh * 0.04, 0, 0, 7); g.fill();
    drawPiece2(g, 'k', 'w', W / 2 + Math.sin((t - kingA) * 4.5) * 10 * (on ? 0 : 1), y - step * hh * 0.03, hh, { rot: on ? -0.06 * ease.back(clamp((t - kf2T) / 0.3)) : Math.sin((t - kingA) * 9) * 0.04 });
    BR.crowd(g, t, { flashes });
    if (on) { const fg = clamp(1 - (t - kf2T) / 0.25); if (fg > 0) { g.fillStyle = `rgba(255,255,255,${0.5 * fg})`; g.fillRect(-200, -200, W + 400, H + 400); } }
    g.restore();
  }, { trans: 'whip', kb: 0, ...LOOKB, zoom: kicks([[kf2T, 0.05]]), hud: (g, lt, t) => { if (t >= kf2T) chatBubbles(g, t, kf2T); } });
  cue(kingA - 0.04, 'whoosh_fast', 0.3); cue(kingA + 0.1, 'footsteps', 0.35); cue(kf2T - 0.02, 'camera', 0.5); cue(kf2T, 'buzz', 0.3); boom(kf2T, 0.6);
  cue(kf2T + 0.1, 'camera', 0.35); cue(kf2T + 0.2, 'notify', 0.3); cue(kf2T + 0.35, 'notify', 0.25); cue(kf2T + 0.3, 'murmur', 0.3);

  // ---- 6. "Magnus can afford to break the rules. You can't.": the bill for both moves in a teal boutique; his black card:
  //      APPROVED. Then your card on the same terminal: DECLINED (the edit bait, rule 57) ----
  const baitA = s('bait') - 0.05, cardT = w('bait', 'afford') - 0.25, okT = cardT + 0.42, youT = w('bait', 'You') - 0.06, noT = youT + 0.36;
  const BILL = receiptTex([['1. f3', '-9%', '#C0281E'], ['2. Kf2', '-9%', '#C0281E'], ['WIN CHANCE', ''], ['52% -> 35%', '', '#C0281E']], { head: 'MAGNUS CARLSEN', foot: 'RULES BROKEN: 2' });
  const BILLP = receiptTex([['1. f3', '-9%', '#C0281E'], ['2. Kf2', '-9%', '#C0281E'], ['WIN CHANCE', ''], ['52% -> 35%', '', '#C0281E']], { head: 'MAGNUS CARLSEN', foot: 'RULES BROKEN: 2', paid: 'PAID' });
  const magSk = skinOf('mag');
  shot(baitA, (g, lt, t, sh) => {
    cam(lt, t, sh, Kc(-0.36, 0.18, 12.6, [0.2, 2.6, 0.4]), Kc(-0.24, 0.15, 10.6, [0.2, 2.5, 0.2]), glide, { bump: t > okT && t < okT + 0.3 ? 0.8 : 0 });
    const ok = t >= okT;
    terminalSet(g, t, { state: ok ? 'ok' : 'idle', receipt: t >= okT + 0.3 ? BILLP : BILL, printU: ease.out(clamp((t - baitA - 0.05) / 0.75)),
      card: g2 => cardIn(g2, t, cardT, 'black', magSk, '#1F242D'), flash: ok ? Math.exp(-(t - okT) * 5) : 0, flashCol: GREEN });
  }, { trans: 'whip', kb: 0, ...LOOKB, zoom: kicks([[okT, 0.04]]), hud: (g, lt, t) => {
    if (t >= okT) badge(g, 'APPROVED', W / 2, 250, { color: GREEN, size: 64, ...popW(t, okT) });
  } });
  cue(baitA - 0.04, 'whoosh_fast', 0.3); cue(baitA + 0.05, 'typewriter', 0.3); cue(cardT + 0.1, 'whoosh_soft', 0.25); cue(okT - 0.02, 'success', 0.5); cue(okT + 0.02, 'kaching', 0.45);
  const youSk = { ...skinOf('mag') };
  shot(youT, (g, lt, t, sh) => {
    cam(lt, t, sh, Kc(0.2, 0.12, 7.2, [0.2, 1.9, -0.4]), Kc(0.14, 0.1, 6.3, [0.2, 1.9, -0.4]), lin, { bump: t > noT && t < noT + 0.4 ? 2.2 : 0 });
    const no = t >= noT;
    terminalSet(g, t, { state: no ? 'no' : 'idle', card: g2 => cardIn(g2, t, youT - 0.06, 'you', youSk, '#2A2D36'), flash: no ? Math.exp(-(t - noT) * 4) : 0, flashCol: RED });
  }, { trans: 'cut', kb: 0, ...LOOKB, zoom: kicks([[noT, 0.08]]), hud: (g, lt, t) => {
    if (t >= noT) { plate(g, "YOU CAN'T.", W / 2, 300, { color: RED, size: 110, rot: -0.04, ...popW(t, noT) }); }
  } });
  cue(youT - 0.02, 'whoosh_soft', 0.3); cue(noT - 0.02, 'error', 0.6); cue(noT, 'buzz', 0.45); cue(noT + 0.02, 'hit', 0.4);

  // ---- 7. "His opponent was the world champion of Fischer's chess.": So on the 2019 stage with the cup, in orange; on
  // "Fischer's" Fischer's portrait drops in over the screen ----
  const soA = s('so') - 0.05, champT = w('so', 'champion'), fisT = w('so', "Fischer's") - 0.15;
  shot(soA, (g, lt, t, sh) => {
    cam(lt, t, sh, Kc(0.16, -0.02, 13.4, [4, 3.4, 7.5]), Kc(0.05, 0.05, 10.6, [4, 4.0, 7.5]), glide);
    cupStage(g, t, { e: t >= champT ? 'happy' : 'smug', drop: fisT, conf: soA + 0.1 });
  }, { trans: 'whip', kb: 0, ...LOOKB, qaAllow: ['text over face'], hud: (g, lt, t) => {
    if (t >= soA + 0.12 && t < champT) badge(g, 'WESLEY SO', W / 2, 230, { color: SO_C, size: 56, ...popW(t, soA + 0.12) });
    if (t >= champT) plate(g, 'FISCHER RANDOM', W / 2, 230, { color: '#FFFFFF', size: 70, rot: -0.02, sub: 'WORLD CHAMPION · 2019', ...popW(t, champT) });
  } });
  cue(soA - 0.04, 'whoosh_fast', 0.3); cue(soA + 0.1, 'applause', 0.35); cue(champT, 'reveal_bell', 0.45); cue(fisT, 'whoosh_deep', 0.35); cue(fisT + 0.38, 'thud', 0.4);

  // ---- 8. "Magnus still crushed him.": a hydraulic press; the scoreboard on it reads 1–0, the ram comes down on So's king
  //      on "crushed" and flattens it; So's webcam, his face in his hands, his own words ----
  const crA = s('crushed') - 0.05, oneT = w('crushed', 'still'), crT = w('crushed', 'crushed') + 0.08;
  const P = BR.PRESS, soSk = skinOf('so');
  const ramAt = t => t < crT - 0.14 ? lerp(560, 640, ease.inOut(clamp((t - crA) / (crT - 0.14 - crA)))) : lerp(640, P.base - 0.22 * P.king - 120, ease.in(clamp((t - crT + 0.14) / 0.14)));
  shot(crA, (g, lt, t, sh) => {
    g.save(); BR.cam2(g, lt, [[0, [540, 900, 1.06]], [len(sh), [540, 960, 1.0]]], glide);
    const ramY = ramAt(t), sy = clamp((P.base - (ramY + 120)) / P.king, 0.22, 1), q = clamp((t - crT) / 0.35);
    BR.press(g, t, { ramY, quake: t >= crT ? Math.exp(-(t - crT) * 8) : 0, led: g2 => {
      g2.fillStyle = '#14110E'; g2.beginPath(); g2.roundRect(230, P.top - 140, 620, 150, 14); g2.fill();
      const win = t >= oneT;
      BR.ledText(g2, 'CARLSEN', 370, P.top - 65, 3.2, '#7FD0FF', { rows: 14 }); BR.ledText(g2, 'SO', 745, P.top - 65, 3.2, '#FFB067', { rows: 14 });
      BR.ledText(g2, win ? '1-0' : '0-0', 572, P.top - 65, 4.4, win ? '#FF4A3D' : '#888888', { a: win ? (t - oneT < 0.3 ? (Math.sin((t - oneT) * 60) > 0 ? 1 : 0.3) : 1) : 0.6 });
    } });
    drawPiece2(g, 'k', 'b', W / 2, P.base + 4, P.king, { sx: 1 + (1 - sy) * 0.75, sy });
    if (t >= crT) {
      dust(g, W / 2 - 260, P.base - 10, t, crT, { n: 12, color: '#F2E6D0', size: 40, spread: 200, seed: 3 });
      dust(g, W / 2 + 260, P.base - 10, t, crT, { n: 12, color: '#F2E6D0', size: 40, spread: 200, seed: 6 });
      burst(g, W / 2, P.base - 40, t, crT, { n: 22, color: '#2A2A2A', speed: 900, life: 0.6, size: 8, seed: 2, glow: false });
      shockwave(g, W / 2, P.base, t, crT, { color: '#FFFFFF', r1: 420 });
    }
    // So's webcam slides in at the bottom left, his own words beside it
    if (t >= crT + 0.05) {
      const k = ease.out(clamp((t - crT - 0.05) / 0.3)), x = lerp(-460, 50, k);
      g.save(); g.shadowColor = 'rgba(60,30,0,0.35)'; g.shadowBlur = 30; g.shadowOffsetY = 14;
      g.drawImage(camTex2('so', 'sad', t, { palm: clamp((t - crT) / 0.3) }), x, 1310, 400, 480); g.restore();
      qaRect(g, x + 60, 1330, 280, 300, 'face', 'So');
    }
    void q; void soSk;
    g.restore();
  }, { trans: 'whip', kb: 0, ...LOOKB, zoom: kicks([[crT, 0.08]]), hud: (g, lt, t) => {
    if (t >= crT + 0.2) BR.bubble(g, 480, 1390, 560, 220, [470, 1560], ['“THAT’S SO', 'HUMILIATING”'], { size: 54, sub: 'WESLEY SO', subColor: '#E0602A', scale: lerp(0.7, 1, ease.back(clamp((t - crT - 0.2) / 0.25))) });
  } });
  cue(crA - 0.04, 'whoosh_fast', 0.3); cue(crA + 0.05, 'whirr', 0.3); cue(oneT - 0.02, 'reveal_bell', 0.45); cue(oneT, 'alarm', 0.15);
  cue(crT - 0.14, 'whoosh_deep', 0.4); cue(crT - 0.01, 'boom_big', 0.7); cue(crT, 'hit_punch', 0.5); cue(crT + 0.25, 'gasp', 0.3);
}

