// Theo as the Academy's Target: the cel figure (world/theocel.js) with the kit the school gave him. A grey bib pinned to the
// jacket under the orange stripe (a roundel and the word TARGET), a bigger one on the back with his number, 0, and the suit's
// grey gloves. The stripe stays in sight: it is how the forecast photograph knows him.
//   const hero = makeTarget(); hero.palette(DAY); hero.fig.pose(pocketPose(hero.fig.dim)); hero.pockets(true);
import * as THREE from 'three';
import { celMat, celPart } from '../engine/cel.js';
import { surface, sm } from '../engine/celbody.js';
import { prof } from '../engine/geo.js';
import { canvasTex, lerp, TAU } from '../engine/util.js';
import { standPose } from './people.js';
import { makeTheoCel, PAL, SHAPE } from './theocel.js';

const INKC = '#1D1A2A';
// chest coordinates of the two bibs: half-width, [bottom, top]
export const BIB = { front: { x: 0.086, y: [-0.222, -0.028] }, back: { x: 0.104, y: [-0.272, -0.03] } };

// ---- palettes --------------------------------------------------------------------------------------------------------------------
// the bib in the two lights the cel figure already has
PAL.dusk.bib = { c: ['#C9CAD6', '#8C8CAE'], w: ['#FFF0D8', '#C9AEB0'] }; PAL.beam.bib = { c: ['#FFF3DC', '#8C8CAE'] };
// a sunny afternoon in the stadium: warm lit tones, lavender shadows; the gloves are the `skin` of this figure
export const DAY = {
  all: { key: [-0.36, 0.74, 0.57], at: 0.08, soft: 0.003, warmK: 0 },
  head: { c: ['#FFF8EE', '#B9B4DA'], at: -0.02 }, skin: { c: ['#C9CCD8', '#8A8CAE'] },
  jacket: { c: ['#4B4D63', '#2B2C42'] }, stripe: { c: ['#FF962E', '#B9562F'] }, trim: { c: ['#33343F', '#1F1F2D'] }, white: { c: ['#F6F6FA', '#A8A9CC'] },
  pants: { c: ['#3A3C54', '#232438'] }, shoe: { c: ['#F8F8FB', '#ACADCF'] }, sole: { c: ['#FF962E', '#B9562F'] }, hair: { c: ['#322D49', '#231F34'], at: 2 },
  bib: { c: ['#DADCE6', '#9495B8'] },
  line: '#14121C', ink: '#15121C', headDrop: [0.0, -0.1],
};
// the Room: white light from everywhere, so the shadow tones are pale and the step sits low
export const ROOM = {
  all: { key: [-0.3, 0.85, 0.45], at: -0.05, soft: 0.003, warmK: 0 },
  head: { c: ['#FFFFFF', '#C6C8E2'], at: -0.12 }, skin: { c: ['#D2D5E0', '#9C9FBE'] },
  jacket: { c: ['#50526A', '#35364E'] }, stripe: { c: ['#FF9A38', '#C8663A'] }, trim: { c: ['#383A48', '#262736'] }, white: { c: ['#FFFFFF', '#B9BBD8'] },
  pants: { c: ['#41435C', '#2B2C42'] }, shoe: { c: ['#FFFFFF', '#BBBDD8'] }, sole: { c: ['#FF9A38', '#C8663A'] }, hair: { c: ['#37324F', '#28243A'], at: 2 },
  bib: { c: ['#E4E6EF', '#A6A8C6'] },
  line: '#14121C', ink: '#15121C', headDrop: [0.0, -0.1],
};

// ---- the bibs ----------------------------------------------------------------------------------------------------------------------
// a patch that lies on the jacket (front or back) between two heights; the texture multiplies the cel tones
function patchGeo(B, x0, x1, y0, y1, { nx = 28, ny = 20, lift = 0.003, back = false } = {}) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, v = j / ny, [p, n] = B.on(lerp(x0, x1, u), lerp(y0, y1, v), lift, 0, back);
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(back ? 1 - u : u, v);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (back) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
const pins = (g, w, h) => { for (const [x, y] of [[0.07, 0.08], [0.93, 0.08], [0.07, 0.92], [0.93, 0.92]]) { g.fillStyle = INKC; g.beginPath(); g.arc(x * w, y * h, w * 0.022, 0, TAU); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(x * w - w * 0.005, y * h - w * 0.005, w * 0.009, 0, TAU); g.fill(); } };
const frontTex = () => canvasTex(1024, 1100, (g, w, h) => {
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h);
  g.strokeStyle = INKC; g.lineWidth = 16; g.strokeRect(34, 34, w - 68, h - 68);
  // the roundel: three rings and the centre
  const cx = w / 2, cy = h * 0.37, R = w * 0.25;
  for (const [k, c] of [[1, INKC], [0.8, '#FFFFFF'], [0.6, INKC], [0.4, '#FFFFFF'], [0.2, '#FF7A1A']]) { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, R * k, 0, TAU); g.fill(); }
  g.fillStyle = INKC; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${h * 0.21}px Anton`; g.fillText('TARGET', cx, h * 0.795, w * 0.8);
  pins(g, w, h);
}, { aniso: 16 });
const backTex = () => canvasTex(1024, 1190, (g, w, h) => {
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h);
  g.strokeStyle = INKC; g.lineWidth = 16; g.strokeRect(34, 34, w - 68, h - 68);
  g.fillStyle = INKC; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${h * 0.115}px Anton`; g.fillText('TARGET', w / 2, h * 0.155, w * 0.62);
  g.font = `${h * 0.74}px Anton`; g.fillText('0', w / 2, h * 0.6);
  pins(g, w, h);
}, { aniso: 16 });

export function makeTarget(o = {}) {
  const hero = makeTheoCel(o), f = hero.fig, SH = SHAPE;
  const X = y => prof(SH.BX, y), Z = y => prof(SH.BZ, y), E = y => lerp(2.7, 2.0, sm(0.08, 0.15, y)), B = surface(X, Z, E);
  const bibM = celMat(hero.rig, { lit: DAY.bib.c[0], shade: DAY.bib.c[1], headShadow: 0, map: frontTex() }), backM = celMat(hero.rig, { lit: DAY.bib.c[0], shade: DAY.bib.c[1], headShadow: 0, map: backTex() });
  const front = celPart(patchGeo(B, -BIB.front.x, BIB.front.x, BIB.front.y[0], BIB.front.y[1]), bibM), back = celPart(patchGeo(B, -BIB.back.x, BIB.back.x, BIB.back.y[0], BIB.back.y[1], { back: true }), backM);
  for (const m of [front, back]) { m.userData.inkEdge = true; m.castShadow = false; f.chest.add(m); }
  hero.M.bib = bibM; hero.M.bibBack = backM;
  const base = hero.palette;
  hero.palette = p => base({ ...p, bibBack: p.bib || PAL.dusk.bib });
  PAL.dusk.bibBack = PAL.dusk.bib;
  hero.kit = { front, back, show(v) { front.visible = back.visible = v; } };
  // hands in the jacket's pockets: the hands are inside (hidden), the cuffs end at the slits. side: 'L' | 'R' | both
  hero.pockets = (on, side = null) => { for (const n of ['L', 'R']) if (!side || side === n) hero.arms[n].hand.group.visible = !on; };
  hero.palette(DAY);
  return hero;
}

// standing with the hands in the jacket's pockets, weight a little on one leg (sway: metres to his left)
export function pocketPose(d, { lean = -2, sway = 0.012, head = [0, 0, 0], open = 0 } = {}) {
  const y = d.hipH + d.spine - 0.212, x = 0.098 + open * 0.05;
  return { ...standPose(d, { lean }), hip: [sway, d.hipH - 0.004, 0], head,
    handL: [x + sway, y, 0.088], handR: [-x + sway, y, 0.088], elbowL: [1, -0.15, -0.75], elbowR: [-1, -0.15, -0.75], fingersL: [-0.35, -1, 0.1], fingersR: [0.35, -1, 0.1], curlL: 0.9, curlR: 0.9,
    footL: [d.hipW + 0.03, d.ankleH, 0.01], footR: [-d.hipW - 0.03, d.ankleH, -0.01], footRotL: [0, 12, 0], footRotR: [0, -12, 0] };
}
