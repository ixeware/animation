// A retro game on the screen, for inserts about games ("save scumming"): a pixel dungeon with a hero, a save crystal, a boss
// door and a boss. Everything is drawn by code on a grid of 240 x 135 cells (8 screen pixels a cell); nothing here is taken
// from a real game. Every picture is a pure function of its arguments.
//   RG.hall(g, t, { hero: 70, walk: 0.4, saved: true })      the corridor: crystal on the left, the boss door on the right
//   RG.boss(g, t, { hero: 60, lie: true, attempt: 9 })       the boss room
//   RG.dialog(g, k, { sel: 0 }); RG.band(g, 'YOU DIED', 44); RG.crt(g)
import { W, H, TAU, clamp, lerp, srand, rr } from '../engine/util.js';

export const U = 8, GW = W / U, GH = H / U, FLOOR = 104;
const px = (g, x, y, w = 1, h = 1) => g.fillRect(Math.round(x) * U, Math.round(y) * U, Math.round(w) * U, Math.round(h) * U);

// ---- letters: 5 x 7 dots, a row is five bits ---------------------------------------------------------------------------------
const F = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [31, 4, 4, 4, 4, 4, 31], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17], Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [30, 1, 1, 14, 1, 1, 30], 4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
  '?': [14, 17, 1, 2, 4, 0, 4], '!': [4, 4, 4, 4, 4, 0, 4], '.': [0, 0, 0, 0, 0, 0, 4], ':': [0, 4, 0, 0, 0, 4, 0], '>': [16, 24, 28, 30, 28, 24, 16], '<': [1, 3, 7, 15, 7, 3, 1],
  '-': [0, 0, 0, 31, 0, 0, 0], ' ': [0, 0, 0, 0, 0, 0, 0],
};
// text in cells: x, y is its top left (or top centre / top right with align); s: cells per dot. Returns its width in cells
export function ptext(g, str, x, y, { s = 1, color = '#FFFFFF', shadow = 'rgba(0,0,0,0.85)', align = 'left' } = {}) {
  const w = str.length * 6 * s - s, x0 = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x);
  for (const pass of shadow ? [1, 0] : [0]) {
    g.fillStyle = pass ? shadow : color;
    [...str].forEach((ch, i) => { const gl = F[ch] || F[' ']; for (let r = 0; r < 7; r++) for (let b = 0; b < 5; b++) if (gl[r] & (16 >> b)) px(g, x0 + (i * 6 + b) * s + pass * s, Math.round(y) + r * s + pass * s, s, s); });
  }
  return w;
}
// a sprite from rows of letters and a palette; lie: turned on its side (the head to the right)
export function sprite(g, rows, pal, x, y, { s = 1, lie = false } = {}) {
  const h = rows.length, w = rows[0].length; x = Math.round(x); y = Math.round(y);
  for (let r = 0; r < h; r++) for (let q = 0; q < w; q++) { const col = pal[rows[r][q]]; if (!col) continue; g.fillStyle = col; if (lie) px(g, x + (h - 1 - r) * s, y + q * s, s, s); else px(g, x + q * s, y + r * s, s, s); }
}
const LEGS = [['..bbbbb..', '..bb.bb..', '..bb.bb..', '.sss.sss.'], ['..bbbbb..', '.bbb.bbb.', '.bb...bb.', 'sss...sss']];
const HERO = [
  ['..k.k.k..', '.kkkkkkk.', '.kwwwwwk.', '.wwwewew.', '.wwwwwww.', '..wwwww..', '..ccccc..', '.coooooc.', '.ccccccc.', '.wcccccw.'],      // arms down
  ['..k.k.k..', '.kkkkkkk.', 'wkwwwwwkw', 'cwwwewewc', 'cwwwwwwwc', 'c.wwwww.c', '.ccccccc.', '.coooooc.', '..ccccc..', '..ccccc..'],      // arms up
];
const HPAL = { k: '#16131E', w: '#F7ECE4', e: '#16131E', c: '#474B5C', o: '#F28A1E', b: '#34507A', s: '#E9E4DA' };
const CRYSTAL = ['....x....', '...xhx...', '..xhhlx..', '.xhhlllx.', 'xhhlllllx', '.xhllllx.', '..xlllx..', '...xlx...', '....x....'];
const SKULL = ['..wwwwwww..', '.wwwwwwwww.', 'wwwwwwwwwww', 'wwrrwwwrrww', 'wwrrwwwrrww', 'wwwwwdwwwww', '.wwwwwwwww.', '..wdwdwdw..', '..wwwwwww..'];
const HEART = ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];

// ---- the pieces ---------------------------------------------------------------------------------------------------------------
function wall(g, boss) {
  g.fillStyle = boss ? '#221022' : '#1B1630'; g.fillRect(0, 0, W, H); g.fillStyle = boss ? '#301833' : '#272145';
  for (let j = 0; j < 13; j++) for (let i = -1; i < 16; i++) px(g, i * 16 + (j % 2) * 8 + 1, j * 8 + 1, 14, 6);
  g.fillStyle = boss ? '#4A2A44' : '#3A2F52'; px(g, 0, FLOOR, GW, GH - FLOOR); g.fillStyle = boss ? '#7A4A6A' : '#5E4F84'; px(g, 0, FLOOR, GW, 2);
  g.fillStyle = 'rgba(0,0,0,0.22)'; for (let i = 0; i < 16; i++) px(g, i * 16 + 6, FLOOR + 8 + (i % 3) * 7, 9, 2);
}
function torch(g, x, y, t) {
  const fl = Math.floor(t * 9) % 3, gr = g.createRadialGradient(x * U, (y - 3) * U, 0, x * U, (y - 3) * U, 44 * U);
  gr.addColorStop(0, `rgba(255,170,70,${0.3 + 0.03 * fl})`); gr.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = '#6B5A45'; px(g, x - 1, y, 3, 8); g.fillStyle = '#3B3128'; px(g, x - 2, y + 2, 5, 2);
  g.fillStyle = '#F2542D'; px(g, x - 2, y - 6 + (fl === 1 ? 1 : 0), 5, 6 - (fl === 1 ? 1 : 0)); g.fillStyle = '#F7B32B'; px(g, x - 1, y - 5 + (fl === 2 ? 1 : 0), 3, 4); g.fillStyle = '#FFF3B0'; px(g, x, y - 3, 1, 2 + (fl === 0 ? 1 : 0));
}
function door(g, x, open, t) {      // x: left edge of the opening; open 0..1: red light behind it
  g.fillStyle = '#6F6885'; px(g, x - 4, 46, 44, 58); g.fillStyle = '#9089AA'; px(g, x - 4, 46, 44, 3); px(g, x - 4, 46, 3, 58); g.fillStyle = '#4E4862'; px(g, x + 37, 49, 3, 55);
  g.fillStyle = '#0D0A16'; px(g, x, 54, 36, 50); px(g, x + 4, 50, 28, 4);
  if (open > 0.01) { g.fillStyle = `rgba(255,48,40,${0.85 * clamp(open)})`; px(g, x, 54, 36, 50); px(g, x + 4, 50, 28, 4); g.fillStyle = `rgba(255,200,120,${0.6 * clamp(open)})`; px(g, x + 12, 62, 12, 42); }
  else { g.fillStyle = '#5A3F2C'; px(g, x + 2, 56, 15, 48); px(g, x + 19, 56, 15, 48); g.fillStyle = '#3E2A1D'; for (let i = 0; i < 4; i++) { px(g, x + 2, 62 + i * 11, 15, 1); px(g, x + 19, 62 + i * 11, 15, 1); } g.fillStyle = '#D9A93A'; px(g, x + 14, 80, 2, 4); px(g, x + 20, 80, 2, 4); }
  sprite(g, SKULL, { w: '#E9E4DA', d: '#1B1630', r: Math.floor(t * 4) % 2 ? '#FF3B30' : '#A3221B' }, x + 12, 34);
}
// the save point: a crystal that floats; k: 1 lit, up to 2 when it has just been used. x: its centre, y: its top
export function crystal(g, x, y, t, k = 1) {
  const bob = Math.round(Math.sin(t * 3) * 1.5), cy = (y + 9 + bob) * U, gr = g.createRadialGradient(x * U, cy, 0, x * U, cy, 30 * U * k);
  gr.addColorStop(0, `rgba(90,230,240,${0.4 * Math.min(k, 1.7)})`); gr.addColorStop(1, 'rgba(90,230,240,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  sprite(g, CRYSTAL, { x: '#0E7C86', h: '#E8FFFF', l: k > 1.2 ? '#9AF4FA' : '#39D5E0' }, x - 9, y + bob, { s: 2 });
  g.fillStyle = '#E8FFFF'; for (let i = 0; i < 3; i++) { const a = t * 1.7 + i * TAU / 3, sx = x + Math.cos(a) * 15, sy = y + 9 + bob + Math.sin(a) * 9; px(g, sx, sy, 1, 1); if (Math.floor(t * 6 + i) % 2) { px(g, sx - 1, sy, 3, 1); px(g, sx, sy - 1, 1, 3); } }
  g.fillStyle = 'rgba(0,0,0,0.3)'; px(g, x - 6, FLOOR + 3, 12, 2);
}
// the hero, feet on the floor at cell x (his left edge). walk: phase of the stride (0: standing); up: arms up
export function hero(g, x, { walk = 0, up = false, lie = false, y = 0 } = {}) {
  const rows = [...HERO[up ? 1 : 0], ...LEGS[walk ? Math.floor(walk * 2) % 2 : 0]];
  if (lie) { sprite(g, rows, HPAL, x, FLOOR - 18, { s: 2, lie: true }); return; }
  g.fillStyle = 'rgba(0,0,0,0.3)'; px(g, x + 1, FLOOR + 1, 16, 2); sprite(g, rows, HPAL, x, FLOOR - 28 - Math.round(y), { s: 2 });
}
// hearts, the attempt counter and the "saved" mark: the game's own lettering
function hud(g, t, { attempt = 1, saved = false, hearts = 3 } = {}) {
  for (let i = 0; i < 3; i++) sprite(g, HEART, { r: i < hearts ? '#FF4B5C' : '#4A3F5E' }, 6 + i * 9, 6);
  ptext(g, `ATTEMPT ${String(attempt).padStart(2, '0')}`, GW - 6, 6, { align: 'right', color: '#FFE9A8' });
  if (saved) { sprite(g, CRYSTAL, { x: '#0E7C86', h: '#E8FFFF', l: '#39D5E0' }, 6, 16); ptext(g, 'SAVED', 18, 17, { color: '#7CF3FF' }); }
}
// the corridor. hero: his x; risk: 0..1 shows the word over the door; open: the door
export function hall(g, t, { hero: hx = 70, walk = 0, up = false, glow = 1, open = 0, saved = false, attempt = 1, risk = 0 } = {}) {
  wall(g, false); torch(g, 34, 60, t); torch(g, 150, 60, t + 0.4); door(g, 190, open, t); crystal(g, 96, 52, t, glow); hero(g, hx, { walk, up });
  if (risk > 0.01 && Math.floor(t * 5) % 4 !== 3) ptext(g, 'RISK', 208, 16, { s: 2, color: '#FF4B5C', align: 'center' });
  hud(g, t, { attempt, saved });
}
// the boss room. lunge: 0..1 the boss comes down on the hero; dead: 0..1 it greys and sinks; hit: a white frame of it
export function boss(g, t, { hero: hx = 40, walk = 0, up = false, lie = false, jump = 0, lunge = 0, dead = 0, hit = false, attempt = 2, hearts = 3 } = {}) {
  wall(g, true); torch(g, 26, 52, t); torch(g, 214, 52, t + 0.3);
  const bx = Math.round(150 - 34 * lunge + (dead > 0 && dead < 1 ? Math.sin(t * 60) * 2 : 0)), by = Math.round(28 + Math.sin(t * 2.2) * 2 * (1 - dead) + 14 * lunge + 22 * dead * dead);
  const pal = hit ? { w: '#FFFFFF', d: '#FFFFFF', r: '#FFFFFF' } : dead > 0 ? { w: '#8A8598', d: '#221022', r: '#221022' } : { w: '#E9E4DA', d: '#221022', r: Math.floor(t * 6) % 2 ? '#FF3B30' : '#FFC43B' };
  g.fillStyle = hit ? '#FFFFFF' : dead > 0 ? '#5B5568' : '#8E1F2F'; for (let i = 0; i < 7; i++) { px(g, bx + 4 - i, by - 2 - i * 2, 7 - i, 2); px(g, bx + 55 + 2 * i, by - 2 - i * 2, 7 - i, 2); }      // horns
  sprite(g, SKULL, pal, bx, by, { s: 6 });
  if (dead > 0.3) { g.fillStyle = '#221022'; for (let i = 0; i < 9; i++) { px(g, bx + 30 + (i % 2) * 3, by + i * 4, 2, 4); px(g, bx + 12 + i * 2, by + 20 + (i % 3) * 3, 2, 2); } }      // cracks
  g.fillStyle = 'rgba(0,0,0,0.35)'; px(g, bx + 8, FLOOR + 4, 50, 3);
  hero(g, hx, { walk, up, lie, y: jump });
  hud(g, t, { attempt, hearts });
}
// a window with a question and two answers; k: 0..1 opens it; sel: which answer the cursor is on; hit: the answer is pressed
export function dialog(g, k, { title = 'SAVE GAME?', a = 'YES', b = 'NO', sel = 0, hit = false, t = 0 } = {}) {
  if (k <= 0.01) return; const e = clamp(k), w = Math.round(140 * e), h = Math.round(48 * e), x = Math.round(GW / 2 - w / 2), y = Math.round(36 - h / 2);
  g.fillStyle = '#FFFFFF'; px(g, x - 2, y - 2, w + 4, h + 4); g.fillStyle = '#16131E'; px(g, x - 1, y - 1, w + 2, h + 2); g.fillStyle = '#1C2A6B'; px(g, x, y, w, h);
  if (e < 1) return;
  ptext(g, title, GW / 2, y + 6, { s: 2, align: 'center' });
  const xs = [GW / 2 - 40, GW / 2 + 24], ws = [a.length * 12 - 2, b.length * 12 - 2];
  [a, b].forEach((o, i) => {
    const on = i === sel; if (on && hit) { g.fillStyle = '#FFE14D'; px(g, xs[i] - 3, y + 26, ws[i] + 6, 18); }
    ptext(g, o, xs[i], y + 28, { s: 2, color: on ? (hit ? '#16131E' : '#FFE14D') : '#8E97D0', shadow: on && hit ? null : 'rgba(0,0,0,0.85)' });
    if (on && !hit && Math.floor(t * 5) % 2 === 0) ptext(g, '>', xs[i] - 15, y + 28, { s: 2, color: '#FFE14D' });
  });
}
// a word across the screen on a dark band (YOU DIED). y: top of the letters; k: 0..1 it lands
export function band(g, text, y, { s = 4, color = '#FF3B30', k = 1, dark = 0.62 } = {}) {
  if (k <= 0) return; const e = clamp(k), dy = Math.round((1 - e) * -10);
  g.fillStyle = `rgba(8,4,14,${dark * e})`; px(g, 0, y - 6, GW, 7 * s + 12); ptext(g, text, GW / 2, y + dy, { s, color, align: 'center' });
}
// the picture runs backwards: torn lines and the word
export function rewind(g, f) {
  const r = srand(f * 7 + 3); g.fillStyle = 'rgba(255,255,255,0.22)'; for (let i = 0; i < 9; i++) px(g, 0, Math.floor(r() * GH), GW, rr(r, 1, 4));
  g.fillStyle = 'rgba(60,220,235,0.16)'; g.fillRect(0, 0, W, H); ptext(g, '<< RELOAD', GW / 2, 60, { s: 3, color: '#7CF3FF', align: 'center' });
}
// little squares thrown up from a point; w: seconds since
export function confetti(g, x, y, w, seed = 1) {
  const r = srand(seed), cols = ['#FFD84A', '#FF4B5C', '#39D5E0', '#FFFFFF', '#7DE06A'];
  for (let i = 0; i < 70; i++) { const a = rr(r, -2.9, -0.24), v = rr(r, 60, 150), c = cols[Math.floor(r() * 5)], sz = r() < 0.4 ? 2 : 1, px0 = x + Math.cos(a) * v * w, py0 = y + Math.sin(a) * v * w + 95 * w * w; if (py0 < GH) { g.fillStyle = c; px(g, px0, py0, sz, sz); } }
}
// a ring of sparks leaving a point (the crystal was used); w: seconds since
export function sparks(g, x, y, w) {
  if (w < 0 || w > 0.6) return; g.fillStyle = '#E8FFFF';
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12, d = 6 + 60 * w; px(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, w < 0.3 ? 2 : 1, w < 0.3 ? 2 : 1); }
}
// the glass of an old screen over the picture: lines, dark corners, a soft glare
export function crt(g, { lines = 0.17, vig = 0.55, corner = 54 } = {}) {
  g.fillStyle = `rgba(0,0,0,${lines})`; for (let y = 0; y < H; y += U / 2) g.fillRect(0, y + U / 4, W, U / 4);
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${vig})`); g.fillStyle = v; g.fillRect(0, 0, W, H);
  const gl = g.createLinearGradient(0, 0, W * 0.5, H * 0.7); gl.addColorStop(0, 'rgba(255,255,255,0.07)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
  g.fillStyle = '#07050C'; g.beginPath(); g.rect(0, 0, W, H); g.roundRect(10, 10, W - 20, H - 20, corner); g.fill('evenodd');
}
