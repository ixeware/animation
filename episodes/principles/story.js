// Beats 1–8 of SCRIPT.md, after the hook: Fischer's own chess (the back rank spins like slot reels), Magnus at home under
// a RULES sign that cracks, the Banter Series final with 1.f3 and its price tag, the fool's mate as a hologram, 2.Kf2
// with the chat going off, the bill for both moves paid with a black card ("Magnus can afford it") and your card declined
// ("You can't."), Wesley So with the Fischer Random trophy and Fischer's ghost behind him, the 1–0 and So's face in his
// hands. Facts and numbers: SOURCES.md. The sets come from the Bongcloud episode (bong.js), built on its Board.
import { W, H, clamp, lerp, ease, seg, rgba, rng, mix, makeCanvas, qaRect } from '../../engine/js/core.js';
import { sqXZ, piecesAt } from '../../engine/js/board.js';
import { EXPR, CAST, drawChar } from '../../engine/js/characters.js';
import { badge, placeStamp, stamp, plate, sans, mono } from '../../engine/js/hud.js';
import { rig } from '../../engine/js/stage.js';
import { FLOOR_Y, pool } from '../../engine/js/env.js';
import { lowKey, spotCone } from '../../engine/js/light.js';
import { SLATE } from '../../engine/js/look.js';
import { SLIDE, SLIDE_OPTS, slide, moveOf, moveUnder, moveOver } from '../../engine/js/movefx.js';
import { ledGlow, flashTint, pieceRing, boardArrow } from '../../engine/js/hifx.js';
import { webcam, chat, trophy } from '../../engine/js/witty.js';
import { priceTag } from '../../engine/js/lewis.js';
import { shockwave, burst, glint } from '../../engine/js/fx.js';
import { confetti, bokeh } from '../../engine/js/draw.js';
import * as K from './bong.js';
import { STARE } from './cast.js';   // also puts the hook's Fischer (fischerA) into CAST, for his ghost

const { B, obox, ab, texQuad, once, cylinder, lathe, line3, tiled, rim, tag3, hand2, standing, depth, rot3, skinOf, runAt } = K;
export const GOLD = K.GOLD, RED = K.RED, CREAM = K.CREAM, LIME = K.LIME, MAG_C = K.MAG_C, SO_C = K.SO_C, PHONE = K.PHONE;
export const CYAN = '#5FE3F0', GREEN = '#3DDC84';
const SO = K.SO;   // Carlsen–So, Banter final 2020 (ply 1 = 1.f3, 2 = 1...e5, 3 = 2.Kf2)
export const FM = await fetch('../engine/data/fools_mate.json').then(r => r.json());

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

// ---------- the webcams of the final: Magnus (left) and So (right), standing behind Black's side of the board ----------
const CAMC2 = { mag: makeCanvas(600, 720), so: makeCanvas(600, 720) };
const LOOK2 = {
  mag: { bg: ['#3F7FD8', '#14325E'], name: 'MAGNUS CARLSEN', nameColor: MAG_C, glow: '#7FB8FF' },
  so: { bg: ['#C9923F', '#4A3010'], name: 'WESLEY SO', nameColor: '#FFE0A0', glow: '#FFD27A' },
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
// the online board in a night-blue digital space, the two webcams behind it (as in the Bongcloud episode)
function finalStage(g, t, { pieces, under = null, over = null, cams = {}, camA = 1, names = 1, holo = 0 } = {}) {
  const gr = g.createRadialGradient(W / 2, H * 0.36, 60, W / 2, H * 0.42, H * 0.85);
  gr.addColorStop(0, mix('#22407A', '#0E4A52', holo)); gr.addColorStop(0.55, mix('#0B1530', '#06222A', holo)); gr.addColorStop(1, '#03060E');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.save(); g.strokeStyle = rgba(holo > 0.5 ? CYAN : PHONE, 0.09 + 0.08 * holo); g.lineWidth = 2; g.beginPath();
  for (let i = -24; i <= 32; i += 2) { line3(g, [i, -3, -24], [i, -3, 36]); line3(g, [-24, -3, i], [32, -3, i]); }
  g.stroke(); g.restore();
  spotCone(g, B, { top: [-2, 16, 2], base: [4, -0.35, 4], r0: 0.3, r1: 5, a: 0.06, dust: 18, t, seed: 4, color: holo > 0.5 ? CYAN : '#9FC8FF' });
  spotCone(g, B, { top: [10, 16, 2], base: [4, -0.35, 4], r0: 0.3, r1: 5, a: 0.05, dust: 14, t, seed: 9, color: '#FFE2B0' });
  const camsDraw = () => {
    if (camA <= 0) return;
    for (const who of ['mag', 'so']) {
      const [c, ry] = CAMPOS2[who], o = cams[who] || {};
      K.camPanel(g, camTex2(who, o.e || 'neutral', t, o), c, 2.5, 3.0, ry, { glow: LOOK2[who].glow, a: camA });
    }
  };
  if (B.E[2] < 11) camsDraw();
  pool(g, B, 4, -0.4, 4, 10, holo > 0.5 ? CYAN : '#FFE2B8', 0.16);
  B.drawSlab(g, SLATE);
  if (under) under(g);
  B.drawPieces(g, pieces, { focus: B.dist, dof: 1.4 });
  if (over) over(g);
  if (B.E[2] >= 11) camsDraw();
  if (names > 0) { tag3(g, 4, 0.3, 9.0, 'SO', LOOK2.so.nameColor, names); tag3(g, 4, 0.3, -0.9, 'CARLSEN', MAG_C, names); }
  lowKey(g, { cy: H * 0.46, a: 0.22 });
}

// ---------- the lamp room of the hook, in the engine: a heavy table under one hanging lamp, the rest dark ----------
function lampRoom(g, t, { pieces, under = null, over = null } = {}) {
  const gr = g.createRadialGradient(W / 2, H * 0.48, 40, W / 2, H * 0.5, H * 0.8);
  gr.addColorStop(0, '#2A1E14'); gr.addColorStop(0.6, '#0C0907'); gr.addColorStop(1, '#030202');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (B.E[1] > FLOOR_Y) tiled(g, [-16, FLOOR_Y, -16], [40, 0, 0], [0, 0, 40], { color: '#16100B', grout: 'rgba(0,0,0,0.3)', tu: 2.4 });
  for (const [x, z] of [[-1.3, -1.3], [9.3, -1.3], [-1.3, 9.3], [9.3, 9.3]]) ab(g, [x - 0.28, FLOOR_Y, z - 0.28], [x + 0.28, -0.75, z + 0.28], '#3A2616');
  ab(g, [-1.9, -0.75, -1.9], [9.9, -0.36, 9.9], '#5A3B22', { spec: 0.25 });
  if (B.E[1] < 12) {   // the shade, when the camera is under it
    cylinder(g, [4, 40, 4], [4, 13.4, 4], 0.05, '#0E0E0E', { n: 8 });
    lathe(g, 4, 4, [[11.6, 2.3, 2.3], [13.4, 0.55, 0.55]], '#2E2A24', { n: 28, spec: 0.4 });
  }
  spotCone(g, B, { top: [4, 11.6, 4], base: [4, -0.36, 4], r0: 2.0, r1: 7.5, a: 0.09, dust: 34, t, seed: 5, color: '#FFD9A0' });
  pool(g, B, 4, -0.37, 4, 9.5, '#FFC98A', 0.3);
  B.drawSlab(g, SLATE);
  if (under) under(g);
  B.drawPieces(g, pieces, { focus: B.dist, dof: 1.2 });
  if (over) over(g);
  lowKey(g, { cy: H * 0.5, a: 0.32 });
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
    out.push({ id, t: type, c, x: x1, z, sy: 1 - 0.14 * Math.sin(Math.PI * sq), sx: 1 + 0.08 * Math.sin(Math.PI * sq), halo: GOLD, haloA: 1 - clamp((t - tl - 0.05) / 0.7) });
  }
  return out;
}

// ---------- Magnus's room (the Bongcloud set) with a RULES sign on the wall and a ring light beside the desk ----------
function rulesTex(cracked) {
  return once('rules:' + cracked, 720, 300, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3A2614'); gr.addColorStop(1, '#22160B');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#C9A14A'; x.lineWidth = 14; x.strokeRect(14, 14, w - 28, h - 28);
    x.font = sans(150, 900); x.letterSpacing = '22px'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#E8C46A'; x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowOffsetY = 6; x.fillText('RULES', w / 2 + 11, h / 2 + 6); x.shadowColor = 'transparent';
    if (!cracked) return;
    const r = rng(17); x.strokeStyle = '#0A0603'; x.lineCap = 'round';
    const crack = (px, py, ang, len, lw, depthN) => {
      x.lineWidth = lw; x.beginPath(); x.moveTo(px, py); let cx = px, cy = py;
      for (let i = 0; i < 6; i++) { ang += (r() - 0.5) * 0.9; cx += Math.cos(ang) * len / 6; cy += Math.sin(ang) * len / 6; x.lineTo(cx, cy); if (depthN > 0 && r() < 0.35) crack(cx, cy, ang + (r() - 0.5) * 1.8, len * 0.45, lw * 0.6, depthN - 1); }
      x.stroke();
    };
    for (let i = 0; i < 6; i++) crack(w * 0.47, h * 0.5, i * 1.05 + 0.3, 260 + r() * 120, 9, 2);
    x.fillStyle = '#0A0603'; x.beginPath(); x.moveTo(w * 0.44, h * 0.42); x.lineTo(w * 0.52, h * 0.47); x.lineTo(w * 0.49, h * 0.6); x.lineTo(w * 0.42, h * 0.55); x.fill();
  });
}
export const SIGN = { x0: 6.2, x1: 11.4, y0: 5.4, y1: 7.6, z: -8.9 };
function ringLight(g, t, c = [0.4, 3.7, 0.6], R = 1.0) {
  cylinder(g, [c[0], FLOOR_Y, c[2] + 0.3], [c[0], c[1] - R, c[2] + 0.3], 0.07, '#18191C', { n: 10 });
  const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832; pts.push([c[0] + Math.cos(a) * R * 0.86, c[1] + Math.sin(a) * R, c[2] + Math.cos(a) * R * 0.5]); }
  if (depth(...c) < 0.8) return;
  const s = B.project(...c).s;
  g.save(); g.lineCap = 'round';
  for (const [col, lw, blur] of [['rgba(255,250,240,0.35)', 0.5, 40], ['#FFFDF6', 0.2, 18]]) {
    g.strokeStyle = col; g.lineWidth = Math.max(2, s * lw); g.shadowColor = '#FFF4DC'; g.shadowBlur = blur; g.beginPath();
    pts.forEach((p, i) => { const q = B.project(...p); i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); }); g.stroke();
  }
  g.restore();
}
function magRoom(g, t, { e = 'smug', cracked = false, crackT = -9, screen }) {
  K.homeRoom(g, t, { screen, who: 'mag', e, over: g2 => {
    texQuad(g2, rulesTex(cracked), [SIGN.x1, SIGN.y1, SIGN.z], [SIGN.x0, SIGN.y1, SIGN.z], [SIGN.x1, SIGN.y0, SIGN.z]);
    if (cracked && depth((SIGN.x0 + SIGN.x1) / 2, 6.5, SIGN.z) > 1) {
      const p = B.project((SIGN.x0 + SIGN.x1) / 2, 6.5, SIGN.z);
      burst(g2, p.x, p.y, t, crackT, { n: 26, color: '#C9A14A', speed: 620, life: 0.7, size: 7 });
      burst(g2, p.x, p.y, t, crackT, { n: 18, color: '#2A1A0C', speed: 480, life: 0.8, size: 9, seed: 4 });
    }
    ringLight(g2, t);
    const hp = B.project(4, 3.2, -1.4); if (hp.z > 0.8) rim(g2, hp.x + hp.s * 0.4, hp.y, hp.s * 1.4, '#FFF4DC', 0.16);   // the ring light on his face
  } });
}

// ---------- the bill: a payment terminal on a black counter, the receipt rising out of its top, a card tapped on it ----------
export function receiptTex(rows, { head = 'RECEIPT', foot = null, paid = null, paidCol = null, w = 600 } = {}) {
  const key = 'rc:' + head + rows.map(r => r.join('|')).join('/') + (foot || '') + (paid || '') + (paidCol || '');
  const h = 150 + rows.length * 86 + (foot ? 110 : 30);
  return once(key, w, h, (x) => {
    x.fillStyle = '#F4F1E8'; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < h; i += 7) x.fillRect(0, i, w, 1);   // the thermal paper's grain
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
// the terminal: body leaning back (rx), its screen on the front face; the slot on top, where the receipt comes out
export const TERM = { c: [0, 1.5, 0], h: [1.05, 1.5, 0.42], rx: -0.32 };
export const termPt = ([x, y, z]) => { const p = rot3([x, y, z], { rx: TERM.rx }); return [TERM.c[0] + p[0], TERM.c[1] + p[1], TERM.c[2] + p[2]]; };
export function terminalSet(g, t, { state = 'idle', receipt = null, printU = 1, card = null, flash = 0, flashCol = '#FFFFFF' }) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1A1410'); gr.addColorStop(1, '#060504'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  bokeh(g, t, { n: 16, color: '#FFC27A', a: 0.08, seed: 11, yMin: 0, yMax: H * 0.55 });
  if (B.E[1] > 0) {   // the counter: black stone, a brass edge
    ab(g, [-9, -0.6, -2.2], [9, 0, 6], '#111214', { spec: 0.5 });
    ab(g, [-9, -0.62, -2.32], [9, 0.02, -2.2], '#8E6E36', { spec: 0.6 });
  }
  pool(g, B, 0, 0.01, 0.5, 4.5, state === 'ok' ? GREEN : state === 'no' ? RED : '#7FA6FF', 0.18 + 0.25 * flash);
  obox(g, TERM.c, TERM.h, '#17191E', { rx: TERM.rx }, { spec: 0.45 });
  const [hx, hy, hz] = TERM.h;
  texQuad(g, screenTex(state), termPt([-0.82, 1.32, -hz - 0.01]), termPt([0.82, 1.32, -hz - 0.01]), termPt([-0.82, -0.05, -hz - 0.01]), { under: false });
  // the keypad under the screen: twelve dark keys
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) {
    const cx = -0.5 + i * 0.5, cy = -0.4 - j * 0.24;
    obox(g, termPt([cx, cy, -hz - 0.02]), [0.18, 0.08, 0.03], '#2A2D34', { rx: TERM.rx }, { spec: 0.3 });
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
  if (flash > 0) flashTint(g, flashCol, flash * 0.35);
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

// ---------- the 2019 stage: So with the cup under the lights, the big screen behind him, Fischer's ghost over it ----------
function wallScreen() {
  return once('wall2019', 1280, 640, (x, w, h) => {
    const gr = x.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.7); gr.addColorStop(0, '#5A2A12'); gr.addColorStop(1, '#140804');
    x.fillStyle = gr; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = sans(44, 800); x.letterSpacing = '12px'; x.fillStyle = 'rgba(255,230,200,0.75)'; x.fillText('FIDE WORLD', w / 2, h * 0.22);
    x.font = sans(100, 900); x.letterSpacing = '6px'; x.fillStyle = GOLD; x.shadowColor = GOLD; x.shadowBlur = 30; x.fillText('FISCHER RANDOM', w / 2, h * 0.45); x.shadowBlur = 0;
    x.font = sans(44, 800); x.letterSpacing = '12px'; x.fillStyle = 'rgba(255,230,200,0.75)'; x.fillText('CHESS CHAMPIONSHIP · 2019', w / 2, h * 0.68);
    K.ledGrid(x, w, h, 6);
  });
}
function cupStage(g, t, { e = 'happy', ghost = 0, conf = -9 } = {}) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0B0806'); gr.addColorStop(1, '#030202'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (B.E[1] > FLOOR_Y) tiled(g, [-16, FLOOR_Y, -6], [32, 0, 0], [0, 0, 30], { color: '#120E0B', grout: 'rgba(255,200,140,0.04)', tu: 3 });
  obox(g, [4, 8.6, 16.4], [6.6, 3.5, 0.2], '#0A0A0C', {}, { spec: 0.2 });
  texQuad(g, wallScreen(), [-2.3, 11.9, 16.15], [10.3, 11.9, 16.15], [-2.3, 5.6, 16.15]);
  pool(g, B, 4, FLOOR_Y + 0.01, 13, 12, '#FF9A4A', 0.12);
  if (ghost > 0) {   // Fischer, huge and pale, standing in the dark over the screen
    const p = B.project(8.8, 9.0, 15.4);
    if (p.z > 1) {
      rim(g, p.x, p.y + p.s * 1.2, p.s * 5.5, '#7FC8FF', 0.22 * ghost);
      g.save(); g.globalAlpha = 0.34 * ghost; g.filter = 'grayscale(1) sepia(1) hue-rotate(170deg) saturate(1.6) brightness(1.25) blur(1.5px)';
      drawChar(g, 'fischerA', { x: p.x, y: p.y, s: p.s * 0.042, e: STARE, t });
      g.restore();
      qaRect(g, p.x - p.s * 4.5, p.y - p.s * 5.4, p.s * 9, p.s * 10.5, 'face', 'Fischer');
    }
  }
  for (const [x, c] of [[-3, '#FFE2B0'], [11, '#FFE2B0'], [4, '#FFD08A']]) spotCone(g, B, { top: [x, 16, 2], base: [4, FLOOR_Y, 6], r0: 0.3, r1: 3.6, a: 0.07, dust: 22, t, seed: x + 20, color: c });
  pool(g, B, 4, FLOOR_Y + 0.02, 6, 5, '#FFE2B0', 0.3);
  const p = standing(g, 'soStage', 4, 6, { e, t, k: 1.05, face: -1, hold: true });   // hold: no hands hanging at his sides, only the two on the cup (the author: «убери ебанные 4 руки»)
  if (p) {   // the cup held up in front of his chest with both hands
    const s = p.s * 1.05 / 100 * 0.82, cx = p.x, cy = p.y + 470 * s, sk = skinOf('soStage');
    trophy(g, cx, cy, s * 1.45);
    hand2(g, cx - 56 * s, cy - 28 * s, 30 * s, sk); hand2(g, cx + 56 * s, cy - 28 * s, 30 * s, sk);
    glint(g, cx - 40 * s, cy - 300 * s, t, conf + 0.1, { r: 200 * s });
  }
  confetti(g, t, conf, { n: 140, seed: 7 });
  lowKey(g, { cy: H * 0.46, a: 0.3 });
}

const CHAT_KF2 = [['magnusfan', 'KING WALK'], ['so_fan', 'NO WAY'], ['blitz_goblin', 'Kf2?!?!'], ['pawnstorm', 'he is trolling lmao'], ['gm_wannabe', 'is that legal'],
  ['night_owl', 'BRO'], ['chesskid99', 'engine says -1.6'], ['f7_enjoyer', 'disrespect'], ['caro_main', 'SO IS SHAKING'], ['lichess4ever', 'GOAT behavior']];

// ======================= THE FILM, beats 1–8 =======================
export function story1(T, A) {
  const { shot, cue, Kc, len, lin, glide, popW, boom, landCue, kicks, feed, DUR } = A;
  const s = id => T.s(id), w = (id, k) => T.w(id, k).s, PI = Math.PI;
  const cam = (lt, t, sh, a, b, e = glide, o = {}) => rig(B, lt, [[0, a], [len(sh), b]], { t, e, ...o });

  // ---- 1. "Fischer hated it so much, he invented his own chess.": the back rank hops into a 960 start ----
  // the hops land from the end of "invented" to "own"; the stamp comes on "chess."
  const STOP0 = w('fischer', 'invented') + 0.35, land = k => STOP0 + k * 0.14, LAST = land(4) + 0.4;
  shot(DUR, (g, lt, t, sh) => {
    cam(lt, t, sh, Kc(0.14, 1.1, 15.8, [4, 0, 4.1]), Kc(0.04, 0.84, 12.6, [4, 0.3, 3.8]), glide, { bump: t > LAST - 0.1 && t < LAST + 0.2 ? 0.8 : 0 });
    lampRoom(g, t, { pieces: shufflePieces(t, land), over: g2 => {
      for (let f = 0; f < 8; f++) for (const r of [1, 8]) {
        const tl = land(HOP[f]) + (r === 8 ? 0.05 : 0);
        if (t >= tl) pieceRing(g2, B, 'abcdefgh'[TO[f]] + r, GOLD, 1 - clamp((t - tl) / 0.5), 1);
      }
    } });
  }, { trans: 'whip', kb: 0, hud: (g, lt, t, sh) => {
    if (t >= LAST) placeStamp(g, lt, 'Fischer Random', '1996', { y: 200, t0: LAST - sh.a });
    if (t >= LAST + 0.35) badge(g, '960 STARTING POSITIONS', W / 2, 1470, { color: GOLD, size: 40, ...popW(t, LAST + 0.35) });
  } });
  cue(land(0) - 0.52, 'whoosh_soft', 0.25);
  for (let k = 0; k < 5; k++) cue(land(k) - 0.02, 'clack', 0.24 + k * 0.03);
  cue(LAST - 0.02, 'reveal_bell', 0.4); cue(LAST, 'sparkle_pop', 0.3);

  // ---- 2. "Magnus doesn't enjoy it either. So he just breaks the rules.": his room at night, the ring light. Bored first
  // (his own line from the hook), a smirk on "So", the RULES sign cracks on "breaks". v3: the bridge from Fischer's own
  // chess (the author on v2: «переход с 960 шахмат к магнусу выглядит слишком резким в плане сценария») ----
  const magA = s('magnus') - 0.05, soT = w('magnus', 'So'), brkT = w('magnus', 'breaks');
  const blank = makeCanvas(1280, 720);
  shot(magA, (g, lt, t, sh) => {
    cam(lt, t, sh, Kc(PI + 0.42, 0.13, 12.4, [4.6, 4.3, -2.6]), Kc(PI + 0.32, 0.11, 10.2, [4.5, 4.3, -2.6]), glide, { bump: t > brkT && t < brkT + 0.35 ? 1.6 : 0 });
    magRoom(g, t, { e: t >= brkT ? { ...EXPR.smug, brow: 0.5, nod: 0.6 } : t >= soT ? 'smug' : { ...EXPR.tired, lid: 0.7 }, cracked: t >= brkT, crackT: brkT, screen: blank });
  }, { trans: 'whip', kb: 0, zoom: kicks([[brkT, 0.06]]), hud: (g, lt, t) => {
    if (t >= magA + 0.1) badge(g, 'MAGNUS CARLSEN', W / 2, 230, { color: MAG_C, size: 50, ...popW(t, magA + 0.1) });
  } });
  cue(magA - 0.04, 'whoosh_fast', 0.3); cue(soT - 0.03, 'whoosh_soft', 0.2); cue(brkT - 0.02, 'glass', 0.55); cue(brkT, 'hit', 0.4);

  // ---- 3. "In a final, he opened with this.": the online final, both webcams; 1.f3 lands on "this", a price tag on it ----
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
  }, { trans: 'whip', kb: 0, hud: (g, lt, t, sh) => {
    placeStamp(g, lt, 'Banter Series final', '2020 · ONLINE', { y: 200, t0: 0.12 });
  } });
  cue(finA - 0.04, 'whoosh_fast', 0.3); cue(finA + 0.05, 'notify', 0.25); landCue(f3T, false, 0.6); boom(f3T, 0.7); cue(f3T + 0.12, 'kaching', 0.35);

  // ---- 4. "The first move of the fastest checkmate in chess.": the board goes hologram and plays the fool's mate ----
  const foolA = s('fool') - 0.05, firstT = w('fool', 'first'), e5T = w('fool', 'of') + 0.02, g4T = w('fool', 'fastest') + 0.02, mateT = w('fool', 'checkmate') + 0.08;
  const foolAt = t => runTo(FM, 1, [e5T, g4T, mateT], t, 0.2);
  shot(foolA, (g, lt, t, sh) => {
    cam(lt, t, sh, Kc(-0.12, 0.66, 12.0, [4.4, 0.4, 3.8]), Kc(0.5, 0.5, 10.0, [5.2, 0.6, 2.4]), glide, { bump: t > mateT && t < mateT + 0.35 ? 1.6 : 0 });
    const r = foolAt(t), mate = t >= mateT, holo = clamp((t - foolA) / 0.25);
    const pcs = r.pieces.map(p => ['p4', 'P2', 'q1'].includes(p.id) || (p.id === 'P3') ? { ...p, glow: CYAN, alpha: 0.85, halo: CYAN, haloA: 0.9 } : p.id === 'K1' && mate ? { ...p, halo: RED, haloA: 1 } : p);
    finalStage(g, t, { pieces: pcs, camA: 0, names: 0, holo, under: g2 => {
        moveFx(r, 0.2, 0.3).under(g2);
        if (t >= firstT && t < e5T) ledGlow(g2, B, 'f3', CYAN, t, firstT, { reach: 1.2 });
        if (mate) { ledGlow(g2, B, 'e1', RED, t, mateT, { reach: 1 }); boardArrow(g2, B, 'h4', 'e1', 1, clamp((t - mateT) / 0.2)); }
      },
      over: g2 => { moveFx(r, 0.2, 0.3).over(g2); if (mate) { const p = B.project(...at('e1', 1.2)); shockwave(g2, p.x, p.y, t, mateT, { color: RED, r1: 320 }); } } });
    // the hologram's scan lines
    g.save(); g.globalAlpha = 0.08 * holo; g.fillStyle = CYAN; for (let y = (t * 120) % 6; y < H; y += 6) g.fillRect(0, y, W, 1.5); g.restore();
  }, { trans: 'cut', kb: 0, zoom: kicks([[mateT, 0.07]]), hud: (g, lt, t, sh) => {
    if (t >= firstT && t < mateT) badge(g, 'MOVE 1', W / 2, 230, { color: CYAN, size: 50, ...popW(t, firstT) });
    if (t >= mateT + 0.05) stamp(g, "FOOL'S MATE", W / 2, 300, lt, mateT + 0.05 - sh.a, { color: RED, size: 104, sub: 'CHECKMATE IN 2 MOVES' });
  } });
  cue(foolA, 'shimmer', 0.35); cue(firstT, 'ting', 0.3); landCue(e5T, false, 0.35); landCue(g4T, false, 0.35);
  cue(mateT - 0.3, 'revswell', 0.45); landCue(mateT, true, 0.6); boom(mateT, 0.9); cue(mateT + 0.05, 'stamp', 0.5);

  // ---- 5. "Then he walked his king out.": back to the final, 2.Kf2 in one smooth shot; the chat goes off ----
  const kingA = s('king') - 0.05, e5S = kingA - 0.01, kf2T = w('king', 'king') + 0.16;
  const kingAt = t => runTo(SO, 1, [e5S, kf2T], t, 0.42);
  const KF = at('f2'), KE = at('e1');
  shot(kingA, (g, lt, t, sh) => {
    const u = ease.inOut(clamp((t - kingA) / (kf2T + 0.3 - kingA)));
    rig(B, lt, [[0, Kc(-0.5, 0.56, 9.0, [(KE[0] + KF[0]) / 2, 0.6, KE[2] + 0.6])], [len(sh), Kc(-0.3, 0.46, 7.4, [KF[0], 0.8, KF[2] + 0.6])]], { t, e: x => ease.inOut(x) });
    const r = kingAt(t), on = t >= kf2T;
    finalStage(g, t, { pieces: halo(r.pieces, ['K1'], GOLD, on ? 1 : 0.3), names: 0, cams: { mag: { e: 'smug' }, so: { e: on ? { ...EXPR.shock, open: 0.5 } : 'focus', shake: on ? 0.25 : 0 } },
      under: g2 => { moveFx(r, 0.42).under(g2); if (on) ledGlow(g2, B, 'f2', GOLD, t, kf2T, { reach: 1.5 }); },
      over: g2 => { moveFx(r, 0.42).over(g2); if (on) tag3(g2, KF[0], 2.4, KF[2], 'Kf2?!', RED, clamp((t - kf2T) / 0.2)); } });
  }, { trans: 'whip', kb: 0, zoom: kicks([[kf2T, 0.05]]), hud: (g, lt, t) => {
    if (t >= kf2T) { g.save(); g.translate(50, 1185); g.scale(1.3, 1.3); chat(g, 0, 0, kf2T + (t - kf2T) * 3.2, kf2T, { n: 5, w: 470, lines: CHAT_KF2 }); g.restore(); }
  } });
  cue(kingA - 0.04, 'whoosh_fast', 0.3); landCue(kf2T, false, 0.6); boom(kf2T, 0.75); cue(kf2T + 0.05, 'notify', 0.35); cue(kf2T + 0.25, 'notify', 0.25); cue(kf2T + 0.4, 'murmur', 0.3);

  // ---- 6. "Magnus can afford to break the rules. You can't.": the bill for both moves; his black card: APPROVED.
  //      Then your card on the same terminal: DECLINED (the edit bait, rule 57) ----
  const baitA = s('bait') - 0.05, cardT = w('bait', 'afford') - 0.25, okT = cardT + 0.42, youT = w('bait', 'You') - 0.06, noT = youT + 0.36;
  const BILL = receiptTex([['1. f3', '-9%', '#C0281E'], ['2. Kf2', '-9%', '#C0281E'], ['WIN CHANCE', ''], ['52% -> 35%', '', '#C0281E']], { head: 'MAGNUS CARLSEN', foot: 'RULES BROKEN: 2' });
  const BILLP = receiptTex([['1. f3', '-9%', '#C0281E'], ['2. Kf2', '-9%', '#C0281E'], ['WIN CHANCE', ''], ['52% -> 35%', '', '#C0281E']], { head: 'MAGNUS CARLSEN', foot: 'RULES BROKEN: 2', paid: 'PAID' });
  const magSk = skinOf('mag');
  shot(baitA, (g, lt, t, sh) => {
    cam(lt, t, sh, Kc(-0.36, 0.18, 12.6, [0.2, 2.6, 0.4]), Kc(-0.24, 0.15, 10.6, [0.2, 2.5, 0.2]), glide, { bump: t > okT && t < okT + 0.3 ? 0.8 : 0 });
    const ok = t >= okT;
    terminalSet(g, t, { state: ok ? 'ok' : 'idle', receipt: t >= okT + 0.3 ? BILLP : BILL, printU: ease.out(clamp((t - baitA - 0.05) / 0.75)),
      card: g2 => cardIn(g2, t, cardT, 'black', magSk, '#1F242D'), flash: ok ? Math.exp(-(t - okT) * 5) : 0, flashCol: GREEN });
  }, { trans: 'whip', kb: 0, zoom: kicks([[okT, 0.04]]), hud: (g, lt, t) => {
    if (t >= okT) badge(g, 'APPROVED', W / 2, 250, { color: GREEN, size: 64, ...popW(t, okT) });
  } });
  cue(baitA - 0.04, 'whoosh_fast', 0.3); cue(baitA + 0.05, 'typewriter', 0.3); cue(cardT + 0.1, 'whoosh_soft', 0.25); cue(okT - 0.02, 'success', 0.5); cue(okT + 0.02, 'kaching', 0.45);
  const youSk = { ...skinOf('mag') };
  shot(youT, (g, lt, t, sh) => {
    cam(lt, t, sh, Kc(0.2, 0.12, 7.2, [0.2, 1.9, -0.4]), Kc(0.14, 0.1, 6.3, [0.2, 1.9, -0.4]), lin, { bump: t > noT && t < noT + 0.4 ? 2.2 : 0 });
    const no = t >= noT;
    terminalSet(g, t, { state: no ? 'no' : 'idle', card: g2 => cardIn(g2, t, youT - 0.06, 'you', youSk, '#2A2D36'), flash: no ? Math.exp(-(t - noT) * 4) : 0, flashCol: RED });
  }, { trans: 'cut', kb: 0, zoom: kicks([[noT, 0.08]]), hud: (g, lt, t) => {
    if (t >= noT) { plate(g, "YOU CAN'T.", W / 2, 300, { color: RED, size: 110, rot: -0.04, ...popW(t, noT) }); }
  } });
  cue(youT - 0.02, 'whoosh_soft', 0.3); cue(noT - 0.02, 'error', 0.6); cue(noT, 'buzz', 0.45); cue(noT + 0.02, 'hit', 0.4);

  // ---- 7. "His opponent was the world champion of Fischer's chess.": So on the 2019 stage with the cup ----
  const soA = s('so') - 0.05, champT = w('so', 'champion'), fisT = w('so', "Fischer's") - 0.15;
  shot(soA, (g, lt, t, sh) => {
    cam(lt, t, sh, Kc(0.16, -0.02, 13.4, [4, 3.4, 7.5]), Kc(0.05, 0.05, 10.6, [4, 4.0, 7.5]), glide);
    cupStage(g, t, { e: t >= champT ? 'happy' : 'smug', ghost: clamp((t - fisT) / 0.45), conf: soA + 0.1 });
  }, { trans: 'whip', kb: 0, qaAllow: ['text over face'], hud: (g, lt, t) => {
    if (t >= soA + 0.12 && t < champT) badge(g, 'WESLEY SO', W / 2, 230, { color: SO_C, size: 56, ...popW(t, soA + 0.12) });
    if (t >= champT) plate(g, 'FISCHER RANDOM', W / 2, 230, { color: GOLD, size: 70, rot: -0.02, sub: 'WORLD CHAMPION · 2019', ...popW(t, champT) });
  } });
  cue(soA - 0.04, 'whoosh_fast', 0.3); cue(soA + 0.1, 'applause', 0.35); cue(champT, 'reveal_bell', 0.45); cue(fisT, 'boom_cine', 0.35); cue(fisT + 0.05, 'shimmer', 0.3);

  // ---- 8. "Magnus still crushed him.": the final again: 1–0, So's face in his hands, his own words ----
  const crA = s('crushed') - 0.05, oneT = w('crushed', 'still'), crT = w('crushed', 'crushed');
  const END = piecesAt(SO, SO.length - 1);
  shot(crA, (g, lt, t, sh) => {
    rig(B, lt, [[0, Kc(-0.25, 0.42, 12.4, [4.4, 1.2, 5.2])], [crT - crA, Kc(-0.12, 0.3, 11.0, [5.6, 2.4, 7.4])], [len(sh), Kc(-0.06, 0.06, 6.2, [7.4, 4.6, 11.1])]], { t, e: x => ease.inOut(x), bump: t > oneT && t < oneT + 0.3 ? 1.2 : 0 });
    finalStage(g, t, { pieces: END, names: 0, cams: { mag: { e: 'smug' }, so: { e: 'sad', palm: clamp((t - crT + 0.1) / 0.3) } } });
  }, { trans: 'whip', kb: 0, hud: (g, lt, t, sh) => {
    if (t >= oneT) stamp(g, '1–0', W / 2, 330, lt, oneT - sh.a, { color: GOLD, size: 150, sub: 'CARLSEN WINS' });
    if (t >= crT + 0.12) badge(g, '“THAT\'S SO HUMILIATING”', W / 2, 1120, { color: CREAM, size: 60, sub: 'WESLEY SO', ...popW(t, crT + 0.12) });
  } });
  cue(crA - 0.04, 'whoosh_fast', 0.3); cue(oneT - 0.02, 'stamp', 0.55); boom(oneT, 0.6); cue(crT, 'gasp', 0.3); cue(crT + 0.12, 'sting', 0.3);
}
