// "The Soviets had Bobby Fischer's chair X-rayed" (The 64 Files × Amochiroom Puzzle: Room Sort, December 2026).
// Reykjavik 1972: Fischer three points up; Spassky's team (Efim Geller) says letters claim that chemicals and electronic
// devices in the hall are affecting Spassky, and names Fischer's chair and the lights; two Icelandic scientists X-ray the
// chairs, test scrapings by gas chromatography and inspect the lighting; "they found something": two dead flies in the
// light fixture; Fischer won 12½–8½. Only then the sponsor's part (v2, rule 61: the ad at the very end): "your turn to
// search a room": the viewer and the game on the phone, never Fischer or Spassky (rule 78); then the question and the
// loop. Facts and what is drawn: SOURCES.md; the beats: SCRIPT.md.
// Fischer is the house-style design of `biggerfish` (cast.js); the 3D toolkit is `nobrilliant`'s (kit.js).
// Palette (rule 48): the stage of 1972 in warm light on blue-grey, the cyan of the X-ray on navy, the peach of the game.
import { W, H, C, clamp, lerp, ease, seg, rgba, rng, mix, makeCanvas, qaRect } from '../../engine/js/core.js';
import { piecesAt, sqXZ } from '../../engine/js/board.js';
import { EXPR, CAST, drawChar, exprAt, hand } from '../../engine/js/characters.js';
import { badge, nameTitle, placeStamp, stamp, counter, score, plate, sans, mono, popIn } from '../../engine/js/hud.js';
import { rig, seated, actor } from '../../engine/js/stage.js';
import { table, FLOOR_Y, pool } from '../../engine/js/env.js';
import { useLookV2, SKIN2 } from '../../engine/js/look.js';
import { lowKey, spotCone, bokeh } from '../../engine/js/light.js';
import { flashTint } from '../../engine/js/hifx.js';
import { trophy } from '../../engine/js/witty.js';
import { shockwave, burst, dust, glint } from '../../engine/js/fx.js';
import { confetti, rays, target } from '../../engine/js/draw.js';
import { loadImage } from '../../engine/js/photo.js';
import { B, rim, coverTitle, depth, quad, vsub, vnorm, line3, tiled, solid, rot3, obox, ab, keepClear, keepOff, lathe, cylinder, texQuad, tex, once, ledGrid } from './kit.js';
import { STARE, SMIRK, COLD } from './cast.js';

useLookV2();
const CHANNEL = 'THE 64 FILES';

// ---------- the palette of this film ----------
const GOLD = '#F5C451', RED = '#E8413A', LIME = '#B8F04A', CREAM = '#FFF3E0', INK = '#07070C', BLUE = '#6CB8FF';
const XR = '#8FF1FF', XRD = '#071A2E', XRM = '#1F6E8E';   // the X-ray: cyan light on navy
const LEATHER = '#1C1B21', ALU = '#B7BEC6', STEEL = '#5A6068';
const WOOD = { light: '#EAD5AE', dark: '#9E6C42', frame: '#3A2716', side: '#24170B', th: 0.45, rc: 0.35 };
const TBL = { table: ['#5A3C24', '#38251A', '#291B12'] };
const PEACH = '#F6B98A';

// ---------- the game: the store art of Amochiroom Puzzle: Room Sort as it is (rule 56): App Store screenshots cut to the
// game screen inside their frame, the Google Play screenshots whole, the Play icon ----------
const AMO = Object.fromEntries(await Promise.all(['find', 'sort', 'rooms', 'home', 'porch', 'kitchen'].map(async k => [k, await loadImage(`../episodes/amochiroom/photos/amo_${k}.jpg`)])));
const AMO_ICON = await loadImage('../episodes/amochiroom/photos/amo_icon.png');
// their picture for the brief's "#1 on the Google Play games chart" (Bioby's brief, 11 Dec: #1 on the U.S. Google Play Top Free
// Games chart, 20 Nov 2026), as it is
const AMO_TOP = await loadImage('../episodes/amochiroom/photos/amo_top1.jpg');
// their gameplay recording (Bioby, 11 Dec: 19_Walk-In Closet_60s.mp4, 1080x1920, a closet sorted for 60 s; it does not reach
// a tidy room): the parts we show, 0-10.6 s and 25.4-35.4 s of it, are photos/rec/closet.mp4 (tools/frames.py makes
// build/rec/closet) and its own sorting sounds closet.flac, their onsets and lengths in closet_sfx.json
const RECI = await fetch('../episodes/amochiroom/build/rec/index.json').then(r => (r.ok ? r.json() : null)).catch(() => null);
if (!RECI?.closet) throw new Error('amochiroom: no build/rec/closet — run python3 tools/frames.py episodes/amochiroom');
const CLOSET = await Promise.all(Array.from({ length: RECI.closet.n }, (_, k) => loadImage(`../episodes/amochiroom/build/rec/closet/${String(k + 1).padStart(3, '0')}.jpg`)));
const CSFX = await fetch('../episodes/amochiroom/photos/rec/closet_sfx.json').then(r => r.json());
const CLOSET_SND = 'episodes/amochiroom/photos/rec/closet.flac';
const recT = src => (src <= CSFX.cut[0] ? src : src - (CSFX.cut[1] - CSFX.cut[0]));   // a time of their 60-s video -> of closet.mp4
const closetAt = src => CLOSET[Math.max(0, Math.min(RECI.closet.n - 1, Math.floor(recT(src) * RECI.closet.fps)))];
// game 3 of the match (Spassky – Fischer, 16 July 1972, Fischer's first win) for the board on the table
const G3 = await fetch('../engine/data/spassky_fischer_1972_g3.json').then(r => r.json());
const POS = piecesAt(G3, 40), POS2 = piecesAt(G3, 41);

const PI = Math.PI;
const pop = (t, t0) => popIn(t, t0);
const skinOf = who => ({ ...SKIN2, ...(CAST[who].skin || {}) });
const useSkin = (g, who) => drawChar(g, who, { alpha: 0, noBody: true });  // the next hand() takes this skin
const hs = p => p.s / 100 * 1.05;  // a character's drawing scale at its projected head

// ======================= THE STAGE OF 1972 (Laugardalshöll): wood boards under a big light box, a blue-grey back wall
// with the demonstration board, the two flags; the dark hall with its rows in front =======================
const ST = { x0: -30, x1: 38, front: -9, back: 24, top: 30 };
const LF = { x0: -1.8, x1: 9.8, z0: -1.6, z1: 9.6, y0: 11.3, y1: 12.3 };  // the light box over the table
const DEMO_T = tex(1000, 1000, (x, w, h) => {  // the demonstration board: big squares, flat pieces of game 3
  x.fillStyle = '#20232A'; x.fillRect(0, 0, w, h);
  const m = 60, s = (w - 2 * m) / 8;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#7E8A96' : '#E9E4D8'; x.fillRect(m + i * s, m + j * s, s, s); }
  for (const p of POS) {
    const f = p.sq.charCodeAt(0) - 97, r = +p.sq[1], cx = m + (f + 0.5) * s, cy = m + (8 - r + 0.5) * s, wh = p.c === 'w';
    x.fillStyle = wh ? '#FFFFFF' : '#16171B'; x.strokeStyle = wh ? '#16171B' : '#FFFFFF'; x.lineWidth = 5;
    const k = { p: 0.26, n: 0.34, b: 0.34, r: 0.34, q: 0.38, k: 0.38 }[p.t] || 0.3;
    x.beginPath(); x.arc(cx, cy, s * k, 0, 7); x.fill(); x.stroke();
    if (p.t !== 'p') { x.fillStyle = wh ? '#16171B' : '#FFFFFF'; x.font = sans(s * 0.36, 900); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p.t.toUpperCase(), cx, cy + 3); }
  }
});
const FLAG_US = tex(300, 180, (x, w, h) => {
  for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#FFFFFF' : '#B22234'; x.fillRect(0, i * h / 13, w, h / 13 + 1); }
  x.fillStyle = '#3C3B6E'; x.fillRect(0, 0, w * 0.42, h * 7 / 13);
  x.fillStyle = '#FFFFFF'; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(14 + i * 24, 12 + j * 22, 4, 0, 7); x.fill(); }
});
const FLAG_SU = tex(300, 180, (x, w, h) => {  // red, the gold star, hammer and sickle (simplified)
  x.fillStyle = '#CC1F1F'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#F5C451'; x.save(); x.translate(56, 34); x.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14, a = -PI / 2 + i * PI / 5; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.restore();
  x.strokeStyle = '#F5C451'; x.lineWidth = 7; x.beginPath(); x.arc(56, 84, 20, PI * 0.9, PI * 2.25); x.stroke();
  x.beginPath(); x.moveTo(40, 104); x.lineTo(74, 66); x.stroke();
});
const ROWS = (() => { const r = rng(31), a = []; for (let k = 0; k < 9; k++) for (let i = 0; i < 26; i++) a.push({ x: -21 + i * 1.95 + (k % 2) * 0.9, z: -15 - k * 2.6, y: -6.2 + k * 0.75, h: r(), c: r() }); return a; })();

function stageRoom(g, t, { dim = 0, flags = true, demo = true, rows = true } = {}) {
  const E = B.E;
  g.fillStyle = '#0B0E15'; g.fillRect(0, 0, W, H);
  // the back wall: blue-grey panels, the demonstration board, a gold rail
  if (E[2] < ST.back) {
    tiled(g, [ST.x0, FLOOR_Y, ST.back], [ST.x1 - ST.x0, 0, 0], [0, ST.top - FLOOR_Y, 0], { color: '#33425E', grout: 'rgba(0,0,0,0.16)', tu: 3.4, tv: 99, lw: 3,
      light: g2 => { const q = B.project(4, 6, ST.back); if (q.z > 1) { const gr = g2.createRadialGradient(q.x, q.y, 10, q.x, q.y, q.s * 22); gr.addColorStop(0, 'rgba(255,226,170,0.3)'); gr.addColorStop(1, 'rgba(255,226,170,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, W, H); } } });
    if (demo) {
      ab(g, [-3.4, 4.0, ST.back - 0.3], [11.4, 18.8, ST.back], '#111318', { spec: 0.2 });
      texQuad(g, DEMO_T, [-3, 18.4, ST.back - 0.32], [11, 18.4, ST.back - 0.32], [-3, 4.4, ST.back - 0.32]);
    }
    // the US flag on the right: every close shot of Fischer looks past his right shoulder at it (the Soviet one stood there)
    if (flags) for (const [x0, img] of [[-12.5, FLAG_SU], [15.5, FLAG_US]]) {
      cylinder(g, [x0 - 0.3, FLOOR_Y, ST.back - 1.5], [x0 - 0.3, 13.2, ST.back - 1.5], 0.09, '#C9A869', { n: 10 });
      const wv = Math.sin(t * 1.3 + x0) * 0.25;
      texQuad(g, img, [x0 - 0.2, 12.8, ST.back - 1.5], [x0 + 4.6, 12.8 + wv, ST.back - 1.6 + wv], [x0 - 0.2, 10.0, ST.back - 1.5]);
    }
  }
  // the stage floor: boards along x
  if (E[1] > FLOOR_Y) tiled(g, [ST.x0, FLOOR_Y, ST.front], [ST.x1 - ST.x0, 0, 0], [0, 0, ST.back - ST.front], { color: '#6E4A2C', grout: 'rgba(0,0,0,0.2)', tu: 80, tv: 1.25,
    light: g2 => { pool(g2, B, 4, FLOOR_Y + 0.02, 4, 11, '#FFE7BC', 0.36); pool(g2, B, 4, FLOOR_Y + 0.02, 14, 16, '#9FB6D8', 0.08); } });
  // the dark hall in front of the stage, its rows of seats and heads, lit a little by the stage
  if (rows) {
    ab(g, [ST.x0, FLOOR_Y - 3, ST.front - 0.4], [ST.x1, FLOOR_Y, ST.front], '#1B1410');
    const L = ROWS.map(p => [depth(p.x, p.y, p.z), p]).filter(([d]) => d > 1).sort((a, b) => b[0] - a[0]);
    for (const [d, p] of L) {
      const q = B.project(p.x, p.y + 1.1, p.z); if (q.x < -200 || q.x > W + 200) continue;
      const s = q.s, fog = clamp((d - 8) / 40);
      g.fillStyle = mix('#3A2A22', '#0B0E15', fog); g.fillRect(q.x - s * 0.9, q.y + s * 0.2, s * 1.8, s * 1.6);        // the seat back
      g.fillStyle = mix(p.c < 0.5 ? '#2E2A28' : '#4A3A30', '#0B0E15', fog); g.beginPath(); g.ellipse(q.x, q.y - s * 0.25, s * 0.42, s * 0.5, 0, 0, 7); g.fill();  // a head
    }
  }
  if (dim > 0) { g.fillStyle = `rgba(5,7,12,${dim})`; g.fillRect(0, 0, W, H); }
}
// the light box over the table (one of the two things Geller named): a dark metal box on four cables, a frosted panel
// glowing underneath; open (0..1) swings down a service hatch in the panel's corner by the ladder (hinged on its x = HX1
// side) and shows the inside: the reflector and the tubes
const HX0 = 6.0, HX1 = 9.5, HZ0 = -1.3, HZ1 = 2.2;
function lightBox(g, t, { on = 1, open = 0, cones = true } = {}) {
  const { x0, x1, z0, z1, y0, y1 } = LF, E = B.E;
  g.save(); g.strokeStyle = '#15171B'; g.lineWidth = 2.2; g.beginPath();
  for (const [x, z] of [[x0 + 0.6, z0 + 0.6], [x1 - 0.6, z0 + 0.6], [x0 + 0.6, z1 - 0.6], [x1 - 0.6, z1 - 0.6]]) line3(g, [x, y1, z], [x, 40, z]);
  g.stroke(); g.restore();
  ab(g, [x0, y0, z0], [x1, y1, z1], '#2C3036', { spec: 0.25 });
  if (E[1] < y0) {
    const yp = y0 - 0.04, glow = on;
    if (B.poly(g, [[x0 + 0.3, yp, z0 + 0.3], [x1 - 0.3, yp, z0 + 0.3], [x1 - 0.3, yp, z1 - 0.3], [x0 + 0.3, yp, z1 - 0.3]])) {
      g.fillStyle = mix('#7E807F', '#FFF7E4', glow); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.stroke();
    }
    g.strokeStyle = 'rgba(120,110,90,0.35)'; g.lineWidth = 1.4; g.beginPath();  // the frosting grid
    for (let i = 1; i < 12; i++) { const x = lerp(x0 + 0.3, x1 - 0.3, i / 12); line3(g, [x, yp, z0 + 0.3], [x, yp, z1 - 0.3]); }
    for (let j = 1; j < 10; j++) { const z = lerp(z0 + 0.3, z1 - 0.3, j / 10); line3(g, [x0 + 0.3, yp, z], [x1 - 0.3, yp, z]); }
    g.stroke();
    if (open > 0.02) {
      g.save();
      if (B.poly(g, [[HX0, yp, HZ0], [HX1, yp, HZ0], [HX1, yp, HZ1], [HX0, yp, HZ1]])) {  // the hole: the inside seen through it
        g.clip(); g.fillStyle = '#16181C'; g.fillRect(0, 0, W, H);
        quad(g, [[HX0 - 3, y1 - 0.15, HZ0 - 3], [HX1 + 3, y1 - 0.15, HZ0 - 3], [HX1 + 3, y1 - 0.15, HZ1 + 3], [HX0 - 3, y1 - 0.15, HZ1 + 3]], '#4A4E54');
        for (let k = 0; k < 12; k++) { const z = lerp(z0 + 0.6, z1 - 0.6, k / 11); cylinder(g, [x0 + 0.8, y1 - 0.45, z], [x1 - 0.8, y1 - 0.45, z], 0.16, '#D8DAD3', { n: 10, amb: 0.9 }); }
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 0, W, H);
      }
      g.restore();
      const an = open * 1.55, c = Math.cos(an), sn = Math.sin(an), w = HZ1 - HZ0, D = (x, dz) => [x, yp - sn * dz, HZ0 + c * dz];  // the hatch door
      if (B.poly(g, [D(HX0, 0), D(HX1, 0), D(HX1, w), D(HX0, w)])) { g.fillStyle = mix('#6E706F', '#CFCBC0', glow * 0.6); g.fill(); g.strokeStyle = '#2C3036'; g.lineWidth = 3; g.stroke(); }
    }
  }
  if (cones && on > 0) spotCone(g, B, { top: [4, y0 - 0.1, 4], base: [4, -0.3, 4], r0: 5.2, r1: 6.4, color: '#FFF1D6', a: 0.06 * on, dust: 26, t });
}

// ---------- Fischer's chair: the Eames executive swivel chair flown in from the US, black leather (SOURCES.md): a four-star
// aluminium base on glides, the column, a seat and a tall back of padded bands, aluminium arms. (x, z) the seat centre;
// face -1: the sitter looks toward -z; spin turns it about its column; xr 1 draws it as the X-ray shows it ----------
function eames(g, x, z, { face = -1, spin = 0, xr = 0, a = 1, k = 1 } = {}) {
  if (a <= 0) return;
  const ry = (face < 0 ? 0 : PI) + spin;
  const Y = ly => FLOOR_Y + (ly - FLOOR_Y) * k;
  const P = (lx, ly, lz) => { const p = rot3([lx * k, 0, lz * k], { ry }); return [x + p[0], Y(ly), z + p[2]]; };
  const parts = [];
  const add = (c, f) => parts.push([depth(...c), f]);
  const col = (normal, ray) => xr ? ray : normal;
  const o = xr ? { amb: 1, a: 0.55 } : {};
  for (let i = 0; i < 4; i++) {  // the legs and their glides
    const an = PI / 4 + i * PI / 2, fx = Math.cos(an) * 1.25, fz = Math.sin(an) * 1.25;
    add(P(fx * 0.5, -2.85, fz * 0.5), () => { cylinder(g, P(0, -2.72, 0), P(fx, -2.98, fz), 0.11 * k, col(ALU, XRM), { n: 10, spec: xr ? 0 : 0.6, ...o }); obox(g, P(fx, -3.08, fz), [0.13 * k, 0.07 * k, 0.13 * k], col('#2A2A2E', XRM), { ry }, o); });
  }
  add(P(0, -2.1, 0), () => { cylinder(g, P(0, -2.78, 0), P(0, -1.38, 0), 0.14 * k, col(STEEL, XRM), { n: 14, spec: xr ? 0 : 0.5, ...o });
    lathe(g, x, z, [[Y(-2.9), 0.34 * k, 0.34 * k], [Y(-2.62), 0.2 * k, 0.2 * k]], col(ALU, XRM), { n: 16, ...o }); });
  add(P(0, -1.15, -0.05), () => obox(g, P(0, -1.15, -0.05), [1.05 * k, 0.24 * k, 1.0 * k], col(LEATHER, XRM), { ry }, { spec: xr ? 0 : 0.45, ...o }));
  for (let i = 0; i < 5; i++) {  // the padded bands of the back
    const c = P(0, -0.5 + i * 0.7, 0.95 + i * 0.045);
    add(c, () => obox(g, c, [1.02 * k, 0.32 * k, 0.17 * k], col(i % 2 ? '#202027' : LEATHER, XRM), { ry }, { spec: xr ? 0 : 0.55, ...o }));
  }
  for (const sd of [-1, 1]) {
    add(P(sd * 1.14, 0.95, 1.08), () => obox(g, P(sd * 1.14, 0.95, 1.08), [0.07 * k, 1.85 * k, 0.1 * k], col(ALU, XRM), { ry }, { spec: xr ? 0 : 0.7, ...o }));  // the side frame
    add(P(sd * 1.2, 0.25, 0.05), () => {
      obox(g, P(sd * 1.2, -0.4, -0.55), [0.07 * k, 0.62 * k, 0.07 * k], col(ALU, XRM), { ry }, { spec: xr ? 0 : 0.7, ...o });   // the arm support
      obox(g, P(sd * 1.2, 0.28, 0.1), [0.15 * k, 0.09 * k, 0.88 * k], col('#2A2A30', XRM), { ry }, { spec: xr ? 0 : 0.4, ...o });  // the arm pad
    });
  }
  parts.sort((p, q) => q[0] - p[0]);
  g.save(); g.globalAlpha *= a;
  if (xr) g.globalCompositeOperation = 'screen';
  for (const [, f] of parts) f();
  if (xr) {  // what an X-ray shows inside: the springs in the seat, the coil round the column, the screws of the arms
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = XR; g.lineWidth = 3.2; g.shadowColor = XR; g.shadowBlur = 14; g.beginPath();
    for (let i = -3; i <= 3; i++) {
      const lx = i * 0.28; let prev = null;
      for (let j = 0; j <= 14; j++) { const lz = -0.85 + j * 0.125, p = P(lx + (j % 2 ? 0.09 : -0.09), -1.08, lz); if (prev) line3(g, prev, p); prev = p; }
    }
    let prev = null;
    for (let j = 0; j <= 48; j++) { const an = j * 0.55, y = -2.6 + j * 0.024, p = P(Math.cos(an) * 0.24, y, Math.sin(an) * 0.24); if (prev) line3(g, prev, p); prev = p; }
    for (let i = 0; i < 5; i++) { const y = -0.5 + i * 0.7; line3(g, P(-0.95, y, 1.0 + i * 0.045), P(0.95, y, 1.0 + i * 0.045)); }
    g.stroke();
    g.fillStyle = '#E8FDFF';
    for (const sd of [-1, 1]) for (const [ly, lz] of [[0.28, -0.6], [0.28, 0.75], [-0.95, -0.55], [1.9, 1.1], [-0.3, 1.1]]) { const q = B.project(...P(sd * 1.15, ly, lz)); if (q.z > 0.5) { g.beginPath(); g.arc(q.x, q.y, Math.max(2.5, q.s * 0.07), 0, 7); g.fill(); } }
  }
  g.restore();
}
// the X-ray window over the chair (screen rect): navy inside, the chair as the film shows it, a scan line, cyan corners
function xrayWin(g, t, [x0, y0, x1, y1], drawIn, { a = 1, label = 'X-RAY', scan = true } = {}) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= a;
  g.save(); g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, 16); g.clip();
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#0B2440'); gr.addColorStop(1, XRD); g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.strokeStyle = 'rgba(143,241,255,0.07)'; g.lineWidth = 2; g.beginPath();
  for (let x = x0 + 24; x < x1; x += 48) { g.moveTo(x, y0); g.lineTo(x, y1); } for (let y = y0 + 24; y < y1; y += 48) { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke();
  drawIn(g);
  if (scan) {
    const sy = y0 + ((t * 0.55) % 1) * (y1 - y0), sg = g.createLinearGradient(0, sy - 90, 0, sy + 6);
    sg.addColorStop(0, 'rgba(143,241,255,0)'); sg.addColorStop(1, 'rgba(143,241,255,0.32)'); g.fillStyle = sg; g.fillRect(x0, sy - 90, x1 - x0, 96);
    g.fillStyle = 'rgba(220,252,255,0.9)'; g.fillRect(x0, sy, x1 - x0, 3);
  }
  g.restore();
  g.strokeStyle = XR; g.lineWidth = 8; g.lineCap = 'round'; const L = 56;
  g.beginPath();
  for (const [cx, cy, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { g.moveTo(cx, cy + dy * L); g.lineTo(cx, cy); g.lineTo(cx + dx * L, cy); }
  g.stroke();
  if (label) plate(g, label, x0 + 92, y0 - 2, { color: XR, size: 28, rot: 0, qa: false });
  g.restore();
}

// ---------- the match table: the board of game 3, Fischer (far side, z 9.3) and Spassky (near side) in their chairs ----------
function matchTable(g, t, { fischer = true, spassky = true, eF = STARE, eS = 'focus', fChair = true, sChair = true, pieces = POS, reachF = null, reachS = null, dof = 0.5, under = null, over = null } = {}) {
  const E = B.E;
  const chF = () => eames(g, 4, 9.8, { face: -1 }), chS = () => eames(g, 4, -1.9, { face: 1 });
  if (fChair && E[2] < 10.6) chF();
  if (sChair && E[2] > -2.7) chS();
  let seats = [];
  if (fischer) seats.push(['fischer72', eF, 9.3, -1, reachF]);
  if (spassky) seats.push(['spassky', eS, -1.4, 1, reachS]);
  if (E[2] > 4) seats = seats.reverse();
  const P = seats.map(([who, e, z, face, reach]) => ({ who, back: (E[2] - z) * face < 0, f: seated(g, B, who, e, t + z * 0.1, { x: 4, z, face, reach, side: 1 }) }));
  table(g, B, TBL, { x0: -0.4, x1: 8.4 });
  B.drawSlab(g, WOOD);
  if (under) under(g);
  if (pieces) B.drawPieces(g, pieces, { focus: B.dist, dof });
  if (over) over(g);
  P.forEach(p => { if (!p.back) { useSkin(g, p.who); p.f(); } });
  P.forEach(p => { if (p.back) { useSkin(g, p.who); p.f(); } });
  if (fChair && !fischer && E[2] >= 10.6) chF();
  if (sChair && !spassky && E[2] <= -2.7) chS();
}

// ---------- the press table: Geller (Spassky's second) behind a long table with a blue cloth, microphones, his statement;
// the wall behind with the match banner; photographers in front ----------
const BANNER_T = tex(1800, 260, (x, w, h) => {
  x.fillStyle = '#1D2C4A'; x.fillRect(0, 0, w, h); x.fillStyle = GOLD; x.fillRect(0, 18, w, 6); x.fillRect(0, h - 24, w, 6);
  x.fillStyle = '#F4EFE6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = sans(92, 900); x.letterSpacing = '18px';
  x.fillText('REYKJAVIK 1972', w / 2, h / 2 + 4);
});
const CARD_T = name => once('card:' + name, 500, 160, (x, w, h) => {
  x.fillStyle = '#F2ECDD'; x.fillRect(0, 0, w, h); x.fillStyle = '#16161E'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = sans(78, 900); x.letterSpacing = '6px'; x.fillText(name, w / 2, h / 2 + 4);
});
function mic(g, x, z, { h = 1.5, tilt = 0.25 } = {}) {
  cylinder(g, [x, -0.35, z], [x, -0.35 + h, z], 0.05, '#2A2C31', { n: 8 });
  lathe(g, x, z, [[-0.36, 0.28, 0.28], [-0.3, 0.3, 0.3]], '#1E2024', { n: 14 });
  const top = [x, -0.35 + h, z], head = [x, -0.35 + h + Math.cos(tilt) * 0.5, z - Math.sin(tilt) * 0.5];
  cylinder(g, top, head, 0.2, '#3A3D44', { n: 12, spec: 0.5 });
  cylinder(g, head, [head[0], head[1] + 0.04, head[2] - 0.08], 0.25, '#14161A', { n: 12 });
}
function pressRoom(g, t, { e = 'focus', paper = 1, geller = true } = {}) {
  const E = B.E;
  g.fillStyle = '#14171E'; g.fillRect(0, 0, W, H);
  tiled(g, [-30, FLOOR_Y, 16], [64, 0, 0], [0, 26, 0], { color: '#5B5F66', grout: 'rgba(0,0,0,0.1)', tu: 4.5, tv: 99, lw: 3,
    light: g2 => { const q = B.project(4, 5, 16); if (q.z > 1) { const gr = g2.createRadialGradient(q.x, q.y, 10, q.x, q.y, q.s * 16); gr.addColorStop(0, 'rgba(255,232,190,0.35)'); gr.addColorStop(1, 'rgba(255,232,190,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, W, H); } } });
  texQuad(g, BANNER_T, [-5, 10.6, 15.9], [13, 10.6, 15.9], [-5, 8.0, 15.9]);  // below Geller's name title, never behind its second line
  if (E[1] > FLOOR_Y) tiled(g, [-30, FLOOR_Y, -20], [64, 0, 0], [0, 0, 36], { color: '#3B3029', grout: 'rgba(0,0,0,0.12)', tu: 2.4, tv: 2.4 });
  for (const [x0, img] of [[-9, FLAG_US], [13.5, FLAG_SU]]) {
    cylinder(g, [x0, FLOOR_Y, 14.5], [x0, 9.6, 14.5], 0.08, '#C9A869', { n: 10 });
    texQuad(g, img, [x0 + 0.1, 9.4, 14.5], [x0 + 3.6, 9.4, 14.5], [x0 + 0.1, 7.3, 14.5]);
  }
  if (geller) seated(g, B, 'geller', e, t, { x: 4, z: 9.3, face: -1 });
  table(g, B, { table: ['#2E4470', '#1F2F50', '#18243E'] }, { x0: -5, x1: 13 });
  // his statement in his hands (up) or on the table (down)
  if (paper > 0) texQuad(g, STMT, [2.9, 1.35, 7.5], [5.1, 1.35, 7.5], [2.9, -0.2, 7.0]);
  for (const [x, z, h] of [[2.6, 6.6, 1.45], [3.5, 6.2, 1.25], [4.6, 6.3, 1.35], [5.5, 6.7, 1.5]]) mic(g, x, z, { h });
  if (E[2] < 8) texQuad(g, CARD_T('GELLER'), [2.6, 0.45, 5.6], [5.4, 0.45, 5.6], [2.6, -0.33, 5.3]);
  lowKey(g, { cy: H * 0.42, a: 0.25 });
}
// the photographers in the foreground: dark shapes with their cameras up; a flash goes off at each time in `at`
function photographers(g, t, at = [], { y = 1520 } = {}) {
  const list = [[150, 1.0, 0], [930, 1.1, 1], [520, 0.85, 2]];
  for (const [x, s, i] of list) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = '#0A0B0F';
    g.beginPath(); g.ellipse(0, 0, 120, 140, 0, 0, 7); g.fill();               // the head and shoulders
    g.fillRect(-230, 120, 460, 600);
    g.beginPath(); g.ellipse(0, 120, 230, 90, 0, PI, 0); g.fill();
    g.fillStyle = '#16181E'; g.fillRect(-90, -120, 180, 110);                    // the camera
    g.fillStyle = '#2A2E38'; g.beginPath(); g.arc(0, -64, 40, 0, 7); g.fill();
    g.fillStyle = '#C9CED6'; g.fillRect(40, -150, 46, 26);                        // the flash gun
    const f = at.map(t0 => t - t0 - i * 0.07).filter(d => d >= 0 && d < 0.25).map(d => 1 - d / 0.25)[0] || 0;
    if (f > 0) { g.globalCompositeOperation = 'screen'; const gr = g.createRadialGradient(63, -137, 5, 63, -137, 420 * f + 60); gr.addColorStop(0, `rgba(255,255,255,${f})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-500, -600, 1000, 1000); }
    g.restore();
  }
}
// the statement (our drawing of what Geller read): typed lines, two phrases circled in red as they are said
const STMT = makeCanvas(900, 1200);
function stmtTex(c1 = 0, c2 = 0) {
  const x = STMT.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = '#F4EFE2'; x.fillRect(0, 0, 900, 1200);
  x.fillStyle = '#1B1B22'; x.textAlign = 'center'; x.font = sans(54, 900); x.letterSpacing = '10px'; x.fillText('STATEMENT', 450, 120);
  x.font = sans(28, 700); x.letterSpacing = '4px'; x.fillStyle = '#5A5A62'; x.fillText('USSR DELEGATION · REYKJAVIK 1972', 450, 175);
  x.fillStyle = '#B9B4A8'; const r = rng(7);
  for (let i = 0; i < 16; i++) { const y = 260 + i * 52; if (i === 5 || i === 9) continue; x.fillRect(90, y, 720 - r() * (i % 4 === 3 ? 300 : 60), 14); }
  x.textAlign = 'left'; x.font = '700 50px "Courier New", monospace'; x.letterSpacing = '0px'; x.fillStyle = '#1B1B22';
  x.fillText('CHEMICAL SUBSTANCES', 92, 538); x.fillText('ELECTRONIC DEVICES', 92, 746);
  x.strokeStyle = '#D9342B'; x.lineWidth = 9; x.lineCap = 'round';
  for (const [u, cx, cy, rx] of [[c1, 380, 522, 330], [c2, 360, 730, 310]]) if (u > 0) { x.beginPath(); x.ellipse(cx, cy, rx, 56, -0.03, -0.5, -0.5 + 6.5 * ease.out(clamp(u))); x.stroke(); }
  return STMT;
}
stmtTex();

// ---------- the X-ray of the chair on film (rendered once, our drawing): the chair as eames(xr) shows it ----------
const FILM = (() => {
  const c = makeCanvas(700, 900), x = c.getContext('2d');
  x.fillStyle = '#06121F'; x.fillRect(0, 0, 700, 900);
  const s = { yaw: B.yaw, pitch: B.pitch, dist: B.dist, fov: B.f, target: B.T, cx: B.cx, cy: B.cy };
  B.setCam({ yaw: 0.42, pitch: 0.1, dist: 12.5, fov: 1250, target: [0, -0.6, 0], cx: 350, cy: 450 });
  eames(x, 0, 0, { face: -1, xr: 1 });
  B.setCam(s);
  x.fillStyle = 'rgba(143,241,255,0.75)'; x.font = '700 30px "Courier New", monospace'; x.fillText('R', 40, 70); x.fillText('1972', 560, 860);
  return c;
})();
// the lightbox on its stand with films on it (n films, the first one slaps on at t0; dev 0..1: how far it has developed)
function lightboxStand(g, t, x, z, { films = 1, t0 = -9, w = 5.2, h = 6.4, y = 4.2, dev = 1 } = {}) {
  cylinder(g, [x, FLOOR_Y, z + 0.4], [x, y - h / 2, z + 0.4], 0.12, STEEL, { n: 10 });
  ab(g, [x - w / 2 - 0.25, y - h / 2 - 0.25, z], [x + w / 2 + 0.25, y + h / 2 + 0.25, z + 0.35], '#D7DBE0', { spec: 0.3 });
  quad(g, [[x - w / 2, y + h / 2, z - 0.01], [x + w / 2, y + h / 2, z - 0.01], [x + w / 2, y - h / 2, z - 0.01], [x - w / 2, y - h / 2, z - 0.01]], '#F4FBFF');
  const fw = films > 1 ? w / 2 - 0.2 : w - 0.6;
  for (let i = 0; i < films; i++) {
    const u = ease.out(clamp((t - t0 - i * 0.35) / 0.18)); if (u <= 0) continue;
    const cx = films > 1 ? x - w / 4 + i * w / 2 : x, dy = (1 - u) * 2.5;
    texQuad(g, FILM, [cx - fw / 2, y + h / 2 - 0.3 + dy, z - 0.03], [cx + fw / 2, y + h / 2 - 0.3 + dy, z - 0.03], [cx - fw / 2, y - h / 2 + 0.3 + dy, z - 0.03], { a: u });
    if (dev < 1) {  // not developed yet: dark film below the edge, which comes down from the top with a bright line and a glow
      const yT = y + h / 2 - 0.3 + dy, yB = y - h / 2 + 0.3 + dy, yE = lerp(yT, yB, clamp(dev)), xl = cx - fw / 2, xr = cx + fw / 2;
      const strip = (y1, y0, dz, c) => quad(g, [[xl, y1, z - dz], [xr, y1, z - dz], [xr, y0, z - dz], [xl, y0, z - dz]], c);
      g.save(); g.globalAlpha *= u;
      strip(yE, yB, 0.04, '#06121F');
      if (dev > 0) {
        for (let k = 0; k < 8; k++) { const y1 = Math.min(yT, yE + 0.9 * (k + 1) / 8), y0 = Math.min(yT, yE + 0.9 * k / 8); if (y1 > y0) strip(y1, y0, 0.05, `rgba(143,241,255,${(0.34 * (1 - k / 8) ** 2).toFixed(3)})`); }
        strip(Math.min(yT, yE + 0.05), yE - 0.02, 0.06, '#D9FBFF');
      }
      g.restore();
    }
  }
}

// ---------- the scientists' things: the X-ray unit (a column on a wheeled base, the arm, the tube with its cone) ----------
function xrayUnit(g, t, x, z, { aim = 0, on = 0 } = {}) {
  ab(g, [x - 1.6, FLOOR_Y + 0.25, z - 1.2], [x + 1.6, FLOOR_Y + 0.9, z + 1.2], '#C9CDD2', { spec: 0.3 });
  for (const [dx, dz] of [[-1.3, -0.9], [1.3, -0.9], [-1.3, 0.9], [1.3, 0.9]]) cylinder(g, [x + dx - 0.12, FLOOR_Y + 0.22, z + dz], [x + dx + 0.12, FLOOR_Y + 0.22, z + dz], 0.22, '#1C1D22', { n: 10 });
  cylinder(g, [x, FLOOR_Y + 0.9, z], [x, 6.4, z], 0.22, '#D8DCE1', { n: 14, spec: 0.4 });
  const ay = 4.6, ax = x - 2.6 * Math.cos(aim), az = z - 2.6 * Math.sin(aim);
  obox(g, [(x + ax) / 2, ay, (z + az) / 2], [1.4, 0.2, 0.2], '#D8DCE1', { ry: -aim }, { spec: 0.3 });
  cylinder(g, [ax, ay - 0.2, az - 0.6], [ax, ay - 0.2, az + 0.6], 0.55, '#E9EBEE', { n: 18, spec: 0.5 });
  lathe(g, ax, az, [[ay - 1.6, 0.55, 0.55], [ay - 0.75, 0.32, 0.32]], '#3A3E46', { n: 14 });
  ab(g, [x - 0.5, 1.2, z - 0.42], [x + 0.5, 2.2, z - 0.22], '#2A2E36');   // the control box with its lamp
  const q = B.project(x, 1.7, z - 0.45);
  if (q.z > 0.5) { g.fillStyle = on > 0 ? '#FFDD55' : '#6B5A2A'; g.beginPath(); g.arc(q.x, q.y, Math.max(3, q.s * 0.12), 0, 7); g.fill(); if (on > 0) rim(g, q.x, q.y, q.s * 1.2, '#FFDD55', 0.6 * on); }
}
// the A-frame ladder under the light box
function ladder(g, x, z, { h = 9.2, w = 1.5 } = {}) {
  for (const sd of [-1, 1]) for (const fz of [-1.4, 1.4]) cylinder(g, [x + sd * w * 0.62, FLOOR_Y, z + fz], [x + sd * w * 0.5, FLOOR_Y + h, z + fz * 0.15], 0.1, '#C9A64E', { n: 8, spec: 0.4 });
  for (let i = 1; i < 8; i++) { const u = i / 8, y = FLOOR_Y + h * u, fz = -1.4 + 1.25 * u; cylinder(g, [x - w * 0.56, y, z + fz], [x + w * 0.56, y, z + fz], 0.07, '#B8953F', { n: 6 }); }
  ab(g, [x - w * 0.6, FLOOR_Y + h, z - 0.5], [x + w * 0.6, FLOOR_Y + h + 0.2, z + 0.5], '#9E7E34');
}
// a dead fly on its back (cartoon: x for eyes, legs in the air), drawn at a screen point, s pixels per unit of the fly
function deadFly(g, x, y, s, rot = 0, { a = 1 } = {}) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); g.scale(s / 100, s / 100);
  g.fillStyle = 'rgba(30,20,10,0.22)'; g.beginPath(); g.ellipse(6, 10, 60, 30, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(214,228,238,0.6)'; g.strokeStyle = 'rgba(60,70,80,0.65)'; g.lineWidth = 2.5;
  for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(-2, sd * 26, 40, 15, sd * 0.4, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-30, sd * 18); g.lineTo(30, sd * 34); g.stroke(); }
  g.fillStyle = '#25252B'; g.beginPath(); g.ellipse(18, 0, 28, 18, 0, 0, 7); g.fill();
  g.strokeStyle = '#3C3C44'; g.lineWidth = 3; for (const dx of [8, 18, 28]) { g.beginPath(); g.moveTo(dx, -15); g.lineTo(dx, 15); g.stroke(); }
  g.fillStyle = '#2F2F36'; g.beginPath(); g.ellipse(-18, 0, 17, 16, 0, 0, 7); g.fill();
  g.fillStyle = '#8E2A22'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(-36, sd * 9, 9, 10, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#F2E9E0'; g.lineWidth = 2.6; for (const sd of [-1, 1]) { const cx = -36, cy = sd * 9; g.beginPath(); g.moveTo(cx - 5, cy - 5); g.lineTo(cx + 5, cy + 5); g.moveTo(cx + 5, cy - 5); g.lineTo(cx - 5, cy + 5); g.stroke(); }
  g.strokeStyle = '#141416'; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) { const x0 = -24 + i * 12; g.beginPath(); g.moveTo(x0, sd * 8); g.lineTo(x0 - 10 + i * 6, sd * 30); g.lineTo(x0 + 2 + i * 4, sd * 44); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(14, -7, 12, 5, 0, 0, 7); g.fill();
  g.restore();
}
// a flashlight beam on screen: a soft cone from (x0, y0) toward (x1, y1) and a bright spot there
function beam(g, x0, y0, x1, y1, r, a = 1) {
  if (a <= 0) return;
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha *= a;
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(255,246,214,0.55)'); gr.addColorStop(1, 'rgba(255,246,214,0.12)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(x0 + nx * r * 0.12, y0 + ny * r * 0.12); g.lineTo(x1 + nx * r, y1 + ny * r); g.lineTo(x1 - nx * r, y1 - ny * r); g.lineTo(x0 - nx * r * 0.12, y0 - ny * r * 0.12); g.closePath(); g.fill();
  const sp = g.createRadialGradient(x1, y1, 0, x1, y1, r * 1.3); sp.addColorStop(0, 'rgba(255,250,228,0.75)'); sp.addColorStop(1, 'rgba(255,250,228,0)'); g.fillStyle = sp; g.fillRect(x1 - r * 1.4, y1 - r * 1.4, r * 2.8, r * 2.8);
  g.restore();
}
function torch(g, x, y, s, rot) {  // the flashlight in a hand, screen space
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = '#2B2D33'; g.fillRect(-90, -16, 120, 32); g.fillStyle = '#4A4E58'; g.fillRect(30, -24, 34, 48);
  g.fillStyle = '#FFF4CC'; g.fillRect(62, -20, 6, 40);
  g.restore();
}

// ======================= YOU (rule 78: the sponsor's part is about the viewer): your room by day, your desk, your phone =======================
const YR = { x0: -9, x1: 17, z0: -16, back: 15, top: 12 };
const DAY_T = tex(700, 900, (x, w, h) => {  // the window by day (rule 63: a light room by default): sky, clouds, the town
  const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6FB4EA'); gr.addColorStop(0.75, '#BFE2F6'); gr.addColorStop(1, '#E6F3F8'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  const sg = x.createRadialGradient(560, 140, 10, 560, 140, 260); sg.addColorStop(0, 'rgba(255,250,220,0.95)'); sg.addColorStop(1, 'rgba(255,250,220,0)'); x.fillStyle = sg; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,0.92)';
  for (const [cx, cy, k] of [[160, 190, 1], [430, 300, 0.8], [250, 420, 0.6]]) for (const [dx, dy, r] of [[0, 0, 48], [46, -14, 40], [90, 4, 38], [-42, 8, 32]]) { x.beginPath(); x.arc(cx + dx * k, cy + dy * k, r * k, 0, 7); x.fill(); }
  const r = rng(12);
  for (let i = 0; i < 9; i++) { const bw = 60 + r() * 70, bh = 110 + r() * 230, bx = i * 80 - 20; x.fillStyle = ['#C9B8A6', '#B7C3CF', '#D8C7B2', '#A9B6C2'][i % 4]; x.fillRect(bx, h - bh, bw, bh); x.fillStyle = 'rgba(70,96,130,0.55)';
    for (let k = 0; k < 10; k++) if (r() < 0.6) x.fillRect(bx + 8 + (k % 3) * 18, h - bh + 14 + Math.floor(k / 3) * 30, 9, 14); }
  x.fillStyle = '#6E9A5A'; for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(i * 110 + 30, h - 10, 60 + r() * 30, 0, 7); x.fill(); }
});
const POSTER_T = tex(500, 680, (x, w, h) => {
  x.fillStyle = '#F2E4C8'; x.fillRect(0, 0, w, h); x.fillStyle = '#E26A3E'; x.beginPath(); x.arc(w / 2, 300, 170, 0, 7); x.fill();
  x.fillStyle = '#1D2A44'; x.font = sans(300, 900); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♞', w / 2, 300);
  x.fillStyle = '#1D2A44'; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) x.fillRect(50 + i * 50, 530 + j * 50, 50, 50);
});
function yourRoom(g, t, { e = EXPR.happy, you = true, phone = true, glow = 1 } = {}) {
  const E = B.E;
  g.fillStyle = '#E9DDCB'; g.fillRect(0, 0, W, H);
  if (E[2] < YR.back) tiled(g, [YR.x0, FLOOR_Y, YR.back], [YR.x1 - YR.x0, 0, 0], [0, YR.top - FLOOR_Y, 0], { color: '#E4D3B8', grout: 'rgba(120,90,60,0.07)', tu: 1.4, tv: 99, lw: 5,
    light: g2 => { const q = B.project(-2.5, 6, YR.back); if (q.z > 1) { const gr = g2.createRadialGradient(q.x, q.y, 10, q.x, q.y, q.s * 12); gr.addColorStop(0, 'rgba(255,250,232,0.55)'); gr.addColorStop(1, 'rgba(255,250,232,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, W, H); } } });
  if (E[0] > YR.x0) tiled(g, [YR.x0, FLOOR_Y, YR.z0], [0, 0, YR.back - YR.z0], [0, YR.top - FLOOR_Y, 0], { color: '#D6C3A6', grout: 'rgba(120,90,60,0.06)', tu: 1.4, tv: 99, lw: 5 });
  if (E[0] < YR.x1) tiled(g, [YR.x1, FLOOR_Y, YR.back], [0, 0, YR.z0 - YR.back], [0, YR.top - FLOOR_Y, 0], { color: '#D6C3A6', grout: 'rgba(120,90,60,0.06)', tu: 1.4, tv: 99, lw: 5 });
  if (E[1] > FLOOR_Y) tiled(g, [YR.x0, FLOOR_Y, YR.z0], [YR.x1 - YR.x0, 0, 0], [0, 0, YR.back - YR.z0], { color: '#B8865A', grout: 'rgba(0,0,0,0.14)', tu: 30, tv: 1.0,
    light: g2 => pool(g2, B, -2.5, FLOOR_Y + 0.02, 9, 7, '#FFF4DA', 0.35) });
  // the window (left of the desk) with the town by day, its frame and sill; the poster; the shelf with books and a plant
  ab(g, [-6.2, 1.6, YR.back - 0.25], [1.2, 10.4, YR.back], '#F4EEE4');
  texQuad(g, DAY_T, [-5.8, 10.0, YR.back - 0.27], [0.8, 10.0, YR.back - 0.27], [-5.8, 2.0, YR.back - 0.27]);
  ab(g, [-2.62, 2.0, YR.back - 0.35], [-2.38, 10.0, YR.back - 0.28], '#F4EEE4'); ab(g, [-5.8, 5.9, YR.back - 0.35], [0.8, 6.1, YR.back - 0.28], '#F4EEE4');
  ab(g, [-6.6, 1.3, YR.back - 1.1], [1.6, 1.6, YR.back], '#EFE7DA');
  texQuad(g, POSTER_T, [3.2, 9.6, YR.back - 0.05], [6.6, 9.6, YR.back - 0.05], [3.2, 5.0, YR.back - 0.05]);
  ab(g, [8.6, 6.0, YR.back - 1.4], [15.2, 6.3, YR.back], '#6B4A30');
  const r = rng(5); let bx = 8.9;
  for (let i = 0; i < 11; i++) { const bw = 0.35 + r() * 0.3, bh = 1.3 + r() * 0.9; ab(g, [bx, 6.3, YR.back - 1.2], [bx + bw, 6.3 + bh, YR.back - 0.2], ['#C2563A', '#3E6D8E', '#E3B04B', '#5E8A5A', '#8E5A9E', '#D9D2C2'][i % 6]); bx += bw + 0.04; }
  lathe(g, 13.8, YR.back - 0.8, [[6.3, 0.5, 0.5], [7.3, 0.62, 0.62]], '#D9744A', { n: 16 });
  lathe(g, 13.8, YR.back - 0.8, [[7.2, 0.5, 0.5], [7.9, 1.0, 1.0], [8.8, 0.85, 0.85], [9.5, 0.2, 0.2]], '#4E8A4A', { n: 16 });
  // the desk, its lamp and a mug
  ab(g, [-1.2, FLOOR_Y, 6.0], [-0.6, -0.55, 9.0], '#4A3524'); ab(g, [8.6, FLOOR_Y, 6.0], [9.2, -0.55, 9.0], '#4A3524');
  if (you) seated(g, B, 'you', e, t, { x: 4, z: 9.6, face: -1 });
  ab(g, [-1.6, -0.75, 5.4], [9.6, -0.35, 9.3], '#7A5638', { spec: 0.2 });
  ab(g, [-1.4, FLOOR_Y, 5.6], [9.4, -0.75, 5.9], '#5C412B');
  lathe(g, 8.2, 7.6, [[-0.35, 0.7, 0.7], [-0.2, 0.6, 0.6]], '#2B2B30', { n: 16 });
  cylinder(g, [8.2, -0.2, 7.6], [7.4, 2.6, 7.9], 0.08, '#2B2B30', { n: 8 });
  lathe(g, 7.2, 7.9, [[1.9, 0.9, 0.9], [2.7, 0.35, 0.35]], '#E8B24A', { n: 18 });
  { const q = B.project(7.2, 1.85, 7.9); if (q.z > 0.5) rim(g, q.x, q.y + q.s * 0.6, q.s * 4, '#FFE2B0', 0.3); }
  lathe(g, 0.4, 7.0, [[-0.35, 0.42, 0.42], [0.55, 0.45, 0.45]], '#E6E2DA', { n: 16 });
  if (you && phone) {  // your phone in your hands, its back to us; the screen lights your face
    const c = [4, 0.95, 7.9];
    obox(g, c, [0.66, 1.2, 0.07], '#17181D', { rx: -0.55 }, { spec: 0.6 });
    const cb = B.project(4.3, 1.75, 7.6); if (cb.z > 0.5) { g.fillStyle = '#2C2E35'; g.beginPath(); g.roundRect(cb.x - cb.s * 0.25, cb.y - cb.s * 0.2, cb.s * 0.5, cb.s * 0.4, cb.s * 0.08); g.fill(); }
    useSkin(g, 'you');
    for (const sd of [-1, 1]) { const q = B.project(4 + sd * 0.72, 0.55, 7.75); if (q.z > 0.5) hand(g, q.x, q.y, q.s * 0.3); }
    const hp = B.project(4, 3.1, 9.6);
    if (hp.z > 0.5) { g.save(); g.globalCompositeOperation = 'screen'; const gr = g.createRadialGradient(hp.x, hp.y + hp.s * 0.4, 10, hp.x, hp.y + hp.s * 0.4, hp.s * 2.6); gr.addColorStop(0, `rgba(255,232,200,${0.16 * glow})`); gr.addColorStop(1, 'rgba(255,214,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore(); }
  }
  lowKey(g, { cy: H * 0.45, a: 0.08 });
}

// ---------- the phone screen: the game's art as it is, cover-fitted; our marks over it in our style (rule 56): a ring round
// what is said, the tap, the item flying into its basket and the basket's count going up ----------
const SW = 900, SH = 1844, SCR = makeCanvas(SW, SH);
const fitOf = img => { const s = Math.max(SW / img.width, SH / img.height); return { s, dx: (SW - img.width * s) / 2, dy: (SH - img.height * s) / 2 }; };
const toScr = (img, x, y) => { const f = fitOf(img); return [x * f.s + f.dx, y * f.s + f.dy]; };
function paintScreen({ img, img2 = null, swipe = 0, rings = [], tap = null, fly = null, count = null, slots = null, dim = 0 } = {}) {
  const x = SCR.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = '#F4DDBE'; x.fillRect(0, 0, SW, SH);
  const put = (im, ox) => { const f = fitOf(im); x.drawImage(im, ox + f.dx, f.dy, im.width * f.s, im.height * f.s); };
  const sw = ease.inOut(clamp(swipe));
  put(img, -sw * SW); if (img2 && sw > 0) put(img2, (1 - sw) * SW);
  const f = fitOf(img);
  x.save(); x.translate(-sw * SW, 0);  // our marks belong to the first picture and slide out with it
  if (fly && fly.u > 0) {  // the item lifts out of the room and flies into its basket
    const [sx, sy] = toScr(img, fly.sx, fly.sy), [tx, ty] = toScr(img, fly.tx, fly.ty), r = fly.r * f.s, u = clamp(fly.u);
    const gr = x.createRadialGradient(sx, sy, 0, sx, sy, r * 1.15); gr.addColorStop(0, fly.fill || '#E2BE92'); gr.addColorStop(0.8, rgba(fly.fill || '#E2BE92', 0.9)); gr.addColorStop(1, rgba(fly.fill || '#E2BE92', 0));
    x.fillStyle = gr; x.beginPath(); x.arc(sx, sy, r * 1.15, 0, 7); x.fill();
    if (u < 1) {
      const e = ease.inOut(u), px = lerp(sx, tx, e), py = lerp(sy, ty, e) - Math.sin(PI * e) * 260, k = lerp(1.25, 0.45, e) * (u < 0.15 ? lerp(1, 1.25, u / 0.15) / 1.25 * 1.25 : 1);
      x.save(); x.translate(px, py); x.rotate(e * 0.6); x.scale(k, k);
      x.shadowColor = 'rgba(0,0,0,0.35)'; x.shadowBlur = 30; x.shadowOffsetY = 14;
      x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(0, 0, r + 10, 0, 7); x.fill(); x.shadowColor = 'transparent';
      x.beginPath(); x.arc(0, 0, r, 0, 7); x.clip();
      x.drawImage(img, f.dx - sx, f.dy - sy, img.width * f.s, img.height * f.s);
      x.restore();
    }
  }
  for (const [ix, iy, rw, rh, u, col] of rings) {
    if (u <= 0) continue;
    const [cx, cy] = toScr(img, ix, iy), k = lerp(1.22, 1, ease.out(clamp(u * 3)));
    x.save(); x.globalAlpha = clamp(u * 4); x.strokeStyle = col || GOLD; x.lineWidth = 14; x.shadowColor = 'rgba(0,0,0,0.35)'; x.shadowBlur = 0; x.shadowOffsetY = 6;
    x.beginPath(); x.roundRect(cx - rw * f.s * k / 2, cy - rh * f.s * k / 2, rw * f.s * k, rh * f.s * k, 26); x.stroke(); x.restore();
  }
  if (count) {  // the basket's count goes up: the game's own tab, its next number
    const [cx, cy] = toScr(img, count.x, count.y), w = 104 * f.s, h = 44 * f.s, u = clamp(count.u);
    if (u > 0) {
      const k = lerp(1.35, 1, ease.back(clamp(u * 2.5)));
      x.save(); x.translate(cx, cy); x.scale(k, k);
      x.fillStyle = '#FBF2E2'; x.strokeStyle = '#5E4128'; x.lineWidth = 4; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, 10); x.fill(); x.stroke();
      x.fillStyle = '#4A3220'; x.font = `800 ${Math.round(32 * f.s)}px Rubik`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(count.text, 0, 2);
      x.restore();
      if (u < 0.6) { x.save(); x.globalAlpha = 1 - u / 0.6; x.strokeStyle = LIME; x.lineWidth = 8; x.beginPath(); x.arc(cx, cy, 40 + u * 140, 0, 7); x.stroke(); x.restore(); }
    }
  }
  if (slots && slots.u > 0) {  // our mark on the game's spare slots: they light up red one by one ("or the slots fill up")
    const n = slots.xs.length;
    for (let i = 0; i < n; i++) {
      const v = clamp(slots.u * n - i); if (v <= 0) break;
      const [cx, cy] = toScr(img, slots.xs[i], slots.y), r = slots.s * f.s / 2, k = lerp(1.35, 1, ease.back(clamp(v * 1.6)));
      x.save(); x.translate(cx, cy); x.scale(k, k); x.globalAlpha = clamp(v * 3);
      x.fillStyle = 'rgba(232,65,58,0.5)'; x.strokeStyle = RED; x.lineWidth = 9;
      x.beginPath(); x.roundRect(-r, -r, 2 * r, 2 * r, 16); x.fill(); x.stroke(); x.restore();
    }
  }
  if (tap && tap.u > 0 && tap.u < 1) {  // the touch: a white ring that opens and fades
    const [cx, cy] = toScr(img, tap.x, tap.y), u = tap.u;
    x.save(); x.globalAlpha = 1 - u; x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.arc(cx, cy, 34 * (1 - u * 0.5), 0, 7); x.fill();
    x.strokeStyle = '#FFFFFF'; x.lineWidth = 10; x.beginPath(); x.arc(cx, cy, 40 + u * 120, 0, 7); x.stroke(); x.restore();
  }
  x.restore();
  if (dim > 0) { x.fillStyle = `rgba(0,0,0,${dim})`; x.fillRect(0, 0, SW, SH); }
  return SCR;
}
// the phone held in your hand, first person (from `nobrilliant`): the sleeve from below, the palm, the fingers round the edge
const PHW = 1.25, PHH = 2.56;
function phoneInHand(g, t, img, c, R, { night = false, keep = [], thumbY = -1.05 } = {}) {  // keep: [u0, v0, u1, v1, kind, label] on the screen, 0..1; thumbY: the right thumb's height on the phone
  const Rr = { rx: R.rx + Math.sin(t * 1.1) * 0.012, ry: R.ry + Math.sin(t * 0.8) * 0.018, rz: R.rz || 0 };
  const F = (x, y, z) => { const p = rot3([x, y, z], Rr); return [c[0] + p[0], c[1] + p[1], c[2] + p[2]]; };
  const skin = night ? '#C9A592' : SKIN2.base, skinD = night ? '#A9806E' : SKIN2.shade, sleeve = '#2A2D36';
  cylinder(g, F(0.5, -5.2, 1.5), F(0.15, -2.3, 0.45), 0.62, sleeve);
  obox(g, F(0.05, -1.55, 0.3), [1.05, 1.0, 0.2], skinD, Rr);
  obox(g, F(0, 0, 0.06), [PHW + 0.07, PHH + 0.08, 0.06], '#121418', Rr, { spec: 0.6 });
  { const q = B.project(...F(0, 0, 0)); if (q.z > 0.5) { g.save(); g.globalCompositeOperation = 'screen'; const gr = g.createRadialGradient(q.x, q.y, 10, q.x, q.y, q.s * 4.2); gr.addColorStop(0, 'rgba(255,214,170,0.3)'); gr.addColorStop(1, 'rgba(255,214,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore(); } }
  texQuad(g, img, F(-PHW, PHH, -0.002), F(PHW, PHH, -0.002), F(-PHW, -PHH, -0.002), { under: false });
  for (const [u0, v0, u1, v1, kind, label] of keep) {
    const q = [[u0, v0], [u1, v0], [u0, v1], [u1, v1]].map(([u, v]) => B.project(...F(lerp(-PHW, PHW, u), lerp(PHH, -PHH, v), -0.002)));
    if (q.every(p => p.z > 0.5)) { const xs = q.map(p => p.x), ys = q.map(p => p.y); qaRect(g, Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), kind, label); }
  }
  for (const y of [-0.15, -0.75, -1.35]) obox(g, F(-PHW - 0.1, y, 0.02), [0.16, 0.24, 0.17], skin, Rr);
  obox(g, F(PHW - 0.02, thumbY, -0.1), [0.2, 0.5, 0.14], skin, { ...Rr, rz: (Rr.rz || 0) - 0.35 });
}
function adTag(g, a = 1) { plate(g, 'AD', 96, 146, { color: '#16161E', size: 26, a: a * 0.92, rot: 0 }); }

// ======================= THE COVER (rules 28, 10): Fischer in his chair, staring at us; the X-ray window over the seat, the
// column and the base: what the scientists looked at. The last frame of the film is this one =======================
const HOOK_K = { yaw: -0.22, pitch: 0.06, dist: 11.4, fov: 1500, cy: H * 0.5, target: [4, 0.6, 4.4] };
function hookRect() {
  const a = B.project(4 - 2.75, 0.55, 4.3), b = B.project(4 + 2.75, 0.55, 4.3), c = B.project(4, FLOOR_Y - 0.15, 4.6);
  return [Math.min(a.x, b.x) - 30, a.y, Math.max(a.x, b.x) + 30, c.y + 40];
}
function hookSet(g, t, { e = STARE, win = 1, flash = 0 } = {}) {
  stageRoom(g, t, { rows: false });
  spotCone(g, B, { top: [4, 14, 4.4], base: [4, FLOOR_Y, 4.4], r0: 0.8, r1: 4.6, color: '#FFF0D6', a: 0.14, dust: 30, t });
  eames(g, 4, 4.8, { face: -1 });
  const hp = actor(g, B, 'fischer72', { x: 4, y: 3.1, z: 4.3, e, t, face: -1, follow: 0.6 });
  if (hp) rim(g, hp.x - hp.s * 0.9, hp.y - hp.s * 0.4, hp.s * 2.2, '#FFE2B0', 0.25);
  const R = hookRect();
  if (win > 0) xrayWin(g, t, R, g2 => eames(g2, 4, 4.8, { face: -1, xr: 1 }), { a: win });
  if (flash > 0) flashTint(g, '#E8FDFF', flash);
  return { hp, R };
}

// ======================= MARKS, THE CLAIM, THE SEARCH =======================
// a polyline drawn up to u (0..1) of its length
function partial(g, pts, u) {
  const L = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(l); tot += l; }
  let rem = clamp(u) * tot; g.moveTo(...pts[0]);
  for (let i = 1; i < pts.length && rem > 0; i++) { const k = Math.min(1, rem / L[i - 1]); g.lineTo(lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)); rem -= L[i - 1]; }
}
function checkMark(g, x, y, s, u) {  // the lime tick next to a plate, drawn as it lands
  if (u <= 0) return;
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
  const pts = [[-30, 0], [-8, 24], [34, -30]];
  g.strokeStyle = '#0B0B10'; g.lineWidth = 26; g.beginPath(); partial(g, pts, u); g.stroke();
  g.strokeStyle = LIME; g.lineWidth = 15; g.beginPath(); partial(g, pts, u); g.stroke();
  g.restore();
}
function crossMark(g, x, y, s, u) {  // the red X over a plate (rule 57), two strokes
  if (u <= 0) return;
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round';
  for (const [pts, k] of [[[[-30, -30], [30, 30]], clamp(u * 2)], [[[30, -30], [-30, 30]], clamp(u * 2 - 1)]]) {
    if (k <= 0) continue;
    g.strokeStyle = '#0B0B10'; g.lineWidth = 28; g.beginPath(); partial(g, pts, k); g.stroke();
    g.strokeStyle = RED; g.lineWidth = 17; g.beginPath(); partial(g, pts, k); g.stroke();
  }
  g.restore();
}
// a suspect: a thick red ring with four ticks over a thing in the set (screen point, radius), popping in at t0
function suspect(g, x, y, r, t, t0, a = 1) {
  if (t < t0 || a <= 0) return;
  const k = lerp(1.7, 1, ease.out(clamp((t - t0) / 0.22))), al = a * clamp((t - t0) / 0.1), R = r * k;
  g.save(); g.globalAlpha *= al; g.lineCap = 'round';
  for (const [col, lw] of [['rgba(10,10,16,0.55)', 20], [RED, 11]]) {
    g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(x, y, R, 0, 7);
    for (let i = 0; i < 4; i++) { const an = i * PI / 2 + PI / 4 + t * 0.4, c = Math.cos(an), sn = Math.sin(an); g.moveTo(x + c * R * 0.72, y + sn * R * 0.72); g.lineTo(x + c * R * 1.22, y + sn * R * 1.22); }
    g.stroke();
  }
  const p = (t - t0) % 0.9 / 0.9; g.globalAlpha *= 1 - p; g.strokeStyle = RED; g.lineWidth = 5; g.beginPath(); g.arc(x, y, R * (1 + p * 0.5), 0, 7); g.stroke();
  g.restore();
}
// the claim as a cartoon: "electronics" (cyan waves coming down from the lights) and "chemicals" (green fumes) on his head
function wavesOn(g, t, hq) {
  const { x, y } = hq, s = hq.s;
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.9 + i / 4) % 1, r = lerp(s * 6.5, s * 1.4, u);
    g.globalAlpha = Math.sin(PI * u) * 0.9; g.strokeStyle = XR; g.lineWidth = 10; g.shadowColor = XR; g.shadowBlur = 18;
    g.beginPath(); g.arc(x, y - s * 0.2, r, -PI * 0.82, -PI * 0.18); g.stroke();
  }
  g.shadowBlur = 0;
  for (let i = 0; i < 3; i++) {
    const ox = x + (i - 1) * s * 2.6, u = (t * 0.55 + i * 0.33) % 1;
    g.globalAlpha = 0.6 * Math.sin(PI * u); g.strokeStyle = '#86E36A'; g.lineWidth = 16; g.beginPath();
    for (let j = 0; j <= 24; j++) { const v = j / 24 * (0.35 + 0.65 * u), yy = lerp(y + s * 4.8, y + s * 0.6, v), xx = lerp(ox, x + (i - 1) * s * 0.5, v) + Math.sin(v * 10 + t * 5 + i * 2) * s * 0.3; j ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
    g.stroke();
  }
  g.globalAlpha = 0.95; g.fillStyle = GOLD;  // the dizzy stars
  for (let i = 0; i < 3; i++) {
    const an = t * 4 + i * 2.1, sx = x + Math.cos(an) * s * 1.35, sy = y - s * 1.25 + Math.sin(an) * s * 0.32, rr = s * 0.2;
    g.beginPath(); for (let k = 0; k < 10; k++) { const r2 = k % 2 ? rr * 0.45 : rr, a2 = -PI / 2 + k * PI / 5; g.lineTo(sx + Math.cos(a2) * r2, sy + Math.sin(a2) * r2); } g.closePath(); g.fill();
  }
  g.restore();
}
// "tested scrapings for chemicals": the chemist holds up the vial with the scrapings from the chair (dark flakes at its
// bottom) and looks at it; the frame cuts his bust (rule 82)
function chemistVial(g, t, { e = EXPR.focus } = {}) {
  actor(g, B, 'chemist', { x: 4.3, y: 4.8, z: 9.9, e, t, face: -1, follow: 0.3 });
  const vx = 2.3, vy = 3.3, vz = 9.1;
  lathe(g, vx, vz, [[vy - 0.75, 0.17, 0.17], [vy + 0.62, 0.17, 0.17], [vy + 0.7, 0.21, 0.21]], '#D5ECF3', { n: 18, a: 0.45 });
  const qb = B.project(vx, vy - 0.58, vz);
  if (qb.z > 0.5) {
    const r = qb.s * 0.15, rr = rng(4);
    g.fillStyle = 'rgba(58,46,38,0.9)'; g.beginPath(); g.ellipse(qb.x, qb.y, r, r * 1.1, 0, 0, 7); g.fill();
    g.fillStyle = '#2A221D'; for (let i = 0; i < 9; i++) g.fillRect(qb.x + (rr() - 0.5) * r * 1.4, qb.y - r * 1.3 + rr() * r * 1.6, 4 + rr() * 5, 3 + rr() * 3);
    const qt = B.project(vx + 0.08, vy + 0.4, vz - 0.1); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(qt.x, qt.y, Math.max(3, qt.s * 0.04), qt.s * 0.6);
  }
  const qh = B.project(vx, vy - 0.95, vz - 0.05); useSkin(g, 'chemist'); if (qh.z > 0.5) hand(g, qh.x, qh.y, qh.s * 0.3);
}
// the lab's verdict: a strip of chart paper, the pen draws a flat line (no peak: nothing found)
function gcCard(g, t, t0, { y = 380 } = {}) {
  if (t < t0) return;
  const k = ease.out(clamp((t - t0) / 0.25)), w = 820, h = 210;
  g.save(); g.globalAlpha *= k; g.translate(W / 2, y + (1 - k) * -50);
  g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
  g.fillStyle = '#F6F1E4'; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(214,96,74,0.28)'; g.lineWidth = 2; g.beginPath();
  for (let xx = -w / 2 + 40; xx < w / 2; xx += 40) { g.moveTo(xx, -h / 2); g.lineTo(xx, h / 2); }
  for (let yy = -h / 2 + 35; yy < h / 2; yy += 35) { g.moveTo(-w / 2, yy); g.lineTo(w / 2, yy); }
  g.stroke();
  const u = clamp((t - t0 - 0.1) / 1.1), x0 = -w / 2 + 30, px = x0 + u * (w - 60);
  g.strokeStyle = '#1B2A6B'; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath();
  for (let xx = x0; xx <= px; xx += 6) { const yy = 55 + Math.sin(xx * 0.31) * 1.6 + Math.sin(xx * 0.07) * 1.4; xx === x0 ? g.moveTo(xx, yy) : g.lineTo(xx, yy); }
  g.stroke();
  if (u < 1) { g.fillStyle = '#2A2E36'; g.fillRect(px - 4, 14, 8, 30); g.beginPath(); g.moveTo(px - 8, 44); g.lineTo(px + 8, 44); g.lineTo(px, 56); g.fill(); }
  g.restore();
  plate(g, 'GAS CHROMATOGRAPHY', W / 2, y - h / 2 - 48, { color: BLUE, size: 40, rot: 0, a: k });
}
// the engineer at the open hatch, close: his head under the box, the light out of it on his face, the torch in his hand
function engineerUp(g, t, { e = EXPR.focus, torchOn = 1 } = {}) {
  const hp = actor(g, B, 'engineer', { x: 10.3, y: 10.0, z: -0.4, e, t, face: -1, follow: 0.4 });
  if (!hp) return null;
  g.save(); g.globalCompositeOperation = 'screen';
  const lx = hp.x - hp.s * 0.8, ly = hp.y - hp.s * 1.1, gr = g.createRadialGradient(lx, ly, 10, lx, ly, hp.s * 2.8);
  gr.addColorStop(0, 'rgba(255,232,180,0.4)'); gr.addColorStop(1, 'rgba(255,232,180,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
  const hq = B.project(8.8, 10.4, -0.9), aim = B.project(7.6, 11.6, 0.5);
  if (hq.z > 0.5 && aim.z > 0.5) {
    const rot = Math.atan2(aim.y - hq.y, aim.x - hq.x), sc = hq.s / 110;
    beam(g, hq.x + Math.cos(rot) * 68 * sc, hq.y + Math.sin(rot) * 68 * sc, aim.x, aim.y, hq.s * 0.9, 0.8 * torchOn);
    g.save(); g.strokeStyle = '#E4E7EA'; g.lineCap = 'round'; g.lineWidth = hq.s * 0.62; g.beginPath(); g.moveTo(hp.x - hp.s * 1.6, hp.y + hp.s * 2.6); g.quadraticCurveTo(hq.x - hq.s * 0.4, hq.y + hq.s * 1.4, hq.x + hq.s * 0.1, hq.y + hq.s * 0.3); g.stroke(); g.restore();
    torch(g, hq.x, hq.y, sc, rot);
    useSkin(g, 'engineer'); hand(g, hq.x - Math.cos(rot) * 18 * sc, hq.y - Math.sin(rot) * 18 * sc, hq.s * 0.3);
  }
  return hp;
}
// first person on the ladder: your hand (his, here) with the torch from the bottom right, the beam on a point of the set
function povTorch(g, t, aim, { a = 1, k = 1 } = {}) {
  const q = B.project(...aim); if (q.z <= 0.5) return;
  const hx = W * 0.8 + Math.sin(t * 1.3) * 10, hy = H * 0.83 + Math.cos(t * 1.1) * 8, rot = Math.atan2(q.y - hy, q.x - hx), sc = 2.2 * k;
  beam(g, hx + Math.cos(rot) * 68 * sc, hy + Math.sin(rot) * 68 * sc, q.x, q.y, 180 * k, 0.85 * a);
  g.save(); g.lineCap = 'round';
  g.strokeStyle = '#DADDE1'; g.lineWidth = 170 * k; g.beginPath(); g.moveTo(W + 160, H + 260); g.lineTo(hx + 60, hy + 70); g.stroke();
  g.strokeStyle = '#B9BEC4'; g.lineWidth = 12; g.beginPath(); g.moveTo(hx + 10, hy + 150); g.lineTo(hx + 150, hy + 10); g.stroke();
  g.restore();
  torch(g, hx, hy, sc, rot);
  useSkin(g, 'engineer'); hand(g, hx - Math.cos(rot) * 16 * sc, hy - Math.sin(rot) * 16 * sc, 70 * k);
}
// inside the light box, close (its own set, 1 unit = 1 cm): the top of the frosted panel with its dust, a tube across the
// top of the frame, the torch's circle, the two dead flies (the answer)
const FLIES = [[3.0, 3.6, 0.5], [5.5, 4.8, 2.6]];
function insideBox(g, t, { spot = 1 } = {}) {
  g.fillStyle = '#0C0D10'; g.fillRect(0, 0, W, H);
  tiled(g, [-14, 0, -12], [34, 0, 0], [0, 0, 30], { color: '#7A7872', grout: 'rgba(0,0,0,0.22)', tu: 1.3, tv: 1.3, lw: 2 });
  const r = rng(9); g.fillStyle = 'rgba(46,38,30,0.6)';
  for (let i = 0; i < 320; i++) { const q = B.project(-5 + r() * 18, 0.01, -3 + r() * 14), d = 0.03 + r() * 0.09; if (q.z > 0.5) g.fillRect(q.x, q.y, Math.max(1.5, q.s * d), Math.max(1.5, q.s * d)); }
  const c = B.project(4.3, 0, 4.3);
  if (c.z > 0.5 && spot > 0) {
    g.save(); g.globalCompositeOperation = 'screen'; const R = c.s * 4.8 * (0.55 + 0.45 * spot);
    const gr = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, R); gr.addColorStop(0, `rgba(255,240,200,${0.6 * spot})`); gr.addColorStop(0.7, `rgba(255,240,200,${0.22 * spot})`); gr.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
  }
  for (const [x, z, rot] of FLIES) { const q = B.project(x, 0.02, z); if (q.z > 0.5) deadFly(g, q.x, q.y, q.s * 1.15, rot); }
  cylinder(g, [-14, 2.6, 8.2], [20, 2.6, 8.2], 1.3, '#DCDAD2', { n: 16, amb: 0.75 });
  lowKey(g, { cy: c.y, a: 0.4 });
  beam(g, W * 1.02, H * 1.06, c.x, c.y, c.s * 2.4, 0.45 * spot);
}
// the game's icon (the store's own) on a white tile, with its name under it
function iconCard(g, x, y, t, t0, { size = 300 } = {}) {
  if (t < t0) return;
  const k = lerp(1.25, 1, ease.back(clamp((t - t0) / 0.3))), a = clamp((t - t0) / 0.12);
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(k, k);
  g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 40; g.shadowOffsetY = 18;
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.roundRect(-size / 2 - 12, -size / 2 - 12, size + 24, size + 24, 76); g.fill();
  g.shadowColor = 'transparent';
  g.beginPath(); g.roundRect(-size / 2, -size / 2, size, size, 66); g.clip();
  g.drawImage(AMO_ICON, -size / 2, -size / 2, size, size);
  g.restore();
  badge(g, 'AMOCHIROOM PUZZLE', x, y + size / 2 + 92, { color: PEACH, size: 46, sub: 'ROOM SORT', a, scale: k });
}

// ======================= THE TITLE: 24 years of Soviet world champions (1948-1972) =======================
// A gallery wall: five frames, one per Soviet champion, with the year he took the title. We do not draw their faces:
// each frame holds a dark silhouette, the name plate says who (Wikipedia, WCC 1972: "a 24-year monopoly").
const CHAMPS = [['BOTVINNIK', '1948'], ['SMYSLOV', '1957'], ['TAL', '1960'], ['PETROSIAN', '1963'], ['SPASSKY', '1969']];
const GAL = { z: 12, x0: -3, dx: 4.6, y: 5.6, fw: 1.5, fh: 1.9 };
const SIL_T = tex(300, 380, (x, w, h) => {
  const gr = x.createRadialGradient(w / 2, h * 0.36, 20, w / 2, h * 0.45, h * 0.75); gr.addColorStop(0, '#6A7386'); gr.addColorStop(1, '#22262F'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  x.fillStyle = '#0E1015'; x.beginPath(); x.ellipse(w / 2, h * 0.37, 64, 80, 0, 0, 7); x.fill();
  x.fillRect(w / 2 - 36, h * 0.5, 72, 70); x.beginPath(); x.ellipse(w / 2, h * 1.04, 150, 130, 0, Math.PI, 0); x.fill();
});
const NAME_T = ([n, y]) => once('champ:' + n, 400, 130, (x, w, h) => {
  x.fillStyle = '#EFE6D2'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8A6A2A'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#1E1A16'; x.font = `900 ${n.length > 8 ? 46 : 54}px Rubik`; x.fillText(n, w / 2, 50);
  x.fillStyle = '#B3261E'; x.font = '800 34px Rubik'; x.fillText('USSR · ' + y, w / 2, 100);
});
function gallery(g, t, { lit = 5 } = {}) {
  const E = B.E, z = GAL.z;
  g.fillStyle = '#120F0E'; g.fillRect(0, 0, W, H);
  if (E[2] < z) tiled(g, [-12, FLOOR_Y, z], [40, 0, 0], [0, 16, 0], { color: '#5A1F22', grout: 'rgba(0,0,0,0.12)', tu: 1.2, tv: 99, lw: 4 });
  if (E[1] > FLOOR_Y) tiled(g, [-12, FLOOR_Y, -10], [40, 0, 0], [0, 0, z + 10], { color: '#3A2A20', grout: 'rgba(0,0,0,0.14)', tu: 30, tv: 1.0 });
  ab(g, [-12, 1.6, z - 0.2], [28, 1.9, z], '#2B1214');                       // the dado rail
  for (let i = 0; i < CHAMPS.length; i++) {
    const cx = GAL.x0 + i * GAL.dx, cy = GAL.y, on = clamp(lit - i);
    // the picture light's pool on the wall, the frame, the silhouette, the name plate
    const q = B.project(cx, cy + 1.2, z - 0.05);
    if (q.z > 0.5 && on > 0) { const gr = g.createRadialGradient(q.x, q.y, 4, q.x, q.y + q.s * 1.2, q.s * 3.4); gr.addColorStop(0, `rgba(255,214,150,${0.55 * on})`); gr.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    ab(g, [cx - GAL.fw - 0.22, cy - GAL.fh - 0.22, z - 0.24], [cx + GAL.fw + 0.22, cy + GAL.fh + 0.22, z - 0.02], '#B08A3E');
    texQuad(g, SIL_T, [cx - GAL.fw, cy + GAL.fh, z - 0.26], [cx + GAL.fw, cy + GAL.fh, z - 0.26], [cx - GAL.fw, cy - GAL.fh, z - 0.26]);
    texQuad(g, NAME_T(CHAMPS[i]), [cx - 1.25, cy - GAL.fh - 0.55, z - 0.06], [cx + 1.25, cy - GAL.fh - 0.55, z - 0.06], [cx - 1.25, cy - GAL.fh - 1.36, z - 0.06]);
    cylinder(g, [cx - 0.9, cy + GAL.fh + 0.55, z - 0.5], [cx + 0.9, cy + GAL.fh + 0.55, z - 0.5], 0.12, '#C9A869', { n: 10 });
    ab(g, [cx - 0.06, cy + GAL.fh + 0.3, z - 0.5], [cx + 0.06, cy + GAL.fh + 0.6, z - 0.02], '#8E7444');
  }
  lowKey(g, { cy: H * 0.45, a: 0.3 });
}

// ======================= THE FILM =======================
export async function build(T) {
  const s = id => T.s(id), en = id => T.e(id), w = (id, k) => T.w(id, k).s, we = (id, k) => T.w(id, k).e;
  const cues = [];
  const cue = (t, id, gain = 1) => cues.push({ t: +Math.max(0, t).toFixed(3), id, gain });
  const shots = [];
  const shot = (a, draw, o = {}) => shots.push({ a, draw, grade: 'neutral', trans: 'cut', noJump: true, ...o });
  const len = sh => sh.b - sh.a + 0.35;
  const K = (yaw, pitch, dist, target, o = {}) => ({ yaw, pitch, dist, fov: 1500, cy: H * 0.5, target, ...o });
  const KE = (E, Tg, o = {}) => { const d = [E[0] - Tg[0], E[1] - Tg[1], E[2] - Tg[2]], dist = Math.hypot(...d); return K(Math.atan2(d[0], -d[2]), Math.asin(d[1] / dist), dist, Tg, o); };
  const lin = x => x, glide = x => 0.35 * x + 0.65 * ease.inOut(x);
  const cam = (lt, t, sh, A, Bk, e = glide, o = {}) => rig(B, lt, [[0, A], [len(sh), Bk]], { t, e, ...o });
  const popW = (t, t0) => ({ scale: lerp(1.2, 1, ease.back(clamp((t - t0) / 0.25))) });
  const kick = (t, t0, k = 6) => t >= t0 ? Math.exp(-(t - t0) * k) : 0;
  const after = (t, t0) => t >= t0;
  const EX = { worried: { ...EXPR.worried }, shock: { ...EXPR.shock }, sad: { ...EXPR.sad, look: [0, 0.5] }, focus: { ...EXPR.focus }, happy: { ...EXPR.happy, lid: 0.08 },
    dizzy: { ...EXPR.worried, look: [0.4, -0.5], lid: 0.3 }, deadpan: { ...EXPR.tired, lid: 0.45, look: [0, 0], curve: -0.1 }, smug: { ...EXPR.smug, lid: 0.3 } };

  // ---------- the times (word marks of the narration) ----------
  // the hook, the author's wish 1.12 («фишер настолько силен что пришлось заиксреить стул»):
  // "Bobby Fischer was so strong, | the Soviets had his chair X-rayed." — a cut on "the Soviets", the X-ray on "X-rayed"
  const strongT = w('hook', 4), h2A = w('hook', 5) - 0.08, xrT = w('hook', 10);
  const b2A = s('bait2') - 0.05, cantT = w('bait2', 1), bobT = w('bait2', 3);
  const plA = s('place') - 0.05, yearT = w('place', 1);
  const leA = s('lead') - 0.05, threeT = w('lead', 2), upT = w('lead', 4), sovA = w('lead', 7) - 0.12;
  const heA = s('held') - 0.05, titleT = w('held', 5), yearsT = w('held', 7);
  const clA = s('claim') - 0.05, accT = w('claim', 5);
  const s1A = s('s1') - 0.05, chemT = w('s1', 3), elecT = w('s1', 5), onSA = w('s1', 6) - 0.1;
  const s2A = s('s2') - 0.05, chairT = w('s2', 3), lightsA = w('s2', 4) - 0.1, lightsT = w('s2', 6);
  const scA = s('sci') - 0.05, twoT = w('sci', 4);
  const xrA = s('xray') - 0.5, xr2T = w('xray', 1) + 0.06, chairsT = w('xray', 3);
  const scrA = s('scrape') - 0.05, chem2T = w('scrape', 3);
  const liA = s('lights') - 0.05;
  const tuA = s('turn') - 0.05, foundT = w('turn', 6), somethingT = w('turn', 7);
  // the answer straight after "they found something": in the beat of silence the torch goes into the light box, then the flies
  const whA = en('turn') - 0.12;
  const flA = s('flies') - 0.08, deadT = w('flies', 1), fliesT = w('flies', 2);
  const bgA = s('bugs') - 0.05, bugsT = w('bugs', 2);
  const woA = s('won') - 0.05, wonT = w('won', 1), scoreT = w('won', 4), score2T = w('won', 6);
  // the sponsor's part after the story (rule 61), from "Your turn to search a room." to "Try AMochiRoom."
  const ADA = s('you') - 0.06, roomT = w('you', 5);
  const amA = s('amo') - 0.05, amoT = w('amo', 2);
  const bxA = s('boxes') - 0.05, boxT = w('boxes', 1), bagsT = w('boxes', 4), suitT = w('boxes', 5), hangT = w('boxes', 6);
  const tpA = s('tap') - 0.05, messT = w('tap', 5), tapT = w('tap', 7);
  const slA = s('slots') - 0.05, aheadT = w('slots', 3), slotsT = w('slots', 6), fillT = w('slots', 7);
  const niA = en('slots') + 0.05;  // the beat after "fill up": their handbags box closes for real, "Nice!", with its own sounds
  const t1A = s('top') - 0.05, oneT = w('top', 2), gpT = w('top', 4), topT = w('top', 6);
  const frA = s('free') - 0.05, freeT = w('free', 1), tryT = w('try', 0);
  const AD_END = en('try') + 0.3;
  const qA = s('q') - 0.05, movesT = w('q', 2), youQT = w('q', 4), fiQT = w('q', 7), comT = w('q', 8);
  const LOOP = comT - 0.1;

  // ======================= HOOK (rules 1, 28): the cover; "so strong" lands on him, then the X-ray =======================
  const HK0 = { ...HOOK_K }, HK1 = { ...HOOK_K, dist: 10.2, target: [4, 0.75, 4.4] };
  // "Bobby Fischer was so strong,": the cover; on "strong" a kick of the camera and his eyes narrow
  shot(0, (g, lt, t, sh) => {
    cam(lt, t, sh, HK0, HK1, glide, { bump: kick(t, strongT) * 0.6 });
    hookSet(g, t + 1, { e: t < strongT ? STARE : { ...STARE, brow: 0.6, lid: 0.3 } });
  }, { kb: 0, grade: 'warm', hud: (g, lt, t) => coverTitle(g, 'FISCHER\'S CHAIR', 'X-RAYED', 196, { c2: XR }) });
  cue(0, 'static', 0.25); cue(0.05, 'riser', 0.25); cue(strongT, 'hit', 0.45);

  // "the Soviets had his chair X-rayed.": the stage with the lightbox waiting; on "X-rayed" the film of his chair slaps
  // onto it with the flash and the shockwave, and the first plate of the edit bait (no line says it: no X-ray line twice)
  shot(h2A, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([9.5, 4.6, -4.5], [12.4, 4.0, 6]), KE([10.6, 4.4, -1.8], [12.4, 4.1, 6]), glide, { bump: kick(t, xrT) * 0.6 });
    stageRoom(g, t, { rows: false }); lightBox(g, t);
    matchTable(g, t, { fischer: false, spassky: false });
    // the dark film is on the box from the cut, and the chair develops on it till "X-rayed": no empty screen in the hook
    lightboxStand(g, t, 12.4, 6.3, { films: 1, t0: h2A - 0.1, dev: clamp((t - h2A - 0.12) / Math.max(0.3, xrT - h2A - 0.12)) });
    lowKey(g, { cy: H * 0.45, a: 0.18 });
    if (after(t, xrT)) { const q = B.project(12.4, 4.2, 6.3); shockwave(g, q.x, q.y, t, xrT, { r1: 560, color: XR, lw: 14 }); }
    const fl = kick(t, xrT, 7) * 0.6; if (fl > 0.01) flashTint(g, '#E8FDFF', fl);
  }, { kb: 0, grade: 'neutral', hud: (g, lt, t) => {
    if (after(t, xrT)) { plate(g, 'X-RAY HIS CHAIR', W / 2 - 40, 250, { color: LIME, size: 62, rot: -0.02, ...popW(t, xrT) }); checkMark(g, W / 2 + 330, 250, 1, clamp((t - xrT - 0.1) / 0.2)); }
  } });
  cue(h2A - 0.02, 'whoosh_fast', 0.25); cue(h2A + 0.04, 'paper', 0.4); cue(h2A + 0.15, 'static', 0.3); cue(xrT - 0.02, 'camera', 0.7); cue(xrT, 'boom', 0.55); cue(xrT + 0.25, 'success', 0.3);

  // "They couldn't beat Bobby.": the music stops; his face; the second plate gets a red X (rule 57)
  shot(b2A, (g, lt, t, sh) => {
    cam(lt, t, sh, K(0.02, 0.02, 7.2, [4, 3.3, 9.3]), K(0.0, 0.02, 5.6, [4, 3.35, 9.3]), glide, { bump: kick(t, cantT) * 0.8 });
    stageRoom(g, t, { rows: false }); lightBox(g, t, { cones: false });
    matchTable(g, t, { eF: t < cantT ? STARE : SMIRK, spassky: true, eS: EX.worried });
    lowKey(g, { cy: H * 0.38, a: 0.3 });
  }, { kb: 0, grade: 'warm', hud: (g, lt, t) => {
    plate(g, 'X-RAY HIS CHAIR', W / 2 - 40, 230, { color: LIME, size: 50, rot: -0.02, a: 0.75 }); checkMark(g, W / 2 + 270, 230, 0.8, 1);
    if (after(t, cantT)) { plate(g, 'BEAT BOBBY', W / 2 - 30, 360, { color: CREAM, size: 70, rot: 0.02, ...popW(t, cantT) }); crossMark(g, W / 2 + 290, 360, 1.1, clamp((t - bobT + 0.05) / 0.18)); }
  } });
  cue(cantT - 0.02, 'boom_cine', 0.6); cue(bobT, 'stamp', 0.6);

  // ======================= REYKJAVIK 1972 (rule 2): the hall from the back rows; the stage, the light box, the two of them =======================
  shot(plA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([4.6, 1.8, -31], [4, 3.6, 7]), KE([4.2, 1.0, -21], [4, 3.2, 7]), glide);
    stageRoom(g, t); lightBox(g, t);
    matchTable(g, t, { eF: STARE, eS: 'focus' });
    lowKey(g, { cy: H * 0.5, a: 0.2 });
  }, { kb: 0, grade: 'warm', trans: 'whip', hud: (g, lt, t) => placeStamp(g, lt, 'Reykjavik', '1972', { y: 210, t0: 0.05 }) });
  cue(plA - 0.03, 'whoosh_deep', 0.4); cue(plA + 0.1, 'murmur', 0.3); cue(yearT, 'stamp', 0.4);

  // "Fischer was three points up": over Spassky's shoulder; +3 over Fischer; the smirk on "up"
  shot(leA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([5.6, 6.0, -6.8], [4, 3.0, 8.5]), KE([5.0, 5.4, -5.2], [4, 3.2, 9]));
    stageRoom(g, t, { rows: false }); lightBox(g, t, { cones: false });
    matchTable(g, t, { eF: t < upT ? STARE : SMIRK, eS: 'focus' });
  }, { kb: 0, grade: 'warm', hud: (g, lt, t) => {
    if (after(t, threeT - 0.05)) counter(g, '+3', 'FISCHER', { y: 330, size: 170, color: GOLD, a: clamp((t - threeT + 0.05) / 0.15) });
  } });
  cue(threeT - 0.03, 'ting', 0.4); cue(upT, 'coins', 0.3);
  // "on the Soviet champion": the reverse, Spassky's face
  shot(sovA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([7.7, 4.4, 11.6], [4, 3.0, -1.4]), KE([7.2, 4.2, 10.4], [4, 3.1, -1.4]));
    stageRoom(g, t, { rows: true }); lightBox(g, t, { cones: false });
    matchTable(g, t, { eF: STARE, eS: EX.worried });
  }, { kb: 0, grade: 'warm', hud: (g, lt, t) => nameTitle(g, lt, 'BORIS SPASSKY', 'WORLD CHAMPION · USSR', { y: 230, t0: 0.05, subColor: RED }) });
  cue(sovA + 0.05, 'heartbeat', 0.35);
  // "The Soviets had held the title for 24 years.": the gallery of Soviet champions; the year rolls 1948 -> 1972 and
  // each frame's light comes on in its year; 24 YEARS on "24"
  const yrOf = t => lerp(1948, 1972, ease.inOut(clamp((t - heA - 0.1) / Math.max(0.3, yearsT + 0.3 - heA - 0.1))));
  const litOf = t => CHAMPS.reduce((a, c) => a + clamp((yrOf(t) - +c[1]) / 1.2 + 0.25), 0);
  const heHud = (g, lt, t) => {
    counter(g, String(Math.round(yrOf(t))), 'SOVIET WORLD CHAMPIONS', { y: 290, size: 150, color: CREAM, labelColor: RED });
    if (after(t, yearsT - 0.05)) plate(g, '24 YEARS', W / 2, 1580, { color: GOLD, size: 76, rot: -0.02, ...popW(t, yearsT - 0.05) });
  };
  // the first of them in front, the chain going away to the right; then the last (Spassky) in front, the chain behind him
  shot(heA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([-7.4, 5.0, 6.0], [-2.6, 4.6, 12], { cy: H * 0.33 }), KE([-6.9, 5.0, 6.6], [-2.4, 4.6, 12], { cy: H * 0.33 }));
    gallery(g, t, { lit: litOf(t) });
  }, { kb: 0, grade: 'neutral', trans: 'whip', hud: heHud });
  const he2A = titleT - 0.1;
  shot(he2A, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([20.0, 5.0, 6.0], [15.2, 4.6, 12], { cy: H * 0.33 }), KE([19.5, 5.0, 6.6], [15.0, 4.6, 12], { cy: H * 0.33 }));
    gallery(g, t, { lit: litOf(t) });
  }, { kb: 0, grade: 'neutral', hud: heHud });
  cue(heA - 0.03, 'whoosh_fast', 0.3);
  for (const [, y] of CHAMPS) { const tt = heA + 0.1 + (yearsT + 0.3 - heA - 0.1) * ((+y - 1948) / 24); cue(tt, 'lamp', 0.25); }
  cue(yearsT - 0.05, 'hit', 0.4);

  // ======================= THE ACCUSATION: Geller reads the statement; flashes =======================
  shot(clA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([4.6, 4.2, -5.5], [4, 3.0, 9]), KE([4.4, 3.9, -2.6], [4, 3.2, 9]));
    pressRoom(g, t, { e: t < accT ? 'focus' : { ...EXPR.focus, brow: 0.5 } });
    photographers(g, t, [clA + 0.15, w('claim', 3), accT]);
  }, { kb: 0, grade: 'neutral', hud: (g, lt, t) => {
    nameTitle(g, lt, 'EFIM GELLER', 'SPASSKY\'S SECOND', { y: 230, t0: 0.05, subColor: GOLD });
    if (after(t, accT)) stamp(g, 'ACCUSATION', W / 2, 655, t, accT, { color: RED, size: 104, rot: -0.06 });
  } });
  cue(clA + 0.15, 'camera', 0.45); cue(w('claim', 3), 'camera', 0.4); cue(accT, 'camera', 0.45); cue(accT + 0.02, 'stamp', 0.6);
  // "Someone was using chemicals and electronics": the statement on the table, the two phrases circled in red
  shot(s1A, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([4.2, 9.6, -1.2], [4.0, -0.3, 4.6]), KE([4.1, 7.6, 0.4], [4.0, -0.3, 4.9]));
    pressRoom(g, t, { paper: 0, geller: false });             // the close-up on the paper: his face would be cut by the top edge
    stmtTex(clamp((t - chemT + 0.05) / 0.45), clamp((t - elecT + 0.05) / 0.45));
    texQuad(g, STMT, [1.4, -0.33, 8.2], [6.6, -0.33, 8.2], [1.4, -0.33, 1.3]);
    cylinder(g, [6.0, -0.25, 2.2], [7.6, -0.25, 3.6], 0.09, '#1C2A44', { n: 8 });
  }, { kb: 0, grade: 'neutral' });
  cue(chemT, 'pen', 0.45); cue(elecT, 'pen', 0.45);
  // "on Spassky": the claim as a cartoon: waves from the light box onto his head, fumes from the chair across
  shot(onSA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([7.5, 4.6, 11.2], [4, 3.3, -1.4]), KE([7.0, 4.4, 9.9], [4, 3.3, -1.4]));
    stageRoom(g, t); lightBox(g, t, { cones: false });
    matchTable(g, t, { eF: STARE, eS: EX.dizzy });
    const hq = B.project(4, 3.1, -1.4); if (hq.z > 0.5) wavesOn(g, t, hq);
  }, { kb: 0, grade: 'neutral', hud: (g, lt, t) => plate(g, 'THE CLAIM', W / 2, 250, { color: CREAM, size: 60, rot: -0.02, ...popW(t, onSA + 0.05) }) });
  cue(onSA, 'static', 0.4); cue(onSA + 0.1, 'buzz', 0.3);

  // ======================= THE SUSPECTS: his chair (in its own light); then the light box over the table =======================
  shot(s2A, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([8.4, 5.2, 6.2], [4, -0.7, 10.0]), KE([7.7, 4.7, 6.9], [4, -0.7, 10.0]));
    stageRoom(g, t, { rows: false }); lightBox(g, t, { cones: false });
    spotCone(g, B, { top: [4, 11.2, 9.9], base: [4, FLOOR_Y, 9.9], r0: 0.5, r1: 3.0, color: '#FFF0D6', a: 0.13, dust: 18, t });
    matchTable(g, t, { fischer: false, spassky: false, sChair: false, dof: 0.9 });
    const q = B.project(4, 0.2, 10.1); if (q.z > 0.5) suspect(g, q.x, q.y, q.s * 1.9, t, chairT - 0.05);
  }, { kb: 0, grade: 'neutral', hud: (g, lt, t) => {
    if (after(t, chairT - 0.05)) plate(g, 'SUSPECT 1: HIS CHAIR', W / 2, 250, { color: RED, size: 54, rot: -0.02, ...popW(t, chairT - 0.05) });
  } });
  cue(chairT - 0.05, 'dun_dun', 0.5);
  shot(lightsA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([14, 0.8, -11], [4, 9.0, 4]), KE([13, 1.3, -9.4], [4, 9.6, 4]));
    stageRoom(g, t, { rows: false }); lightBox(g, t, { cones: true });
    matchTable(g, t, { fischer: false, spassky: false });
    const q = B.project(4, LF.y0, 4); if (q.z > 0.5) suspect(g, q.x, q.y, q.s * 3.6, t, lightsT - 0.05);
  }, { kb: 0, grade: 'neutral', trans: 'whip', hud: (g, lt, t) => {
    if (after(t, lightsT - 0.05)) plate(g, 'SUSPECT 2: THE LIGHTS', W / 2, 250, { color: RED, size: 54, rot: 0.02, ...popW(t, lightsT - 0.05) });
  } });
  cue(lightsA - 0.03, 'whoosh_soft', 0.3); cue(lightsT - 0.05, 'dun_dun', 0.5);

  // ======================= THE SEARCH: two Icelandic scientists; the X-ray; the scrapings; the lights =======================
  shot(scA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([4, 3.6, -9.5], [4, 3.6, 8]), KE([4, 3.6, -7.2], [4, 3.8, 8]));
    stageRoom(g, t, { rows: false }); lightBox(g, t);
    const inn = ease.out(clamp((t - scA) / 0.5));
    actor(g, B, 'chemist', { x: lerp(-4, 1.6, inn), y: 4.8, z: 9.9, e: t < twoT ? EX.focus : { ...EXPR.focus, brow: 0.4 }, t, face: -1 });
    actor(g, B, 'engineer', { x: lerp(12, 6.4, inn), y: 4.8, z: 9.9, e: EX.focus, t: t + 0.7, face: -1 });
    matchTable(g, t, { fischer: false, spassky: false, sChair: false });
  }, { kb: 0, grade: 'neutral', qaAllow: ['face cut by frame'], hud: (g, lt, t) => {  // they slide in from the edges: cut in the first frames only
    if (after(t, w('sci', 1))) badge(g, 'ICELAND', W / 2, 250, { color: BLUE, size: 58, sub: '2 SCIENTISTS', ...popW(t, w('sci', 1)) });
  } });
  cue(scA + 0.05, 'footsteps', 0.4); cue(w('sci', 1), 'sparkle_pop', 0.3);
  // "They X-rayed the chairs.": the X-ray unit at his chair; the flash; what the film shows, and NOTHING
  shot(xrA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([-1.5, 3.2, 3.2], [5.0, 0.8, 11.4]), KE([-0.4, 3.0, 4.6], [5.0, 0.8, 11.4]), glide, { bump: kick(t, xr2T) * 0.6 });
    stageRoom(g, t, { rows: false }); lightBox(g, t, { cones: false });
    xrayUnit(g, t, 9.8, 12.4, { aim: 0.45, on: after(t, xr2T) ? 1 : 0 });
    eames(g, 4, 11.2, { face: -1, spin: 0.35 });
    if (after(t, xr2T + 0.08)) { const a = B.project(4 - 2.0, 3.0, 11.2), b = B.project(4 + 2.0, FLOOR_Y - 0.2, 11.2);
      xrayWin(g, t, [a.x, a.y, b.x, b.y], g2 => eames(g2, 4, 11.2, { face: -1, spin: 0.35, xr: 1 }), { a: clamp((t - xr2T - 0.08) / 0.12) }); }
    flashTint(g, '#E8FDFF', kick(t, xr2T, 8) * 0.7);
  }, { kb: 0, grade: 'neutral', hud: (g, lt, t) => { if (after(t, chairsT + 0.15)) stamp(g, 'NOTHING', W / 2, 360, t, chairsT + 0.15, { color: '#9AA3AE', size: 96, rot: -0.08 }); } });
  cue(xrA + 0.05, 'whirr', 0.35); cue(xr2T - 0.02, 'camera', 0.6); cue(xr2T, 'shutter', 0.4); cue(chairsT + 0.15, 'stamp', 0.5);
  // "Tested scrapings for chemicals.": a blade along the arm of his chair; the flakes go into a vial; NOTHING
  shot(scrA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([5.0, 4.6, 3.9], [3.7, 4.3, 9.9], { cy: H * 0.56 }), KE([4.8, 4.5, 4.7], [3.7, 4.3, 9.9], { cy: H * 0.56 }));
    stageRoom(g, t, { rows: false }); lightBox(g, t, { cones: false });
    chemistVial(g, t, { e: t < chem2T + 0.2 ? { ...EXPR.focus, look: [-0.7, 0.1] } : EX.deadpan });
  }, { kb: 0, grade: 'neutral', hud: (g, lt, t) => {
    gcCard(g, t, w('scrape', 1) - 0.1, { y: 400 });
    if (after(t, chem2T + 0.2)) stamp(g, 'NOTHING', W / 2, 410, t, chem2T + 0.2, { color: '#8E97A3', size: 96, rot: 0.06 });
  } });
  cue(scrA + 0.05, 'glass', 0.35); cue(w('scrape', 1), 'scribble', 0.35); cue(chem2T + 0.2, 'stamp', 0.5);
  // "Inspected the lights.": up the ladder; the torch into the light box
  shot(liA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([9.7, 3.3, 5.6], [7.75, 11.3, 0.45]), KE([9.2, 4.3, 4.6], [7.75, 11.3, 0.45]));
    stageRoom(g, t, { rows: false }); lightBox(g, t, { open: ease.inOut(clamp((t - liA - 0.45) / 0.6)) * 0.5, cones: false });
    const u = ease.inOut(clamp((t - liA) / 0.8));
    povTorch(g, t, [lerp(3.0, 7.75, u), 11.26, lerp(6.0, 0.45, u)]);
  }, { kb: 0, grade: 'neutral' });
  cue(liA + 0.02, 'lamp', 0.4); cue(liA + 0.45, 'creak', 0.45);
  // "And up in the lights, they found something.": his face in the torchlight; the shock on "found"
  shot(tuA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([12.0, 8.2, -5.6], [10.3, 10.0, -0.4], { cy: H * 0.42 }), KE([11.7, 8.4, -4.8], [10.3, 10.0, -0.4], { cy: H * 0.42 }), glide, { bump: kick(t, foundT) * 0.6 });
    stageRoom(g, t, { rows: false, dim: 0.35 }); lightBox(g, t, { open: 0.45, on: 0.4, cones: false });
    engineerUp(g, t, { e: t < foundT ? { ...EXPR.focus, look: [-0.5, -0.6] } : EX.shock });
  }, { kb: 0, grade: 'neutral', qaAllow: ['face cut by frame'] });
  cue(tuA, 'heartbeat', 0.4); cue(foundT, 'dun_dun', 0.55);

  // ======================= THE ANSWER (rule 9: silence before the truth), straight after the shock =======================
  // the beat of silence after "something.": his torch, the hatch swinging open, the beam going in and settling on the middle
  shot(whA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([9.2, 4.3, 4.6], [7.75, 11.4, 0.45]), KE([8.6, 6.6, 3.1], [7.75, 11.6, 0.45]), glide);
    stageRoom(g, t, { rows: false, dim: 0.3 }); lightBox(g, t, { open: lerp(0.45, 1, ease.inOut(clamp((t - whA) / 0.55))), on: 0.4, cones: false });
    const k = ease.inOut(clamp((t - whA) / 0.5));
    povTorch(g, t, [7.75 + Math.sin(t * 2.3) * 0.9 * (1 - k), 11.7, 0.45 + Math.cos(t * 1.7) * 0.7 * (1 - k)]);
  }, { kb: 0, grade: 'neutral' });
  cue(whA + 0.02, 'creak', 0.45); cue(whA + 0.12, 'heartbeat', 0.45);
  // "Two dead flies.": inside the light box, in the torch's circle
  shot(flA, (g, lt, t, sh) => {
    cam(lt, t, sh, K(0.15, 0.95, 7.6, [4, 0, 4]), K(0.12, 1.0, 6.1, [4, 0, 4.1]), glide, { bump: kick(t, fliesT) * 0.4 });
    insideBox(g, t, { spot: ease.out(clamp((t - flA) / 0.3)) });
  }, { kb: 0, grade: 'neutral', hud: (g, lt, t) => { if (after(t, fliesT)) stamp(g, '2 DEAD FLIES', W / 2, 330, t, fliesT, { color: RED, size: 100, rot: -0.07 }); } });
  cue(flA + 0.02, 'record_scratch', 0.45); cue(fliesT, 'stamp', 0.55); cue(fliesT + 0.35, 'ting', 0.3);
  // "The only bugs they found.": the engineer's face, deadpan; a snap in on "bugs"
  shot(bgA, (g, lt, t, sh) => {
    const sn = ease.out(clamp((t - bugsT + 0.05) / 0.18));
    const k = lerp(1, 0.72, sn), A = KE([11.6, 8.6, -4.6], [10.2, 10.2, -0.4], { cy: H * 0.4 }), Bk = KE([11.4, 8.7, -4.2], [10.2, 10.2, -0.4], { cy: H * 0.4 });
    cam(lt, t, sh, { ...A, dist: A.dist * k }, { ...Bk, dist: Bk.dist * k }, glide);
    stageRoom(g, t, { rows: false, dim: 0.35 }); lightBox(g, t, { open: 1, on: 0.4, cones: false });
    engineerUp(g, t, { e: EX.deadpan });
  }, { kb: 0, grade: 'neutral', qaAllow: ['face cut by frame'] });
  cue(bugsT - 0.05, 'whoosh_fast', 0.25); cue(bugsT + 0.12, 'ting', 0.3);
  // "Fischer won the match, 12½ to 8½.": the score; WORLD CHAMPION; confetti
  shot(woA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([0.3, 4.6, -3.9], [4, 3.2, 9.3]), KE([0.7, 4.4, -2.7], [4, 3.3, 9.3]), glide, { bump: kick(t, scoreT) * 0.4 });
    stageRoom(g, t, { rows: false }); lightBox(g, t, { cones: true });
    matchTable(g, t, { eF: t < wonT ? STARE : SMIRK, eS: EX.sad });
    if (after(t, wonT)) confetti(g, t, wonT, { n: 140, seed: 4 });
  }, { kb: 0, grade: 'warm', hud: (g, lt, t) => {
    if (after(t, scoreT - 0.05)) {
      const a = clamp((t - scoreT + 0.05) / 0.15);
      g.save(); g.globalAlpha *= a;                             // the demonstration board is behind the score: a dark plate under it
      g.fillStyle = 'rgba(8,6,5,0.5)'; g.beginPath(); g.roundRect(W / 2 - 335, 194, 670, 190, 24); g.fill();
      g.fillStyle = '#17141C'; g.beginPath(); g.roundRect(W / 2 - 335, 184, 670, 190, 24); g.fill(); g.restore();
      score(g, 'FISCHER', 'SPASSKY', '12½', after(t, score2T - 0.05) ? '8½' : '', { y: 300, size: 110, lc: GOLD, rc: '#C9CED6', a });
    }
    if (after(t, wonT)) badge(g, 'WORLD CHAMPION', W / 2, 1600, { color: GOLD, size: 52, sub: 'REYKJAVIK · 1 SEPTEMBER 1972', ...popW(t, wonT) });
  } });
  cue(wonT, 'applause', 0.4); cue(wonT + 0.02, 'confetti', 0.35); cue(scoreT, 'hit', 0.4); cue(score2T, 'hit', 0.3);

  // ======================= YOUR TURN (the sponsor's part after the story, rules 61, 78: you; AD from here to "Try") =======================
  // v3 (18.12) by Bioby's brief of 11.12: their own gameplay on your phone with its own sounds, the name said "Ah-mochi", #1 on
  // Google Play with their picture, "Try AMochiRoom" with their logo
  const adHud = (g, t) => adTag(g);
  // their sounds under a stretch of their video: one slice as it is at speed 1, else each sorting sound at its own (faster) time
  const gameSnd = (t0, src0, src1, speed, gain = 0.7) => {
    const r0 = recT(src0), r1 = recT(src1);
    if (speed === 1) { cues.push({ t: +t0.toFixed(3), id: 'clip', src: CLOSET_SND, from: r0, dur: +(r1 - r0).toFixed(3), gain }); return; }
    for (const [r, d] of CSFX.events) if (r >= r0 && r < r1) cues.push({ t: +(t0 + (r - r0) / speed).toFixed(3), id: 'clip', src: CLOSET_SND, from: r, dur: Math.min(d, 0.5), gain });
  };
  const BOXES = [[270, 250], [540, 250], [810, 250]], ROW = [540, 250, 840, 255], SLOTROW = [540, 468, 770, 124];
  const KEEP_BOXES = [[0.06, 0.06, 0.94, 0.3, 'text', 'their boxes and slots']];
  // "Your turn to search a room.": a whip from the champion's stage into your room by day, the phone in your hands
  shot(ADA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([6.6, 5.2, -5.6], [4, 2.6, 8.6]), KE([5.6, 4.6, -3.4], [4, 2.8, 8.8]));
    yourRoom(g, t, { e: t < roomT ? EX.focus : EX.happy });
  }, { kb: 0, grade: 'warm', trans: 'whip', hud: (g, lt, t) => adHud(g, t) });
  cue(ADA - 0.03, 'whoosh_fast', 0.35); cue(ADA + 0.1, 'notify', 0.3);
  // "This is AMochiRoom." (said "Ah-mochi", as the brief asks): over your shoulder: the game's home screen; Play
  const playT = en('amo') - 0.12;
  shot(amA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([4.4, 3.6, -7.2], [4.1, 2.0, 1.0]), KE([4.3, 3.0, -5.4], [4.1, 2.0, 1.0]));
    yourRoom(g, t, { you: false });
    phoneInHand(g, t, paintScreen({ img: AMO.home, tap: { x: 437, y: 1474, u: (t - playT) / 0.4 } }), [4.1, 2.0, 1.0], { rx: -0.08, ry: 0.06 }, { keep: [[0.1, 0.1, 0.9, 0.35, 'text', 'their logo']] });
  }, { kb: 0, grade: 'warm', hud: (g, lt, t) => {
    adHud(g, t);
    if (after(t, amoT - 0.05)) badge(g, 'AMOCHIROOM', W / 2, 300, { color: PEACH, size: 60, sub: 'PUZZLE · ROOM SORT', ...popW(t, amoT - 0.05) });
  } });
  cue(amA, 'swipe_card', 0.3); cue(amoT, 'sparkle_pop', 0.35); cue(playT, 'clack', 0.4);
  // "Every box needs something. Handbags, suitcases, hangers.": Play opens their walk-in closet, the mess as it is (their
  // video from its start, at speed 1); the three boxes up top ringed together, then each as it is named
  shot(bxA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([4.2, 3.3, -3.4], [4.1, 2.9, 1.0]), KE([4.15, 3.25, -2.7], [4.1, 3.0, 1.0]));
    yourRoom(g, t, { you: false });
    const rings = [[...ROW, t < bagsT - 0.05 ? (t - boxT) / 0.4 : 0, GOLD], ...[bagsT, suitT, hangT].map((t0, i) => [...BOXES[i], 250, 250, (t - t0) / 0.3, LIME])];
    phoneInHand(g, t, paintScreen({ img: closetAt(Math.max(0, t - bxA)), rings }), [4.1, 2.0, 1.0], { rx: -0.06, ry: 0.03 }, { keep: KEEP_BOXES });
  }, { kb: 0, grade: 'warm', hud: (g, lt, t) => adHud(g, t) });
  gameSnd(bxA, 0, tpA - bxA, 1);
  cue(bagsT, 'pluck', 0.3); cue(suitT, 'pluck', 0.3); cue(hangT, 'pluck', 0.35);
  // "You find them in the mess and tap to sort them.": the same video on, 2.6 times faster: their taps, things flying into
  // their boxes, the counts going up (handbags 3/4, suitcases 3/5); "mess" rings the floor
  const tapSrc = t => (tpA - bxA) + (t - tpA) * 2.6;
  shot(tpA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([4.3, 2.9, -3.3], [4.1, 2.3, 1.0]), KE([4.2, 2.85, -2.8], [4.1, 2.5, 1.0]));
    yourRoom(g, t, { you: false });
    phoneInHand(g, t, paintScreen({ img: closetAt(Math.min(10.55, tapSrc(t))), rings: [[540, 1250, 800, 740, t < tapT ? (t - messT) / 0.3 : 0, GOLD]] }), [4.1, 2.0, 1.0], { rx: -0.06, ry: 0.02 }, { keep: KEEP_BOXES });
  }, { kb: 0, grade: 'warm', hud: (g, lt, t) => adHud(g, t) });
  gameSnd(tpA, tapSrc(tpA), Math.min(10.55, tapSrc(slA)), 2.6);
  // "Think one move ahead, or the slots fill up.": later in their video (2.4 times faster): the boxes (gold, "ahead"), the
  // row of spare slots (red) filling up; on "fill" their own "Only 1 slot left!" (31.0 s of it) and the last slot goes red
  const slSrc = t => 31.0 + (t - fillT) * 2.4;
  shot(slA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([4.3, 3.6, -3.0], [4.1, 3.1, 1.0]), KE([4.22, 3.56, -2.6], [4.12, 3.2, 1.0]));
    yourRoom(g, t, { you: false });
    phoneInHand(g, t, paintScreen({ img: closetAt(Math.min(33.0, slSrc(t))),
      rings: [[...ROW, t < slotsT - 0.05 ? (t - aheadT + 0.1) / 0.3 : 0, GOLD], [...SLOTROW, (t - slotsT + 0.05) / 0.3, RED]] }), [4.1, 2.0, 1.0], { rx: -0.06, ry: 0.02 }, { keep: KEEP_BOXES });
  }, { kb: 0, grade: 'warm', hud: (g, lt, t) => adHud(g, t) });
  gameSnd(slA, slSrc(slA), Math.min(33.0, slSrc(niA)), 2.4);
  cue(aheadT - 0.05, 'pluck', 0.3); cue(slotsT - 0.05, 'buzz', 0.25);
  // the beat after "fill up" (no voice, rule 9's breath): their video at its own speed from 33.2 s: the last handbag goes in,
  // 4/4, the box closes, "Nice!", the next box comes; their own sounds
  shot(niA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([4.12, 3.75, -2.8], [4.06, 3.42, 1.0]), KE([4.1, 3.72, -2.5], [4.06, 3.45, 1.0]));
    yourRoom(g, t, { you: false });
    phoneInHand(g, t, paintScreen({ img: closetAt(Math.min(35.35, 33.2 + (t - niA))) }), [4.1, 2.0, 1.0], { rx: -0.06, ry: 0.02 }, { keep: KEEP_BOXES });
  }, { kb: 0, grade: 'warm', hud: (g, lt, t) => adHud(g, t) });
  gameSnd(niA, 33.2, Math.min(35.35, 33.2 + (t1A - niA)), 1, 0.8);
  // "It hit #1 on Google Play's top free games.": their #1 picture on your phone (the U.S. chart, 20 Nov 2026), the camera
  // goes in to its "REACHED #1" line; our badge says it in short
  shot(t1A, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([4.4, 3.4, -7.0], [4.1, 2.1, 1.0]), KE([4.25, 2.7, -5.0], [4.1, 1.7, 1.0]));
    yourRoom(g, t, { you: false });
    phoneInHand(g, t, paintScreen({ img: AMO_TOP }), [4.1, 2.0, 1.0], { rx: -0.07, ry: 0.05 }, { keep: [[0.1, 0.02, 0.9, 0.3, 'text', 'their #1'], [0.1, 0.6, 0.9, 0.76, 'text', 'their #1 line']], thumbY: -2.15 });  // the thumb low, under their text and date
  }, { kb: 0, grade: 'warm', hud: (g, lt, t) => {
    adHud(g, t);
    if (after(t, oneT - 0.05)) badge(g, '#1 ON GOOGLE PLAY', W / 2, 1600, { color: GOLD, size: 58, sub: 'TOP FREE GAMES · U.S.', ...popW(t, oneT - 0.05) });
  } });
  cue(t1A, 'swipe_card', 0.3); cue(oneT - 0.05, 'reveal_bell', 0.4); cue(topT, 'sparkle_pop', 0.3);
  // "It's free to play. Try AMochiRoom.": you, smiling at the phone; their logo (the store icon) and name; FREE TO PLAY, then
  // the brief's call to action TRY AMOCHIROOM over it
  shot(frA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([2.6, 4.6, -3.8], [4, 2.9, 8.8]), KE([3.0, 4.3, -2.6], [4, 3.0, 8.8]));
    yourRoom(g, t, { e: EX.happy });
  }, { kb: 0, grade: 'warm', hud: (g, lt, t) => {
    adHud(g, t);
    iconCard(g, W / 2, 420, t, frA + 0.05, { size: 260 });
    if (after(t, tryT - 0.05)) plate(g, 'TRY AMOCHIROOM', W / 2, 1470, { color: GOLD, size: 76, rot: -0.02, ...popW(t, tryT - 0.05) });
    if (after(t, freeT - 0.05)) plate(g, 'FREE TO PLAY', W / 2, 1600, { color: LIME, size: after(t, tryT - 0.05) ? 52 : 70, rot: -0.02, ...popW(t, freeT - 0.05) });
  } });
  cue(frA + 0.05, 'reveal_bell', 0.35); cue(freeT - 0.05, 'success', 0.4); cue(tryT - 0.05, 'sparkle_pop', 0.4);

  // ======================= THE QUESTION (rules 26, 39) AND THE LOOP (rule 10) =======================
  shot(qA, (g, lt, t, sh) => {
    cam(lt, t, sh, KE([4, 3.3, -3.2], [4, 3.1, 9]), KE([4, 3.2, -1.8], [4, 3.15, 9]));
    stageRoom(g, t, { rows: false }); lightBox(g, t, { cones: false });
    matchTable(g, t, { eF: t < fiQT ? STARE : COLD, spassky: false, sChair: false, dof: 0.8 });
  }, { kb: 0, grade: 'warm', trans: 'whip', hud: (g, lt, t) => { if (after(t, movesT)) plate(g, 'HOW MANY MOVES?', W / 2, 260, { color: GOLD, size: 64, rot: -0.02, ...popW(t, movesT) }); } });
  cue(qA - 0.03, 'whoosh_fast', 0.3); cue(movesT, 'pluck', 0.35);
  shot(LOOP, (g, lt, t, sh) => {
    cam(lt, t, sh, { ...HOOK_K, dist: 13.4, yaw: -0.32 }, HK0);
    hookSet(g, t - T.duration + 1, { e: STARE });  // the last frame is the first one
  }, { trans: 'whip', kb: 0, grade: 'warm', hud: (g, lt, t) => {
    coverTitle(g, 'FISCHER\'S CHAIR', 'X-RAYED', 196, { c2: XR });
    badge(g, 'COMMENT YOUR NUMBER', W / 2, 1060, { color: GOLD, size: 50, ...popW(t, LOOP + 0.15) });
    badge(g, 'FOLLOW ' + CHANNEL, W / 2, 1160, { color: CREAM, size: 36, a: seg(t, LOOP + 0.9, LOOP + 1.0) });
  } });
  cue(LOOP - 0.03, 'whoosh_soft', 0.3); cue(LOOP + 0.15, 'reveal_bell', 0.3);

  const tvOff = T.duration - 0.5;
  cue(tvOff, 'tvoff', 0.5);
  const music = [
    { t: 0, m: 'coldwar' }, { t: b2A, m: 'tension' }, { t: plA, m: 'coldwar' }, { t: clA, m: 'paranoia' }, { t: scA, m: 'clockwork' },
    { t: tuA, m: 'void' }, { t: woA, m: 'victory' }, { t: ADA, m: 'build' }, { t: T.duration, m: 'end' },  // build runs on under the question: its swell is not cut at the whip
  ];
  const musicFx = [
    { t0: cantT - 0.3, t1: cantT - 0.02, kind: 'mute' }, { t0: cantT, t1: plA, kind: 'boost', db: 3 },
    { t0: foundT - 0.05, t1: fliesT - 0.02, kind: 'mute' }, { t0: fliesT, t1: woA, kind: 'lp', f: 2600 },
    { t0: ADA, t1: AD_END, kind: 'lp', f: 2600 },  // softer under the ad; at 1200 a phone speaker plays no music at all (the mixer takes one cutoff for every 'lp')
  ];
  shots.sort((a, b) => a.a - b.a);
  const capBreaks = { hook: [1, 4, 7], won: [3], q: [7], boxes: [4], slots: [6], held: [5], bugs: [2], tap: [2, 5, 7], you: [1], lead: [1, 4], turn: [1, 4], top: [3] };
  return { shots, cues, music, musicFx, tvOff, duration: T.duration, autoWhoosh: false, jumpCut: { every: 1.4, zooms: [1, 1.08, 1.03], shift: 26 }, capBreaks };
}
