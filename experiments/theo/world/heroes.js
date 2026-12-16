// The people of Harbor Hill Academy (episode "dummy"): Principal Crane, who was the hero Paragon; the Honor Roll (Cade, Hog,
// Tally, Sloane); Mr. Hollis, the janitor of the Room; students in the Academy's blazer for the close shots; and what they
// hold (a microphone, speech cards, a mop and its bucket, a dryer token). All are built by makePerson (world/people.js), so they
// pose, talk and take the ink + cel look like the rest of the cast:
//   const c = makeCrane(); inkJoints(c.fig); inkRoot(c.fig.root, { shadows: false }); celLook(c.fig.root, CEL);
//   c.setFace(CRANE.order); c.fig.pose(standPose(c.fig.dim)); c.update(t, {});
import * as THREE from 'three';
import { toonMat, part } from '../engine/toon.js';
import { canvasTex, lerp, clamp, TAU, srand, rr } from '../engine/util.js';
import { box, rbox, cyl, ellipsoid, tube, bez, lathe, merged, placed } from '../engine/geo.js';
import { makePerson } from './people.js';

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
const HAIRS = {
  // short, brushed back: a high forehead, short at the temples
  back: th => { const a = Math.abs(th); return a < 40 ? lerp(41, 37, a / 40) : a < 70 ? lerp(37, 16, (a - 40) / 30) : a < 100 ? lerp(16, 2, (a - 70) / 30) : lerp(2, -26, (a - 100) / 80); },
  // a neat side parting with a full fringe
  part: th => { const a = Math.abs(th); return (a < 46 ? lerp(th > 0 ? 30 : 38, 30, a / 46) : a < 76 ? lerp(30, 6, (a - 46) / 30) : a < 104 ? lerp(6, -4, (a - 76) / 28) : lerp(-4, -28, (a - 104) / 76)) + 2.2 * tooth(th, 14); },
  // a bob: a straight fringe, the sides and the back down to the jaw
  bob: th => { const a = Math.abs(th); return a < 44 ? 27 : a < 58 ? lerp(27, -44, (a - 44) / 14) : -46; },
  // long hair pulled back into a tail
  tail: th => { const a = Math.abs(th); return a < 44 ? lerp(40, 34, a / 44) : a < 72 ? lerp(34, 8, (a - 44) / 28) : a < 100 ? lerp(8, -8, (a - 72) / 28) : lerp(-8, -30, (a - 100) / 80); },
  // a crop with a jagged fringe
  crop: th => { const a = Math.abs(th); return (a < 50 ? lerp(33, 30, a / 50) : a < 78 ? lerp(30, 4, (a - 50) / 28) : a < 104 ? lerp(4, -6, (a - 78) / 26) : lerp(-6, -28, (a - 104) / 76)) + 5 * tooth(th + 7, 17) * (a < 60 ? 1 : 0.3); },
  // curls: a tall, round mass
  curls: th => { const a = Math.abs(th); return (a < 56 ? 30 : a < 84 ? lerp(30, -4, (a - 56) / 28) : lerp(-4, -30, (a - 84) / 96)) + 3.5 * tooth(th, 11); },
  // shaved: a shadow of stubble with a hard edge
  buzz: th => { const a = Math.abs(th); return (a < 36 ? 38 : a < 56 ? lerp(40, 22, (a - 36) / 20) : a < 72 ? lerp(22, -4, (a - 56) / 16) : a < 104 ? -5 : lerp(-6, -28, (a - 104) / 76)); },
  // a ring of hair round a bald crown
  ring: th => { const a = Math.abs(th); return a < 48 ? lerp(84, 80, a / 48) : a < 92 ? lerp(80, 20, (a - 48) / 44) : lerp(20, -20, (a - 92) / 88); },
};
const HOL = { w: 0.0105, min: 1.6, max: 6 };
const hairMat = (color, rim = '#8A84A8') => toonMat({ color, rim: 0.3, rimColor: rim });
// a lock of hair on the skull (skull units): a tapering tube through points
const lock = (p, mat, pts, r0, { seg = 10 } = {}) => { const m = part(tube(pts.map(q => V(...q)), u => r0 * Math.pow(1 - u, 0.7) + 0.02, { seg, cap: [true, true], capSteps: 3 }), mat, { outline: HOL }); if (p.hair) m.userData.inkWith = p.hair; p.skull.add(m); return m; };

// ---- Principal Crane: grey, broad, a navy suit with a gold star in the lapel. hero: true is Paragon, the white suit under it ------------
export function makeCrane({ hero = false } = {}) {
  const d = dims(1.93, { sh: 0.235, hipW: 0.108 });
  const tex = hero
    ? suitTex({ base: '#F4F2EC', closed: true, pockets: false, line: 'rgba(60,60,90,0.5)', hem: AC.gold }, (g, w, h) => {
      for (const x of [0, w]) star(g, x, h * 0.34, 150, AC.gold, '#B9861C');                                                  // the star on his chest
      g.fillStyle = AC.gold; g.fillRect(0, 0, w, h * 0.055); g.fillRect(0, h * 0.8, w, h * 0.05);                              // the collar and the belt
      g.strokeStyle = 'rgba(70,70,110,0.4)'; g.lineWidth = 8; for (const s of [1, -1]) { const X = x => (s > 0 ? x : w - x); g.beginPath(); g.moveTo(X(w * 0.1), h * 0.5); g.quadraticCurveTo(X(w * 0.06), h * 0.56, X(w * 0.02), h * 0.57); g.stroke(); g.beginPath(); g.moveTo(X(w * 0.13), h * 0.62); g.quadraticCurveTo(X(w * 0.08), h * 0.68, X(w * 0.03), h * 0.68); g.stroke(); }
    })
    : suitTex({ base: '#1E2E5C', lapel: '#182650', shirt: '#F6F4EE', tie: '#8E1F2B', buttons: '#141C3A', vee: 0.56, vw: 0.07, line: 'rgba(8,10,28,0.7)' }, (g, w, h) => { star(g, w * 0.075, h * 0.2, 30, AC.gold, '#B9861C'); g.fillStyle = '#F6F4EE'; g.fillRect(w * 0.07, h * 0.31, w * 0.05, h * 0.014); });
  const p = makePerson({
    dims: d, HS: 0.154, skin: '#E2B28E', hair: '#C9CBD6', hairline: HAIRS.back, hairThick: 1.1, hairRim: '#FFFFFF', jaw: 0.16, look: { iris: '#5E7FA8', irisRim: '#26384E', brow: '#9A9CAA', browW: 1.0 }, face: CRANE.stern, noseK: 1.1,
    torso: { profile: trunk(d, { hem: 0.2, waist: hero ? 0.19 : 0.215, sh: 0.238 }), sz: 0.78, tex },
    arms: { r: [0.084, 0.07, 0.058], color: hero ? '#F4F2EC' : '#1E2E5C', cuff: hero ? AC.gold : '#F6F4EE' }, neckR: 0.066, pants: hero ? '#F4F2EC' : '#1A2850', legR: [0.104, 0.078, 0.06],
    shoes: hero ? { upper: AC.gold, sole: '#B9861C', accent: AC.gold, s: 1.2, high: true } : { upper: '#2A2420', sole: '#14100E', accent: '#2A2420', s: 1.2 }, hand: 1.1, rimColor: '#FFF0D8',
  });
  // the hair swept back in three heavy locks
  const hm = hairMat('#C9CBD6', '#FFFFFF');
  for (const [x, k] of [[0, 1], [0.34, 0.9], [-0.34, 0.9]]) lock(p, hm, [[x, 0.62, 0.62], [x * 1.1, 0.95, 0.25], [x * 1.05, 0.96, -0.25], [x * 0.9, 0.7, -0.62]], 0.2 * k);
  p.name = hero ? 'paragon' : 'crane'; p.faces = CRANE; return p;
}

// ---- Cade: the golden boy. A white blazer with gold lapels, fair hair with a wave at the front -----------------------------------------
export function makeCade() {
  const d = dims(1.8, { sh: 0.196, hipW: 0.098 });
  const p = makePerson({
    dims: d, HS: 0.15, skin: '#F3CDA9', hair: '#EDBE4C', hairline: HAIRS.part, hairThick: 1.12, hairRim: '#FFF3C4', jaw: 0.02, look: { iris: '#3F8FD0', irisRim: '#1E4A78', brow: '#B98A2E', browW: 0.75 }, face: CADE.smug, noseK: 0.9,
    torso: { profile: trunk(d, { hem: 0.178, waist: 0.17, sh: 0.2 }), sz: 0.74, tex: suitTex({ base: AC.cream, lapel: AC.gold, shirt: '#2B3F7A', tie: AC.gold, piping: AC.gold, buttons: AC.gold, hem: AC.gold, crest, line: 'rgba(120,90,30,0.7)' }) },
    arms: { r: [0.064, 0.055, 0.046], color: AC.cream, cuff: AC.gold }, neckR: 0.05, pants: '#EDE9DE', legR: [0.084, 0.062, 0.05], shoes: { upper: '#FFFFFF', sole: AC.gold, accent: AC.gold, s: 1.05 }, hand: 0.98, rimColor: '#FFF3C4',
  });
  const hm = hairMat('#EDBE4C', '#FFF3C4');
  lock(p, hm, [[-0.3, 0.6, 0.72], [0.0, 1.0, 0.62], [0.42, 0.98, 0.3], [0.62, 0.7, 0.05]], 0.27);      // the wave over his forehead
  lock(p, hm, [[-0.42, 0.66, 0.5], [-0.3, 1.0, 0.1], [0.1, 1.0, -0.3], [0.3, 0.74, -0.6]], 0.26);
  p.name = 'cade'; p.faces = CADE; return p;
}

// ---- Hog: two metres, a shaved head, the team's jacket with its sleeves torn off, red wraps on his fists -------------------------------------
export function makeHog() {
  const d = dims(2.04, { sh: 0.275, hipW: 0.115, head: 0.15 });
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
  const p = makePerson({
    dims: d, HS: 0.15, skin: skinC, hair: '#B4835F', hairline: HAIRS.buzz, stubble: true, jaw: 0.24, look: { iris: '#7A5A3A', irisRim: '#3A2A18', brow: '#4A3218', browW: 1.1, scar: true }, face: HOG.grin, noseK: 1.2, earK: 0.9,
    torso: { profile: trunk(d, { hem: 0.215, waist: 0.225, sh: 0.262, flare: 1.0 }), sz: 0.76, tex },
    arms: { r: [0.112, 0.094, 0.078], color: skinC }, neckR: 0.09, pants: '#2D3142', legR: [0.122, 0.092, 0.07], shoes: { upper: '#2A2C3A', sole: '#E9E4DA', accent: AC.red, s: 1.4, high: true }, hand: 1.34, handChunky: 1.16, handColor: AC.red, rimColor: '#FFDDB0',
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
    const wr = part(tube([V(0, d.foreArm * 0.52, 0), V(0, d.foreArm * 0.75, 0), V(0, d.foreArm * 1.0, 0)], [0.089, 0.085, 0.081], { seg: 16 }), wrap, { outline: p.OL }); f['fa' + n].add(wr);
  }
  p.name = 'hog'; p.faces = HOG; return p;
}

// ---- Tally: thin, a teal running suit, a long tail of hair, her phone strapped to her wrist ------------------------------------------------
export function makeTally() {
  const d = dims(1.68, { sh: 0.158, hipW: 0.09, leg: 1.05 });
  const tex = canvasTex(2048, 1024, (g, w, h) => {
    g.fillStyle = AC.teal; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0E8F86'; g.fillRect(0, 0, w, h * 0.07); g.fillRect(0, h * 0.93, w, h * 0.07);
    g.fillStyle = '#F4FBFA'; for (const u of [0.25, 0.75]) { g.fillRect(w * u - 34, h * 0.07, 22, h * 0.86); g.fillRect(w * u + 12, h * 0.07, 22, h * 0.86); }      // stripes down her sides
    g.strokeStyle = '#0B6F68'; g.lineWidth = 9; for (const x of [2, w - 2]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }                              // the zip
    g.fillStyle = '#F4FBFA'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '120px Anton'; g.fillText('HHA', w * 0.09, h * 0.3); g.font = '260px Anton'; g.fillText('04', w * 0.5, h * 0.45);
  }, { aniso: 8 });
  const p = makePerson({
    dims: d, HS: 0.148, skin: '#C98E62', hair: '#2A2440', hairline: HAIRS.tail, hairThick: 1.09, hairRim: '#7A74B0', jaw: -0.08, look: { iris: '#D08A2E', irisRim: '#6A3E12', brow: '#2A2440', browW: 0.55, lash: true }, face: TALLY.smirk, noseK: 0.72, earK: 0.82,
    torso: { profile: trunk(d, { hem: 0.142, waist: 0.128, sh: 0.158 }), sz: 0.72, tex },
    arms: { r: [0.05, 0.044, 0.038], color: AC.teal, cuff: '#0E8F86' }, neckR: 0.042, pants: '#0F8F87', legR: [0.07, 0.053, 0.043], shoes: { upper: '#F4FBFA', sole: '#FF7A3A', accent: '#FF7A3A', s: 0.98 }, hand: 0.84, rimColor: '#D8FFF8',
  });
  const f = p.fig, hm = hairMat('#2A2440', '#7A74B0');
  // the tail: a band at the crown, then a long lock that the film swings (p.tail.rotation)
  const tail = new THREE.Group(); tail.position.set(0, 0.5, -0.78); p.skull.add(tail);
  const band = part(cyl(0.16, 0.16, 0.12, 12), toonMat({ color: '#FF7A3A' }), { outline: HOL }); band.rotation.x = Math.PI / 2 - 0.5; tail.add(band);
  const tm = part(tube(bez(V(0, 0, 0), V(0, 0.1, -0.7), V(0, -1.25, -0.95), 12), u => 0.19 * (1 - u * 0.75) * (0.6 + 1.2 * Math.sin(Math.min(1, u * 3) * Math.PI / 2) * 0.5) + 0.02, { seg: 12, capSteps: 3 }), hm, { outline: HOL }); tail.add(tm);
  p.tail = tail;
  // the phone on her left forearm, its screen lit
  const ph = new THREE.Group(); ph.position.set(0.012, d.foreArm * 0.66, 0.036); ph.rotation.x = 0.0; f.faL.add(ph);
  ph.add(part(rbox(0.058, 0.108, 0.012, 0.006), toonMat({ color: '#1B1C26' }), { outline: p.OLT }));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.048, 0.094), new THREE.MeshBasicMaterial({ map: canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#EAF6FF'; g.fillRect(0, 0, w, h); g.fillStyle = '#E5342B'; g.beginPath(); g.roundRect(8, 10, 62, 30, 6); g.fill(); g.fillStyle = '#fff'; g.font = '24px Anton'; g.fillText('LIVE', 16, 34); g.fillStyle = '#17B3A6'; g.fillRect(0, h - 44, w, 44); }) })); scr.position.z = 0.0065; ph.add(scr);
  const strap = part(tube([V(0, d.foreArm * 0.66, 0), V(0, d.foreArm * 0.69, 0)], [0.0445, 0.0445], { seg: 14, cap: [false, false] }), toonMat({ color: '#1B1C26' }), { outline: false }); f.faL.add(strap);
  p.phone = ph; p.name = 'tally'; p.faces = TALLY; return p;
}

// ---- Sloane: tall, a white bob, the Academy's black blazer ------------------------------------------------------------------------------
export function makeSloane() {
  const d = dims(1.84, { sh: 0.168, hipW: 0.094, leg: 1.04 });
  const p = makePerson({
    dims: d, HS: 0.148, skin: '#F1D9C8', hair: '#F1F0F6', hairline: HAIRS.bob, hairThick: 1.17, hairRim: '#FFFFFF', jaw: -0.1, look: { iris: '#7FD8A8', irisRim: '#2E7A56', brow: '#B9B7C6', browW: 0.5, lash: true }, face: SLOANE.cold, noseK: 0.7, earK: 0.7,
    torso: { profile: trunk(d, { hem: 0.165, waist: 0.138, sh: 0.17, flare: 1.06 }), sz: 0.72, tex: suitTex({ base: AC.black, lapel: '#191922', shirt: '#F6F4EE', tie: '#7FD8A8', piping: '#7FD8A8', buttons: AC.gold, crest, vee: 0.48, line: 'rgba(120,220,170,0.5)' }) },
    arms: { r: [0.052, 0.046, 0.039], color: AC.black, cuff: '#7FD8A8' }, neckR: 0.042, neckH: 0.15, pants: '#1D1D28', legR: [0.074, 0.054, 0.043], shoes: { upper: '#1B1B24', sole: '#0E0E14', accent: '#7FD8A8', s: 0.98 }, hand: 0.86, rimColor: '#E8FFF2',
  });
  p.name = 'sloane'; p.faces = SLOANE; return p;
}

// ---- Mr. Hollis: about seventy, small and stooped, a grey coverall, a cap, a white moustache -----------------------------------------------
export function makeHollis() {
  const d = dims(1.6, { sh: 0.172, hipW: 0.098, leg: 0.96 });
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
  const p = makePerson({
    dims: d, HS: 0.152, skin: '#E6BC9A', hair: '#F2F1EE', hairline: HAIRS.ring, hairThick: 1.06, hairRim: '#FFFFFF', jaw: 0.05, look: { iris: '#6A8AA8', irisRim: '#2E4258', brow: '#E4E2DC', browW: 1.2 }, face: HOLLIS.kind, noseK: 1.25, earK: 1.2,
    torso: { profile: trunk(d, { hem: 0.2, waist: 0.2, sh: 0.176, flare: 1.0 }), sz: 0.82, tex },
    arms: { r: [0.062, 0.054, 0.046], color: AC.coverall, cuff: '#7A8194' }, neckR: 0.046, pants: AC.coverall, legR: [0.088, 0.068, 0.054], shoes: { upper: '#4A3A30', sole: '#2A201A', accent: '#4A3A30', s: 1.05 }, hand: 0.98, rimColor: '#FFF0D8',
  });
  // the moustache: two white wings under the nose
  const wh = toonMat({ color: '#F6F5F0', rim: 0.2 });
  for (const s of [-1, 1]) { const m = part(ellipsoid(0.19, 0.075, 0.07), wh, { outline: { w: 0.008, min: 1.2, max: 4 } }); m.position.set(s * 0.15, -0.4, 0.95); m.rotation.set(0, s * 0.3, -s * 0.28); p.skull.add(m); }
  // the cap: a crown and a peak
  const cm = toonMat({ color: '#56607A', rim: 0.2 }), cap = new THREE.Group(); p.skull.add(cap);
  const crown = part(new THREE.SphereGeometry(1.0, 32, 12, 0, TAU, 0, Math.PI * 0.42), cm, { outline: HOL }); crown.scale.set(0.99, 1.0, 1.02); crown.position.y = 0.06; cap.add(crown);
  const peak = part(placed(cyl(0.62, 0.62, 0.05, 28), { s: [1, 1, 0.8] }), cm, { outline: HOL }); peak.position.set(0, 0.69, 0.74); peak.rotation.x = 0.16; cap.add(peak);
  const badge = part(cyl(0.13, 0.13, 0.03, 16), toonMat({ color: AC.gold }), { outline: false }); badge.rotation.x = Math.PI / 2 - 0.45; badge.position.set(0, 0.86, 0.6); cap.add(badge);
  p.cap = cap; p.name = 'hollis'; p.faces = HOLLIS; return p;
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
export function makeStudent(v = 0, o = {}) {
  const L = { ...LOOKS[v % LOOKS.length], ...o }, d = dims(L.H, { sh: L.sh, hipW: L.girl ? 0.09 : 0.1 }), hv = L.heavy || 1, thin = L.girl ? 0.88 : 1;
  const p = makePerson({
    dims: d, HS: 0.15, skin: L.skin, hair: L.hair, hairline: HAIRS[L.style], hairThick: L.style === 'buzz' ? 0 : L.style === 'curls' ? 1.2 : L.style === 'bob' ? 1.15 : 1.1, stubble: L.style === 'buzz', hairRim: '#A8A4C8', jaw: L.girl ? -0.08 : 0.02 * hv,
    look: { iris: L.iris, irisRim: '#22222E', brow: L.style === 'buzz' ? '#2A2018' : L.hair, browW: L.girl ? 0.55 : 0.8, lash: !!L.girl }, face: STUDENT.idle, noseK: L.girl ? 0.72 : 0.95, earK: L.girl ? 0.8 : 1,
    torso: { profile: trunk(d, { hem: 0.178 * hv * thin, waist: 0.168 * hv * thin, sh: L.sh * 1.02 }), sz: 0.74, tex: suitTex({ base: AC.navy, lapel: AC.navyD, shirt: '#F6F4EE', tie: AC.gold, piping: AC.gold, buttons: AC.gold, hem: AC.gold, crest }) },
    arms: { r: [0.064 * hv * thin, 0.055 * hv * thin, 0.046 * hv * thin], color: AC.navy, cuff: AC.gold }, neckR: 0.05 * hv * thin, pants: '#4A4F66', legR: [0.084 * hv * thin, 0.062 * hv * thin, 0.05 * hv], shoes: { upper: '#2A2C3A', sole: '#E9E4DA', accent: AC.gold, s: 1.05 * hv }, hand: (L.girl ? 0.86 : 0.98) * hv,
  });
  p.name = 'student' + v; p.look = L; p.faces = STUDENT; return p;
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
// a brass token of dryer no. 7: a disc that spins in the air
export function makeToken(R = 0.017) {
  const tex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#E0A93A'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8A5E12'; c.lineWidth = 8; c.beginPath(); c.arc(w / 2, h / 2, w * 0.4, 0, TAU); c.stroke(); c.fillStyle = '#8A5E12'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '74px Anton'; c.fillText('7', w / 2, h / 2 + 5); });
  const side = toonMat({ color: '#C98F22', spec: 0.5, specSize: 0.9 }), face = toonMat({ map: tex, spec: 0.5, specSize: 0.9 });
  const m = part(cyl(R, R, R * 0.16, 24), [side, face, face], { outline: { w: 0.003, min: 1, max: 2.6 } });
  const g = new THREE.Group(); m.rotation.x = Math.PI / 2; g.add(m); return g;
}
