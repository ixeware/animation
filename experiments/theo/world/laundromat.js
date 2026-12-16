// June's Laundromat, inside, at night. x: -5.5 (washers) .. 5.5 (TV corner, stairs door), z: -3.2 (the wall of
// dryers) .. 3.2 (the street window). Eight dryers stand in a row; No. 7 has a note taped to it.
// Light has three states: 'on' (evening, open), 'dim' (closing: one row of tubes), 'off'.
import * as THREE from 'three';
import { toonMat, part } from '../engine/toon.js';
import { rbox, box, cyl, lathe, ellipsoid, tube, bez, placed, merged } from '../engine/geo.js';
import { canvasTex, DEG, TAU, srand, rr, lerp, clamp, noise1 } from '../engine/util.js';
import { glow } from './street.js';

export const LM = {
  X: 5.5, Z: 3.2, H: 3.2, top: 1.18, front: -2.4, doorY: 0.6, doorR: 0.262,
  dryerX: i => -3.365 + (i - 1) * 0.87,
  table: [-1.6, 0.92, 0.55], stack: [-1.6, 0.92, 0.8], card: [-0.98, 0.922, 0.86], tv: [4.884, 0.99, 1.3], console: [5.06, 0.308, 1.3],
  sw: [5.485, 1.28, -1.02], stairs: [5.5, 0, -1.8], lintDryer: 3,
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hdr = (c, k) => new THREE.Color(c).multiplyScalar(k);
const FLAT = [-1, -1, 1];
const OL = { w: 0.012, min: 1.1, max: 3.2 }, OLT = { w: 0.006, min: 1, max: 2.6 };
const CREAM = '#EDE4CC', TEAL = '#2F7F7A', TEAL_D = '#1F5C5A', ENAMEL = '#ECE7DA', STEEL = '#AEB7C2';

function speckle(g, w, h, n, seed, colors, r0 = 1, r1 = 4) { const r = srand(seed); for (let i = 0; i < n; i++) { g.fillStyle = colors[Math.floor(r() * colors.length)]; g.globalAlpha = rr(r, 0.05, 0.25); g.beginPath(); g.ellipse(r() * w, r() * h, rr(r, r0, r1), rr(r, r0, r1), 0, 0, TAU); g.fill(); } g.globalAlpha = 1; }

function wallTex(wm, px = 190) {   // cream paint over a wainscot of teal tiles
  return canvasTex(Math.round(wm * px), Math.round(LM.H * px), (g, w, h) => {
    g.fillStyle = CREAM; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, 0, h * 0.5); gr.addColorStop(0, 'rgba(120,100,80,0.16)'); gr.addColorStop(1, 'rgba(120,100,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h * 0.5);
    speckle(g, w, h * 0.6, 160, 4, ['#C9BA98', '#FFFFFF', '#B7A886'], 4, 30);
    const y0 = h - 1.36 * px, t = 0.17 * px;
    g.fillStyle = TEAL; g.fillRect(0, y0, w, h - y0);
    const r = srand(8);
    for (let y = y0, j = 0; y < h; y += t, j++) for (let x = -(j % 2) * t / 2; x < w; x += t) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,20,30'},${rr(r, 0.02, 0.1)})`; g.fillRect(x + 2, y + 2, t - 4, t - 4); }
    g.strokeStyle = 'rgba(12,44,46,0.8)'; g.lineWidth = 2.4; g.beginPath();
    for (let y = y0, j = 0; y < h; y += t, j++) { g.moveTo(0, y); g.lineTo(w, y); for (let x = -(j % 2) * t / 2; x < w; x += t) { g.moveTo(x, y); g.lineTo(x, y + t); } } g.stroke();
    g.fillStyle = TEAL_D; g.fillRect(0, y0 - 0.07 * px, w, 0.07 * px); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, y0 - 0.07 * px, w, 3);
    g.fillStyle = '#3B3F4B'; g.fillRect(0, h - 0.09 * px, w, 0.09 * px);
  });
}
function floorTex() {   // checker of worn vinyl tiles, 0.4 m
  return canvasTex(1024, 1024, (g, w, h) => {
    const n = 8, s = w / n, r = srand(3);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (i + j) % 2; g.fillStyle = a ? '#58888A' : '#D9D0BA'; g.fillRect(i * s, j * s, s, s); g.fillStyle = `rgba(${a ? '255,255,255' : '90,70,50'},${rr(r, 0.02, 0.1)})`; g.fillRect(i * s, j * s, s, s); }
    speckle(g, w, h, 500, 6, ['#3F3A36', '#FFFFFF', '#8E8577'], 1, 5);
    g.strokeStyle = 'rgba(40,36,40,0.55)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= n; i++) { g.moveTo(i * s, 0); g.lineTo(i * s, h); g.moveTo(0, i * s); g.lineTo(w, i * s); } g.stroke();
  }, { repeat: [11 / 3.2, 6.4 / 3.2] });
}
function plateTex(n) { return canvasTex(160, 128, (g, w, h) => { g.fillStyle = '#17181F'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 16); g.fill(); g.strokeStyle = '#C9CED8'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#F4F1E8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '96px Graduate'; g.fillText(String(n), w / 2, h / 2 + 6); }); }
function glassTex(dusty) {
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w * 0.5, h * 0.55, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, dusty ? '#3A3A40' : '#0C1018'); gr.addColorStop(1, dusty ? '#55545A' : '#1E2733'); g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, TAU); g.clip();
    g.fillStyle = `rgba(255,255,255,${dusty ? 0.1 : 0.2})`; g.beginPath(); g.moveTo(40, 150); g.quadraticCurveTo(70, 60, 150, 34); g.quadraticCurveTo(84, 78, 62, 160); g.closePath(); g.fill();
    if (dusty) speckle(g, w, h, 240, 12, ['#B8B2A6', '#8E8980'], 1, 7);
    g.restore();
  });
}
function swirlTex(colors, seed) {   // what turns behind a dryer's glass
  return canvasTex(256, 256, (g, w, h) => {
    g.translate(w / 2, h / 2); const r = srand(seed);
    for (let i = 0; i < 26; i++) { g.fillStyle = colors[i % colors.length]; g.globalAlpha = rr(r, 0.5, 1); const a = r() * TAU, d = rr(r, 10, 96); g.save(); g.rotate(a); g.beginPath(); g.ellipse(d, 0, rr(r, 26, 60), rr(r, 12, 26), rr(r, -1, 1), 0, TAU); g.fill(); g.restore(); }
  });
}
function noteTex() {   // the note on No. 7: paper gone yellow, tape gone brown
  return canvasTex(1024, 768, (g, w, h) => {
    const px = 60, py = 70, pw = w - 120, ph = h - 130;
    g.save(); g.translate(w / 2, h / 2); g.rotate(-0.012); g.translate(-w / 2, -h / 2);
    const gr = g.createLinearGradient(0, py, 0, py + ph); gr.addColorStop(0, '#E9D9A6'); gr.addColorStop(1, '#D9C287'); g.fillStyle = gr; g.fillRect(px, py, pw, ph);
    const ed = g.createRadialGradient(w / 2, h / 2, ph * 0.3, w / 2, h / 2, pw * 0.72); ed.addColorStop(0, 'rgba(150,104,40,0)'); ed.addColorStop(1, 'rgba(150,104,40,0.42)'); g.fillStyle = ed; g.fillRect(px, py, pw, ph);
    g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip(); speckle(g, w, h, 260, 5, ['#A9853E', '#8A6A30', '#FFF6D2'], 2, 16);
    g.strokeStyle = 'rgba(120,90,40,0.3)'; g.lineWidth = 3; g.beginPath(); g.moveTo(px, py + ph * 0.52); g.lineTo(px + pw, py + ph * 0.5); g.moveTo(px + pw * 0.5, py); g.lineTo(px + pw * 0.51, py + ph); g.stroke(); g.restore();
    g.fillStyle = '#8A2A1E'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '196px Marker'; g.fillText('OUT OF', w / 2, py + 170); g.fillText('ORDER', w / 2, py + 366);
    g.strokeStyle = '#8A2A1E'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(px + 150, py + 470); g.quadraticCurveTo(w / 2, py + 446, px + pw - 150, py + 474); g.stroke();
    g.fillStyle = '#3A3550'; g.font = '700 74px Caveat'; g.fillText('do NOT use.  — June', w / 2, py + 556);
    g.restore();
    for (const [x, y, a] of [[70, 62, -0.5], [w - 70, 58, 0.48], [w / 2 + 30, h - 52, 0.06]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(196,150,62,0.86)'; g.fillRect(-92, -30, 184, 60); g.fillStyle = 'rgba(255,236,170,0.3)'; g.fillRect(-92, -30, 184, 12); g.fillStyle = 'rgba(110,74,22,0.5)'; g.fillRect(-92, 22, 184, 8); g.restore(); }
  });
}
function signTex() {
  return canvasTex(1040, 560, (g, w, h) => {
    g.fillStyle = '#F3EBD6'; g.fillRect(0, 0, w, h); g.strokeStyle = TEAL_D; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = TEAL_D; g.fillRect(8, 8, w - 16, 120); g.fillStyle = '#F3EBD6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '92px Bebas'; g.fillText('PRICES · SELF SERVICE', w / 2, 74);
    g.fillStyle = '#23262F'; g.font = '84px Graduate'; g.textAlign = 'left';
    [['WASH', '$2.50'], ['DRY · 8 MIN', '25¢'], ['SOAP', '75¢']].forEach(([a, b], i) => { g.textAlign = 'left'; g.fillText(a, 70, 208 + i * 104); g.textAlign = 'right'; g.fillStyle = '#B8402F'; g.fillText(b, w - 70, 208 + i * 104); g.fillStyle = '#23262F'; });
    g.textAlign = 'center'; g.font = '54px Bebas'; g.fillStyle = '#5A5F6E'; g.fillText('LAST LOAD 9 PM  ·  NO DYEING  ·  DOG IS NOT FOR RENT', w / 2, 508);
  });
}
function socksTex() {
  return canvasTex(900, 600, (g, w, h) => {
    g.fillStyle = '#B98A52'; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, 9, ['#8E6436', '#D7AE72', '#6E4C28'], 1, 5);
    g.strokeStyle = '#6A4526'; g.lineWidth = 28; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#F6F0DE'; g.save(); g.translate(w / 2, 92); g.rotate(-0.02); g.fillRect(-250, -52, 500, 104); g.fillStyle = '#B8402F'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '86px Marker'; g.fillText('LOST SOCKS', 0, 6); g.restore();
    const r = srand(21), cols = ['#E65A4A', '#4E8FD0', '#F2C13E', '#6DB36A', '#F4F0E6', '#8C6BC0', '#F08A3C'];
    for (let i = 0; i < 7; i++) {
      const x = 120 + i * 112 + rr(r, -14, 14), y = 330 + rr(r, -50, 60); g.save(); g.translate(x, y); g.rotate(rr(r, -0.5, 0.5));
      g.fillStyle = cols[i]; g.strokeStyle = '#1B1524'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-26, -110); g.lineTo(26, -110); g.lineTo(28, 20); g.quadraticCurveTo(84, 40, 84, 74); g.quadraticCurveTo(84, 104, 40, 104); g.lineTo(-4, 104); g.quadraticCurveTo(-30, 100, -28, 60); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(-26, -110, 52, 24); if (i % 2) { g.fillStyle = 'rgba(27,21,36,0.35)'; for (let k = 0; k < 3; k++) g.fillRect(-27, -60 + k * 34, 54, 12); }
      g.fillStyle = '#D23B32'; g.beginPath(); g.arc(0, -98, 11, 0, TAU); g.fill(); g.restore();
    }
  });
}
function clockTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.translate(w / 2, h / 2); g.fillStyle = '#F6F2E6'; g.beginPath(); g.arc(0, 0, 118, 0, TAU); g.fill(); g.strokeStyle = '#23262F'; g.lineWidth = 12; g.stroke();
    g.lineCap = 'round'; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * TAU / 12); g.lineWidth = i % 3 ? 4 : 8; g.beginPath(); g.moveTo(0, -98); g.lineTo(0, -84); g.stroke(); g.restore(); }
    const hand = (a, l, lw, c) => { g.save(); g.rotate(a); g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(0, 12); g.lineTo(0, -l); g.stroke(); g.restore(); };
    hand((9 + 47 / 60) / 12 * TAU, 56, 11, '#23262F'); hand(47 / 60 * TAU, 86, 7, '#23262F'); hand(0.3, 90, 3, '#C7382E');
  });
}
function outsideTex() {   // the street through the window: the far side of Gull Street in the rain
  return canvasTex(1400, 520, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0B1020'); sky.addColorStop(0.6, '#1A2440'); sky.addColorStop(1, '#10141F'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const r = srand(17);
    for (let x = -40; x < w; ) { const bw = rr(r, 150, 260), bh = rr(r, 250, 400); g.fillStyle = ['#151A2A', '#1A2032', '#121624'][Math.floor(r() * 3)]; g.fillRect(x, h * 0.74 - bh, bw, bh);
      for (let j = 0; j < 3; j++) for (let i = 0; i < Math.floor(bw / 62); i++) { const lit = r() < 0.28; g.fillStyle = lit ? `rgba(255,${Math.round(rr(r, 170, 210))},110,${rr(r, 0.5, 0.95)})` : 'rgba(40,52,80,0.7)'; g.fillRect(x + 18 + i * 62, h * 0.74 - bh + 34 + j * 84, 36, 54); }
      x += bw + 6; }
    g.fillStyle = '#0D111B'; g.fillRect(0, h * 0.74, w, h * 0.26);
    for (const [x, c] of [[250, '255,186,104'], [760, '255,186,104'], [1190, '255,186,104'], [520, '120,255,180'], [980, '255,90,90']]) {
      const y = h * (c.startsWith('255,186') ? 0.3 : 0.56), R = c.startsWith('255,186') ? 170 : 70, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(${c},0.95)`); gr.addColorStop(0.2, `rgba(${c},0.4)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2);
      const rf = g.createLinearGradient(0, h * 0.74, 0, h); rf.addColorStop(0, `rgba(${c},0.34)`); rf.addColorStop(1, `rgba(${c},0)`); g.fillStyle = rf; g.fillRect(x - 22, h * 0.74, 44, h * 0.26);
    }
    g.strokeStyle = 'rgba(190,210,255,0.16)'; g.lineWidth = 2; for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * h, L = rr(r, 20, 60); g.beginPath(); g.moveTo(x, y); g.lineTo(x - L * 0.14, y + L); g.stroke(); }
  }, { mip: false });
}
function dropsTex() {
  return canvasTex(512, 512, (g, w, h) => {
    const r = srand(31);
    for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, L = rr(r, 30, 150); const gr = g.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, 'rgba(200,220,255,0)'); gr.addColorStop(1, 'rgba(200,220,255,0.5)'); g.strokeStyle = gr; g.lineWidth = rr(r, 1.5, 3.5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(r, -5, 5), y + L); g.stroke(); g.fillStyle = 'rgba(225,238,255,0.75)'; g.beginPath(); g.ellipse(x, y + L, 3.5, 5, 0, 0, TAU); g.fill(); }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(220,235,255,${rr(r, 0.2, 0.6)})`; g.beginPath(); g.arc(r() * w, r() * h, rr(r, 1, 3.4), 0, TAU); g.fill(); }
  }, { repeat: [3, 1.2] });
}
// the TV: a game paused on its save prompt. Two frames: the cursor blinks.
function screenTex(blink) {
  return canvasTex(512, 384, (g, w, h) => {
    g.fillStyle = '#0A1030'; g.fillRect(0, 0, w, h);
    const r = srand(5); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(160,190,255,${rr(r, 0.2, 0.8)})`; g.fillRect(Math.floor(r() * 128) * 4, Math.floor(r() * 44) * 4, 4, 4); }
    g.fillStyle = '#16204A'; g.fillRect(0, 196, w, 188); g.fillStyle = '#243070'; for (let i = 0; i < 16; i++) g.fillRect(i * 32, 196 + (i % 2) * 8, 32, 8);
    g.fillStyle = '#F2B23C'; g.fillRect(96, 140, 24, 56); g.fillStyle = '#E8E8F4'; g.fillRect(92, 116, 32, 28); g.fillStyle = '#C7382E'; g.fillRect(88, 108, 40, 12); g.fillStyle = '#8FA0D8'; g.fillRect(124, 150, 36, 8);       // a tiny knight
    g.fillStyle = '#F28A1E'; g.fillRect(368, 132, 40, 64); g.fillStyle = '#FFD98A'; g.fillRect(380, 108, 16, 28); g.fillStyle = '#FFF2C4'; g.fillRect(384, 96, 8, 16);                                                          // at a campfire
    g.fillStyle = '#05081C'; g.fillRect(56, 214, 400, 140); g.strokeStyle = '#F4F1E8'; g.lineWidth = 6; g.strokeRect(56, 214, 400, 140);
    g.fillStyle = '#F4F1E8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '50px Pixel'; g.fillText('SAVE GAME?', w / 2, 256);
    g.font = '40px Pixel'; g.fillStyle = '#FFB13C'; g.fillText('YES', 186, 318); g.fillStyle = '#8D93B8'; g.fillText('NO', 356, 318);
    if (blink) { g.fillStyle = '#FFB13C'; g.beginPath(); g.moveTo(112, 302); g.lineTo(136, 316); g.lineTo(112, 330); g.closePath(); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 2);
  }, { mip: false });
}
export function idCardTex() {   // Harbor Hill High student pass
  return canvasTex(1032, 648, (g, w, h) => {
    g.fillStyle = '#F6F3EA'; g.beginPath(); g.roundRect(0, 0, w, h, 44); g.fill();
    g.save(); g.beginPath(); g.roundRect(0, 0, w, h, 44); g.clip();
    g.fillStyle = '#263C70'; g.fillRect(0, 0, w, 150); g.fillStyle = '#E9B23C'; g.fillRect(0, 150, w, 14);
    g.fillStyle = '#F6F3EA'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '82px Graduate'; g.fillText('HARBOR HILL HIGH', 44, 82);
    g.fillStyle = '#C9D4EA'; g.fillRect(48, 210, 300, 372); g.strokeStyle = '#263C70'; g.lineWidth = 8; g.strokeRect(48, 210, 300, 372);
    g.save(); g.beginPath(); g.rect(52, 214, 292, 364); g.clip();
    g.fillStyle = '#3A3C47'; g.beginPath(); g.ellipse(198, 620, 190, 130, 0, 0, TAU); g.fill(); g.fillStyle = '#F28A1E'; g.fillRect(40, 548, 320, 30);
    g.fillStyle = '#F7ECE4'; g.strokeStyle = '#1B1524'; g.lineWidth = 9; g.beginPath(); g.arc(198, 392, 118, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#1E1A28'; g.beginPath(); g.moveTo(74, 372); for (const [x, y] of [[66, 268], [112, 306], [128, 232], [176, 284], [206, 214], [238, 286], [292, 240], [290, 312], [338, 300], [322, 372]]) g.lineTo(x, y); g.quadraticCurveTo(198, 300, 74, 372); g.fill();
    g.fillStyle = '#1B1524'; g.beginPath(); g.ellipse(156, 410, 15, 9, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(242, 410, 15, 9, 0, 0, TAU); g.fill();       // eyes half shut on photo day
    g.strokeStyle = '#1B1524'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(132, 392); g.lineTo(180, 396); g.moveTo(218, 396); g.lineTo(266, 392); g.moveTo(176, 462); g.lineTo(222, 462); g.stroke();
    g.restore();
    g.fillStyle = '#7A8198'; g.font = '40px Bebas'; g.fillText('STUDENT', 392, 232); g.fillText('AGE', 392, 412); g.fillText('GRADE', 640, 412);
    g.fillStyle = '#1B1524'; g.font = '150px Anton'; g.fillText('THEO', 388, 320); g.font = '126px Anton'; g.fillText('16', 388, 496); g.fillText('10', 636, 496);
    g.fillStyle = '#1B1524'; const r = srand(2); for (let x = 392; x < 980; ) { const bw = rr(r, 3, 11); g.fillRect(x, 566, bw, 52); x += bw + rr(r, 3, 9); }
    g.restore();
  });
}

export function makeLaundromat() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0B0E18');
  const hemi = new THREE.HemisphereLight('#FFF1D8', '#8F8478', 1.2); scene.add(hemi);
  const keyDir = V(0.28, 0.82, 0.5).normalize();
  const key = new THREE.DirectionalLight('#FFF3E0', 1.0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -7.5, right: 7.5, top: 6, bottom: -6, near: 1, far: 40 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; key.shadow.radius = 4;
  key.position.copy(keyDir).multiplyScalar(18); key.target.position.set(0, 0, 0); scene.add(key, key.target);
  // the street lamp through the window, for when the tubes are off
  const win = new THREE.DirectionalLight('#8FA8E8', 0); win.castShadow = true; win.shadow.mapSize.set(2048, 2048);
  Object.assign(win.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, near: 1, far: 40 }); win.shadow.bias = -0.0006; win.shadow.normalBias = 0.03; win.shadow.radius = 5;
  win.position.set(-3.5, 6.5, 14); win.target.position.set(-0.5, 0, -1.2); scene.add(win, win.target);
  const d7L = new THREE.PointLight('#FF8A2A', 0, 7, 2); d7L.position.set(LM.dryerX(7), LM.doorY + 0.12, LM.front + 0.95); scene.add(d7L);
  const tvL = new THREE.PointLight('#9CC0FF', 0.6, 5.5, 2); tvL.position.set(LM.tv[0] - 0.45, LM.tv[1], LM.tv[2]); scene.add(tvL);
  const stairL = new THREE.PointLight('#FFC27A', 0.5, 4, 2); stairL.position.set(LM.X - 0.5, 1.5, -1.8); scene.add(stairL);
  const conL = new THREE.PointLight('#A9C8FF', 0, 2.2, 2); conL.position.set(4.62, 0.56, 1.22); scene.add(conL);      // the screen's light off the floor, on the console
  const neonL = new THREE.PointLight('#FF5C8E', 0.8, 5, 2); neonL.position.set(0.6, 2.2, LM.Z - 0.5); scene.add(neonL);

  // ---- shell
  const floor = part(new THREE.PlaneGeometry(11, 6.4), toonMat({ map: floorTex(), bands: FLAT }), { outline: false, shadow: false }); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const ceil = part(new THREE.PlaneGeometry(11, 6.4), toonMat({ color: '#CFC8B6', bands: FLAT }), { outline: false, shadow: false }); ceil.rotation.x = Math.PI / 2; ceil.position.y = LM.H; scene.add(ceil);
  const wl = wallTex(11), ws = wallTex(6.4);
  const back = part(new THREE.PlaneGeometry(11, LM.H), toonMat({ map: wl, bands: FLAT }), { outline: false, shadow: false }); back.position.set(0, LM.H / 2, -LM.Z); scene.add(back);
  for (const s of [-1, 1]) { const w = part(new THREE.PlaneGeometry(6.4, LM.H), toonMat({ map: ws, bands: FLAT }), { outline: false, shadow: false }); w.position.set(s * LM.X, LM.H / 2, 0); w.rotation.y = -s * Math.PI / 2; scene.add(w); }
  // street wall: a long window and a glass door
  const WX0 = -4.5, WX1 = 1.6, WY0 = 0.8, WY1 = 2.7, DX0 = 2.45, DX1 = 3.5, DY = 2.25;
  const cream = toonMat({ color: CREAM, bands: FLAT }), teal = toonMat({ color: TEAL, bands: FLAT }), frameM = toonMat({ color: TEAL_D, rim: 0.2 });
  const fw = (x0, x1, y0, y1, m) => { const b = part(box(x1 - x0, y1 - y0, 0.24), m, { outline: false }); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, LM.Z + 0.12); scene.add(b); };
  fw(-LM.X, WX0, 0, LM.H, cream); fw(WX0, WX1, 0, WY0, teal); fw(WX0, WX1, WY1, LM.H, cream); fw(WX1, DX0, 0, LM.H, cream); fw(DX0, DX1, DY, LM.H, cream); fw(DX1, LM.X, 0, LM.H, cream);
  const bars = [placed(box(WX1 - WX0 + 0.1, 0.07, 0.1), { p: [(WX0 + WX1) / 2, WY0, LM.Z] }), placed(box(WX1 - WX0 + 0.1, 0.07, 0.1), { p: [(WX0 + WX1) / 2, WY1, LM.Z] })];
  for (let i = 0; i <= 3; i++) bars.push(placed(box(0.07, WY1 - WY0, 0.1), { p: [lerp(WX0, WX1, i / 3), (WY0 + WY1) / 2, LM.Z] }));
  bars.push(placed(box(0.07, DY, 0.1), { p: [DX0, DY / 2, LM.Z] }), placed(box(0.07, DY, 0.1), { p: [DX1, DY / 2, LM.Z] }), placed(box(DX1 - DX0, 0.07, 0.1), { p: [(DX0 + DX1) / 2, DY, LM.Z] }), placed(box(DX1 - DX0, 0.3, 0.06), { p: [(DX0 + DX1) / 2, 0.15, LM.Z] }), placed(box(0.04, 0.3, 0.1), { p: [DX0 + 0.16, 1.1, LM.Z - 0.04] }));
  scene.add(part(merged(bars), frameM, { outline: OL }));
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(15, 5.6), new THREE.MeshBasicMaterial({ map: outsideTex(), fog: false })); outside.position.set(-0.5, 1.9, LM.Z + 1.5); outside.rotation.y = Math.PI; scene.add(outside);
  const drops = dropsTex(), dropM = new THREE.MeshBasicMaterial({ map: drops, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  const gl1 = new THREE.Mesh(new THREE.PlaneGeometry(WX1 - WX0, WY1 - WY0), dropM); gl1.position.set((WX0 + WX1) / 2, (WY0 + WY1) / 2, LM.Z + 0.03); scene.add(gl1);
  const gl2 = new THREE.Mesh(new THREE.PlaneGeometry(DX1 - DX0, DY - 0.3), dropM); gl2.position.set((DX0 + DX1) / 2, DY / 2 + 0.15, LM.Z + 0.03); scene.add(gl2);
  // OPEN, seen from behind
  const neonM = new THREE.MeshBasicMaterial({ color: hdr('#FF5C8E', 2.2), fog: false, side: THREE.DoubleSide, transparent: true, map: canvasTex(512, 200, (g, w, h) => { g.strokeStyle = '#fff'; g.lineWidth = 15; g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '170px Bebas'; g.translate(w, 0); g.scale(-1, 1); g.strokeText('OPEN', w / 2, h / 2 + 8); }) });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.35), neonM); neon.position.set(0.58, 2.28, LM.Z - 0.04); scene.add(neon);
  const neonG = glow('#FF5C8E', 2.0, 0.35); neonG.position.set(0.58, 2.28, LM.Z - 0.1); scene.add(neonG);

  // ---- tubes on the ceiling: row 0 over the dryers, row 1 by the window
  const tubeOn = [new THREE.MeshBasicMaterial({ color: hdr('#FFF4DC', 1.7), fog: false }), new THREE.MeshBasicMaterial({ color: hdr('#FFF4DC', 1.7), fog: false })];
  const fixM = toonMat({ color: '#BDB7A8', bands: FLAT });
  [-1.3, 1.5].forEach((z, row) => { for (const x of [-3.4, 0, 3.4]) {
    const f = part(box(1.5, 0.06, 0.3), fixM, { outline: false, shadow: false }); f.position.set(x, LM.H - 0.03, z); scene.add(f);
    for (const dz of [-0.07, 0.07]) { const t = new THREE.Mesh(cyl(0.022, 0.022, 1.38, 8), tubeOn[row]); t.rotation.z = Math.PI / 2; t.position.set(x, LM.H - 0.085, z + dz); scene.add(t); }
  } });

  // ---- the dryers
  const enamel = toonMat({ color: ENAMEL, rim: 0.22, rimColor: '#FFF6E0', bands: [-0.2, 0.3, 0.72] }), band = toonMat({ color: '#9FA9B5', rim: 0.2, bands: [-0.2, 0.3, 0.72] }), chrome = toonMat({ color: STEEL, rim: 0.5, spec: 0.5, specSize: 0.86, bands: [-0.1, 0.35, 0.6] });
  const dark = toonMat({ color: '#2B2E38', bands: FLAT });
  const plinth = part(box(0.87 * 8, 0.08, 0.72), dark, { outline: false }); plinth.position.set((LM.dryerX(1) + LM.dryerX(8)) / 2, 0.04, -LM.Z + 0.38); scene.add(plinth);
  const bodyG = rbox(0.84, 1.1, 0.8, 0.035), ringG = new THREE.TorusGeometry(LM.doorR + 0.012, 0.036, 10, 40), discG = new THREE.CircleGeometry(LM.doorR, 40), innerG = new THREE.CircleGeometry(LM.doorR - 0.012, 36);
  const glassA = glassTex(false), glassD = glassTex(true), swA = swirlTex(['#E65A4A', '#F4F0E6', '#4E8FD0', '#F2C13E'], 3), swB = swirlTex(['#6DB3AD', '#F4F0E6', '#F0A24A', '#8C6BC0'], 7), swW = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * 0.56, 6, w / 2, h / 2, w / 2); gr.addColorStop(0, '#FFF6DC'); gr.addColorStop(0.35, '#FFC878'); gr.addColorStop(0.8, '#F08A32'); gr.addColorStop(1, '#B4541C'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,52,14,0.55)'; for (let k = 0; k < 4; k++) { const R = 52 + k * 20, n = 12 + k * 6; for (let i = 0; i < n; i++) { const a = i / n * TAU + k * 0.4; g.beginPath(); g.arc(w / 2 + Math.cos(a) * R, h / 2 + Math.sin(a) * R, 3.6, 0, TAU); g.fill(); } } });
  const dryers = [];
  for (let i = 1; i <= 8; i++) {
    const g = new THREE.Group(); g.position.set(LM.dryerX(i), 0, 0); scene.add(g);
    const body = part(bodyG, enamel, { outline: OL }); body.position.set(0, 0.08 + 0.55, -LM.Z + 0.4); g.add(body);
    const cb = part(rbox(0.78, 0.19, 0.03, 0.012), band, { outline: OLT, shadow: false }); cb.position.set(0, 1.045, LM.front + 0.012); g.add(cb);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.12), toonMat({ map: plateTex(i), bands: FLAT })); pl.position.set(-0.27, 1.045, LM.front + 0.03); g.add(pl);
    const slot = part(merged([placed(rbox(0.07, 0.11, 0.02, 0.008), { p: [0.0, 1.045, LM.front + 0.03] }), placed(box(0.008, 0.05, 0.024), { p: [0.0, 1.055, LM.front + 0.034] })]), chrome, { outline: OLT, shadow: false }); g.add(slot);
    const knob = part(placed(cyl(0.042, 0.046, 0.035, 20), { r: [Math.PI / 2, 0, 0], p: [0.17, 1.045, LM.front + 0.04] }), dark, { outline: OLT, shadow: false }); g.add(knob);
    const lampM = new THREE.MeshBasicMaterial({ color: '#3A1512', fog: false }), lamp = new THREE.Mesh(new THREE.CircleGeometry(0.02, 16), lampM); lamp.position.set(0.31, 1.045, LM.front + 0.03); g.add(lamp);
    // the door swings on its left edge: door.rotation.y = -1.9 is wide open
    const HX = LM.doorR + 0.05, door = new THREE.Group(); door.position.set(-HX, LM.doorY, LM.front + 0.02); g.add(door);
    const ring = part(ringG, chrome, { outline: OLT, shadow: false }); ring.position.set(HX, 0, 0); door.add(ring);
    const gasket = new THREE.Mesh(new THREE.RingGeometry(LM.doorR - 0.014, LM.doorR + 0.03, 40), new THREE.MeshBasicMaterial({ color: '#14151B' })); gasket.position.set(0, LM.doorY, LM.front + 0.006); g.add(gasket);
    const innerM = new THREE.MeshBasicMaterial({ map: i === 7 ? swW : i % 2 ? swB : swA, color: '#000000', fog: false }), inner = new THREE.Mesh(innerG, innerM); inner.position.set(0, LM.doorY, LM.front + 0.012); g.add(inner);
    const glassM = new THREE.MeshBasicMaterial({ map: i === 7 ? glassD : glassA, transparent: true, opacity: 0.94, fog: false, depthWrite: false }), glass = new THREE.Mesh(discG, glassM); glass.position.set(HX, 0, 0); glass.renderOrder = 2; door.add(glass);
    const handle = part(rbox(0.035, 0.13, 0.04, 0.012), chrome, { outline: OLT, shadow: false }); handle.position.set(HX + LM.doorR + 0.065, 0, 0.01); door.add(handle);
    // lint drawer under the door
    const drawer = new THREE.Group(); drawer.position.set(0, 0.2, LM.front + 0.012); g.add(drawer);
    const df = part(rbox(0.5, 0.1, 0.028, 0.01), band, { outline: OLT, shadow: false }); drawer.add(df);
    const dh = part(rbox(0.16, 0.022, 0.03, 0.008), chrome, { outline: OLT, shadow: false }); dh.position.set(0, 0.012, 0.022); drawer.add(dh);
    const tray = part(merged([placed(box(0.46, 0.012, 0.34), { p: [0, -0.04, -0.18] }), placed(box(0.012, 0.07, 0.34), { p: [-0.23, -0.01, -0.18] }), placed(box(0.012, 0.07, 0.34), { p: [0.23, -0.01, -0.18] })]), dark, { outline: false, shadow: false }); drawer.add(tray);
    dryers.push({ g, door, glass, glassM, inner, innerM, lampM, drawer, ring, handle, x: LM.dryerX(i) });
  }
  // the note on No. 7
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.33), toonMat({ map: noteTex(), transparent: true, alphaTest: 0.4, bands: FLAT })); note.position.set(LM.doorR + 0.055, 0.03, 0.048); note.rotation.set(-0.03, 0, -0.05); note.renderOrder = 3; dryers[6].door.add(note);
  const noteBack = new THREE.Mesh(new THREE.PlaneGeometry(0.385, 0.27), toonMat({ color: '#D2C08E', bands: FLAT })); noteBack.rotation.y = Math.PI; noteBack.position.z = -0.001; note.add(noteBack);      // the open door shows the back of the paper, not mirrored words
  // exhaust duct
  const duct = part(merged([placed(cyl(0.15, 0.15, 7.3, 16), { r: [0, 0, Math.PI / 2], p: [-0.32, 2.78, -LM.Z + 0.3] }), ...[1, 8].map(i => placed(cyl(0.1, 0.1, 1.5, 12), { p: [LM.dryerX(i), 1.93, -LM.Z + 0.3] })), ...[-3, -1.2, 0.6, 2.4].map(x => placed(cyl(0.158, 0.158, 0.05, 16), { r: [0, 0, Math.PI / 2], p: [x, 2.78, -LM.Z + 0.3] }))]), chrome, { outline: OL }); scene.add(duct);
  // wall things
  const flat = (tex, w, h, x, y, z, ry = 0, rz = 0) => { const m = part(new THREE.PlaneGeometry(w, h), toonMat({ map: tex, bands: FLAT }), { outline: false, shadow: false }); m.position.set(x, y, z); m.rotation.set(0, ry, rz); scene.add(m); return m; };
  flat(signTex(), 1.3, 0.7, -2.35, 2.0, -LM.Z + 0.012); flat(socksTex(), 1.02, 0.68, 2.28, 1.98, -LM.Z + 0.012, 0, 0.015);
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.21, 32), toonMat({ map: clockTex(), bands: FLAT })); clock.position.set(-0.32, 2.12, -LM.Z + 0.014); scene.add(clock);

  // ---- washers along the left wall
  const wb = [], wc = [], wlid = [];
  for (let i = 0; i < 4; i++) { const z = -1.75 + i * 0.76; wb.push(placed(rbox(0.7, 0.92, 0.7, 0.03), { p: [-LM.X + 0.38, 0.46, z] })); wc.push(placed(rbox(0.14, 0.2, 0.7, 0.02), { p: [-LM.X + 0.1, 1.02, z] })); wlid.push(placed(rbox(0.5, 0.025, 0.54, 0.01), { p: [-LM.X + 0.44, 0.93, z] })); }
  scene.add(part(merged(wb), enamel, { outline: OL }), part(merged(wc), band, { outline: OLT }), part(merged(wlid), band, { outline: OLT, shadow: false }));
  const soap = flat(canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#C8453A'; g.fillRect(0, 0, w, h); g.fillStyle = '#F6F0DE'; g.textAlign = 'center'; g.font = '96px Bebas'; g.fillText('SOAP', w / 2, 110); g.font = '70px Graduate'; g.fillText('75¢', w / 2, 200); g.fillStyle = '#1B1524'; g.fillRect(40, 250, w - 80, 150); g.fillStyle = '#F2C13E'; for (let i = 0; i < 3; i++) g.fillRect(56 + i * 56, 270, 40, 110); g.fillStyle = '#1B1524'; g.fillRect(70, 430, w - 140, 44); }), 0.5, 1.0, -LM.X + 0.14, 1.5, 2.2, Math.PI / 2);
  const soapB = part(rbox(0.26, 1.0, 0.5, 0.02), toonMat({ color: '#A8382F' }), { outline: OL }); soapB.position.set(-LM.X + 0.0, 1.5, 2.2); scene.add(soapB);

  // ---- folding table, towels, basket
  const T = LM.table, lam = toonMat({ color: '#E7E0CE', rim: 0.12, bands: [-0.2, 0.3, 0.75] });
  const top = part(rbox(2.4, 0.05, 1.0, 0.014), lam, { outline: OL }); top.position.set(T[0], T[1] - 0.025, T[2]); scene.add(top);
  const legs = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) legs.push(placed(cyl(0.026, 0.026, T[1] - 0.05, 10), { p: [T[0] + sx * 1.1, (T[1] - 0.05) / 2, T[2] + sz * 0.42] }));
  legs.push(placed(box(2.2, 0.03, 0.03), { p: [T[0], 0.22, T[2] - 0.42] }), placed(box(2.2, 0.03, 0.03), { p: [T[0], 0.22, T[2] + 0.42] }));
  scene.add(part(merged(legs), chrome, { outline: OLT }));
  const TOWELS = ['#F2EEE4', '#6DB3AD', '#F0A24A', '#F2EEE4', '#D9685A', '#F2EEE4', '#6DB3AD'];
  const towelG = rbox(0.36, 0.046, 0.25, 0.02, 4), towelM = c => toonMat({ color: c, rim: 0.1, bands: [-0.25, 0.25, 0.75] });
  const mats = {}; const tm = c => mats[c] || (mats[c] = towelM(c));
  function stackOf(n, x, z, seed, first = 0) { const r = srand(seed), grp = new THREE.Group(); grp.position.set(x, T[1], z); for (let i = 0; i < n; i++) { const t = part(towelG, tm(TOWELS[(first + i) % TOWELS.length]), { outline: OLT }); t.position.set(rr(r, -0.012, 0.012), 0.023 + i * 0.046, rr(r, -0.01, 0.01)); t.rotation.y = rr(r, -0.06, 0.06); grp.add(t); } scene.add(grp); return grp; }
  stackOf(7, T[0] - 0.82, T[2] + 0.12, 2, 1); stackOf(4, T[0] - 0.5, T[2] - 0.2, 5, 3);
  const stack = stackOf(3, LM.stack[0], LM.stack[2], 9, 0);
  const towel = part(towelG, tm('#F0A24A'), { outline: OLT }); scene.add(towel);      // the one in his hands
  const bk = part(lathe([[0.001, 0], [0.2, 0], [0.215, 0.02], [0.262, 0.27], [0.275, 0.28], [0.27, 0.29], [0.25, 0.28], [0.2, 0.03], [0.001, 0.03]], { seg: 24, sx: 1.25 }), toonMat({ color: '#5B79B8', rim: 0.15, side: THREE.DoubleSide }), { outline: OLT }); bk.position.set(T[0] + 0.78, T[1], T[2] + 0.05); scene.add(bk);
  [['#F2EEE4', -0.1, 0.25, 0.02, 0.16], ['#6DB3AD', 0.1, 0.27, -0.04, 0.13], ['#F2C13E', 0.02, 0.3, 0.08, 0.1]].forEach(([c, x, y, z, s]) => { const m = part(ellipsoid(s * 1.3, s * 0.7, s, 14, 10), tm(c), { outline: OLT }); m.position.set(T[0] + 0.78 + x, T[1] + y, T[2] + 0.05 + z); m.rotation.set(0.3, x * 4, 0.2); scene.add(m); });
  // his school pass, left on the table with its lanyard
  const card = new THREE.Group(); card.position.set(...LM.card); card.rotation.y = 0.16; scene.add(card);
  const cm = part(rbox(0.086, 0.0016, 0.054, 0.0007, 1), [lam, lam, toonMat({ map: idCardTex(), bands: FLAT }), lam, lam, lam], { outline: { w: 0.0012, min: 1, max: 2.4 } }); cm.position.y = 0.001; card.add(cm);
  const lan = part(tube([V(-0.043, 0.003, -0.004), V(-0.075, 0.004, -0.03), V(-0.14, 0.004, -0.062), V(-0.22, 0.004, -0.03), V(-0.25, 0.004, 0.05), V(-0.19, 0.004, 0.1), V(-0.1, 0.004, 0.062), V(-0.06, 0.006, 0.02), V(-0.043, 0.003, 0.004)], 0.0032, { seg: 6, sx: 0.5, sz: 1.6 }), toonMat({ color: '#F28A1E' }), { outline: { w: 0.0012, min: 1, max: 2 } }); card.add(lan);

  // ---- TV corner: a cart, an old tube TV, the console under it
  const wood = toonMat({ color: '#8A5A3C', rim: 0.12 }), plastic = toonMat({ color: '#34363F', rim: 0.25, rimColor: '#AFC4F0' });
  const cx = LM.X - 0.36, cz = LM.tv[2];
  scene.add(part(merged([placed(box(0.66, 0.04, 1.2), { p: [cx, 0.25, cz] }), placed(box(0.66, 0.04, 1.2), { p: [cx, 0.72, cz] }), placed(box(0.66, 0.74, 0.04), { p: [cx, 0.37, cz - 0.6] }), placed(box(0.66, 0.74, 0.04), { p: [cx, 0.37, cz + 0.6] }), placed(box(0.03, 0.74, 1.2), { p: [LM.X - 0.045, 0.37, cz] })]), wood, { outline: OL }));
  const tvB = part(merged([placed(rbox(0.52, 0.5, 0.66, 0.04), { p: [cx + 0.02, 0.74 + 0.25, cz] }), placed(rbox(0.3, 0.36, 0.5, 0.06), { p: [cx + 0.2, 0.74 + 0.22, cz] })]), plastic, { outline: OL }); scene.add(tvB);
  const scrA = screenTex(true), scrB = screenTex(false), screenM = new THREE.MeshBasicMaterial({ map: scrA, color: hdr('#FFFFFF', 1.15), fog: false });
  const scrG = new THREE.PlaneGeometry(0.5, 0.375, 12, 10); { const p = scrG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.25, y = p.getY(i) / 0.19; p.setZ(i, 0.022 * (1 - x * x) * (1 - y * y * 0.6)); } scrG.computeVertexNormals(); }
  const screen = new THREE.Mesh(scrG, screenM); screen.position.set(LM.tv[0], LM.tv[1], cz - 0.06); screen.rotation.y = -Math.PI / 2; scene.add(screen);
  const bez = part(merged([placed(box(0.03, 0.045, 0.54), { p: [LM.tv[0] - 0.005, LM.tv[1] + 0.205, cz - 0.06] }), placed(box(0.03, 0.045, 0.54), { p: [LM.tv[0] - 0.005, LM.tv[1] - 0.205, cz - 0.06] }), placed(box(0.03, 0.44, 0.03), { p: [LM.tv[0] - 0.005, LM.tv[1], cz - 0.325] }), placed(box(0.03, 0.44, 0.03), { p: [LM.tv[0] - 0.005, LM.tv[1], cz + 0.2] }), placed(box(0.02, 0.44, 0.1), { p: [LM.tv[0] + 0.0, LM.tv[1], cz + 0.265] })]), plastic, { outline: OLT, shadow: false }); scene.add(bez);
  for (let i = 0; i < 2; i++) { const k = part(placed(cyl(0.018, 0.02, 0.02, 12), { r: [0, 0, Math.PI / 2], p: [LM.tv[0] - 0.02, LM.tv[1] + 0.1 - i * 0.09, cz + 0.265] }), toonMat({ color: '#B9C0CC' }), { outline: OLT, shadow: false }); scene.add(k); }
  const tvG = glow('#9CC0FF', 1.6, 0.3); tvG.position.set(LM.tv[0] - 0.12, LM.tv[1], cz - 0.06); scene.add(tvG);
  const ant = part(merged([placed(cyl(0.005, 0.005, 0.5, 6), { r: [0, 0, 0.5], p: [cx + 0.12, 1.24 + 0.2, cz - 0.12] }), placed(cyl(0.005, 0.005, 0.5, 6), { r: [0.5, 0, -0.1], p: [cx + 0.02, 1.24 + 0.2, cz + 0.12] }), placed(cyl(0.05, 0.06, 0.03, 12), { p: [cx + 0.04, 1.255, cz] })]), chrome, { outline: OLT }); scene.add(ant);
  // console: grey box, cartridge, two pads
  const C = LM.console, grey = toonMat({ color: '#B9B6AE', rim: 0.2 }), greyD = toonMat({ color: '#6E6C72', rim: 0.15 });
  scene.add(part(merged([placed(rbox(0.26, 0.075, 0.36, 0.012), { p: [C[0], C[1], C[2]] }), placed(rbox(0.1, 0.012, 0.3, 0.004), { p: [C[0] - 0.09, C[1] + 0.04, C[2]] })]), grey, { outline: OLT }));
  scene.add(part(merged([placed(rbox(0.11, 0.1, 0.2, 0.01), { p: [C[0] + 0.03, C[1] + 0.07, C[2]] }), placed(box(0.02, 0.03, 0.07), { p: [C[0] - 0.135, C[1] - 0.005, C[2] - 0.09] }), placed(box(0.02, 0.03, 0.07), { p: [C[0] - 0.135, C[1] - 0.005, C[2] + 0.09] })]), greyD, { outline: OLT }));
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.008, 10), new THREE.MeshBasicMaterial({ color: hdr('#FF3A2A', 3), fog: false })); led.position.set(C[0] - 0.131, C[1] + 0.015, C[2] - 0.15); led.rotation.y = -Math.PI / 2; scene.add(led);
  const padG = merged([placed(rbox(0.07, 0.022, 0.15, 0.01), {}), placed(cyl(0.012, 0.012, 0.008, 10), { p: [0.012, 0.014, 0.04] }), placed(cyl(0.012, 0.012, 0.008, 10), { p: [-0.012, 0.014, 0.052] }), placed(box(0.03, 0.008, 0.012), { p: [0, 0.013, -0.04] }), placed(box(0.012, 0.008, 0.03), { p: [0, 0.013, -0.04] })]);
  const pad = part(padG, grey, { outline: OLT }); pad.position.set(4.35, 0.012, 1.02); pad.rotation.y = 0.5; scene.add(pad);
  const wire = part(tube([V(C[0] - 0.13, C[1] - 0.005, C[2] - 0.09), V(4.86, 0.2, 1.2), V(4.7, 0.012, 1.1), V(4.52, 0.012, 1.2), V(4.38, 0.016, 1.08)], 0.006, { seg: 6 }), dark, { outline: false }); scene.add(wire);

  // ---- stairs door (up to the flat) and the light switch beside it
  const sd = LM.stairs, doorM = new THREE.MeshBasicMaterial({ fog: false, color: hdr('#FFFFFF', 1.25), map: canvasTex(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#FFD08A'); gr.addColorStop(1, '#C97A3A'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(90,40,20,0.45)'; for (let i = 0; i < 7; i++) { g.fillRect(0, h - 40 - i * 46, w, 12); g.fillStyle = `rgba(90,40,20,${0.4 - i * 0.04})`; } g.fillStyle = 'rgba(60,24,10,0.5)'; g.fillRect(w - 30, 80, 10, h); }) });
  const dway = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.05), doorM); dway.position.set(LM.X - 0.006, 1.025, sd[2]); dway.rotation.y = -Math.PI / 2; scene.add(dway);
  scene.add(part(merged([placed(box(0.08, 2.14, 0.09), { p: [LM.X - 0.03, 1.07, sd[2] - 0.49] }), placed(box(0.08, 2.14, 0.09), { p: [LM.X - 0.03, 1.07, sd[2] + 0.49] }), placed(box(0.08, 0.09, 1.07), { p: [LM.X - 0.03, 2.1, sd[2]] })]), frameM, { outline: OLT }));
  const leaf = part(placed(rbox(0.05, 2.02, 0.86, 0.01), { p: [0, 1.02, -0.43] }), toonMat({ color: '#D9C9A6', rim: 0.1 }), { outline: OL }); leaf.position.set(LM.X - 0.06, 0, sd[2] - 0.44); leaf.rotation.y = Math.PI + 1.15; scene.add(leaf);
  const sw = new THREE.Group(); sw.position.set(...LM.sw); scene.add(sw);
  const plate = part(rbox(0.012, 0.125, 0.078, 0.005), toonMat({ color: '#EEE7D2', rim: 0.2, bands: [-0.2, 0.3, 0.75] }), { outline: OLT, shadow: false }); sw.add(plate);
  const lever = part(placed(rbox(0.03, 0.014, 0.016, 0.004), { p: [-0.015, 0, 0] }), toonMat({ color: '#F6F1E2', rim: 0.3 }), { outline: OLT, shadow: false }); lever.position.set(-0.006, 0, 0); sw.add(lever);
  for (const s of [-1, 1]) { const sc = new THREE.Mesh(new THREE.CircleGeometry(0.0045, 10), new THREE.MeshBasicMaterial({ color: '#6E6A60' })); sc.position.set(-0.0065, s * 0.045, 0); sc.rotation.y = -Math.PI / 2; sw.add(sc); }

  // ---- a cart and a bench, so the floor is not empty
  const cart = new THREE.Group(); cart.position.set(1.55, 0, 1.25); cart.rotation.y = 0.35; scene.add(cart);
  cart.add(part(placed(rbox(0.82, 0.5, 0.52, 0.06), { p: [0, 0.6, 0] }), toonMat({ color: '#56688A', rim: 0.15 }), { outline: OL }));
  const cf = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cf.push(placed(cyl(0.014, 0.014, 0.78, 8), { p: [sx * 0.4, 0.47, sz * 0.25] }), placed(cyl(0.045, 0.045, 0.03, 12), { r: [Math.PI / 2, 0, 0], p: [sx * 0.4, 0.045, sz * 0.25] })); }
  cf.push(placed(box(0.84, 0.02, 0.02), { p: [0, 0.86, 0.25] }), placed(box(0.84, 0.02, 0.02), { p: [0, 0.86, -0.25] }), placed(box(0.02, 0.02, 0.52), { p: [0.41, 0.86, 0] }), placed(box(0.02, 0.02, 0.52), { p: [-0.41, 0.86, 0] }), placed(box(0.84, 0.02, 0.52), { p: [0, 0.14, 0] }));
  cart.add(part(merged(cf), chrome, { outline: OLT }));
  scene.add(part(merged([placed(rbox(1.9, 0.06, 0.42, 0.015), { p: [-2.7, 0.46, LM.Z - 0.4] }), placed(box(0.06, 0.44, 0.36), { p: [-3.5, 0.22, LM.Z - 0.4] }), placed(box(0.06, 0.44, 0.36), { p: [-1.9, 0.22, LM.Z - 0.4] })]), wood, { outline: OL }));

  // ---- state
  const state = { mode: '' };
  const loc = {
    scene, keyDir, hemi, key, win, d7L, tvL, stairL, dryers, towel, stack, sw, lever, card, note, screenM, cart,
    stackTop: n => V(LM.stack[0], LM.stack[1] + 0.023 + n * 0.046, LM.stack[2]),
    setLights(mode) {
      if (state.mode === mode) return; state.mode = mode;
      const on = mode === 'on', dim = mode === 'dim';
      hemi.intensity = on ? 1.22 : dim ? 0.3 : 0.13; hemi.color.set(on ? '#FFF1D8' : '#93A4D4'); hemi.groundColor.set(on ? '#8F8478' : '#2E2C40');
      key.intensity = on ? 1.0 : dim ? 0.2 : 0; key.color.set(on ? '#FFF3E0' : '#C9D2F0'); key.castShadow = on || dim;
      win.intensity = on ? 0 : dim ? 0.5 : 0.62; win.castShadow = !on;
      tubeOn[0].color.copy(on ? hdr('#FFF4DC', 1.7) : new THREE.Color('#2A2A30')); tubeOn[1].color.copy(on ? hdr('#FFF4DC', 1.7) : dim ? hdr('#DCE6FF', 0.85) : new THREE.Color('#2A2A30'));
      neonM.color.copy(on ? hdr('#FF5C8E', 2.2) : new THREE.Color('#3A2230')); neonG.visible = on; neonL.intensity = on ? 0.8 : 0;
      loc.tvBase = on ? 0.5 : dim ? 1.1 : 1.4; tvL.intensity = loc.tvBase; conL.intensity = on ? 0 : 0.8; stairL.intensity = on ? 0.4 : 0.9; lever.rotation.z = (on || dim ? -1 : 1) * 0.42;
      scene.background.set(on ? '#0B0E18' : '#05070D');
      dryers.forEach((d, i) => { const run = on && (i === 1 || i === 4); d.lampM.color.copy(run ? hdr('#5CFF8A', 2.2) : new THREE.Color(i === 6 ? '#241210' : '#3A1512')); d.run = run; if (i !== 6) d.innerM.color.set(run ? '#8E8E8E' : '#000000'); });
    },
    // d7: 0..1 glow of dryer No. 7; ding: 0..1 flash of its lamp
    update(t, camera, { d7 = 0, ding = 0, open = 0 } = {}) {
      dryers[6].door.rotation.y = -1.95 * open;
      drops.offset.y = (t * 0.05) % 1;
      screenM.map = Math.floor(t * 2.2) % 2 ? scrA : scrB; screenM.color.copy(hdr('#FFFFFF', 1.12 + 0.06 * noise1(t * 30, 2)));
      tvG.material.opacity = 0.9 + 0.1 * noise1(t * 30, 2);
      for (const d of dryers) if (d.run) d.inner.rotation.z = -t * 5.2;
      const s = dryers[6], fl = d7 * (0.9 + 0.1 * noise1(t * 14, 5));
      s.innerM.color.copy(hdr('#FFB060', 2.1 * fl)); s.inner.rotation.z = -t * 1.6; s.glassM.opacity = lerp(0.94, 0.3, clamp(d7 * 1.5));
      d7L.intensity = 2.6 * fl; s.lampM.color.copy(ding > 0.01 || d7 > 0.01 ? hdr('#FFB040', 1 + 3 * Math.max(ding, d7 * 0.5)) : new THREE.Color('#241210'));
    },
  };
  loc.setLights('on');
  return loc;
}
