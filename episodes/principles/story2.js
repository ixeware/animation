// Beats 9–15 of SCRIPT.md and the end. v4 (2.12.2026, the author on v3: «сделай сцены более разнообразными и интересными,
// а то как по шаблону уже приедливые, желательно яркие»): the World Championship as breaking news in a blue TV studio (the
// hall on its video wall), Sindarov's trap pinned on a cork board with red strings (27.Nxf5+, the ghost of 27...Bxf5
// 28.Bg5+, the double check), Gukesh's 27...Kf6 on a board out under the open sky, the best move and its price 0% on a
// game show. Then you, on a sunny afternoon in a lilac room under NEVER PLAY f3: 1.f3 "like Magnus" and 2.g4 on your phone,
// the silence, 2...Qh4# with the app's CHECKMATE; your bill, declined; your phone with Chessigma on it, the camera goes into
// it; their B-roll under Eliot's six lines (flat, no watermark, the AD tag on); the question and the loop back to the hook's
// first frame. Facts and numbers: SOURCES.md. Sets: geneva.js (the title match, gen.B), bong.js (K.B), bright.js (2D).
import { W, H, clamp, lerp, ease, seg, rgba, rng, mix, makeCanvas, qaRect } from '../../engine/js/core.js';
import { sqXZ, piecesAt } from '../../engine/js/board.js';
import { CAST, EXPR, drawChar } from '../../engine/js/characters.js';
import { badge, stamp, plate, sans, serif } from '../../engine/js/hud.js';
import { rig } from '../../engine/js/stage.js';
import { SLIDE, moveUnder, moveOver } from '../../engine/js/movefx.js';
import { ledGlow } from '../../engine/js/hifx.js';
import { priceTag } from '../../engine/js/lewis.js';
import { shockwave, burst } from '../../engine/js/fx.js';
import { confetti } from '../../engine/js/draw.js';
import { loadImage } from '../../engine/js/photo.js';
import { GRADES } from '../../engine/js/post.js';
import * as K from './bong.js';
import * as G from './geneva.js';
import * as BR from './bright.js';
import { GOLD, RED, CREAM, LIME, CYAN, GREEN, FM, runTo, receiptTex, terminalSet, cardIn, halo, LOOKB } from './story.js';

const G1 = await fetch('../engine/data/sindarov_gukesh_wch2026_g1.json').then(r => r.json());   // ply 53 = 27.Nxf5+, 54 = 27...Kf6
const GB = G.B, YOU_C = '#FFD27A', INK_RED = '#C0281E';

// Javokhir Sindarov (2026): young, a slim face, short dark hair parted to the side, a dark suit, an open collar
CAST.sin = { face: [0.9, 1.07, 0.84], hair: 'parted', hairC: '#17110D', brow: '#130E0B', suit: '#262A33', suitD: '#191C22', shirt: 'open', ears: 1.03,
  skin: { base: '#D9AA84', shade: '#C2916B', deep: '#9E6E4E', blush: '#CC8672', hi: '#E9C19E' } };
// you: the hoodie of the channel's earlier videos (fairplay, fivepoints), in a brighter blue for the sunny room
CAST.you = { face: [0.95, 1.05, 0.88], hair: 'messy', hairC: '#2C2219', brow: '#221A15', suit: '#3F6FE0', suitD: '#2F55B8', shirt: 'hoodie', ears: 1.02 };

const atG = (sq, y = 0) => { const [x, z] = sqXZ(sq); return [x, y, z]; };
const fxOn = (Bd, r, d = SLIDE, hold = 0.5) => ({
  under: g => { if (r.m) moveUnder(g, Bd, r.m, r.lt, { dur: d, hold }); },
  over: g => { if (r.m) moveOver(g, Bd, r.m, r.lt, { dur: d, hold }); },
});
// the title match in the Geneva hall (on the studio's video wall)
const genSet = (g, t, o = {}) => G.hall(g, t, { led: 'gen', carpet: G.TEAL, mid: g2 => G.tableSet(g2, t, { white: 'sin', black: 'guk', ...o }) });
// the same table out in the open: a summer sky, green hills, a white table and a light board
const SKY_SLAB = { light: '#FFF4DE', dark: '#D9A066', frame: '#FFFFFF', side: '#E8D2B0', th: 0.45, rc: 0.35 };
function skySet(g, t, o = {}) {
  BR.skyBox(g, -60, -60, W + 120, H + 120, t, { top: '#2F9BFF', bot: '#CFEBFF', sun: [0.82, 0.1], n: 4, seed: 9, drift: 14, cs: 1.3 });
  const E = GB.E, F = GB.F, L = Math.hypot(F[0], F[2]) || 1, far = [E[0] + F[0] / L * 600, -3.75, E[2] + F[2] / L * 600], hp = GB.project(...far);
  const hy = hp.z > 0 ? hp.y : -100;
  if (hy < H) {   // the hills and the meadow from the horizon down
    for (const [col, k, amp] of [['#8FD67A', 0.3, 90], ['#6CC35E', 0.55, 60]]) {
      g.fillStyle = col; g.beginPath(); g.moveTo(-60, hy + 10);
      for (let x = -60; x <= W + 60; x += 30) g.lineTo(x, hy - amp * (0.5 + 0.5 * Math.sin(x * 0.006 * (1 + k) + k * 5)));
      g.lineTo(W + 60, H + 60); g.lineTo(-60, H + 60); g.closePath(); g.fill();
    }
    const gr = g.createLinearGradient(0, hy, 0, H); gr.addColorStop(0, '#5DB84F'); gr.addColorStop(1, '#3E9A3C'); g.fillStyle = gr; g.fillRect(-60, hy + 4, W + 120, H - hy + 60);
  }
  const T0 = [...G.TABLE]; G.TABLE.splice(0, 3, '#F6F2EA', '#D8D0C2', '#E8E2D6');
  G.tableSet(g, t, { white: 'sin', black: 'guk', slab: false, ...o, under: g2 => { GB.drawSlab(g2, SKY_SLAB); if (o.under) o.under(g2); } });
  G.TABLE.splice(0, 3, ...T0);
}
// the line Sindarov hoped for, as ghosts over the real position: 27...Bxf5 (the bishop e6 takes the knight), then 28.Bg5+
// (the bishop e3 to g5, and the rook e2 gives check with it)
function ghostLine(pcs, t, t1, t2, a, d = 0.3) {
  const u1 = clamp((t - t1 + d) / d), u2 = clamp((t - t2 + d) / d);
  const fly = (p, from, to, u) => { const [x0, z0] = sqXZ(from), [x1, z1] = sqXZ(to), e = ease.inOut(u);
    return { ...p, x: lerp(x0, x1, e), z: lerp(z0, z1, e), y: Math.sin(Math.PI * e) * 0.6, glow: CYAN, alpha: 0.75 * a + 0.2, halo: CYAN, haloA: 0.9 * a }; };
  return pcs.flatMap(p => {
    if (p.id === 'N2' && u1 >= 1) return [];
    if (p.id === 'b2' && u1 > 0) return [fly(p, 'e6', 'f5', u1)];
    if (p.id === 'B2' && u2 > 0) return [fly(p, 'e3', 'g5', u2)];
    return [p];
  });
}

// ---------- your room on a sunny afternoon: lilac walls, NEVER PLAY f3 taped up (Ben Finegold's line, an Easter egg) and a
// Magnus poster ----------
function f3SignTex() {
  return K.once('neverf3b', 720, 300, (x, w, h) => {
    x.fillStyle = '#FFFDF6'; x.fillRect(0, 0, w, h);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#D3262E';
    x.save(); x.translate(w / 2, h / 2); x.rotate(-0.03);
    x.font = sans(92, 900); x.fillText('NEVER PLAY', 0, -58); x.font = sans(136, 900); x.fillText('f3', 0, 62);
    x.restore();
  });
}
const MAGPOSTER = (() => { const c = makeCanvas(420, 560), x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 560); gr.addColorStop(0, '#2F7BE0'); gr.addColorStop(1, '#14408E'); x.fillStyle = gr; x.fillRect(0, 0, 420, 560);
  x.fillStyle = 'rgba(255,255,255,0.12)'; for (let i = 0; i < 12; i++) { x.save(); x.translate(210, 250); x.rotate(i / 12 * Math.PI * 2); x.fillRect(0, -14, 600, 28); x.restore(); }
  drawChar(x, 'mag', { x: 210, y: 270, s: 0.95, e: EXPR.smug, t: 0 });
  x.fillStyle = '#FFD23F'; x.fillRect(0, 440, 420, 120); x.fillStyle = '#14223F'; x.font = sans(76, 900); x.letterSpacing = '6px'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MAGNUS', 214, 502);
  return c; })();
function taped(g, img, x, y, w, h, rot) {
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot); g.shadowColor = 'rgba(60,20,80,0.3)'; g.shadowBlur = 20; g.shadowOffsetY = 10;
  g.drawImage(img, -w / 2, -h / 2, w, h); g.shadowColor = 'transparent';
  g.fillStyle = 'rgba(255,250,230,0.75)'; g.fillRect(-w / 2 - 10, -h / 2 - 14, 90, 30); g.fillRect(w / 2 - 80, -h / 2 - 14, 90, 30);
  g.restore();
}
const lilacWall = { wall: ['#B9A3FF', '#E2D6FF'], stripe: 'rgba(255,255,255,0.14)', side: 1, curtain: '#7FE0C8', desk: ['#FFFFFF', '#D6DCEA'], tree: '#58C46E' };
function yourWall(g) {
  taped(g, f3SignTex(), 110, 190, 470, 196, -0.04); qaRect(g, 110, 190, 470, 196, 'text', 'NEVER PLAY f3');
  taped(g, MAGPOSTER, 640, 140, 300, 400, 0.04); qaRect(g, 640, 140, 300, 400, 'face', 'Magnus poster');
}
function yourDesk(g) {
  // an energy can and headphones
  g.save(); const cg = g.createLinearGradient(150, 0, 230, 0); cg.addColorStop(0, '#2FD27A'); cg.addColorStop(0.5, '#7FF0B0'); cg.addColorStop(1, '#1FA35C');
  g.fillStyle = cg; g.beginPath(); g.roundRect(150, 1380, 84, 170, 12); g.fill(); g.fillStyle = '#C9CED6'; g.fillRect(150, 1380, 84, 14);
  g.strokeStyle = '#2A2A33'; g.lineWidth = 22; g.lineCap = 'round'; g.beginPath(); g.arc(850, 1520, 110, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  g.fillStyle = '#FF5A8A'; for (const sd of [-1, 1]) { g.beginPath(); g.roundRect(850 + sd * 104 - 34, 1480, 68, 96, 24); g.fill(); }
  g.restore();
}
// a soft, out-of-focus version of the room behind the phone and your face
function lilacBlur(g, t) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#B9A3FF'); gr.addColorStop(1, '#E6DCFF'); g.fillStyle = gr; g.fillRect(-200, -200, W + 400, H + 400);
  g.save(); g.filter = 'blur(28px)';
  g.fillStyle = '#DFF3FF'; g.fillRect(700, 420, 360, 600); g.fillStyle = '#7FE0C8'; g.fillRect(1010, 300, 120, 800);
  g.fillStyle = '#FFFDF6'; g.fillRect(90, 160, 480, 200); g.fillStyle = '#2F7BE0'; g.fillRect(560, 120, 300, 400);
  g.fillStyle = '#46BE6C'; g.beginPath(); g.arc(120, 1200, 160, 0, 7); g.fill();
  g.fillStyle = '#FFFFFF'; g.fillRect(-100, 1500, W + 200, 600);
  g.restore();
  BR.motes(g, t, 0, 0, W, H, { n: 20, seed: 9, a: 0.4 });
}
// a yellow sticker slapped on: MAGNUS DID THIS
function sticker(g, x, y, s, lt, rot = -0.12) {
  if (lt <= 0) return;
  const k = lerp(1.8, 1, ease.back(clamp(lt / 0.22))) * s;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.globalAlpha *= clamp(lt * 8);
  g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.roundRect(-180, -76, 360, 152, 28); g.fill(); g.shadowColor = 'transparent';
  g.fillStyle = '#FFD84A'; g.beginPath(); g.roundRect(-168, -64, 336, 128, 20); g.fill();
  g.fillStyle = '#16140F'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = sans(66, 900); g.fillText('MAGNUS', 0, -16); g.font = sans(36, 900); g.letterSpacing = '5px'; g.fillText('DID THIS', 0, 36);
  g.restore();
  qaRect(g, x - 180 * k, y - 76 * k, 360 * k, 152 * k, 'text', 'MAGNUS DID THIS');
}
// the app's end-of-game card on the phone
function mateModal(g, [x, , w], lt) {
  if (lt <= 0) return;
  const k = lerp(0.6, 1, ease.back(clamp(lt / 0.3))), cx = x + w / 2, cy = 700, mw = w - 90, mh = 330;
  g.save(); g.globalAlpha *= clamp(lt * 6); g.translate(cx, cy); g.scale(k, k);
  g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 40; g.shadowOffsetY = 16; g.fillStyle = '#FFFFFF'; g.beginPath(); g.roundRect(-mw / 2, -mh / 2, mw, mh, 36); g.fill(); g.shadowColor = 'transparent';
  g.fillStyle = '#E8322E'; g.beginPath(); g.roundRect(-mw / 2, -mh / 2, mw, 130, [36, 36, 0, 0]); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFFFFF'; g.font = sans(76, 900); g.letterSpacing = '4px'; g.fillText('CHECKMATE', 0, -mh / 2 + 68);
  g.fillStyle = '#1D1830'; g.font = sans(46, 900); g.letterSpacing = '0px'; g.fillText('You lost in 2 moves', 0, 30);
  g.fillStyle = '#8A84A0'; g.font = sans(32, 800); g.fillText("FOOL'S MATE", 0, 100);
  g.restore();
  qaRect(g, cx - mw / 2 * k, cy - mh / 2 * k, mw * k, mh * k, 'text', 'CHECKMATE');
}
// a news graphic: the rule, slashed on tBreak
function ruleGfx(g, t, t0, tBreak, y) {
  if (t < t0) return;
  const u = ease.out(clamp((t - t0) / 0.25)), x0 = lerp(-700, 90, u), w = 900, h = 150;
  g.save(); g.shadowColor = 'rgba(0,20,60,0.35)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
  g.fillStyle = '#FFFFFF'; g.fillRect(x0, y, w, h); g.shadowColor = 'transparent';
  g.fillStyle = '#E23B3B'; g.fillRect(x0, y, 190, h); g.fillStyle = '#FFFFFF'; g.font = sans(44, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RULE', x0 + 95, y + h / 2);
  g.fillStyle = '#10203A'; g.font = sans(64, 900); g.letterSpacing = '2px'; g.textAlign = 'left'; g.fillText('GUARD YOUR KING', x0 + 225, y + h / 2 + 3);
  g.restore();
  if (u > 0.98) qaRect(g, x0, y, w, h, 'text', 'GUARD YOUR KING');
  if (t < tBreak) return;
  const k = ease.out(clamp((t - tBreak) / 0.12)), a = [x0 + 200, y + h - 20], b = [x0 + w - 20, y + 20];
  g.save(); g.strokeStyle = '#E23B3B'; g.lineWidth = 18; g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.lineTo(lerp(a[0], b[0], k), lerp(a[1], b[1], k)); g.stroke(); g.restore();
}
function breaking(g, t, t0, y = 196) {
  const u = ease.out(clamp((t - t0) / 0.25)); if (u <= 0) return;
  g.save(); g.translate(lerp(-W, 0, u), 0);
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(385, y - 50); g.lineTo(1040, y - 50); g.lineTo(1040, y + 50); g.lineTo(355, y + 50); g.closePath(); g.fill();
  g.fillStyle = '#E23B3B'; g.beginPath(); g.moveTo(40, y - 50); g.lineTo(405, y - 50); g.lineTo(375, y + 50); g.lineTo(40, y + 50); g.closePath(); g.fill();
  g.fillStyle = '#FFFFFF'; g.font = sans(48, 900); g.letterSpacing = '2px'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('BREAKING', 64, y + 3);
  g.fillStyle = '#10203A'; g.font = sans(34, 900); g.letterSpacing = '1px'; g.fillText('WORLD CHAMPIONSHIP · GAME 1', 418, y + 3);
  g.restore();
  qaRect(g, 40, y - 50, 1000, 100, 'text', 'BREAKING');
}
// the hall on the studio's video wall: genSet drawn whole on its own canvas, the middle of it shown on the wall
const FEEDC = makeCanvas(W, H), FEEDX = FEEDC.getContext('2d');
const VW = { x: 50, y: 290, w: 980, h: 690 };
function videoWall(g, t, drawHall) {
  FEEDX.setTransform(1, 0, 0, 1, 0, 0); FEEDX.globalAlpha = 1; FEEDX.filter = 'none'; drawHall(FEEDX);
  g.save(); g.shadowColor = 'rgba(0,20,60,0.45)'; g.shadowBlur = 40; g.shadowOffsetY = 18; g.fillStyle = '#0B1220'; g.beginPath(); g.roundRect(VW.x - 18, VW.y - 18, VW.w + 36, VW.h + 36, 22); g.fill(); g.restore();
  const sh = VW.h / VW.w * W;
  g.drawImage(FEEDC, 0, H * 0.5 - sh / 2, W, sh, VW.x, VW.y, VW.w, VW.h);
  g.fillStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.moveTo(VW.x + VW.w * 0.6, VW.y); g.lineTo(VW.x + VW.w * 0.8, VW.y); g.lineTo(VW.x + VW.w * 0.5, VW.y + VW.h); g.lineTo(VW.x + VW.w * 0.3, VW.y + VW.h); g.closePath(); g.fill();
  g.fillStyle = '#E23B3B'; g.beginPath(); g.roundRect(VW.x + 24, VW.y + 24, 110, 46, 8); g.fill(); g.fillStyle = '#FFFFFF'; g.font = sans(30, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LIVE', VW.x + 79, VW.y + 48);
}
// Sindarov's photo for the polaroid
const SINPHOTO = (() => { const c = makeCanvas(400, 400), x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 400); gr.addColorStop(0, '#9FD3FF'); gr.addColorStop(1, '#5FA8E8'); x.fillStyle = gr; x.fillRect(0, 0, 400, 400);
  drawChar(x, 'sin', { x: 200, y: 250, s: 0.95, e: EXPR.smug, t: 0 });
  return c; })();

// ---------- Chessigma's B-roll (photos/rec/broll.mp4, Eliot 30.11: 22 s): frames by tools/frames.py into build/rec.
// Its own cuts: report 2.27, analysis 3.47, report with principles 8.63 (zooming in 10.0–10.5), Qa5 12.23, Qc5 15.27,
// f6 16.03, end card 19.07 ----------
const RECI = await fetch('../episodes/principles/build/rec/index.json').then(r => r.json());
if (!RECI?.broll) throw new Error('no frames of the B-roll: run python3 tools/frames.py episodes/principles');
const BRF = await Promise.all(Array.from({ length: RECI.broll.n }, (_, k) => loadImage(`../episodes/principles/build/rec/broll/${String(k + 1).padStart(3, '0')}.jpg`)));
const recFrame = sec => BRF[clamp(Math.floor(sec * RECI.broll.fps), 0, RECI.broll.n - 1)];
function adTag(g, a = 1) { plate(g, 'AD', 96, 146, { color: '#16161E', size: 26, a: a * 0.92, rot: 0 }); }
// the B-roll on the whole frame through a view: z the zoom, (cx, cy) the point of the recording at the frame's centre
const bview = (z = 1, cx = W / 2, cy = H / 2) => { const hw = W / 2 / z, hh = H / 2 / z; return { z, cx: clamp(cx, hw, W - hw), cy: clamp(cy, hh, H - hh) }; };
const bmix = (A, Bv, u) => bview(lerp(A.z, Bv.z, u), lerp(A.cx, Bv.cx, u), lerp(A.cy, Bv.cy, u));
const bp = (V, x, y) => [(x - V.cx) * V.z + W / 2, (y - V.cy) * V.z + H / 2];
function vtrack(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) {
    const [t0, A] = keys[i - 1], [t1, Bv, e = ease.inOut] = keys[i];
    return bmix(A, Bv, e(clamp((t - t0) / (t1 - t0))));
  }
  return keys[keys.length - 1][1];
}
function brollDraw(g, img, V) { g.save(); g.translate(W / 2, H / 2); g.scale(V.z, V.z); g.translate(-V.cx, -V.cy); g.drawImage(img, 0, 0, W, H); g.restore(); }
// a lime frame drawn round a part of the recording (its pixels x, y, w, h); out: when it goes
function callout(g, V, [x, y, w, h], t, t0, { out = Infinity, col = LIME, lw = 9, r = 24, pad = 10 } = {}) {
  const u = clamp((t - t0) / 0.3), a = 1 - clamp((t - out) / 0.15);
  if (u <= 0 || a <= 0) return;
  const [X, Y] = bp(V, x - pad, y - pad), ww = (w + 2 * pad) * V.z, hh = (h + 2 * pad) * V.z, per = 2 * (ww + hh);
  g.save(); g.globalAlpha *= a; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.shadowColor = rgba(col, 0.7); g.shadowBlur = 22;
  g.setLineDash([per * ease.out(u), per + 10]); g.beginPath(); g.roundRect(X, Y, ww, hh, r * V.z); g.stroke();
  g.restore();
}
function underline(g, V, x0, x1, y, t, t0, { out = Infinity, lw = 10 } = {}) {
  const u = ease.out(clamp((t - t0) / 0.35)), a = 1 - clamp((t - out) / 0.15);
  if (u <= 0 || a <= 0) return;
  const [X0, Y] = bp(V, x0, y), [X1] = bp(V, x1, y);
  g.save(); g.globalAlpha *= a; g.strokeStyle = LIME; g.lineWidth = lw; g.lineCap = 'round'; g.shadowColor = rgba(LIME, 0.7); g.shadowBlur = 18;
  g.beginPath(); g.moveTo(X0, Y); g.lineTo(lerp(X0, X1, u), Y); g.stroke(); g.restore();
}
// a soft dark band under the captions where they lie over the busy app (rule 33: the captions stay as they are)
function capScrim(g, y, a = 0.55, up = 175, down = 125) {
  if (a <= 0) return;
  const y0 = y - up, y1 = y + down, gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, 'rgba(6,7,10,0)'); gr.addColorStop(0.32, `rgba(6,7,10,${a})`); gr.addColorStop(0.68, `rgba(6,7,10,${a})`); gr.addColorStop(1, 'rgba(6,7,10,0)');
  g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0);
}
// a price tag hanging off a point of the recording, swinging in
const tagAt = (g, V, x, y, t, t0, text, s = 1.3) => {
  if (t < t0) return;
  const [X, Y] = bp(V, x, y);
  priceTag(g, X, Y, s * V.z, text, { swing: Math.sin((t - t0) * 7) * 0.25 * Math.exp(-(t - t0) * 2), color: '#FFD9D2', a: clamp((t - t0) / 0.08) });
};

// ======================= THE FILM, beats 9–15, the ad and the loop =======================
export function story2(T, A) {
  const { shot, cue, Kc, len, lin, glide, popW, boom, landCue, kicks, hook, hookHud, hookGrade, DUR, WHIP } = A;
  const s = id => T.s(id), w = (id, k) => T.w(id, k).s, PI = Math.PI;
  const camK = (lt, t, sh, a, b, e = glide, o = {}) => rig(K.B, lt, [[0, a], [len(sh), b]], { t, e, ...o });
  const camG = (lt, t, sh, a, b, e = glide, o = {}) => rig(GB, lt, [[0, a], [len(sh), b]], { t, e, ...o });
  const youSk = K.skinOf('you');

  // ---- 9. "Now, at the World Championship, Gukesh broke the same rule.": breaking news in a blue studio, the hall of
  //      game 1 on the video wall going down to Gukesh; the rule as a news graphic, slashed on "rule" ----
  const wchA = s('wch') - 0.05, gukT = w('wch', 'Gukesh'), brkT = w('wch', 'broke'), ruleT = w('wch', 'rule');
  const P52 = piecesAt(G1, 52);
  shot(wchA, (g, lt, t, sh) => {
    g.save(); BR.cam2(g, lt, [[0, [540, 980, 0.98]], [len(sh), [540, 940, 1.04]]], glide);
    BR.studio2(g, t);
    videoWall(g, t, fg => {
      rig(GB, lt, [[0, Kc(0.42, 0.42, 25, [4, 2.0, 4.2])], [gukT - wchA, Kc(0.16, 0.2, 13.5, [4, 2.8, 7.4])], [len(sh), Kc(0.08, 0.13, 9.4, [4, 3.1, 8.6])]], { t, e: x => ease.inOut(x) });
      genSet(fg, t, { pieces: halo(P52, ['k1'], GOLD, t >= ruleT ? 1 : 0), ew: 'focus', eb: t >= brkT ? 'focus' : 'neutral' });
    });
    // the lower third on the wall: who plays whom
    g.fillStyle = '#FFFFFF'; g.fillRect(VW.x, VW.y + VW.h - 86, VW.w, 86); g.fillStyle = '#E23B3B'; g.fillRect(VW.x, VW.y + VW.h - 86, 16, 86);
    g.fillStyle = '#10203A'; g.font = sans(44, 900); g.letterSpacing = '2px'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('SINDAROV', VW.x + 44, VW.y + VW.h - 42); g.fillStyle = '#E23B3B'; g.fillText('vs', VW.x + 330, VW.y + VW.h - 42);
    g.fillStyle = '#10203A'; g.fillText('GUKESH', VW.x + 410, VW.y + VW.h - 42);
    qaRect(g, VW.x, VW.y + VW.h - 86, VW.w, 86, 'text', 'SINDAROV vs GUKESH');
    g.fillStyle = '#E23B3B'; g.beginPath(); g.roundRect(W / 2 - 170, 1590, 340, 92, 18); g.fill();
    g.fillStyle = '#FFFFFF'; g.font = sans(54, 900); g.letterSpacing = '6px'; g.textAlign = 'center'; g.fillText('64 NEWS', W / 2 + 3, 1638);
    g.restore();
  }, { trans: 'whip', kb: 0, ...LOOKB, hud: (g, lt, t) => {
    breaking(g, t, wchA + 0.06);
    ruleGfx(g, t, brkT - 0.05, ruleT, 1040);
    BR.ticker(g, t - wchA, 'WORLD CHAMPIONSHIP 2026  ·  GAME 1  ·  SINDAROV vs GUKESH  ·', 1790);
  } });
  cue(wchA - 0.04, 'whoosh_fast', 0.3); cue(wchA + 0.06, 'dun_dun', 0.35); cue(wchA + 0.3, 'murmur', 0.18); cue(brkT - 0.05, 'swipe_card', 0.3); cue(ruleT, 'slash', 0.5); cue(ruleT + 0.02, 'hit', 0.35);

  // ---- 10. "Sindarov set a trap.": the case pinned on a cork board: the diagram, his polaroid, red string; 27.Nxf5+; then
  //       the ghost of 27...Bxf5 28.Bg5+ on the diagram and the sticky notes, the double check ----
  const trapA = s('trap') - 0.05, nT = w('trap', 'set') + 0.06, gh0 = w('trap', 'trap') + 0.02, gh1 = gh0 + 0.3, gh2 = gh1 + 0.4, ghEnd = w('kf6', 'walked') - 0.06;
  const DG = { x: 220, y: 250, S: 640 }, dq = n => BR.sqC(DG.x, DG.y, DG.S, n);
  shot(trapA, (g, lt, t, sh) => {
    g.save(); BR.cam2(g, lt, [[0, [540, 900, 1.06]], [len(sh), [540, 960, 0.99]]], glide);
    BR.cork(g);
    BR.paperSheet(g, 170, 150, 740, 790, 0.01);
    BR.scrawl(g, 'GAME 1 · MOVE 27', 540, 203, { size: 38, color: '#1A1612', rot: -0.01, qa: false });
    const r = runTo(G1, 52, [nT], t), chk = t >= nT, ghost = t >= gh0, ga = 1 - clamp((t - ghEnd + 0.1) / 0.2);
    let pcs = halo(r.pieces, ['k1'], RED, chk ? 1 : 0);
    if (ghost) pcs = ghostLine(pcs, t, gh1, gh2, ga);
    BR.flatBoard(g, DG.x, DG.y, DG.S, pcs, { frame: '#5A3A1E', fw: 10, fr: 6, shadow: false,
      hl: chk ? { f5: 'rgba(214,32,42,0.3)', e7: 'rgba(214,32,42,0.45)' } : {},
      over: () => {
        if (t >= gh2) for (const from of ['e2', 'g5']) { const [x0, y0] = dq(from), [x1, y1] = dq('e7'); BR.arrow2(g, x0, y0, x1, y1 + 20, '#D6202A', { w: 12, u: clamp((t - gh2) / 0.15), a: ga }); }
        if (t >= gh1) { const [x, y] = dq('f5'); priceTag(g, x + 6, y - 40, 1.1, '-15%', { swing: Math.sin((t - gh1) * 7) * 0.25 * Math.exp(-(t - gh1) * 2), color: '#FFD9D2', a: ga }); }
      } });
    for (const [x, y] of [[190, 170], [890, 170]]) BR.pin(g, x, y, '#2F7BE0');
    // his polaroid at the bottom left, a red string from it to the knight's square
    BR.polaroid(g, 250, 1540, 300, -0.08, SINPHOTO, 'SINDAROV');
    const [fx5, fy5] = dq('f5');
    BR.string2(g, 262, 1378, fx5, fy5, { sag: 60, u: clamp((t - trapA - 0.1) / 0.35) });
    BR.pin(g, 262, 1378, '#E8322E'); BR.pin(g, fx5, fy5, '#E8322E', 0.7);
    if (t >= gh0) BR.sticky(g, 800, 1045, 400, 180, 0.05, '#FFE45C', ['IF 27...Bxf5?'], { size: 50, scale: lerp(1.4, 1, ease.back(clamp((t - gh0) / 0.2))), a: ga });
    if (t >= gh2) {
      BR.sticky(g, 760, 1560, 430, 230, -0.04, '#FF8FB8', ['28.Bg5+', 'DOUBLE CHECK'], { size: 56, inks: ['#1A1612', '#B0101E'], scale: lerp(1.4, 1, ease.back(clamp((t - gh2) / 0.2))), a: ga });
      const [ex, ey] = dq('e7'); BR.string2(g, 760, 1452, ex, ey, { sag: 40, u: clamp((t - gh2) / 0.25), a: ga }); BR.pin(g, 760, 1452, '#E8322E');
    }
    g.restore();
  }, { trans: 'whip', kb: 0, ...LOOKB, zoom: kicks([[nT, 0.05], [gh2, 0.05]]) });
  cue(trapA - 0.04, 'whoosh_fast', 0.3); cue(trapA + 0.05, 'pen', 0.25); landCue(nT, true, 0.6); boom(nT, 0.6);
  cue(gh0, 'stamp', 0.35); landCue(gh1, true, 0.3); cue(gh1 + 0.05, 'kaching', 0.25); landCue(gh2, false, 0.35); cue(gh2, 'stamp', 0.4); cue(gh2 + 0.03, 'sting', 0.35); cue(ghEnd - 0.05, 'revswell', 0.25);

  // ---- 11. "Gukesh walked his king into the open.": the same table out under a summer sky; 27...Kf6, the king walking
  //       towards the open air; then Sindarov's face against the sky ----
  const kGo = w('kf6', 'walked') + 0.02, kLand = w('kf6', 'king') + 0.3, tagT = kLand + 0.05, sinA = w('kf6', 'the') - 0.02;   // Sindarov's face gets a full second (rule 65)
  shot(ghEnd, (g, lt, t, sh) => {
    camG(lt, t, sh, Kc(0.55, 0.3, 8.2, [5.2, 1.4, 6.0]), Kc(0.42, 0.26, 7.2, [5.4, 1.5, 6.0]));   // low, from the h-file side: the sky behind Gukesh
    const r = runTo(G1, 53, [kLand], t, kLand - kGo), on = t >= kLand, fx = fxOn(GB, r, kLand - kGo, 0.4);
    skySet(g, t, { pieces: halo(r.pieces, ['k1'], GOLD, on ? 1 : 0.5), ew: 'focus', eb: 'focus',
      under: g2 => { fx.under(g2); if (on) ledGlow(g2, GB, 'f6', GOLD, t, kLand, { reach: 1 }); },
      over: g2 => { fx.over(g2); if (t >= tagT) G.tag3(g2, atG('f6')[0], 2.3, atG('f6')[2], '27...Kf6!', GOLD, clamp((t - tagT) / 0.2)); } });
  }, { trans: 'whip', kb: 0, ...LOOKB, zoom: kicks([[kLand, 0.04]]) });
  cue(ghEnd, 'whoosh_soft', 0.3); cue(ghEnd + 0.05, 'farm_birds', 0.15); landCue(kLand, false, 0.6); boom(kLand, 0.5); cue(tagT, 'reveal_bell', 0.35);
  shot(sinA, (g, lt, t, sh) => {
    camG(lt, t, sh, Kc(PI + 0.24, 0.08, 5.6, [4, 3.25, -1.4]), Kc(PI + 0.2, 0.07, 4.9, [4, 3.25, -1.4]), lin);
    skySet(g, t, { pieces: piecesAt(G1, 54), ew: 'worried', eb: 'focus' });
  }, { trans: 'whip', kb: 0, ...LOOKB, hud: (g, lt, t) => badge(g, 'SINDAROV', W / 2, 230, { color: G.SIN_C, size: 52, ...popW(t, sinA + 0.05) }) });
  cue(sinA - 0.03, 'whoosh_fast', 0.25); cue(sinA + 0.08, 'gasp', 0.2);

  // ---- 12. "The best move on the board. Price: zero.": a game show; on the bulb-framed display Kf6 lights up green, BEST
  //       MOVE; Gukesh at his podium says his own words. Then the display flips to the price, the digits roll to 0% ----
  const zeroA = s('zero') - 0.08, bestT = w('zero', 'best'), prT = w('zero', 'Price'), zT = w('zero', 'zero');
  const P54 = piecesAt(G1, 54), GS = { x: 190, y: 220, S: 700 }, gq = n => BR.sqC(GS.x, GS.y, GS.S, n);
  const display = (g, t, inner, fl = 1) => {
    g.fillStyle = '#120A2A'; g.beginPath(); g.roundRect(150, 180, 780, 780, 30); g.fill();
    g.save(); g.beginPath(); g.roundRect(150, 180, 780, 780, 30); g.clip(); g.translate(540, 570); g.scale(1, fl); g.translate(-540, -570); inner(g); g.restore();
    BR.bulbFrame(g, 150, 180, 780, 780, t, { frame: '#E0218A', col: '#FFE8A0', speed: t >= zT ? 18 : 8 });
  };
  const boardOn = (g, t) => BR.flatBoard(g, GS.x, GS.y, GS.S, halo(P54, ['k1'], GREEN, t >= bestT ? 1 : 0), { light: '#EEEED2', dark: '#769656', shadow: false,
    hl: t >= bestT ? { f6: 'rgba(61,220,132,0.65)' } : {}, over: () => {
      if (t < bestT) return;
      const [x, y] = gq('f6'), u = ease.back(clamp((t - bestT) / 0.25));
      g.save(); g.translate(x, y - 120); g.scale(u, u); g.fillStyle = GREEN; g.beginPath(); g.roundRect(-150, -40, 300, 80, 40); g.fill();
      g.fillStyle = '#FFFFFF'; g.font = sans(40, 900); g.letterSpacing = '2px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BEST MOVE', 0, 3); g.restore();
      qaRect(g, x - 150, y - 160, 300, 80, 'text', 'BEST MOVE');
    } });
  shot(zeroA, (g, lt, t, sh) => {
    g.save(); BR.cam2(g, lt, [[0, [540, 990, 0.98]], [len(sh), [540, 975, 1.01]]], glide);
    BR.gameShow(g, t);
    display(g, t, g2 => boardOn(g2, t));
    drawChar(g, 'guk', { x: 280, y: 1560, s: 1.0, e: EXPR.smug, t }); BR.podium(g, 280, 1730, 'GUKESH');
    g.restore();
  }, { trans: 'whip', kb: 0, ...LOOKB, hud: (g, lt, t) => {
    const u = clamp((t - zeroA - 0.25) / 0.25);
    if (u > 0) BR.bubble(g, 480, 1400, 570, 250, [410, 1610], ['“I thought I’m more', 'than safe, even!”'], { size: 46, sub: 'GUKESH · AFTER GAME 1', subColor: '#7B2FF7', scale: lerp(0.7, 1, ease.back(u)), a: clamp(u * 3) });
  } });
  cue(zeroA - 0.03, 'whoosh_fast', 0.3); cue(zeroA + 0.05, 'applause', 0.2); cue(bestT, 'success', 0.4); cue(bestT + 0.02, 'sparkle_pop', 0.3);
  const z2A = prT - 0.1, ROLL = ['37%', '81%', '12%', '64%', '5%', '99%', '23%', '48%'];
  shot(z2A, (g, lt, t, sh) => {
    g.save(); BR.cam2(g, lt, [[0, [540, 560, 1.2]], [len(sh), [540, 560, 1.28]]], glide);
    BR.gameShow(g, t);
    const f = clamp((t - z2A) / 0.24), fl = f < 0.5 ? 1 - f * 2 : (f - 0.5) * 2;
    display(g, t, g2 => {
      if (f < 0.5) { boardOn(g2, t); return; }
      const zero = t >= zT, v = zero ? '0%' : ROLL[Math.floor(t * 22) % ROLL.length];
      BR.ledText(g2, 'PRICE', 540, 330, 8, '#FFD23F');
      BR.ledText(g2, v, 540, 640, 15, zero ? GREEN : '#FFFFFF');
    }, Math.max(0.02, fl));
    if (t >= zT) confetti(g, t, zT, { n: 120, seed: 4 });
    g.restore();
  }, { trans: 'cut', kb: 0, ...LOOKB, zoom: kicks([[zT, 0.05]]) });
  cue(z2A, 'whoosh_soft', 0.2); cue(z2A + 0.12, 'swipe_card', 0.25); cue(prT + 0.05, 'clock_tick', 0.25); cue(zT - 0.02, 'kaching', 0.5); cue(zT, 'reveal_bell', 0.35); cue(zT + 0.05, 'applause', 0.3);

  // ---- 13. "So you try it. f3, like Magnus. Then g4...": you in your lilac room on a sunny afternoon under NEVER PLAY f3;
  //       then your phone in your hand: f3, the MAGNUS DID THIS sticker on it, e5, g4; the queen on d8 starts to glow ----
  const youA = s('you') - 0.05, tryT = w('you', 'try'), f3A = w('you', 'f3') - 0.22, f3T = w('you', 'f3') + 0.06, likeT = w('you', 'like'),
    e5T = w('you', 'Then'), g4T = w('you', 'g4') + 0.05;   // e5 on "Then": the sticker gets its time on "like Magnus"
  shot(youA, (g, lt, t, sh) => {
    g.save(); BR.cam2(g, lt, [[0, [600, 960, 1.06]], [len(sh), [520, 940, 1.02]]], glide);
    BR.sunnyRoom(g, t, { ...lilacWall, who: 'you', x: 540, y: 800, s: 1.3, e: t >= tryT ? 'smug' : 'focus', onWall: yourWall, onDesk: yourDesk });
    g.restore();
  }, { trans: 'whip', kb: 0, ...LOOKB, hud: (g, lt, t) => { if (t >= youA + 0.1) plate(g, 'YOU', W / 2, 1440, { color: YOU_C, size: 64, ...popW(t, youA + 0.1) }); } });
  cue(youA - 0.04, 'whoosh_fast', 0.3); cue(youA + 0.1, 'farm_birds', 0.12); cue(tryT, 'clack', 0.25);
  const phoneScene = (g, lt, t, sh, pieces, o = {}) => {
    g.save(); BR.cam2(g, lt, [[0, [540, 960, 1.0, -0.025]], [len(sh), [540, 930, 1.05, 0.01]]], glide);
    lilacBlur(g, t);
    const scr = BR.phoneBody(g), bd = BR.appBoard(scr);
    BR.appScreen(g, scr, t, pieces, { hl: o.hl || {}, over: o.over ? () => o.over(g, bd) : null });
    BR.phoneHand(g, youSk, '#3F6FE0');
    if (o.after) o.after(g, scr, bd);
    g.restore();
  };
  const lastHl = r => r.m && r.lt > 0 ? { [r.m.from]: 'rgba(255,214,74,0.5)', [r.m.to]: 'rgba(255,214,74,0.7)' } : {};
  shot(f3A, (g, lt, t, sh) => {
    const r = runTo(FM, 0, [f3T, e5T, g4T], t), qa = t >= g4T + 0.25 ? 0.55 + 0.45 * Math.sin((t - g4T) * 9) : 0;
    phoneScene(g, lt, t, sh, halo(r.pieces, ['q1'], RED, qa), { hl: lastHl(r), after: (g2, scr, bd) => {
      // the sticker comes off as Black answers
      if (t >= likeT && t < e5T) { const [x, y] = BR.sqC(bd.x, bd.y, bd.S, 'f3'); g2.save(); g2.globalAlpha *= 1 - clamp((t - e5T + 0.15) / 0.15); sticker(g2, x + 40, y - 120, 0.85, t - likeT); g2.restore(); }
    } });
  }, { trans: 'cut', kb: 0, ...LOOKB, zoom: kicks([[likeT, 0.04]]) });
  landCue(f3T, false, 0.55); boom(f3T, 0.4); cue(likeT - 0.02, 'stamp', 0.45); cue(likeT, 'sparkle_pop', 0.3); landCue(e5T, false, 0.35); landCue(g4T, false, 0.5);

  // ---- 14. "And...": your face lit by the phone, nothing else (silence); then 2...Qh4# on the phone: CHECKMATE ----
  const andA = T.e('you') + 0.04, andT = w('and', 'And'), mateT = T.e('and') + 0.12, broT = mateT + 0.35;
  shot(andA, (g, lt, t, sh) => {
    g.save(); BR.cam2(g, lt, [[0, [540, 900, 1.0]], [len(sh), [540, 880, 1.06]]], lin);
    lilacBlur(g, t);
    drawChar(g, 'you', { x: 540, y: 720, s: 2.3, e: EXPR[t >= andT + 0.35 ? 'worried' : 'smug'], t });
    const gl = g.createRadialGradient(540, 1700, 60, 540, 1400, 1000); gl.addColorStop(0, 'rgba(210,235,255,0.5)'); gl.addColorStop(1, 'rgba(210,235,255,0)'); g.fillStyle = gl; g.fillRect(-200, -200, W + 400, H + 400);
    g.restore();
  }, { trans: 'cut', kb: 0, ...LOOKB });
  shot(mateT - 0.04, (g, lt, t, sh) => {
    const r = runTo(FM, 3, [mateT], t, 0.14), mate = t >= mateT;
    phoneScene(g, lt, t, sh, halo(r.pieces, ['K1'], RED, mate ? 1 : 0), { hl: mate ? { h4: 'rgba(255,214,74,0.7)', e1: 'rgba(232,50,46,0.7)' } : lastHl(r),
      over: (g2, bd) => { if (mate) { const [x0, y0] = BR.sqC(bd.x, bd.y, bd.S, 'h4'), [x1, y1] = BR.sqC(bd.x, bd.y, bd.S, 'e1'); BR.arrow2(g2, x0, y0, x1, y1, '#E8322E', { w: 16, u: clamp((t - mateT) / 0.12), a: 0.85 }); } },
      after: (g2, scr) => { if (mate) mateModal(g2, scr, t - mateT - 0.12); } });
    if (mate) { const k = Math.exp(-(t - mateT) * 6); g.fillStyle = `rgba(232,50,46,${0.35 * k})`; g.fillRect(0, 0, W, H); }
  }, { trans: 'cut', kb: 0, ...LOOKB, zoom: kicks([[mateT, 0.05]]), hud: (g, lt, t) => {
    if (t >= broT) plate(g, 'Bro thinks he’s Magnus.', W / 2, 1640, { color: CREAM, size: 56, rot: -0.02, ...popW(t, broT) });
  } });
  cue(mateT - 0.02, 'boom_cine', 0.8); landCue(mateT, false, 0.6); boom(mateT, 1.0); cue(mateT + 0.12, 'error', 0.45); cue(broT, 'laugh', 0.22);

  // ---- 15. "Magnus knows the price of every rule. Do you?": your bill, your card: DECLINED. Then your phone comes up
  //      in front of the terminal, Chessigma wakes on it and the camera goes in until its screen is the frame ----
  const priceA = s('price') - 0.05, cardT = priceA + 0.05, noT = cardT + 0.42, doA = w('price', 'Do') - 0.12;
  const ROWS = [['1. f3', '-9%', INK_RED], ['2. g4', '-44%', INK_RED], ['WIN CHANCE', ''], ['52% -> 0%', '', INK_RED]];
  const MINE = receiptTex(ROWS, { head: 'YOU', foot: 'RULES BROKEN: 2' }), MINEX = receiptTex(ROWS, { head: 'YOU', foot: 'RULES BROKEN: 2', paid: 'DECLINED' });
  shot(priceA, (g, lt, t, sh) => {
    camK(lt, t, sh, Kc(0.22, 0.12, 8.0, [0.2, 2.2, -0.4]), Kc(0.06, 0.06, 7.6, [0.2, 4.2, 0.2]), glide, { bump: t > noT && t < noT + 0.4 ? 2 : 0 });
    const no = t >= noT;
    terminalSet(g, t, { state: no ? 'no' : 'idle', receipt: t >= noT + 0.25 ? MINEX : MINE, printU: ease.out(clamp((t - priceA - 0.1) / 0.9)),
      card: g2 => cardIn(g2, t, cardT, 'you', youSk, '#2A2D36'), flash: no ? Math.exp(-(t - noT) * 4) : 0, flashCol: RED });
  }, { trans: 'whip', kb: 0, ...LOOKB, zoom: kicks([[noT, 0.06]]) });
  cue(priceA - 0.03, 'whoosh_fast', 0.3); cue(priceA + 0.1, 'typewriter', 0.3); cue(noT - 0.02, 'error', 0.55); cue(noT, 'buzz', 0.4); cue(noT + 0.27, 'stamp', 0.35);

  const youT = w('price', 'you'), WAKE = youT + 0.05, FILL = s('ad1') - 0.05, PUSH0 = FILL - 0.7;
  const PHN = { hw: 0.54, hh: 0.96 }, C1 = [0.2, 3.2, -2.8], PHD = 1500 * PHN.hh / 960;
  const A2 = s('ad2') - 0.05, A3 = s('ad3') - 0.07, A4 = s('ad4') - 0.1, A5 = s('ad5') - 0.11, A6 = s('ad6') - 0.1, qA = s('q') - 0.05;
  // the B-roll in its own time b against the film's time t: [t, b] or [t, b before the cut, b from the cut on]
  const BMAP = [[WAKE, 0], [A2, 3.44, 3.48], [A2 + 1.46, 4.94, 5.12], [A2 + 2.36, 6.45], [A3, 6.75, 9.0], [A3 + 0.7, 10.0], [A3 + 1.2, 10.5],
    [A4, 11.4, 12.26], [A5, 14.35, 16.04], [A6, 18.25, 19.08], [A6 + 3.2, 22.05]];
  // (their DEVELOP PIECES tag goes at 14.6 and CASTLE EARLY at 18.45: each shot cuts before its tag goes, so our frame round it is never empty)
  const bAt = t => {
    let p = [BMAP[0][0], BMAP[0][1]];
    if (t < p[0]) return p[1];
    for (const k of BMAP) {
      if (t < k[0]) return p[1] + (k[1] - p[1]) * (t - p[0]) / (k[0] - p[0]);
      p = [k[0], k[2] ?? k[1]];
    }
    return p[1] + (t - p[0]);
  };
  const BROLL = t => recFrame(bAt(t) + 0.002);
  const G0 = BR.BRIGHT, gradeAt = u => ({ con: lerp(G0.con, 1, u), sat: lerp(G0.sat, 1, u), bri: lerp(G0.bri, 1, u),
    tone: [G0.tone[0], G0.tone[1] * (1 - u)], lift: G0.lift ? [G0.lift[0], G0.lift[1] * (1 - u)] : null, bloom: (G0.bloom || 0) * (1 - u) });
  const CAP_R = 1590, CAP_A = 668, CAP_E = 1478;
  const pushU = t => ease.inOut(clamp((t - PUSH0) / (FILL - PUSH0)));
  shot(doA, (g, lt, t) => {
    rig(K.B, lt, [[0, Kc(0.06, 0.06, 7.6, [0.2, 4.0, 0.2])], [PUSH0 - doA, Kc(0.03, 0.04, 6.6, [0.2, 3.5, -0.6])], [FILL - doA, Kc(0, 0, PHD, C1), ease.inOut]], { t, e: lin });
    terminalSet(g, t, { state: 'no', receipt: MINEX, printU: 1 });
    const k = ease.out(clamp((t - doA) / 0.4));
    const C = [lerp(2.6, C1[0], k), lerp(-1.4, C1[1], k), lerp(-2.6, C1[2], k)], R = { rx: lerp(-0.7, 0, k), ry: lerp(0.6, 0, k), rz: lerp(-0.5, 0, k) };
    const F = (x, y, z) => { const p = K.rot3([x, y, z], R); return [C[0] + p[0], C[1] + p[1], C[2] + p[2]]; };
    K.obox(g, F(0, 0, 0.03), [PHN.hw + 0.05, PHN.hh + 0.07, 0.03], '#15171C', R, { spec: 0.5 });
    K.quad(g, [F(-PHN.hw, PHN.hh, -0.002), F(PHN.hw, PHN.hh, -0.002), F(PHN.hw, -PHN.hh, -0.002), F(-PHN.hw, -PHN.hh, -0.002)], '#06070A');
    if (t >= WAKE) K.texQuad(g, BROLL(t), F(-PHN.hw, PHN.hh, -0.003), F(PHN.hw, PHN.hh, -0.003), F(-PHN.hw, -PHN.hh, -0.003), { under: false, a: clamp((t - WAKE) / 0.12) });
  }, { trans: 'cut', kb: 0, noGuard: true, capY: CAP_R, hud: (g, lt, t, sh) => {
    const u = pushU(t);
    sh.grade = gradeAt(u); sh.vig = 0.2 * (1 - u); sh.grain = 0.03 * (1 - u);
    capScrim(g, CAP_R, 0.55 * clamp((u - 0.6) / 0.4));
    if (t >= WAKE) adTag(g);
  } });
  cue(doA, 'whoosh_soft', 0.3); cue(WAKE, 'notify', 0.4); cue(PUSH0 + 0.1, 'whoosh_soft', 0.3);

  // ---- the ad: their B-roll from here, flat, no watermark; our callouts and price tags on it; the AD tag stays ----
  const flatShot = (a, views, over, { scrim = 0.55, up = 175, down = 125, ...o } = {}) => shot(a, (g, lt, t) => brollDraw(g, BROLL(t), vtrack(t, views)),
    { flat: true, noGuard: true, kb: 0, capY: CAP_R, ...o, hud: (g, lt, t, sh) => {
      capScrim(g, o.capY ?? CAP_R, scrim, up, down);
      if (over) over(g, t, vtrack(t, views), sh);
      adTag(g);
    } });
  const narrow = { up: 70, down: 45, scrim: 0.7 };
  // ad1 "Chessigma does know the price of every rule you break.": signing in, the games imported, the report: "2 broken principles"
  const brkT1 = w('ad1', 'break'), RPT = WAKE + 2.27 * (A2 - WAKE) / 3.44;   // the film's time of the B-roll's cut to the report
  flatShot(FILL, [[FILL, bview(1)], [RPT + 0.03, bview(1)], [brkT1 + 0.05, bview(1.3, 540, 1220)], [A2, bview(1.34, 540, 1225), lin]],
    (g, t, V) => callout(g, V, [335, 1302, 410, 76], t, brkT1 + 0.02));
  cue(RPT, 'whoosh_soft', 0.2); cue(brkT1 + 0.02, 'reveal_bell', 0.4);
  // ad2 "Its free game review grades every move you play.": the analysis board, move by move, each graded
  const grT = w('ad2', 'grades'), playT = w('ad2', 'play');
  flatShot(A2, [[A2, bview(1)], [A3, bview(1.06, 540, 900), lin]],
    (g, t, V) => { callout(g, V, [262, 296, 676, 62], t, grT - 0.02, { out: A2 + 1.4 }); callout(g, V, [262, 296, 676, 62], t, playT - 0.05); },
    { capY: CAP_A, trans: 'whip', ...narrow });
  cue(A2 - 0.03, 'whoosh_fast', 0.3); cue(grT, 'sparkle_pop', 0.3); cue(A2 + 1.46, 'clack', 0.3); cue(playT, 'success', 0.35);
  // ad3 "Now it checks your principles too.": the report's principles, the app zooms in; −3 and −10 circled
  const tooT = w('ad3', 'too');
  flatShot(A3, [[A3, bview(1)]],
    (g, t, V) => { underline(g, V, 58, 360, 252, t, tooT - 0.25); callout(g, V, [745, 640, 160, 96], t, tooT + 0.1, { col: '#FF6B5A' }); callout(g, V, [728, 1092, 180, 96], t, tooT + 0.25, { col: '#FF6B5A' }); },
    { trans: 'whip' });
  cue(A3 - 0.03, 'whoosh_fast', 0.3); cue(tooT - 0.25, 'sparkle_pop', 0.3); cue(tooT + 0.1, 'ting', 0.3); cue(tooT + 0.25, 'ting', 0.3);
  // ad4 "Queen out too early. Minus 3% winning chance.": Qa5, DEVELOP PIECES on the board; −3% hangs on it
  const qT = w('ad4', 'Queen'), earlyT = w('ad4', 'early'), m3T = w('ad4', 'Minus');
  flatShot(A4, [[A4, bview(1)], [m3T - 0.3, bview(1)], [m3T, bview(1.3, 760, 1080), ease.out], [A5, bview(1.36, 770, 1090), lin]],
    (g, t, V) => {
      callout(g, V, [262, 352, 676, 88], t, qT, { out: m3T - 0.3 });
      callout(g, V, [650, 1092, 312, 56], t, earlyT - 0.02);
      tagAt(g, V, 930, 1150, t, m3T + 0.05, '-3%');
    }, { capY: CAP_A, trans: 'whip', ...narrow });
  cue(A4 - 0.03, 'whoosh_fast', 0.3); cue(qT, 'sparkle_pop', 0.25); cue(earlyT, 'error', 0.3); cue(m3T, 'whoosh_soft', 0.25); cue(m3T + 0.05, 'kaching', 0.4);
  // ad5 "King left in the center. Minus 10%.": f6, CASTLE EARLY on the board; −10% hangs on it
  const kT = w('ad5', 'King'), m10T = w('ad5', 'Minus');
  flatShot(A5, [[A5, bview(1)], [m10T - 0.3, bview(1)], [m10T, bview(1.3, 560, 1180), ease.out], [A6, bview(1.36, 560, 1185), lin]],
    (g, t, V) => { callout(g, V, [398, 1196, 284, 56], t, kT - 0.02); tagAt(g, V, 670, 1250, t, m10T + 0.05, '-10%'); },
    { capY: CAP_A, trans: 'whip', ...narrow });
  cue(A5 - 0.03, 'whoosh_fast', 0.3); cue(kT, 'error', 0.3); cue(m10T, 'whoosh_soft', 0.25); cue(m10T + 0.05, 'kaching', 0.45);
  // ad6 "Find yours free on chessigma.com. Link in bio.": their end card as delivered; FREE, LINK IN BIO
  const freeT = w('ad6', 'free'), linkT = w('ad6', 'Link');
  flatShot(A6, [[A6, bview(1)]], (g, t) => {
    if (t >= freeT - 0.05) plate(g, 'FREE', W / 2, 218, { color: LIME, size: 84, rot: -0.03, ...popW(t, freeT - 0.05) });
    if (t >= linkT - 0.05) badge(g, 'LINK IN BIO', W / 2, 1585, { color: GOLD, size: 46, ...popW(t, linkT - 0.05) });
  }, { capY: CAP_E, scrim: 0 });
  cue(A6, 'swipe_card', 0.3); cue(freeT - 0.05, 'success', 0.35); cue(linkT - 0.05, 'sparkle_pop', 0.3);

  // ======================= THE LOOP (rules 10, 26, 39): the hook played backwards, to its first frame =======================
  const E1 = T.duration - 1 / 30, hookLt = t => DUR * clamp((E1 - t) / (E1 - qA)), comT = w('q', 'Comment');
  shot(qA, (g, lt, t) => hook(g, hookLt(t)), { trans: 'whip', kb: 0, grade: hookGrade, vig: 0.3, grain: 0.05, hud: (g, lt, t) => {
    hookHud(g, hookLt(t));
    const out = 1 - clamp((t - (E1 - 0.5)) / 0.3);
    if (out <= 0) return;
    plate(g, 'RULES YOU BROKE: ?', W / 2, 262, { color: RED, size: 66, rot: 0, a: out * seg(t, qA + 0.15, qA + 0.35) });
    if (t >= comT) badge(g, 'COMMENT YOUR NUMBER', W / 2, 1560, { color: GOLD, size: 52, a: out, ...popW(t, comT) });
    badge(g, 'FOLLOW ' + K.CHANNEL, W / 2, 1680, { color: CREAM, size: 38, a: out * seg(t, comT + 0.6, comT + 0.75) });
  } });
  const back = lt => E1 - (E1 - qA) * lt / DUR;   // the film's time at which the reversed hook shows its time lt
  cue(qA - 0.03, 'revswell', 0.4); cue(back(WHIP[1]) - 0.05, 'whoosh_fast', 0.45); cue(back(WHIP[0]) - 0.1, 'whoosh_deep', 0.3);
  cue(comT, 'sparkle_pop', 0.3);
  cue(T.duration - 0.5, 'tvoff', 0.5);
}
