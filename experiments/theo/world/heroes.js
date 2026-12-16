// The people of Harbor Hill Academy (episode "dummy"): Principal Crane, who was the hero Paragon; the Honor Roll (Cade, Hog,
// Tally, Sloane); Mr. Hollis, the janitor of the Room; students in the Academy's blazer for the close shots; and what they
// hold (a microphone, speech cards, a mop and its bucket, a dryer token). The people are drawn figures (world/comic.js): bodies by
// makePerson painted from a palette like Theo, heads in the reference style. They come inked and in the daylight palette:
//   const c = makeCrane(); scene.add(c.fig.root); c.palette(CAST_DAY);
//   per frame: c.setFace(CRANE.order); c.fig.pose(standPose(c.fig.dim)); c.update(t, {}); c.light(camera, [-0.7, 0.45, 0.55]); c.shade(camera);
import * as THREE from 'three';
import { toonMat, part } from '../engine/toon.js';
import { canvasTex, lerp, clamp, smooth, TAU, srand, rr } from '../engine/util.js';
import { box, rbox, cyl, ellipsoid, tube, bez, lathe, merged, placed } from '../engine/geo.js';
import { comicPerson, CAST_DAY } from './comic.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const AC = { navy: '#22386E', navyD: '#16244A', gold: '#F2B92E', cream: '#F6F3EA', black: '#22222E', teal: '#17B3A6', coverall: '#8D94A6', red: '#D9362F' };

// ---- faces ------------------------------------------------------------------------------------------------------------------------
const F0 = { browIn: 0.4, browOut: 0.4, eyeH: 0.09, eyeW: 0.13, iris: 0.074, pupil: 0.034, lookX: 0, lookY: -0.01, lidDrop: 0.25, mw: 0.16, my: -0.57, smile: 0.03, open: 0, teeth: 0, skew: 0, sweat: 0, gloom: 0, wob: 0, crease: 0.4, tilt: 0 };
export const CRANE = {
  stern: { ...F0, browIn: 0.29, browOut: 0.4, eyeH: 0.075, lidDrop: 0.32, mw: 0.17, my: -0.6, smile: -0.035, crease: 0.9 },
  calm: { ...F0, browIn: 0.36, browOut: 0.41, eyeH: 0.08, lidDrop: 0.3, mw: 0.16, my: -0.6, smile: 0.0, crease: 0.8 },
  order: { ...F0, browIn: 0.2, browOut: 0.41, eyeH: 0.09, lidDrop: 0.15, mw: 0.23, my: -0.6, smile: -0.03, open: 0.14, teeth: 1, crease: 1 },
  talk: { ...F0, browIn: 0.3, browOut: 0.4, eyeH: 0.08, lidDrop: 0.3, mw: 0.17, my: -0.6, smile: -0.01, open: 0.07, teeth: 1, crease: 0.9 },
  strain: { ...F0, browIn: 0.15, browOut: 0.4, eyeH: 0.06, lidDrop: 0.4, mw: 0.3, my: -0.59, smile: 0.0, open: 0.13, teeth: 1, crease: 1, sweat: 0.6 },
  shock: { ...F0, browIn: 0.52, browOut: 0.45, eyeH: 0.16, iris: 0.05, pupil: 0.02, lidDrop: 0, mw: 0.13, my: -0.61, smile: -0.04, open: 0.09, crease: 0.3 },
};
export const CADE = {
  smug: { ...F0, browIn: 0.37, browOut: 0.45, eyeH: 0.085, lidDrop: 0.28, mw: 0.2, smile: 0.08, skew: 0.035, crease: 0.2 },
  speech: { ...F0, browIn: 0.43, browOut: 0.44, eyeH: 0.1, lidDrop: 0.12, mw: 0.2, smile: 0.07, open: 0.09, teeth: 1, crease: 0.2 },
  aim: { ...F0, browIn: 0.2, browOut: 0.42, eyeH: 0.07, lidDrop: 0.3, mw: 0.14, smile: -0.025, crease: 0.3 },
  fire: { ...F0, browIn: 0.16, browOut: 0.42, eyeH: 0.08, lidDrop: 0.15, mw: 0.26, smile: 0.0, open: 0.15, teeth: 1, crease: 0.6 },
  shock: { ...F0, browIn: 0.52, browOut: 0.46, eyeH: 0.16, iris: 0.052, pupil: 0.02, lidDrop: 0, mw: 0.12, my: -0.6, smile: -0.05, open: 0.1, crease: 0, sweat: 0.7 },
};
export const HOG = {
  grin: { ...F0, browIn: 0.2, browOut: 0.37, eyeH: 0.065, eyeW: 0.12, lidDrop: 0.35, mw: 0.36, my: -0.57, smile: 0.11, open: 0.12, teeth: 1, skew: 0.03, crease: 1 },
  bored: { ...F0, browIn: 0.24, browOut: 0.36, eyeH: 0.06, eyeW: 0.12, lidDrop: 0.5, mw: 0.2, my: -0.6, smile: -0.02, crease: 0.6 },
  rage: { ...F0, browIn: 0.12, browOut: 0.4, eyeH: 0.07, eyeW: 0.12, lidDrop: 0.2, mw: 0.34, my: -0.585, smile: -0.02, open: 0.17, teeth: 1, crease: 1 },
  stuck: { ...F0, browIn: 0.5, browOut: 0.38, eyeH: 0.14, eyeW: 0.12, iris: 0.055, pupil: 0.022, lidDrop: 0, mw: 0.15, my: -0.61, smile: -0.04, open: 0.06, crease: 0.2, sweat: 0.8 },
};
export const TALLY = {
  smirk: { ...F0, browIn: 0.36, browOut: 0.44, eyeH: 0.1, eyeW: 0.145, iris: 0.08, lidDrop: 0.3, mw: 0.15, smile: 0.075, skew: 0.045, crease: 0 },
  laugh: { ...F0, browIn: 0.44, browOut: 0.45, eyeH: 0.03, eyeW: 0.145, lidDrop: 0.2, mw: 0.22, smile: 0.11, open: 0.12, teeth: 1, crease: 0 },
  race: { ...F0, browIn: 0.24, browOut: 0.43, eyeH: 0.09, eyeW: 0.145, iris: 0.08, lidDrop: 0.2, mw: 0.2, smile: 0.06, open: 0.07, teeth: 1, crease: 0 },
  shock: { ...F0, browIn: 0.52, browOut: 0.46, eyeH: 0.17, eyeW: 0.15, iris: 0.055, pupil: 0.022, lidDrop: 0, mw: 0.11, my: -0.6, smile: -0.04, open: 0.1, crease: 0 },
};
export const SLOANE = {
  cold: { ...F0, browIn: 0.34, browOut: 0.43, eyeH: 0.075, eyeW: 0.145, iris: 0.078, lidDrop: 0.45, mw: 0.11, my: -0.58, smile: -0.012, crease: 0 },
  say: { ...F0, browIn: 0.36, browOut: 0.44, eyeH: 0.08, eyeW: 0.145, iris: 0.078, lidDrop: 0.4, mw: 0.12, my: -0.58, smile: 0.02, open: 0.045, crease: 0 },
  shut: { ...F0, browIn: 0.32, browOut: 0.42, eyeH: 0.012, eyeW: 0.145, lidDrop: 0.2, mw: 0.13, my: -0.58, smile: 0.05, crease: 0 },
  shock: { ...F0, browIn: 0.52, browOut: 0.46, eyeH: 0.165, eyeW: 0.15, iris: 0.055, pupil: 0.022, lidDrop: 0, mw: 0.1, my: -0.6, smile: -0.04, open: 0.07, crease: 0 },
};
export const HOLLIS = {
  kind: { ...F0, browIn: 0.43, browOut: 0.4, eyeH: 0.06, lidDrop: 0.35, mw: 0.19, my: -0.6, smile: 0.085, crease: 1, tilt: -0.01 },
  talk: { ...F0, browIn: 0.43, browOut: 0.4, eyeH: 0.07, lidDrop: 0.3, mw: 0.17, my: -0.6, smile: 0.05, open: 0.06, teeth: 1, crease: 1 },
  wink: { ...F0, browIn: 0.44, browOut: 0.4, eyeH: 0.02, lidDrop: 0.3, mw: 0.2, my: -0.6, smile: 0.1, crease: 1 },
  blank: { ...F0, browIn: 0.42, browOut: 0.41, eyeH: 0.1, lidDrop: 0.12, lookY: -0.02, mw: 0.13, my: -0.6, smile: 0.0, crease: 0.7 },      // after the wipe: he does not know you
  grave: { ...F0, browIn: 0.34, browOut: 0.4, eyeH: 0.075, lidDrop: 0.3, mw: 0.14, my: -0.6, smile: -0.03, crease: 1 },
};
export const STUDENT = {
  idle: { ...F0, crease: 0 }, grin: { ...F0, browIn: 0.3, browOut: 0.43, eyeH: 0.085, mw: 0.25, smile: 0.1, open: 0.09, teeth: 1, crease: 0.2 },
  fierce: { ...F0, browIn: 0.16, browOut: 0.42, eyeH: 0.08, lidDrop: 0.15, mw: 0.27, my: -0.58, smile: -0.01, open: 0.16, teeth: 1, crease: 0.5 },
  strain: { ...F0, browIn: 0.14, browOut: 0.4, eyeH: 0.055, lidDrop: 0.4, mw: 0.3, my: -0.585, smile: 0.01, open: 0.13, teeth: 1, crease: 1, sweat: 0.7 },
  shock: { ...F0, browIn: 0.52, browOut: 0.46, eyeH: 0.165, iris: 0.052, pupil: 0.02, lidDrop: 0, mw: 0.12, my: -0.6, smile: -0.05, open: 0.1, crease: 0 },
  worry: { ...F0, browIn: 0.52, browOut: 0.37, eyeH: 0.105, lidDrop: 0.08, mw: 0.13, my: -0.6, smile: -0.06, open: 0.035, crease: 0.4 },      // the inner brows up
  warm: { ...F0, browIn: 0.4, browOut: 0.42, eyeH: 0.06, lidDrop: 0.32, mw: 0.24, my: -0.59, smile: 0.12, open: 0.05, teeth: 1, crease: 0.4 },
  focus: { ...F0, browIn: 0.3, browOut: 0.41, eyeH: 0.07, lidDrop: 0.3, lookY: -0.35, mw: 0.11, my: -0.6, smile: 0.01, crease: 0.3 },      // eyes down on her page
};

// ---- bodies -------------------------------------------------------------------------------------------------------------------------
// a figure H metres tall: the rig's lengths. sh: half the shoulder width; leg: longer or shorter legs for the same height
const dims = (H, { sh = 0.19, leg = 1, hipW = 0.1, head = 0.155 } = {}) => {
  const k = (H - 0.416) / 1.44, L = k * leg, T = k * (2 - leg);      // legs straight when he stands: the hip joint is hipDrop under hipH
  return { hipH: 0.86 * L + 0.078 + 0.045 - 0.012, hipW, hipDrop: -0.045, spine: 0.32 * T, shoulder: [sh, 0.175 * T, 0], neck: [0, 0.26 * T, 0.006], headUp: head, upperArm: 0.3 * k, foreArm: 0.265 * k, thigh: 0.445 * L, shin: 0.415 * L, ankleH: 0.078 };
};
// the trunk's outline for the lathe: hem (radius, how far below the chest joint), waist, shoulders, up to the neck
const trunk = (d, { hem = 0.2, waist = 0.2, sh = d.shoulder[0], len = d.spine + 0.085, flare = 1.03 } = {}) => {
  const top = d.shoulder[1] + 0.095;
  return [[0.001, -len], [hem * 0.8, -len], [hem, -len + 0.02], [hem * flare, -len * 0.76], [waist, -len * 0.4], [lerp(waist, sh, 0.55), -len * 0.1], [sh * 1.0, top * 0.2], [sh * 0.99, top * 0.45], [sh * 0.93, top * 0.67], [sh * 0.77, top * 0.83], [sh * 0.53, top * 0.94], [sh * 0.4, top], [0.001, top]];
};
// a jacket or a suit painted on the trunk: the front's centre is at u = 0 and 1, his left side at 0.25, the back at 0.5.
// o: base, lapel, shirt, tie, piping, buttons (colour), crest (drawn on his left chest), neck (how far down the V goes, 0..1 from the top)
function suitTex(o, extra = null) {
  return canvasTex(2048, 1024, (g, w, h) => {
    g.fillStyle = o.base; g.fillRect(0, 0, w, h);
    const top = h * 0.06, vee = h * (o.vee ?? 0.5), vw = w * (o.vw ?? 0.062);
    for (const s of [1, -1]) {
      const X = x => (s > 0 ? x : w - x);
      if (o.shirt) { g.fillStyle = o.shirt; g.beginPath(); g.moveTo(X(0), 0); g.lineTo(X(vw), 0); g.lineTo(X(vw), top); g.lineTo(X(0), vee); g.closePath(); g.fill(); }
      if (o.tie) { g.fillStyle = o.tie; g.beginPath(); g.moveTo(X(0), top * 0.9); g.lineTo(X(w * 0.014), top * 1.3); g.lineTo(X(w * 0.011), vee * 0.8); g.lineTo(X(0), vee * 0.93); g.closePath(); g.fill(); }
      if (o.lapel) { g.fillStyle = o.lapel; g.beginPath(); g.moveTo(X(vw), 0); g.lineTo(X(vw * 2.1), 0); g.lineTo(X(vw * 1.9), top * 2.4); g.lineTo(X(vw * 1.25), top * 2.9); g.lineTo(X(vw * 1.45), top * 3.6); g.lineTo(X(2), vee + h * 0.03); g.lineTo(X(0), vee); g.lineTo(X(vw), top); g.closePath(); g.fill(); }
      g.strokeStyle = o.piping || o.line || 'rgba(10,12,30,0.55)'; g.lineWidth = o.piping ? 12 : 8; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(X(vw), 0); g.lineTo(X(vw), top); g.lineTo(X(1), vee); if (!o.closed) g.lineTo(X(1), h * 0.97); g.stroke();
      if (o.lapel) { g.strokeStyle = o.line || 'rgba(10,12,30,0.55)'; g.lineWidth = 7; g.beginPath(); g.moveTo(X(vw * 2.1), 0); g.lineTo(X(vw * 1.9), top * 2.4); g.lineTo(X(vw * 1.25), top * 2.9); g.lineTo(X(vw * 1.45), top * 3.6); g.lineTo(X(2), vee + h * 0.03); g.stroke(); }
      if (o.buttons) { g.fillStyle = o.buttons; for (const y of o.buttonsY || [0.6, 0.74]) { g.beginPath(); g.arc(X(w * 0.016), h * y, 15, 0, TAU); g.fill(); g.strokeStyle = 'rgba(10,12,30,0.5)'; g.lineWidth = 4; g.stroke(); } }
      if (o.pockets !== false) { g.strokeStyle = o.line || 'rgba(10,12,30,0.5)'; g.lineWidth = 7; g.beginPath(); g.moveTo(X(w * 0.06), h * 0.72); g.lineTo(X(w * 0.135), h * 0.725); g.stroke(); }
    }
    if (o.hem) { g.fillStyle = o.hem; g.fillRect(0, h * 0.955, w, h * 0.03); }
    if (o.crest) o.crest(g, w * 0.088, h * 0.33, w, h);
    if (extra) extra(g, w, h);
  }, { aniso: 8 });
}
// the Academy's crest: a gold shield with a star
const crest = (g, x, y) => { g.save(); g.translate(x, y); g.fillStyle = AC.gold; g.beginPath(); g.moveTo(-34, -40); g.lineTo(34, -40); g.lineTo(34, 6); g.quadraticCurveTo(30, 36, 0, 50); g.quadraticCurveTo(-30, 36, -34, 6); g.closePath(); g.fill(); g.strokeStyle = AC.navyD; g.lineWidth = 6; g.stroke(); g.fillStyle = AC.navyD; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, r = i & 1 ? 9 : 22; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.restore(); };
const star = (g, x, y, R, fill, line = null) => { g.save(); g.translate(x, y); g.fillStyle = fill; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, r = i & 1 ? R * 0.42 : R; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = R * 0.12; g.stroke(); } g.restore(); };

// hairlines: the latitude (deg) above which hair grows, by azimuth (deg, 0 = the front)
const tooth = (x, period) => Math.abs((((x / period) % 1) + 1) % 1 - 0.5) * 2;
// an edge cut into locks: between two notches (deg) it dips by `drop` degrees to a point; strands are drawn up from the notches
const chunk = (th, N, drop, skew = 0.5) => { for (let i = 0; i < N.length - 1; i++) if (th >= N[i] && th <= N[i + 1]) { const x = (th - N[i]) / (N[i + 1] - N[i]); return -drop * (x < skew ? x / skew : (1 - x) / (1 - skew)); } return 0; };
const BOB_F = [-52, -31, -9, 14, 35, 52], BOB_H = [62, 82, 106, 131, 156, 180];      // the notches of a bob: its fringe, its hem (one side)
// strands: [azimuth, from, to (0 = the crown, 1 = the edge), width, bend]
const BOB_STRANDS = [[14, 0.06, 1, 1.0, -5], [-31, 0.62, 1, 0.9, 3], [-9, 0.7, 1, 0.9, 0], [35, 0.66, 1, 0.9, -3], ...[1, -1].flatMap(s => [[s * 82, 0.42, 1, 1, 0], [s * 106, 0.55, 1, 1, 0], [s * 131, 0.5, 1, 1, 0], [s * 156, 0.6, 1, 1, 0]]), [180, 0.5, 1, 1, 0]];
const TAIL_STRANDS = [[-37, 0.66, 1, 0.9, 5], [-14, 0.52, 1, 0.9, 3], [9, 0.6, 1, 0.9, -2], [31, 0.5, 1, 0.9, -5], [-66, 0.7, 1, 0.8, 8], [62, 0.68, 1, 0.8, -8], [-100, 0.6, 1, 0.8, 10], [100, 0.6, 1, 0.8, -10]];
const HAIRS = {
  // short, brushed back: a high forehead with a point in the middle, short at the temples
  back: th => { const a = Math.abs(th); return (a < 40 ? lerp(41, 37, a / 40) : a < 70 ? lerp(37, 16, (a - 40) / 30) : a < 100 ? lerp(16, 2, (a - 70) / 30) : lerp(2, -26, (a - 100) / 80)) - 7 * Math.exp(-((th / 11) ** 2)); },
  // a neat side parting with a full fringe
  part: th => { const a = Math.abs(th); return (a < 46 ? lerp(th > 0 ? 30 : 38, 30, a / 46) : a < 76 ? lerp(30, 6, (a - 46) / 30) : a < 104 ? lerp(6, -4, (a - 76) / 28) : lerp(-4, -28, (a - 104) / 76)) + 2.2 * tooth(th, 14); },
  // a bob: a heavy straight fringe down to the brows, the sides and the back cut at the jaw
  bob: th => { const a = Math.abs(th); return a < 52 ? 21 + chunk(th, BOB_F, 8, 0.62) : a < 62 ? lerp(21, -29, (a - 52) / 10) : -29 + chunk(a, BOB_H, 9, 0.45); },
  // long hair pulled back into a tail
  tail: th => { const a = Math.abs(th); return a < 44 ? lerp(40, 34, a / 44) : a < 72 ? lerp(34, 8, (a - 44) / 28) : a < 100 ? lerp(8, -8, (a - 72) / 28) : lerp(-8, -30, (a - 100) / 80); },
  // a crop with a jagged fringe
  crop: th => { const a = Math.abs(th); return (a < 50 ? lerp(33, 30, a / 50) : a < 78 ? lerp(30, 4, (a - 50) / 28) : a < 104 ? lerp(4, -6, (a - 78) / 26) : lerp(-6, -28, (a - 104) / 76)) + 6 * tooth(th + 7, 17) * (a < 60 ? 1 : 0.3); },
  // curls: a tall, round mass
  curls: th => { const a = Math.abs(th); return (a < 56 ? 30 : a < 84 ? lerp(30, -4, (a - 56) / 28) : lerp(-4, -30, (a - 84) / 96)) + 3.5 * tooth(th, 11); },
  // shaved: a shadow of stubble with a hard edge
  buzz: th => { const a = Math.abs(th); return (a < 36 ? 38 : a < 56 ? lerp(40, 22, (a - 36) / 20) : a < 72 ? lerp(22, -4, (a - 56) / 16) : a < 104 ? -5 : lerp(-6, -28, (a - 104) / 76)); },
  // a ring of hair round a bald crown
  ring: th => { const a = Math.abs(th); return a < 48 ? lerp(84, 80, a / 48) : a < 92 ? lerp(80, 20, (a - 48) / 44) : lerp(20, -20, (a - 92) / 88); },
};
const HOL = { w: 0.0105, min: 1.6, max: 6 };
// the hair of a bob hangs straight from the widest part of the head instead of following the jaw in
const bobThick = (k = 1.13) => lat => k + 0.24 * smooth(clamp((6 - lat) / 40));
// when a figure is complete: what was built with toon materials is painted from the palette, the parts are inked
const finish = (p, name, faces) => { p.celify(); p.ink(); p.palette(CAST_DAY); p.name = name; p.faces = faces; return p; };

// ---- Principal Crane: grey, broad, a navy suit with a gold star in the lapel. hero: true is Paragon, the white suit under it ------------
export function makeCrane({ hero = false } = {}) {
  const d = dims(1.93, { sh: 0.235, hipW: 0.108, head: 0.19 });
  const tex = hero
    ? suitTex({ base: '#F4F2EC', closed: true, pockets: false, line: 'rgba(60,60,90,0.5)', hem: AC.gold }, (g, w, h) => {
      for (const x of [0, w]) star(g, x, h * 0.34, 150, AC.gold, '#B9861C');                                                  // the star on his chest
      g.fillStyle = AC.gold; g.fillRect(0, 0, w, h * 0.055); g.fillRect(0, h * 0.8, w, h * 0.05);                              // the collar and the belt
      g.strokeStyle = 'rgba(70,70,110,0.4)'; g.lineWidth = 8; for (const s of [1, -1]) { const X = x => (s > 0 ? x : w - x); g.beginPath(); g.moveTo(X(w * 0.1), h * 0.5); g.quadraticCurveTo(X(w * 0.06), h * 0.56, X(w * 0.02), h * 0.57); g.stroke(); g.beginPath(); g.moveTo(X(w * 0.13), h * 0.62); g.quadraticCurveTo(X(w * 0.08), h * 0.68, X(w * 0.03), h * 0.68); g.stroke(); }
    })
    : suitTex({ base: '#1E2E5C', lapel: '#182650', shirt: '#F6F4EE', tie: '#8E1F2B', buttons: '#141C3A', vee: 0.56, vw: 0.07, line: 'rgba(8,10,28,0.7)' }, (g, w, h) => { star(g, w * 0.075, h * 0.2, 30, AC.gold, '#B9861C'); g.fillStyle = '#F6F4EE'; g.fillRect(w * 0.07, h * 0.31, w * 0.05, h * 0.014); });
  const p = comicPerson({
    dims: d, HS: 0.134, skin: '#E2B28E', hair: '#C9CBD6', face: CRANE.stern,
    comic: { shape: { jaw: 0.08, chin: 0.22, chinOut: 0.5, brow: 1, cheek: 0.02 }, nose: { len: 1.05, w: 1.05, out: 1.1, hook: 0.6 }, ears: { k: 1.05 },
      look: { iris: '#5E7FA8', irisRim: '#26384E', brow: '#7E8090', browW: 1.25, browY: -0.015, age: 0.8, cheek: true, cleft: true } },
    torso: { profile: trunk(d, { hem: 0.2, waist: hero ? 0.19 : 0.215, sh: 0.238 }), sz: 0.78, tex },
    arms: { r: [0.084, 0.07, 0.058], color: hero ? '#F4F2EC' : '#1E2E5C', cuff: hero ? AC.gold : '#F6F4EE' }, neckR: 0.064, neckH: 0.15, pants: hero ? '#F4F2EC' : '#1A2850', legR: [0.104, 0.078, 0.06],
    shoes: hero ? { upper: AC.gold, sole: '#B9861C', accent: AC.gold, s: 1.2, high: true } : { upper: '#2A2420', sole: '#14100E', accent: '#2A2420', s: 1.2 }, hand: 1.1,
  });
  // grey hair brushed back from a point on the forehead: a cap, heavier on top, and three ridges over the crown
  p.cap(HAIRS.back, lat => 1.06 + 0.06 * smooth(clamp((lat - 25) / 40)));
  for (const [x, k] of [[0, 1], [0.33, 0.9], [-0.33, 0.9]]) p.lock([[x, 0.66, 0.6], [x * 1.08, 0.99, 0.28], [x * 1.05, 1.02, -0.22], [x * 0.9, 0.78, -0.62]], 0.19 * k);
  return finish(p, hero ? 'paragon' : 'crane', CRANE);
}

// ---- Cade: the golden boy. A white blazer with gold lapels, fair hair with a wave at the front -----------------------------------------
export function makeCade() {
  const d = dims(1.8, { sh: 0.196, hipW: 0.098, head: 0.185 });
  const p = comicPerson({
    dims: d, HS: 0.128, skin: '#F3CDA9', hair: '#EDBE4C', face: CADE.smug,
    comic: { shape: { jaw: 0.03, chin: 0.05 }, nose: { len: 0.96, w: 0.86, out: 0.98, tip: -0.4 }, look: { iris: '#3F8FD0', irisRim: '#1E4A78', brow: '#9A6E22', browW: 0.85, browY: 0.01 } },
    torso: { profile: trunk(d, { hem: 0.178, waist: 0.17, sh: 0.2 }), sz: 0.74, tex: suitTex({ base: AC.cream, lapel: AC.gold, shirt: '#2B3F7A', tie: AC.gold, piping: AC.gold, buttons: AC.gold, hem: AC.gold, crest, line: 'rgba(120,90,30,0.7)' }) },
    arms: { r: [0.064, 0.055, 0.046], color: AC.cream, cuff: AC.gold }, neckR: 0.048, neckH: 0.15, pants: '#EDE9DE', legR: [0.084, 0.062, 0.05], shoes: { upper: '#FFFFFF', sole: AC.gold, accent: AC.gold, s: 1.05 }, hand: 0.98,
  });
  p.cap(HAIRS.part, lat => 1.09 + 0.05 * smooth(clamp((lat - 25) / 40)));
  p.lock([[-0.32, 0.62, 0.66], [0.0, 1.04, 0.6], [0.42, 1.0, 0.3], [0.62, 0.72, 0.05]], 0.26);      // the wave over his forehead
  p.lock([[-0.44, 0.68, 0.46], [-0.3, 1.03, 0.1], [0.1, 1.03, -0.3], [0.3, 0.76, -0.6]], 0.25);
  return finish(p, 'cade', CADE);
}

// ---- Hog: two metres, a shaved head, the team's jacket with its sleeves torn off, red wraps on his fists -------------------------------------
export function makeHog() {
  const d = dims(2.04, { sh: 0.275, hipW: 0.115, head: 0.188 });
  const tex = canvasTex(2048, 1024, (g, w, h) => {
    g.fillStyle = AC.navy; g.fillRect(0, 0, w, h);
    const rib = (y0, y1) => { g.fillStyle = AC.gold; g.fillRect(0, y0, w, y1 - y0); g.fillStyle = AC.navy; const hh = y1 - y0; g.fillRect(0, y0 + hh * 0.28, w, hh * 0.14); g.fillRect(0, y0 + hh * 0.6, w, hh * 0.14); };
    rib(h * 0.9, h); rib(0, h * 0.07);
    for (const x of [0, w]) { g.fillStyle = AC.navyD; g.fillRect(x - 16, h * 0.07, 32, h * 0.83); g.fillStyle = AC.cream; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + (x ? -7 : 7), h * (0.16 + k * 0.125), 9, 0, TAU); g.fill(); } }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.font = '230px Graduate'; g.strokeStyle = AC.cream; g.lineWidth = 26; g.strokeText('H', w * 0.085, h * 0.36); g.fillStyle = AC.gold; g.fillText('H', w * 0.085, h * 0.36);
    g.fillStyle = AC.cream; g.font = '140px Graduate'; g.fillText('HONOR', w * 0.5, h * 0.25); g.font = '340px Graduate'; g.lineWidth = 22; g.strokeStyle = AC.gold; g.strokeText('01', w * 0.5, h * 0.56); g.fillText('01', w * 0.5, h * 0.56);
  }, { aniso: 8 });
  const skinC = '#D9A27A';
  const p = comicPerson({
    dims: d, HS: 0.14, skin: skinC, hair: '#B4835F', face: HOG.grin,
    comic: { shape: { jaw: 0.16, chin: 0.4, chinOut: 0.6, brow: 1.6, wide: 1.04 }, nose: { len: 0.9, w: 1.4, out: 0.85, hook: 0.8 }, ears: { k: 0.85, out: 0.8 }, map: { line: HAIRS.buzz, color: '#B98A66', jaw: '#C9946E' },
      look: { iris: '#7A5A3A', irisRim: '#3A2A18', brow: '#3A2616', browW: 1.35, browY: -0.02, scar: true, eyeS: 0.9, age: 0.3, noseW: 1.3 } },
    torso: { profile: trunk(d, { hem: 0.215, waist: 0.225, sh: 0.262, flare: 1.0 }), sz: 0.76, tex },
    arms: { r: [0.112, 0.094, 0.078], color: skinC }, neckR: 0.088, neckH: 0.15, pants: '#2D3142', legR: [0.122, 0.092, 0.07], shoes: { upper: '#2A2C3A', sole: '#E9E4DA', accent: AC.red, s: 1.4, high: true }, hand: 1.34, handChunky: 1.16, handColor: AC.red,
  });
  const f = p.fig, jm = toonMat({ color: AC.navy, rim: 0.2 }), wrap = toonMat({ color: AC.red, rim: 0.2 });
  for (const n of ['L', 'R']) {
    // the torn armhole: a ragged crown of cloth round the shoulder
    const N = 22, pos = [], idx = [], r0 = 0.122, rs = srand(n === 'L' ? 3 : 4);
    for (let i = 0; i <= N; i++) { const a = i / N * TAU, len = 0.035 + (i & 1 ? rr(rs, 0.045, 0.1) : rr(rs, 0.0, 0.03)); pos.push(Math.cos(a) * r0, -0.03, Math.sin(a) * r0, Math.cos(a) * (r0 - 0.004), len, Math.sin(a) * (r0 - 0.004)); }
    for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const torn = part(g, jm, { outline: false }); f['ua' + n].add(torn);
    // wraps: the wrist and half the forearm, and the fist itself
    const wr = part(tube([V(0, d.foreArm * 0.52, 0), V(0, d.foreArm * 0.75, 0), V(0, d.foreArm * 1.0, 0)], [0.089, 0.085, 0.081], { seg: 16 }), wrap, { outline: false }); f['fa' + n].add(wr);
  }
  return finish(p, 'hog', HOG);
}

// ---- Tally: thin, a teal running suit, a long tail of hair, her phone strapped to her wrist ------------------------------------------------
export function makeTally() {
  const d = dims(1.68, { sh: 0.158, hipW: 0.09, leg: 1.05, head: 0.178 });
  const tex = canvasTex(2048, 1024, (g, w, h) => {
    g.fillStyle = AC.teal; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0E8F86'; g.fillRect(0, 0, w, h * 0.07); g.fillRect(0, h * 0.93, w, h * 0.07);
    g.fillStyle = '#F4FBFA'; for (const u of [0.25, 0.75]) { g.fillRect(w * u - 34, h * 0.07, 22, h * 0.86); g.fillRect(w * u + 12, h * 0.07, 22, h * 0.86); }      // stripes down her sides
    g.strokeStyle = '#0B6F68'; g.lineWidth = 9; for (const x of [2, w - 2]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }                              // the zip
    g.fillStyle = '#F4FBFA'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '120px Anton'; g.fillText('HHA', w * 0.09, h * 0.3); g.font = '260px Anton'; g.fillText('04', w * 0.5, h * 0.45);
  }, { aniso: 8 });
  const p = comicPerson({
    dims: d, HS: 0.121, skin: '#C98E62', hair: '#2A2440', face: TALLY.smirk,
    comic: { shape: { jaw: -0.1, chin: -0.25, round: 0.5, sock: 0.6 }, nose: { len: 0.86, w: 0.72, out: 0.78, tip: -0.6 }, ears: { k: 0.85 },
      look: { iris: '#D08A2E', irisRim: '#6A3E12', brow: '#2A2440', browW: 0.55, browY: 0.02, lash: true, lips: '#A8584E', eyeS: 1.12, noseW: 0.8 } },
    torso: { profile: trunk(d, { hem: 0.142, waist: 0.128, sh: 0.158 }), sz: 0.72, tex },
    arms: { r: [0.05, 0.044, 0.038], color: AC.teal, cuff: '#0E8F86' }, neckR: 0.04, neckH: 0.15, pants: '#0F8F87', legR: [0.07, 0.053, 0.043], shoes: { upper: '#F4FBFA', sole: '#FF7A3A', accent: '#FF7A3A', s: 0.98 }, hand: 0.84,
  });
  const f = p.fig;
  p.cap(HAIRS.tail, 1.07, { strands: TAIL_STRANDS });
  // the tail: a band at the crown, then a long lock that the film swings (p.tail.rotation)
  const tail = new THREE.Group(); tail.position.set(0, 0.8, -0.5); p.skull.add(tail);
  const band = part(cyl(0.16, 0.16, 0.12, 12), toonMat({ color: '#FF7A3A' }), { outline: false }); band.rotation.x = Math.PI / 2 - 1.0; tail.add(band);
  const tm = part(tube(bez(V(0, 0, 0), V(0, 0.95, -0.5), V(0, -1.2, -1.0), 14), u => 0.19 * (1 - u * 0.75) * (0.6 + 1.2 * Math.sin(Math.min(1, u * 3) * Math.PI / 2) * 0.5) + 0.02, { seg: 12, capSteps: 3 }), p.M.hair, { outline: false }); tm.userData.inkWith = p.hairCap; tail.add(tm);
  p.tail = tail;
  // the phone on her left forearm, its screen lit
  const ph = new THREE.Group(); ph.position.set(0.012, d.foreArm * 0.66, 0.036); ph.rotation.x = 0.0; f.faL.add(ph);
  ph.add(part(rbox(0.058, 0.108, 0.012, 0.006), toonMat({ color: '#1B1C26' }), { outline: false }));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.048, 0.094), new THREE.MeshBasicMaterial({ map: canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#EAF6FF'; g.fillRect(0, 0, w, h); g.fillStyle = '#E5342B'; g.beginPath(); g.roundRect(8, 10, 62, 30, 6); g.fill(); g.fillStyle = '#fff'; g.font = '24px Anton'; g.fillText('LIVE', 16, 34); g.fillStyle = '#17B3A6'; g.fillRect(0, h - 44, w, 44); }) })); scr.position.z = 0.0065; ph.add(scr);
  const strap = part(tube([V(0, d.foreArm * 0.66, 0), V(0, d.foreArm * 0.69, 0)], [0.0445, 0.0445], { seg: 14, cap: [false, false] }), toonMat({ color: '#1B1C26' }), { outline: false }); f.faL.add(strap);
  p.phone = ph;
  return finish(p, 'tally', TALLY);
}

// ---- Sloane: tall, a white bob, the Academy's black blazer ------------------------------------------------------------------------------
export function makeSloane() {
  const d = dims(1.84, { sh: 0.168, hipW: 0.094, leg: 1.04, head: 0.185 });
  const p = comicPerson({
    dims: d, HS: 0.124, skin: '#F1D9C8', hair: '#F1F0F6', face: SLOANE.cold,
    comic: { shape: { jaw: -0.12, chin: -0.3, round: 0.35, sock: 0.7, cheek: 0.03 }, nose: { len: 0.92, w: 0.7, out: 0.85 }, ears: { hide: true },
      look: { iris: '#7FD8A8', irisRim: '#2E7A56', brow: '#8A88A0', browW: 0.55, browY: 0.02, lash: true, lips: '#B77C86', eyeS: 1.08, noseW: 0.78 } },
    torso: { profile: trunk(d, { hem: 0.165, waist: 0.138, sh: 0.17, flare: 1.06 }), sz: 0.72, tex: suitTex({ base: AC.black, lapel: '#191922', shirt: '#F6F4EE', tie: '#7FD8A8', piping: '#7FD8A8', buttons: AC.gold, crest, vee: 0.48, line: 'rgba(120,220,170,0.5)' }) },
    arms: { r: [0.052, 0.046, 0.039], color: AC.black, cuff: '#7FD8A8' }, neckR: 0.04, neckH: 0.16, pants: '#1D1D28', legR: [0.074, 0.054, 0.043], shoes: { upper: '#1B1B24', sole: '#0E0E14', accent: '#7FD8A8', s: 0.98 }, hand: 0.86,
  });
  p.cap(HAIRS.bob, bobThick(1.13), { strands: BOB_STRANDS });
  return finish(p, 'sloane', SLOANE);
}

// ---- Mr. Hollis: about seventy, small and stooped, a grey coverall, a cap, a white moustache -----------------------------------------------
export function makeHollis() {
  const d = dims(1.6, { sh: 0.172, hipW: 0.098, leg: 0.96, head: 0.176 });
  const tex = canvasTex(2048, 1024, (g, w, h) => {
    g.fillStyle = AC.coverall; g.fillRect(0, 0, w, h);
    for (const s of [1, -1]) {
      const X = x => (s > 0 ? x : w - x);
      g.fillStyle = '#7A8194'; g.beginPath(); g.moveTo(X(0), 0); g.lineTo(X(w * 0.075), 0); g.lineTo(X(w * 0.055), h * 0.13); g.lineTo(X(0), h * 0.2); g.closePath(); g.fill();      // the collar
      g.strokeStyle = 'rgba(40,44,62,0.6)'; g.lineWidth = 8; g.beginPath(); g.moveTo(X(w * 0.075), 0); g.lineTo(X(w * 0.055), h * 0.13); g.lineTo(X(1), h * 0.2); g.lineTo(X(1), h); g.stroke();
      g.strokeRect(X(w * 0.05) - (s > 0 ? 0 : w * 0.075), h * 0.3, w * 0.075, h * 0.16);                                                                                         // chest pockets
      g.beginPath(); g.moveTo(X(w * 0.05), h * 0.34); g.lineTo(X(w * 0.125), h * 0.34); g.stroke();
    }
    g.fillStyle = '#F4F1E6'; g.fillRect(w * 0.055, h * 0.215, w * 0.066, h * 0.06); g.fillStyle = '#B03A30'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 54px Caveat'; g.fillText('Hollis', w * 0.088, h * 0.247);
    g.fillStyle = '#6B7286'; g.fillRect(0, h * 0.74, w, h * 0.05);                                                                                                               // the belt
  }, { aniso: 8 });
  const p = comicPerson({
    dims: d, HS: 0.126, skin: '#E6BC9A', hair: '#F2F1EE', face: HOLLIS.kind,
    comic: { shape: { jaw: 0.0, chin: 0.1, cheek: -0.02, round: 0.3 }, nose: { len: 1.12, w: 1.3, out: 1.2, tip: 0.6, hook: 0.3 }, ears: { k: 1.25, out: 1.1 },
      look: { iris: '#6A8AA8', irisRim: '#2E4258', brow: '#D9D7D0', browW: 1.3, browY: 0.01, age: 1, noseW: 1.25, noseY: -0.34 } },
    torso: { profile: trunk(d, { hem: 0.2, waist: 0.2, sh: 0.176, flare: 1.0 }), sz: 0.82, tex },
    arms: { r: [0.062, 0.054, 0.046], color: AC.coverall, cuff: '#7A8194' }, neckR: 0.044, neckH: 0.14, pants: AC.coverall, legR: [0.088, 0.068, 0.054], shoes: { upper: '#4A3A30', sole: '#2A201A', accent: '#4A3A30', s: 1.05 }, hand: 0.98,
  });
  p.cap(HAIRS.ring, 1.06);
  // the moustache: two white wings under the nose, over the mouth's corners
  for (const s of [-1, 1]) { const m = p.piece(ellipsoid(0.2, 0.078, 0.075), 'hair', p.M.hair); m.position.copy(p.S.on(s * 0.14, -0.475, 0.035)); m.rotation.set(0, s * 0.42, -s * 0.3); m.userData.inkEdge = true; }
  // the cap: a low crown, a band and a peak that comes down over the forehead
  const cm = toonMat({ color: '#56607A', rim: 0.2 }), cap = new THREE.Group(); cap.position.set(0, 0.46, -0.02); cap.rotation.x = -0.06; p.skull.add(cap);
  const crown = part(new THREE.SphereGeometry(1.0, 32, 12, 0, TAU, 0, Math.PI * 0.5), cm, { outline: false }); crown.scale.set(0.83, 0.56, 0.98); cap.add(crown);
  const band = part(placed(cyl(0.8, 0.8, 0.16, 32), { s: [1.02, 1, 1.2] }), toonMat({ color: '#454E66', rim: 0.2 }), { outline: false }); band.position.y = 0.03; band.userData.inkWith = crown; cap.add(band);
  const peak = part(placed(cyl(0.56, 0.56, 0.045, 28), { s: [1.25, 1, 1.0] }), cm, { outline: false }); peak.position.set(0, -0.06, 0.78); peak.rotation.x = 0.34; cap.add(peak);
  const badge = part(cyl(0.12, 0.12, 0.03, 16), toonMat({ color: AC.gold }), { outline: false }); badge.rotation.x = Math.PI / 2 - 0.25; badge.position.set(0, 0.2, 0.93); cap.add(badge);
  p.hat = cap;
  return finish(p, 'hollis', HOLLIS);
}

// ---- a student in the Academy's blazer, for the close shots. v picks one of the looks; o overrides it --------------------------------------
export const LOOKS = [
  { H: 1.76, sh: 0.185, skin: '#ECC09A', hair: '#C7382E', style: 'crop', iris: '#8A5A2E', power: 'fire' },      // the one with the fire
  { H: 1.9, sh: 0.23, skin: '#95603F', hair: '#1E1A22', style: 'buzz', iris: '#4A3218', power: 'stone', heavy: 1.18 },      // the one who throws the bus
  { H: 1.7, sh: 0.165, skin: '#F5D3B5', hair: '#F2C230', style: 'bob', iris: '#3F8FD0', power: 'bolt', girl: true },
  { H: 1.74, sh: 0.18, skin: '#DDA780', hair: '#2A2A3A', style: 'part', iris: '#3A6A4A', power: 'ice' },
  { H: 1.66, sh: 0.16, skin: '#BE855C', hair: '#3A2A1E', style: 'curls', iris: '#4A3218', power: 'wind', girl: true },
  { H: 1.82, sh: 0.19, skin: '#F8DEC8', hair: '#6B4A2A', style: 'back', iris: '#6A8AA8', power: 'void' },
];
const mulC = (hex, k) => '#' + [1, 3, 5].map((i, j) => Math.round(Math.min(255, parseInt(hex.slice(i, i + 2), 16) * k[j])).toString(16).padStart(2, '0')).join('');
export function makeStudent(v = 0, o = {}) {
  const L = { ...LOOKS[v % LOOKS.length], ...o }, d = dims(L.H, { sh: L.sh, hipW: L.girl ? 0.09 : 0.1, head: L.girl ? 0.176 : 0.183 }), hv = L.heavy || 1, thin = L.girl ? 0.88 : 1, big = hv > 1.05;
  const p = comicPerson({
    dims: d, HS: L.girl ? 0.121 : big ? 0.132 : 0.127, skin: L.skin, hair: L.hair, face: STUDENT.idle,
    comic: {
      shape: { ...(L.girl ? { jaw: -0.1, chin: -0.22, round: 0.5, sock: 0.6 } : big ? { jaw: 0.18, chin: 0.3, chinOut: 0.3, brow: 1 } : { jaw: 0.02, chin: 0.02, round: 0.15 }), ...(L.shape || {}) },
      nose: L.girl ? { len: 0.88, w: 0.75, out: 0.8, tip: -0.4 } : big ? { len: 0.95, w: 1.3, out: 0.95 } : { len: 0.98, w: 0.94, out: 1.0 }, ears: { k: L.girl ? 0.85 : 1, hide: L.style === 'bob' },
      map: L.style === 'buzz' ? { line: HAIRS.buzz, color: mulC(L.skin, [0.62, 0.6, 0.66]), ...(L.stubble ? { jaw: mulC(L.skin, [0.84, 0.8, 0.86]) } : {}) } : null, faceSize: 1024,
      look: { iris: L.iris, irisRim: '#22222E', brow: L.style === 'buzz' ? '#2A2018' : mulC(L.hair, [0.7, 0.64, 0.6]), browW: L.girl ? 0.55 : big ? 1.2 : 0.9, browY: L.girl ? 0.02 : 0, lash: !!L.girl, lips: L.girl ? mulC(L.skin, [0.84, 0.62, 0.62]) : null, eyeS: L.girl ? 1.12 : 1, noseW: L.girl ? 0.82 : big ? 1.25 : 1, ...(L.look || {}) },
    },
    torso: { profile: trunk(d, { hem: 0.178 * hv * thin, waist: 0.168 * hv * thin, sh: L.sh * 1.02 }), sz: 0.74, tex: suitTex({ base: AC.navy, lapel: AC.navyD, shirt: '#F6F4EE', tie: AC.gold, piping: AC.gold, buttons: AC.gold, hem: AC.gold, crest }) },
    arms: { r: [0.064 * hv * thin, 0.055 * hv * thin, 0.046 * hv * thin], color: AC.navy, cuff: AC.gold }, neckR: 0.047 * hv * thin, neckH: 0.15, pants: '#4A4F66', legR: [0.084 * hv * thin, 0.062 * hv * thin, 0.05 * hv], shoes: { upper: '#2A2C3A', sole: '#E9E4DA', accent: AC.gold, s: 1.05 * hv }, hand: (L.girl ? 0.86 : 0.98) * hv,
  });
  if (L.style === 'bob') p.cap(HAIRS.bob, bobThick(1.13), { strands: BOB_STRANDS });
  else if (L.style === 'curls') { p.cap(HAIRS.curls, (lat, az) => 1.2 + 0.05 * Math.sin(lat * 0.31) * Math.sin(az * 0.23)); for (const [x, y, z, r] of [[0.5, 0.75, 0.3, 0.3], [-0.52, 0.72, 0.25, 0.3], [0.0, 0.98, 0.1, 0.34], [0.55, 0.55, -0.4, 0.32], [-0.55, 0.55, -0.42, 0.32], [0, 0.7, -0.75, 0.34], [0.3, 0.9, 0.55, 0.26], [-0.28, 0.92, 0.52, 0.27]]) { const b = p.piece(ellipsoid(r, r * 0.92, r), 'hair', p.M.hair); b.position.set(x, y, z); b.userData.inkWith = p.hairCap; } }
  else if (L.style === 'crop') { p.cap(HAIRS.crop, lat => 1.09 + 0.05 * smooth(clamp((lat - 25) / 40))); for (const [x, k] of [[-0.3, 1], [0.05, 1.15], [0.36, 0.95]]) p.lock([[x, 0.72, 0.56], [x * 1.1, 1.0, 0.5], [x * 1.3 + 0.08, 1.16, 0.62]], 0.2 * k, { taper: 0.9 }); }
  else if (L.style === 'part') { p.cap(HAIRS.part, lat => 1.09 + 0.04 * smooth(clamp((lat - 25) / 40))); p.lock([[-0.36, 0.62, 0.62], [0.0, 1.0, 0.58], [0.44, 0.94, 0.34], [0.64, 0.66, 0.1]], 0.23); }
  else if (L.style === 'back') { p.cap(HAIRS.back, lat => 1.07 + 0.05 * smooth(clamp((lat - 25) / 40))); for (const x of [0.18, -0.2]) p.lock([[x, 0.66, 0.6], [x * 1.1, 1.0, 0.25], [x, 0.98, -0.3]], 0.2); }
  if (L.extra) L.extra(p, d);
  p.who = L;
  return finish(p, L.name || 'student' + v, STUDENT);
}

// ---- Theo's three from the first episode, now in the Academy's blazer: Dev (stocky, always food, warm hands), Mia (a bob,
// headphones round her neck, a notebook), Brick (a head taller than anyone, buzz cut, stubble, the scar through his brow) -------------
export const FRIENDS = {
  dev: { name: 'dev', H: 1.74, sh: 0.195, skin: '#C68E63', hair: '#1E1A22', style: 'part', iris: '#5A3A22', heavy: 1.12, shape: { round: 0.35, jaw: 0.06 } },
  mia: { name: 'mia', H: 1.63, sh: 0.158, skin: '#F0C9A8', hair: '#4A2E2A', style: 'bob', iris: '#4E7A5A', girl: true,
    extra: (p, d) => {      // headphones round her neck: a dark band and two red cups on her collarbones
      const dy = d.neck[1] - 0.2, dark = toonMat({ color: '#2B2E38', rim: 0.3 }), red = toonMat({ color: '#E8533A' }), OL = { w: 0.005, min: 1, max: 2.8 };
      const band = part(new THREE.TorusGeometry(0.072, 0.012, 8, 24, Math.PI * 1.25), dark, { outline: OL }); band.rotation.set(Math.PI / 2 - 0.25, 0, Math.PI * 0.875 - Math.PI); band.position.set(0, 0.228 + dy, -0.01); p.fig.chest.add(band);
      for (const s of [1, -1]) { const cup = part(cyl(0.04, 0.04, 0.035, 16), red, { outline: OL }); cup.rotation.z = Math.PI / 2; cup.rotation.y = s * 0.5; cup.position.set(s * 0.074, 0.212 + dy, 0.05); p.fig.chest.add(cup); }
    } },
  brick: { name: 'brick', H: 2.0, sh: 0.24, skin: '#E0A681', hair: '#7A5A34', style: 'buzz', iris: '#6F8CA8', heavy: 1.32, stubble: true, look: { scar: true } },
};
export const makeFriend = who => makeStudent(0, FRIENDS[who]);
// Mia's notebook, open: two pages, the right one with her drawing of a punch (arrows, a fist, numbers). Its spine along y, pages face +z
export function makeNotebook() {
  const g = new THREE.Group(), cover = toonMat({ color: '#3B4F8A' });
  const spread = (c, w, h) => {      // both pages as one 512 x 360 drawing
    c.fillStyle = '#FBF8EE'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,150,210,0.45)'; c.lineWidth = 2; for (let y = 40; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.strokeStyle = '#2A2C3A'; c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round';
    const x0 = w * 0.62; c.beginPath(); c.arc(x0, 90, 26, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(x0, 116); c.lineTo(x0 + 6, 220); c.lineTo(x0 - 30, 320); c.moveTo(x0 + 6, 220); c.lineTo(x0 + 46, 316); c.moveTo(x0 + 2, 140); c.lineTo(x0 - 60, 190); c.moveTo(x0 + 2, 140); c.lineTo(x0 + 120, 136); c.stroke();      // her, the arm out
    c.fillStyle = '#2A2C3A'; c.beginPath(); c.arc(x0 + 132, 136, 16, 0, TAU); c.fill();
    c.strokeStyle = '#D9362F'; c.lineWidth = 5; c.beginPath(); c.moveTo(x0 - 110, 230); c.quadraticCurveTo(x0 - 40, 120, x0 + 110, 112); c.stroke(); c.beginPath(); c.moveTo(x0 + 110, 112); c.lineTo(x0 + 86, 98); c.moveTo(x0 + 110, 112); c.lineTo(x0 + 90, 130); c.stroke();      // the path of the blow
    c.fillStyle = '#D9362F'; c.font = '44px Marker'; c.textAlign = 'center'; c.fillText('1', x0 - 120, 260); c.fillText('2', x0 + 150, 96);
    c.fillStyle = '#2A2C3A'; c.font = '34px Marker'; c.textAlign = 'left'; c.fillText('soft. here.', 24, 70); c.fillText('chest,', 24, 300); c.fillText('not face', 24, 336);
  };
  const OL = { w: 0.004, min: 1, max: 2.6 };
  for (const s of [-1, 1]) {      // two halves, open a little toward whoever looks at the pages
    const tex = canvasTex(256, 360, (c, w, h) => { if (s > 0) c.translate(-256, 0); spread(c, 512, h); });
    const half = new THREE.Group(); half.rotation.y = -s * 0.12; g.add(half);
    const leaf = part(box(0.13, 0.18, 0.006), cover, { outline: OL }); leaf.position.set(s * 0.066, 0, -0.004); half.add(leaf);
    const pg = new THREE.Mesh(new THREE.PlaneGeometry(0.124, 0.172), toonMat({ map: tex })); pg.position.set(s * 0.066, 0, 0.0005); half.add(pg);
  }
  return g;
}
// Dev's lunch: a round steel tin, the lid off, something with steam on it
export function makeLunch() {
  const g = new THREE.Group();
  const tin = part(lathe([[0.001, 0], [0.085, 0], [0.09, 0.008], [0.09, 0.07], [0.082, 0.07], [0.082, 0.012], [0.001, 0.012]], { seg: 28 }), toonMat({ color: '#B9C0CF', spec: 0.4 }), { outline: OLP }); g.add(tin);
  const food = new THREE.Mesh(new THREE.CircleGeometry(0.08, 24), toonMat({ color: '#E3A23A' })); food.rotation.x = -Math.PI / 2; food.position.y = 0.055; g.add(food);
  const rs = srand(9); for (let i = 0; i < 7; i++) { const b = part(ellipsoid(0.018, 0.012, 0.018), toonMat({ color: i % 2 ? '#7DB34A' : '#C7382E' }), { outline: false }); const a = rr(rs, 0, TAU), r = rr(rs, 0.01, 0.055); b.position.set(Math.cos(a) * r, 0.06, Math.sin(a) * r); g.add(b); }
  return g;
}

// ---- what they hold ------------------------------------------------------------------------------------------------------------------
const OLP = { w: 0.006, min: 1.1, max: 3.4 };
// a hand microphone, its axis along x (the head at +x): for a fist, as world/people.js BURRITO_GRIP
export function makeMic() {
  const g = new THREE.Group();
  const body = part(tube([V(-0.11, 0, 0), V(0.0, 0, 0), V(0.07, 0, 0)], [0.024, 0.028, 0.032], { seg: 14, up: V(0, 0, 1) }), toonMat({ color: '#2A2C3A' }), { outline: OLP }); g.add(body);
  const ring = part(cyl(0.035, 0.035, 0.014, 16), toonMat({ color: AC.gold }), { outline: false }); ring.rotation.z = Math.PI / 2; ring.position.x = 0.076; g.add(ring);
  const head = part(ellipsoid(0.05, 0.047, 0.047), toonMat({ color: '#9AA0B4', rim: 0.3 }), { outline: OLP }); head.position.x = 0.125; g.add(head);
  return g;
}
// a few speech cards, fanned: in the hand's plane
export function makeCards() {
  const g = new THREE.Group(), tex = canvasTex(256, 160, (c, w, h) => { c.fillStyle = '#FBF8EE'; c.fillRect(0, 0, w, h); c.fillStyle = '#5A6078'; for (let i = 0; i < 6; i++) c.fillRect(18, 22 + i * 21, w - 36 - (i % 3) * 30, 6); c.fillStyle = AC.gold; c.fillRect(0, 0, w, 10); });
  for (let i = 0; i < 3; i++) { const cd = part(box(0.125, 0.078, 0.002), [0, 1, 2, 3, 4, 5].map(k => (k === 4 ? toonMat({ map: tex }) : toonMat({ color: '#F4F1E6' }))), { outline: OLP }); cd.position.set(0.012 * i, 0.004 * i, -0.004 * i); cd.rotation.z = -0.1 * i; g.add(cd); }
  return g;
}
// a mop: the pole along +y from the floor, strings at the bottom
export function makeMop() {
  const g = new THREE.Group();
  const pole = part(cyl(0.014, 0.014, 1.38, 10), toonMat({ color: '#C9A06A' }), { outline: OLP }); pole.position.y = 0.76; g.add(pole);
  const clamp_ = part(rbox(0.22, 0.045, 0.06, 0.012), toonMat({ color: '#3B7DD8' }), { outline: OLP }); clamp_.position.y = 0.09; g.add(clamp_);
  const rs = srand(4), strings = []; for (let i = 0; i < 16; i++) { const x = -0.1 + i * 0.0135, sw = rr(rs, -0.03, 0.03); strings.push(tube([V(x, 0.08, rr(rs, -0.02, 0.02)), V(x + sw, 0.04, rr(rs, -0.03, 0.03)), V(x + sw * 2.4, 0.008, rr(rs, -0.05, 0.05))], [0.012, 0.012, 0.01], { seg: 6 })); }
  g.add(part(merged(strings), toonMat({ color: '#EDEAE0' }), { outline: OLP }));
  return g;
}
// the yellow bucket on wheels, with its wringer
export function makeBucket() {
  const g = new THREE.Group(), yel = toonMat({ color: '#F2C230', rim: 0.15 }), dark = toonMat({ color: '#3A3F52' });
  const tub = part(lathe([[0.001, 0.07], [0.15, 0.07], [0.165, 0.1], [0.19, 0.4], [0.2, 0.42], [0.185, 0.42], [0.172, 0.12], [0.001, 0.11]], { seg: 24, sx: 1.35 }), yel, { outline: OLP }); g.add(tub);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.178, 24), toonMat({ color: '#8FB8D8' })); water.rotation.x = -Math.PI / 2; water.scale.x = 1.35; water.position.y = 0.33; g.add(water);
  const wr = part(rbox(0.2, 0.16, 0.2, 0.02), yel, { outline: OLP }); wr.position.set(0.16, 0.47, 0); g.add(wr);
  const lever = part(cyl(0.012, 0.012, 0.36, 8), dark, { outline: OLP }); lever.position.set(0.25, 0.62, 0.11); lever.rotation.z = -0.5; g.add(lever);
  for (const [x, z] of [[0.19, 0.13], [0.19, -0.13], [-0.19, 0.13], [-0.19, -0.13]]) { const wl = part(cyl(0.04, 0.04, 0.03, 12), dark, { outline: OLP }); wl.rotation.x = Math.PI / 2; wl.position.set(x, 0.04, z); g.add(wl); }
  const tx = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#F2C230'; c.fillRect(0, 0, w, h); c.fillStyle = '#22222E'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '54px Anton'; c.fillText('ROOM 0', w / 2, h / 2 + 4); });
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), toonMat({ map: tx })); lab.position.set(0, 0.26, 0.232); lab.rotation.x = -0.09; g.add(lab);
  return g;
}
// a phone held up to film: screen toward the holder (+z), the lens and the flash on the back (-z). flash(k) lights the LED
export function makePhone() {
  const g = new THREE.Group(), scr = canvasTex(64, 128, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7FC8F2'); gr.addColorStop(1, '#3A6FB8'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#E8443A'; c.beginPath(); c.arc(w / 2, h - 16, 7, 0, TAU); c.fill(); });
  const body = part(rbox(0.072, 0.148, 0.009, 0.008), toonMat({ color: '#23252F' }), { outline: OLP }); g.add(body);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.136), toonMat({ map: scr, emissive: '#5A9AD8', emissiveIntensity: 0.6 })); s.position.z = 0.0048; g.add(s);
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.008, 12), toonMat({ color: '#FFF6D8' })); led.position.set(0.022, 0.06, -0.0048); led.rotation.y = Math.PI; g.add(led);
  g.flash = k => { led.material.color.setRGB(1 + 6 * k, 0.96 + 6 * k, 0.85 + 5 * k); };
  return g;
}
// a brass token of dryer no. 7: a disc that spins in the air
export function makeToken(R = 0.017) {
  const tex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#E0A93A'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8A5E12'; c.lineWidth = 8; c.beginPath(); c.arc(w / 2, h / 2, w * 0.4, 0, TAU); c.stroke(); c.fillStyle = '#8A5E12'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '74px Anton'; c.fillText('7', w / 2, h / 2 + 5); });
  const side = toonMat({ color: '#C98F22', spec: 0.5, specSize: 0.9 }), face = toonMat({ map: tex, spec: 0.5, specSize: 0.9 });
  const m = part(cyl(R, R, R * 0.16, 24), [side, face, face], { outline: { w: 0.003, min: 1, max: 2.6 } });
  const g = new THREE.Group(); m.rotation.x = Math.PI / 2; g.add(m); return g;
}
