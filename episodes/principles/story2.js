// Beats 9–15 of SCRIPT.md and the end. The World Championship, game 1: Sindarov's trap 27.Nxf5+, the double check that
// 27...Bxf5 would walk into (a ghost), Gukesh's calm 27...Kf6, the best move, price 0%. Then you, at night: 1.f3 "like
// Magnus", 2.g4, the silence, 2...Qh4#; your bill, declined; your phone with Chessigma on it, the camera goes into it;
// their B-roll under Eliot's six lines (flat, no watermark, the AD tag on); the question and the loop back to the hook's
// first frame. Facts and numbers: SOURCES.md. Sets: geneva.js (the title match hall, gen.B) and bong.js (K.B).
import { W, H, clamp, lerp, ease, seg, rgba, qaRect } from '../../engine/js/core.js';
import { sqXZ, piecesAt } from '../../engine/js/board.js';
import { CAST } from '../../engine/js/characters.js';
import { badge, placeStamp, stamp, plate, sans, serif } from '../../engine/js/hud.js';
import { rig, seated } from '../../engine/js/stage.js';
import { FLOOR_Y, pool, chair } from '../../engine/js/env.js';
import { lowKey } from '../../engine/js/light.js';
import { SLIDE, moveUnder, moveOver } from '../../engine/js/movefx.js';
import { ledGlow, neon } from '../../engine/js/hifx.js';
import { ledStrip } from '../../engine/js/witty.js';
import { priceTag } from '../../engine/js/lewis.js';
import { shockwave } from '../../engine/js/fx.js';
import { loadImage } from '../../engine/js/photo.js';
import { GRADES } from '../../engine/js/post.js';
import * as K from './bong.js';
import * as G from './geneva.js';
import { GOLD, RED, CREAM, LIME, CYAN, GREEN, FM, runTo, receiptTex, terminalSet, cardIn, halo, SIGN } from './story.js';

const G1 = await fetch('../engine/data/sindarov_gukesh_wch2026_g1.json').then(r => r.json());   // ply 53 = 27.Nxf5+, 54 = 27...Kf6
const GB = G.B, YOU_C = '#FFD27A', INK_RED = '#C0281E';

// Javokhir Sindarov (2026): young, a slim face, short dark hair parted to the side, a dark suit, an open collar
CAST.sin = { face: [0.9, 1.07, 0.84], hair: 'parted', hairC: '#17110D', brow: '#130E0B', suit: '#262A33', suitD: '#191C22', shirt: 'open', ears: 1.03,
  skin: { base: '#D9AA84', shade: '#C2916B', deep: '#9E6E4E', blush: '#CC8672', hi: '#E9C19E' } };
// you: the hoodie of the channel's earlier videos (fairplay, fivepoints)
CAST.you = { face: [0.95, 1.05, 0.88], hair: 'messy', hairC: '#2C2219', brow: '#221A15', suit: '#2A2D36', suitD: '#1C1E25', shirt: 'hoodie', ears: 1.02 };

const atG = (sq, y = 0) => { const [x, z] = sqXZ(sq); return [x, y, z]; };
const fxOn = (Bd, r, d = SLIDE, hold = 0.5) => ({
  under: g => { if (r.m) moveUnder(g, Bd, r.m, r.lt, { dur: d, hold }); },
  over: g => { if (r.m) moveOver(g, Bd, r.m, r.lt, { dur: d, hold }); },
});
// the title match: the hall in its Geneva colours (LED walls GUKESH | SINDAROV), Sindarov White, Gukesh Black
const genSet = (g, t, o = {}) => G.hall(g, t, { led: 'gen', carpet: G.TEAL, mid: g2 => G.tableSet(g2, t, { white: 'sin', black: 'guk', ...o }) });
// the line Sindarov hoped for, as ghosts over the real position: 27...Bxf5 (the bishop e6 takes the knight), then 28.Bg5+
// (the bishop e3 to g5, and the rook e2 gives check with it)
function ghostLine(pcs, t, t1, t2, a, d = 0.3) {
  const u1 = clamp((t - t1 + d) / d), u2 = clamp((t - t2 + d) / d);
  const fly = (p, from, to, u) => { const [x0, z0] = sqXZ(from), [x1, z1] = sqXZ(to), e = ease.inOut(u);
    return { ...p, x: lerp(x0, x1, e), z: lerp(z0, z1, e), y: Math.sin(Math.PI * e) * 0.6, glow: CYAN, alpha: 0.8 * a + 0.2, halo: CYAN, haloA: 0.9 * a }; };
  return pcs.flatMap(p => {
    if (p.id === 'N2' && u1 >= 1) return [];
    if (p.id === 'b2' && u1 > 0) return [fly(p, 'e6', 'f5', u1)];
    if (p.id === 'B2' && u2 > 0) return [fly(p, 'e3', 'g5', u2)];
    return [p];
  });
}
// a rule on a card; on tBreak a red slash goes through it (Magnus's RULES sign cracked the same way)
function ruleCard(g, t, t0, tBreak, y) {
  plate(g, 'GUARD YOUR KING', W / 2, y, { color: CREAM, size: 64, rot: -0.02, scale: lerp(1.25, 1, ease.back(clamp((t - t0) / 0.25))) });
  if (t < tBreak) return;
  const k = ease.out(clamp((t - tBreak) / 0.12)), x0 = W / 2 - 380, x1 = W / 2 + 380;
  g.save(); g.strokeStyle = RED; g.lineWidth = 20; g.lineCap = 'round'; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 16;
  g.beginPath(); g.moveTo(x0, y + 40); g.lineTo(lerp(x0, x1, k), lerp(y + 40, y - 70, k)); g.stroke(); g.restore();
}

// ---------- your room at night: the room of bong.js made yours (dark blue walls, a violet LED strip, cans on the desk),
// the NEVER PLAY f3 sign where Magnus had RULES (Ben Finegold's line, an Easter egg); the monitor lights your face ----------
function f3SignTex() {
  return K.once('neverf3', 720, 300, (x, w, h) => {
    x.fillStyle = '#EDE6D6'; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < h; i += 9) x.fillRect(0, i, w, 2);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#C4261C';
    x.save(); x.translate(w / 2, h / 2); x.rotate(-0.03);
    x.font = sans(92, 900); x.fillText('NEVER PLAY', 0, -58); x.font = sans(136, 900); x.fillText('f3', 0, 62);
    x.restore();
    x.fillStyle = 'rgba(240,232,205,0.8)'; x.fillRect(40, 0, 90, 34); x.fillRect(w - 130, 0, 90, 34);   // the tape
  });
}
function yourRoom(g, t, { e = 'smug' } = {}) {
  const B = K.B, E = B.E, MON = K.MON, wallC = '#1A1F2E';
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#07080D'); gr.addColorStop(1, '#020204'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (E[1] > FLOOR_Y) K.tiled(g, [-8, FLOOR_Y, -9], [24, 0, 0], [0, 0, 19], { color: '#1C1820', grout: 'rgba(0,0,0,0.3)', tu: 0.9, tv: 19 });
  const wall = { color: wallC, grout: 'rgba(0,0,0,0.15)', tu: 24, tv: 20 };
  if (E[2] < 10) K.tiled(g, [-8, FLOOR_Y, 10], [24, 0, 0], [0, 16, 0], wall);
  if (E[2] > -9) {
    K.tiled(g, [16, FLOOR_Y, -9], [-24, 0, 0], [0, 16, 0], wall);
    K.texQuad(g, K.CITY, [3, 9.5, -8.95], [-5, 9.5, -8.95], [3, 2.5, -8.95]);
    K.texQuad(g, f3SignTex(), [SIGN.x1, SIGN.y1, SIGN.z], [SIGN.x0, SIGN.y1, SIGN.z], [SIGN.x1, SIGN.y0, SIGN.z]);
    ledStrip(g, B, [16, 11.5, -8.9], [-8, 11.5, -8.9], '#8A5CFF', t);
    pool(g, B, 4, 9, -8.9, 12, '#8A5CFF', 0.16, true);
  }
  if (E[0] > -8) K.tiled(g, [-8, FLOOR_Y, -9], [0, 0, 19], [0, 16, 0], wall);
  if (E[0] < 16) K.tiled(g, [16, FLOOR_Y, 10], [0, 0, -19], [0, 16, 0], wall);
  const front = E[2] > -1.4;
  chair(g, B, 4, -1.9, { face: 1, color: '#1E2028' });
  const monitor = () => {
    K.cylinder(g, [4, -0.35, 3.9], [4, 1.7, 3.9], 0.14, '#1A1C20', { n: 12 }); K.ab(g, [3.1, -0.35, 3.5], [4.9, -0.28, 4.3], '#1A1C20');
    K.ab(g, [MON.x - MON.hw - 0.12, MON.y - MON.hh - 0.12, MON.z], [MON.x + MON.hw + 0.12, MON.y + MON.hh + 0.12, MON.z + 0.22], '#0B0C0F', { spec: 0.3 });
    pool(g, B, MON.x, MON.y, MON.z - 0.3, 4, K.PHONE, 0.14, true);
  };
  const desk = () => {
    for (const [x, z] of [[-1.8, -0.4], [9.8, -0.4], [-1.8, 4.4], [9.8, 4.4]]) K.ab(g, [x - 0.12, FLOOR_Y, z - 0.12], [x + 0.12, -0.75, z + 0.12], '#15171B');
    K.ab(g, [-2, -0.75, -0.6], [10, -0.35, 4.6], '#17161A', { spec: 0.2 });
    K.ab(g, [2.6, -0.35, 0.2], [5.4, -0.28, 1.0], '#16181C', { spec: 0.3 }); K.ab(g, [6.2, -0.35, 0.4], [6.6, -0.25, 0.9], '#16181C', { spec: 0.4 });
    for (const [x, z, c] of [[7.9, 1.3, '#2A9D4A'], [8.6, 2.2, '#2A9D4A'], [0.4, 1.8, '#C23A3A']]) K.cylinder(g, [x, -0.35, z], [x, 0.5, z], 0.17, c, { n: 14, spec: 0.6 });
  };
  if (!front) monitor();
  const hb = seated(g, B, 'you', e, t, { x: 4, z: -1.4, face: 1, side: 1 });
  if (front) { const p = B.project(4, 3.1, -1.4); if (K.depth(4, 3.1, -1.4) > 0.8) K.rim(g, p.x, p.y, p.s * 1.8, K.PHONE, 0.26); }
  desk();
  K.useSkin(g, 'you'); hb();
  if (front) monitor();
  lowKey(g, { cy: H * 0.45, a: 0.24 });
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

// someone's own words on a dark card: serif lines, a gold bar, the source in gold
function quoteCard(g, lt, lines, src, y) {
  const a = seg(lt, 0.05, 0.25);
  if (a <= 0) return;
  g.save(); g.font = serif(58, 700);
  const w = Math.max(...lines.map(s => g.measureText(s).width)) + 130, h = 74 * lines.length + 96, x = W / 2 - w / 2, k = lerp(0.9, 1, ease.back(clamp(lt / 0.3)));
  g.globalAlpha *= a; g.translate(W / 2, y + h / 2); g.scale(k, k); g.translate(-W / 2, -y - h / 2);
  g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 30; g.shadowOffsetY = 10;
  g.fillStyle = 'rgba(11,13,18,0.93)'; g.beginPath(); g.roundRect(x, y, w, h, 26); g.fill(); g.shadowColor = 'transparent';
  g.fillStyle = GOLD; g.beginPath(); g.roundRect(x + 18, y + 24, 8, h - 48, 4); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = CREAM;
  lines.forEach((s, i) => g.fillText(s, W / 2 + 6, y + 78 + i * 74));
  g.font = sans(24, 800); g.letterSpacing = '5px'; g.fillStyle = GOLD; g.fillText(src, W / 2 + 6, y + h - 28);
  g.restore();
  qaRect(g, x, y, w, h, 'text', 'quote');
}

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

  // ---- 9. "Now, at the World Championship, Gukesh broke the same rule.": the title match hall, game 1; down to
  //      Gukesh; the rule on a card, slashed on "rule" ----
  const wchA = s('wch') - 0.05, gukT = w('wch', 'Gukesh'), brkT = w('wch', 'broke'), ruleT = w('wch', 'rule');
  const P52 = piecesAt(G1, 52);
  shot(wchA, (g, lt, t, sh) => {
    rig(GB, lt, [[0, Kc(0.42, 0.42, 25, [4, 2.0, 4.2])], [gukT - wchA, Kc(0.16, 0.2, 13.5, [4, 2.8, 7.4])], [len(sh), Kc(0.08, 0.13, 9.4, [4, 3.1, 8.6])]], { t, e: x => ease.inOut(x) });
    const nm = seg(t, wchA + 0.3, wchA + 0.6);
    genSet(g, t, { pieces: halo(P52, ['k1'], GOLD, t >= ruleT ? 1 : 0), ew: 'focus', eb: t >= brkT ? 'focus' : 'neutral',
      over: g2 => { G.tag3(g2, 4, 5.3, 9.3, 'GUKESH', G.GUK_C, nm * (1 - seg(t, gukT + 0.1, gukT + 0.4))); G.tag3(g2, 4, 5.1, -1.4, 'SINDAROV', G.SIN_C, nm * (1 - seg(t, gukT - 0.3, gukT))); } });
  }, { trans: 'whip', kb: 0, hud: (g, lt, t) => {
    placeStamp(g, lt, 'World Championship', '2026 · GAME 1', { y: 200, t0: 0.12 });
    if (t >= brkT - 0.05) ruleCard(g, t, brkT - 0.05, ruleT, 440);
  } });
  cue(wchA - 0.04, 'whoosh_fast', 0.3); cue(wchA + 0.1, 'murmur', 0.22); cue(brkT - 0.05, 'swipe_card', 0.3); cue(ruleT, 'glass', 0.5); cue(ruleT + 0.02, 'hit', 0.4);

  // ---- 10. "Sindarov set a trap.": 27.Nxf5+ with check; then the ghost of 27...Bxf5 28.Bg5+, the double check ----
  const trapA = s('trap') - 0.05, nT = w('trap', 'set') + 0.06, gh0 = w('trap', 'trap') + 0.02, gh1 = gh0 + 0.3, gh2 = gh1 + 0.4, ghEnd = w('kf6', 'walked') - 0.06;
  shot(trapA, (g, lt, t, sh) => {
    camG(lt, t, sh, Kc(-0.22, 0.98, 11.6, [4.6, 0, 4.6]), Kc(-0.12, 0.86, 9.8, [5.0, 0.2, 5.0]), glide, { bump: t > nT && t < nT + 0.3 ? 1.2 : 0 });
    const r = runTo(G1, 52, [nT], t), chk = t >= nT, ghost = t >= gh0, ga = 1 - clamp((t - ghEnd + 0.1) / 0.2);
    let pcs = halo(r.pieces, ['k1'], RED, chk ? 1 : 0);
    if (ghost) pcs = ghostLine(pcs, t, gh1, gh2, ga);
    const fx = fxOn(GB, r);
    genSet(g, t, { pieces: pcs, ew: chk ? 'smug' : 'focus', eb: 'focus',
      under: g2 => { fx.under(g2); if (chk && t < gh2) ledGlow(g2, GB, 'e7', RED, t, nT, { reach: 1 }); },
      over: g2 => {
        fx.over(g2);
        if (chk && t < gh0 + 0.15) G.tag3(g2, ...[atG('f5')[0], 2.1, atG('f5')[2]], 'Nxf5+', RED, clamp((t - nT) / 0.15) * (1 - clamp((t - gh0) / 0.15)));
        if (t >= gh1) { const p = GB.project(...atG('f5', 2.2)); if (p.z > 0.8) priceTag(g2, p.x, p.y, p.s * 0.012, '-15%', { swing: Math.sin((t - gh1) * 7) * 0.25 * Math.exp(-(t - gh1) * 2), color: '#FFD9D2', a: ga }); }
        if (t >= gh2) for (const from of ['e2', 'g5']) neon(g2, GB, from, 'e7', RED, ga, { y: 0.5, u: clamp((t - gh2) / 0.15), w: 1.6 });
      } });
  }, { trans: 'whip', kb: 0, zoom: kicks([[nT, 0.05], [gh2, 0.05]]), hud: (g, lt, t, sh) => {
    if (t >= gh0 && t < ghEnd) plate(g, 'IF 27...Bxf5?', 720, 220, { color: CYAN, size: 54, rot: 0, a: 1 - clamp((t - ghEnd + 0.15) / 0.15), ...popW(t, gh0) });
    if (t >= gh2 && t < ghEnd) stamp(g, 'DOUBLE CHECK', W / 2, 1540, lt, gh2 - sh.a, { color: RED, size: 84, sub: '28.Bg5+' });
  } });
  cue(trapA - 0.04, 'whoosh_fast', 0.3); landCue(nT, true, 0.6); boom(nT, 0.6); cue(nT + 0.05, 'alarm', 0.2);
  cue(gh0, 'shimmer', 0.3); landCue(gh1, true, 0.3); cue(gh1 + 0.05, 'kaching', 0.25); landCue(gh2, false, 0.35); cue(gh2, 'sting', 0.4); cue(ghEnd - 0.05, 'revswell', 0.25);

  // ---- 11. "Gukesh walked his king into the open.": 27...Kf6 in one take, the king coming at us; Sindarov's face ----
  const kGo = w('kf6', 'walked') + 0.02, kLand = w('kf6', 'king') + 0.3, tagT = kLand + 0.05, sinA = w('kf6', 'the') - 0.02;   // Sindarov's face gets a full second (rule 65)
  shot(ghEnd, (g, lt, t, sh) => {
    camG(lt, t, sh, Kc(0.45, 0.62, 7.4, [5.4, 0.6, 5.6]), Kc(0.3, 0.56, 6.4, [5.5, 0.7, 5.6]));   // from the h-file side: the knight on f5 does not hide the king
    const r = runTo(G1, 53, [kLand], t, kLand - kGo), on = t >= kLand, fx = fxOn(GB, r, kLand - kGo, 0.4);
    genSet(g, t, { pieces: halo(r.pieces, ['k1'], GOLD, on ? 1 : 0.5), ew: 'focus', eb: 'focus',
      under: g2 => { fx.under(g2); if (on) ledGlow(g2, GB, 'f6', GOLD, t, kLand, { reach: 1 }); },
      over: g2 => { fx.over(g2); if (t >= tagT) G.tag3(g2, atG('f6')[0], 2.3, atG('f6')[2], '27...Kf6!', GOLD, clamp((t - tagT) / 0.2)); } });
  }, { trans: 'cut', kb: 0, zoom: kicks([[kLand, 0.04]]) });
  cue(ghEnd, 'whoosh_soft', 0.3); landCue(kLand, false, 0.6); boom(kLand, 0.5); cue(tagT, 'reveal_bell', 0.35);
  shot(sinA, (g, lt, t, sh) => {
    camG(lt, t, sh, Kc(PI + 0.24, 0.08, 5.6, [4, 3.25, -1.4]), Kc(PI + 0.2, 0.07, 4.9, [4, 3.25, -1.4]), lin);
    genSet(g, t, { pieces: piecesAt(G1, 54), ew: 'worried', eb: 'focus' });
  }, { trans: 'whip', kb: 0, hud: (g, lt, t) => badge(g, 'SINDAROV', W / 2, 230, { color: G.SIN_C, size: 52, ...popW(t, sinA + 0.05) }) });
  cue(sinA - 0.03, 'whoosh_fast', 0.25); cue(sinA + 0.08, 'gasp', 0.2);

  // ---- 12. "The best move on the board. Price: zero.": the king on f6 glows green, BEST MOVE; Gukesh's own words;
  //      then close on the king: its price tag reads 0% ----
  const zeroA = s('zero') - 0.08, bestT = w('zero', 'best'), prT = w('zero', 'Price'), zT = w('zero', 'zero');
  const P54 = piecesAt(G1, 54);
  shot(zeroA, (g, lt, t, sh) => {
    camG(lt, t, sh, Kc(0.1, 0.5, 10.6, [4.8, 1.0, 6.4]), Kc(0.04, 0.42, 9.0, [5.0, 1.4, 6.8]));
    genSet(g, t, { pieces: halo(P54, ['k1'], GREEN, t >= bestT ? 1 : 0), ew: 'worried', eb: 'smug',
      under: g2 => { if (t >= bestT) ledGlow(g2, GB, 'f6', GREEN, t, bestT, { reach: 1 }); },
      over: g2 => { if (t >= bestT) G.tag3(g2, atG('f6')[0], 2.3, atG('f6')[2], 'BEST MOVE', GREEN, clamp((t - bestT) / 0.2)); } });
  }, { trans: 'whip', kb: 0, hud: (g, lt) => quoteCard(g, lt - 0.25, ['“I thought I’m more', 'than safe, even!”'], 'GUKESH · AFTER GAME 1', 130) });
  cue(zeroA - 0.03, 'whoosh_fast', 0.3); cue(bestT, 'success', 0.4); cue(bestT + 0.02, 'sparkle_pop', 0.3);
  const z2A = prT - 0.1;
  shot(z2A, (g, lt, t, sh) => {
    camG(lt, t, sh, Kc(-0.25, 0.3, 5.4, [5.5, 1.3, 5.5]), Kc(-0.15, 0.26, 4.6, [5.5, 1.4, 5.5]), glide, { bump: t > zT && t < zT + 0.3 ? 1 : 0 });
    genSet(g, t, { pieces: halo(P54, ['k1'], GREEN, 1), ew: 'worried', eb: 'smug',
      over: g2 => { if (t >= zT) { const p = GB.project(...atG('f6', 2.25)); if (p.z > 0.8) priceTag(g2, p.x, p.y, p.s * 0.012, '0%', { swing: Math.sin((t - zT) * 7) * 0.25 * Math.exp(-(t - zT) * 2), color: '#D8FFE6' }); } } });
  }, { trans: 'cut', kb: 0, zoom: kicks([[zT, 0.05]]), hud: (g, lt, t) => { if (t >= zT) plate(g, 'PRICE: 0%', W / 2, 300, { color: GREEN, size: 96, rot: -0.03, ...popW(t, zT) }); } });
  cue(z2A, 'whoosh_soft', 0.2); cue(zT - 0.02, 'kaching', 0.5); cue(zT, 'success', 0.3);

  // ---- 13. "So you try it. f3, like Magnus. Then g4...": your room at night under NEVER PLAY f3; your game: f3,
  //      the MAGNUS DID THIS sticker on it, e5, g4; the queen on d8 starts to glow ----
  const youA = s('you') - 0.05, tryT = w('you', 'try'), f3A = w('you', 'f3') - 0.22, f3T = w('you', 'f3') + 0.06, likeT = w('you', 'like'),
    e5T = w('you', 'Then'), g4T = w('you', 'g4') + 0.05;   // e5 on "Then": the sticker gets its time on "like Magnus"
  shot(youA, (g, lt, t, sh) => {
    camK(lt, t, sh, Kc(PI + 0.5, 0.2, 9.0, [4.3, 2.9, -1.8]), Kc(PI + 0.44, 0.19, 7.8, [4.2, 2.95, -1.7]));   // past the monitor's edge, not through it
    yourRoom(g, t, { e: t >= tryT ? 'smug' : 'focus' });
  }, { trans: 'whip', kb: 0, hud: (g, lt, t) => { if (t >= youA + 0.1) badge(g, 'YOU', W / 2, 230, { color: YOU_C, size: 60, ...popW(t, youA + 0.1) }); } });
  cue(youA - 0.04, 'whoosh_fast', 0.3); cue(tryT, 'clack', 0.25);
  const yourBoard = (g, t, o) => K.onlineSet(g, t, { names: ['YOU', 'OPPONENT'], cols: [YOU_C, CREAM], ...o });
  shot(f3A, (g, lt, t, sh) => {
    camK(lt, t, sh, Kc(-0.06, 0.78, 12.4, [4.2, 0.2, 3.4]), Kc(0.1, 0.62, 10.4, [4.8, 0.4, 2.6]), glide, { bump: t > f3T && t < f3T + 0.3 ? 1 : 0 });
    const r = runTo(FM, 0, [f3T, e5T, g4T], t), fx = fxOn(K.B, r), qa = t >= g4T + 0.25 ? 0.55 + 0.45 * Math.sin((t - g4T) * 9) : 0;
    yourBoard(g, t, { pieces: halo(r.pieces, ['q1'], RED, qa), under: fx.under, over: g2 => {
      fx.over(g2);
      // the sticker comes off as Black answers: the move tag of 1...e5 lands where it sits
      if (t >= likeT && t < e5T) { const p = K.B.project(...atG('f3', 1.5)); if (p.z > 0.8) { g2.save(); g2.globalAlpha *= 1 - clamp((t - e5T + 0.15) / 0.15); sticker(g2, p.x + 30, p.y - 70, 0.8, t - likeT); g2.restore(); } }
    } });
  }, { trans: 'cut', kb: 0, zoom: kicks([[likeT, 0.04]]) });
  landCue(f3T, false, 0.55); boom(f3T, 0.4); cue(likeT - 0.02, 'stamp', 0.45); cue(likeT, 'sparkle_pop', 0.3); landCue(e5T, false, 0.35); landCue(g4T, false, 0.5);

  // ---- 14. "And...": your face in the monitor's light, nothing else (silence); then 2...Qh4#: FOOL'S MATE ----
  const andA = T.e('you') + 0.04, andT = w('and', 'And'), mateT = T.e('and') + 0.12, broT = mateT + 0.35;
  shot(andA, (g, lt, t, sh) => {
    camK(lt, t, sh, Kc(PI + 0.26, 0.1, 4.8, [4.05, 2.4, -1.4]), Kc(PI + 0.22, 0.09, 4.2, [4.05, 2.3, -1.4]), lin);   // between you and the monitor; the chin above the captions
    yourRoom(g, t, { e: t >= andT + 0.35 ? 'worried' : 'smug' });
  }, { trans: 'cut', kb: 0 });
  shot(mateT - 0.04, (g, lt, t, sh) => {
    // a softer hit than before (v3): with a 2-bump and a 9% kick the "2...Qh4#" label and the YOU tag left the frame for a frame
    camK(lt, t, sh, Kc(0.35, 0.55, 9.2, [4.5, 0.3, 2.4]), Kc(0.45, 0.48, 8.0, [4.7, 0.4, 2.0]), glide, { bump: t > mateT && t < mateT + 0.4 ? 1.2 : 0 });
    const r = runTo(FM, 3, [mateT], t, 0.14), mate = t >= mateT, fx = fxOn(K.B, r, 0.14, 0.3);
    yourBoard(g, t, { pieces: halo(r.pieces, ['K1'], RED, mate ? 1 : 0), under: g2 => {
      fx.under(g2);
      if (mate) { ledGlow(g2, K.B, 'e1', RED, t, mateT, { reach: 1 }); neon(g2, K.B, 'h4', 'e1', RED, 1, { y: 0.5, u: clamp((t - mateT) / 0.12), w: 1.6 }); }
    }, over: g2 => { fx.over(g2); if (mate) { const p = K.B.project(...atG('e1', 1)); shockwave(g2, p.x, p.y, t, mateT, { color: RED, r1: 360 }); } } });
  }, { trans: 'cut', kb: 0, zoom: kicks([[mateT, 0.05]]), hud: (g, lt, t, sh) => {
    if (t >= mateT + 0.03) stamp(g, "FOOL'S MATE", W / 2, 300, lt, mateT + 0.03 - sh.a, { color: RED, size: 104, sub: 'CHECKMATE IN 2 MOVES' });
    if (t >= broT) plate(g, 'Bro thinks he’s Magnus.', W / 2, 1520, { color: CREAM, size: 56, rot: -0.02, ...popW(t, broT) });
  } });
  cue(mateT - 0.02, 'boom_cine', 0.8); landCue(mateT, false, 0.6); boom(mateT, 1.0); cue(mateT + 0.04, 'stamp', 0.5); cue(broT, 'laugh', 0.22);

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
  }, { trans: 'whip', kb: 0, zoom: kicks([[noT, 0.06]]) });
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
  const BR = t => recFrame(bAt(t) + 0.002);
  const G0 = GRADES.neutral, gradeAt = u => ({ con: lerp(G0.con, 1, u), sat: lerp(G0.sat, 1, u), bri: lerp(G0.bri, 1, u),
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
    if (t >= WAKE) K.texQuad(g, BR(t), F(-PHN.hw, PHN.hh, -0.003), F(PHN.hw, PHN.hh, -0.003), F(-PHN.hw, -PHN.hh, -0.003), { under: false, a: clamp((t - WAKE) / 0.12) });
  }, { trans: 'cut', kb: 0, noGuard: true, capY: CAP_R, hud: (g, lt, t, sh) => {
    const u = pushU(t);
    sh.grade = gradeAt(u); sh.vig = 0.5 * (1 - u); sh.grain = 0.05 * (1 - u);
    capScrim(g, CAP_R, 0.55 * clamp((u - 0.6) / 0.4));
    if (t >= WAKE) adTag(g);
  } });
  cue(doA, 'whoosh_soft', 0.3); cue(WAKE, 'notify', 0.4); cue(PUSH0 + 0.1, 'whoosh_soft', 0.3);

  // ---- the ad: their B-roll from here, flat, no watermark; our callouts and price tags on it; the AD tag stays ----
  const flatShot = (a, views, over, { scrim = 0.55, up = 175, down = 125, ...o } = {}) => shot(a, (g, lt, t) => brollDraw(g, BR(t), vtrack(t, views)),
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
