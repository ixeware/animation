// Style study: one frame of Miko's "What If You Grew Up in 100x Gravity?" (0:45.0) rebuilt in our engine, to learn what the
// engine and the models must change to reach his look. Night street, the hero leans on his punch into a lamp post (cracks,
// chips in the air), the other hand in his pocket, a smirk. The reference: /mnt/project-files/demo/miko_frame_match/.
//   node render.mjs --ep mikoframe --stills 0.5 [--q it=1]      it: which iteration of the look (see LOOKS)
//   node render.mjs --ep mikoframe --eval "PROBE()" --at 0.5      pixel positions of the head, fist, pole (to fit the camera)
import * as THREE from 'three';
import { Timeline } from '../../engine/film.js';
import { look, project } from '../../engine/stage.js';
import { toonMat, part, U } from '../../engine/toon.js';
import { drawnOn, decorate, lookOf, inkLine, handDetail } from '../../engine/drawn.js';
import { inkRoot, celLook } from '../../engine/ink.js';
import { cyl, ellipsoid, rbox, box } from '../../engine/geo.js';
import { srand, rr, lerp, clamp, DEG, TAU, W, H, canvasTex } from '../../engine/util.js';
import { makeMikoHero, MIKO } from '../../world/mikohero.js';
import * as HUD from '../../world/hud.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- the look, iteration by iteration (?it=N) ---------------------------------------------------------------------------------
// 1: the engine as it is (drawn layer on, Theo's settings). 2: Miko's light and ink: cool dim key, warm low light from the left,
// soft wide shading, thick even outlines, no hatching, darker grade
const LOOKS = {
  1: { drawn: true, hemi: 0.95, key: 1.9, warm: 0, rim: 2.6, fist: [-0.26, 1.05, -0.15], cam: { pos: [0.05, 1.139, 1.95], tgt: [0.017, 1.324, 0], fov: 30.51 } },
  2: { ink: [1, 0.15, 0.15, 6], hemi: 0.8, key: 0.9, warm: 5, rim: 0.8, fist: [-0.341, 1.087, -0.419], pose: { elbowR: [-0.538, -0.842, 0.043], fingersR: [-0.849, -0.005, -0.528], palmR: [-0.528, 0.02, 0.849] },      // ARMFIT() cam: { pos: [0.05, 0.988, 1.92], tgt: [0.018, 1.323, 0], fov: 29.97 },
    hero: { OL: { w: 0.0056, min: 2, max: 7 }, OLT: { w: 0.0045, min: 1.6, max: 5 }, HOL: { w: 0.0075, min: 2.5, max: 9 }, bands: [-0.25, 0.25, 0.5], headBands: [-0.2, 0.3, 0.5], rim: 0.3, hand: 1.25,
      LN: { w: 0.003, min: 1.4, max: 4, color: '#77778C' } },
    lookHero: { head: [[0, 0.32, 0, 0.1], [7, 1]], body: [[0, 0.24, 0, 0.1], [7, 1]] }, fistDetail: true, lookPole: [[0, 0.2, 0.35, 0.08], [7, 2]], lookSet: [[0, 0.05, 0.8, 0.05], [7, 0.6]],
    post: { blur: 6, exposure: 0.92, contrast: 1.08, sat: 0.85, vig: 0.35, tint: [0.98, 0.98, 1.03], bloom: [0.25, 0.5, 0.92] } },
  // 3: much more sky light (his shadow side is only a third darker than the lit side), a cool key, the warm lamp at fist height in
  // front of the post, softer ink, a lighter city (fog lifts the far walls to grey-violet), lower contrast
  3: { sky: '#9AA0C8', gnd: '#4A4048', hemi: 2.6, keyC: '#E8ECFA', key: 0.75, warmC: '#FF9A55', warm: 2.2, warmP: [-1.35, 1.3, 0.35], rim: 0,
    fog: '#3E3F50', fogD: 0.012, groundC: '#3A3234', officeBase: '#454A5C', mull: '#666B7E', officeRows: 18, towerLit: 0.08, towerWarm: '#B89A7A', leaf: '#2E3846', truckC: '#24232C', cornerC: '#2A2932',
    trees: [[3.6, -17, 0.8], [6.2, -19, 0.9]],
    hero: { OL: { w: 0.0056, min: 2, max: 7, color: '#221D28' }, OLT: { w: 0.0045, min: 1.6, max: 5, color: '#221D28' }, HOL: { w: 0.0075, min: 2.5, max: 9, color: '#221D28' }, bands: [-0.25, 0.25, 0.5], headBands: [-0.2, 0.3, 0.5],
      rim: 0.22, rimColor: '#FFB27A', hand: 1.3, pants: '#8A8A84', pecs: 0.7, abs: 0.25, LN: { w: 0.003, min: 1.4, max: 4, color: '#77778C' } },
    fistDetail: false, post: { blur: 6, exposure: 1.0, contrast: 1.0, sat: 0.9, vig: 0.3, tint: [0.99, 0.99, 1.02], bloom: [0.2, 0.5, 0.92] } },
  // 4: his body (thin arms, small shoulders, a wider neck shaded under the head, thicker grey lines, a flat torso), the fist shown
  // knuckles first, the left hand in the pocket, neutral grey skin, a thin warm rim on every side, the pole lit warm on the left and
  // navy on the right; the set placed by pixels: one big tree, a strip of lit shops, the lamp and the traffic light small at the
  // left edge, a narrow corner, big dark office windows. (hero, pose and post merge over the earlier looks)
  4: { sky: '#A7AABA', hemi: 2.35, warmC: '#FFA95C', warm: 2.4, warmP: [-1.6, 1.45, 0.1],
    fistLight: { c: '#FFB066', i: 1.4, p: [-0.85, 1.2, -0.1], d: 0.95 },
    poleShade: [[1.05, 0.95, 0.9], [0.32, 0.4, 0.55]],
    lampPx: [40, 34], sigPx: [100, 30], lampK: 0.6, greenK: 0.7, tealPx: [752, 850, 70, 110, 12], cornerPx: [1752, 62, 40],
    shopBB: { px: [1500, 885], w: 900, h: 135, d: 26, k: 1.25 }, treeBB: { px: [1475, 660], r: 225, d: 16 }, leaf: '#222838',
    officeCols: 11, officeRows: 10, officeBase: '#232533', mull: '#4A4E60', pane: 0.72, officeLit: 0.015,
    towerCols: 14, towerRows: 24, towerLit: 0.06, towerBase: '#4A4446', towerMull: '#5A5458',
    hero: { arm: 0.68, delt: 0.7, hand: 1.15, skin: '#D3D6DE', pants: '#5E5E5A', pecs: 0.35, abs: 0, neck: [0.05, 0.062], neckShade: 0.6,
      LN: { w: 0.005, min: 2, max: 6.5, color: '#6E6E84' }, LT: { w: 0.0037, min: 1.6, max: 5, color: '#6E6E84' }, rim: 0.3, rimAll: 1, rimEdge: 0.8, rimColor: '#FFA060' },
    pose: { hip: [0.025, 0.8, 0], chest: [-3, -6, 4], head: [-3, -10, -17], fingersR: [-0.45, -0.05, 0.89], palmR: [0.05, -1, 0.05],
      handR: [-0.345, 1.091, -0.408], elbowR: [0.146, 0.852, -0.503], handL: [0.132, 0.895, -0.024], elbowL: [0.655, -0.061, -0.753] },     // ARMFIT() both arms
    cam: { pos: [0.05, 0.984, 1.879], tgt: [0.024, 1.322, 0], fov: 30.66 },      // FIT() with the belt at the middle of his waist
    post: { blur: 9 } },
  // 5: key from further left (a clear light side and shadow side on head and torso), the fist turned to show three knuckles and
  // tilted, an even forearm, a wider warm rim (not on the head), heavier head ink, thinner small lines, darker chips that don't
  // glow, long cracks, no ring on the post, big office windows, a leafy tree, the lamp and lights where his are
  5: { keyDir: [-0.78, 0.45, 0.43], noRing: true, fistLight: { c: '#FFB066', i: 1.1, p: [-0.85, 1.25, -0.05], d: 1.0 },
    crack: { n: 11, len: [0.18, 0.5], w: 0.0034, max: 4.2, chips: 14, chipC: '#9DA2AE' },
    officeCols: 5, officeRows: 9, pane: 0.7, lampHeadPx: [150, 517, 30], lampK: 0.45, greenPx: [387, 827, 26], greenK: 0.6, sigPx: [112, 30],
    treeBB: { px: [1470, 665], r: 225, d: 16, seed: 23, balls: 30 }, leaf: '#2A3242', leafRim: '#6A7A96',
    hero: { hand: 1.05, fore: 0.66, foreTaper: 0.4, rim: 0.4, rimEdge: 0.62, headRim: 0.06, pants: '#6E6C62',
      HOL: { w: 0.0095, min: 3, max: 12, color: '#221D28' }, LT: { w: 0.003, min: 1.4, max: 4, color: '#72728A' } },
    pose: { fingersR: [-0.72, -0.08, 0.69], palmR: [-0.25, -0.97, 0] } },
  // 6: his face sits lower on the ball (the chin down, turned a little back to us), smaller eyes, heavier brows, a crisper shadow
  // on the head; the warm light from behind on the left (only a warm edge on the head); the neck in the head's shade; his shop
  // fronts (warm, shelves, small people, a truck), a leafy tree without ink, a soft light on the glass, his two lit windows
  6: { warmP: [-1.4, 1.5, -0.7], warm: 2.8,
    face: { eyeW: 0.105, browLW: 0.085, mouthW: 0.19 },
    lookHero: { head: [[0, 0.14, 0, 0.08], [7, 1]], body: [[0, 0.2, 0, 0.1], [7, 1]] },
    hero: { neckShade: 0.5, neckShadeY: [-0.07, 0.03] },
    pose: { head: [10, -5.5, -17] },
    shopBB: { px: [1510, 905], w: 900, h: 190, d: 26, k: 1.0, v2: true }, treeBB: { px: [1470, 665], r: 225, d: 16, seed: 23, balls: 40, ol: false },
    glowBB: { px: [1390, 300], r: 330, d: 60, c: '#8A8AA8', a: 0.2 }, litPx: [[1840, 205, 80, 110, 45], [1705, 755, 70, 90, 30]],
    poleHL: [-0.36, 0.35, 0.06] },
  // 7: his head is smaller and sits lower (measured silhouette: 347 px wide, top at 268), the face pitched back to 3 degrees, lower
  // heavier brows, smaller eyes, his thick spiral curl; a wider darker neck, a fuller upper arm; dim lit windows, taller office
  // panes with lighter frames, brighter shops
  7: { heroR: 0.1688, face: { eyeW: 0.095, eyeH: 0.185, browY: 0.215, browW: 0.16, browLW: 0.085, mouthW: 0.19 },
    hero: { neckY: 0.192, neck: [0.056, 0.068], neckShade: 0.42, arm: 0.78, curl: 'spiral' },
    pose: { head: [3, -5.5, -17] },
    litPx: [[1840, 205, 60, 95, 45], [1705, 755, 55, 75, 30]], litC: '#6E5A48',
    officeCols: 7, officeRows: 8, pane: 0.62, mull: '#5A5E72',
    shopBB: { px: [1510, 905], w: 900, h: 190, d: 26, k: 1.3, v2: true } },
  // 8: the features where his are (measured: brows 15 px lower than v7's... see face.py), the warm light back to his left so the
  // left of his head is warm, a darker neck, fuller shoulders, one row of abs, a warm rim down the post's lit edge, bolder cracks,
  // a bumpier lighter tree
  8: { warmP: [-1.6, 1.5, -0.25],
    face: { eyeW: 0.095, eyeH: 0.185, eyeY: 0.037, eyeDY: 0.05, browY: 0.305, browX: 0.323, browDX: 0.058, browW: 0.16, browLW: 0.085, browTiltR: 0.01, mouthW: 0.19, mouthY: -0.45 },
    hero: { neckShade: 0.5, neckShadeY: [-0.06, -0.02], delt: 0.85, absRows: [-0.045] },
    poleRim: [0.6, 0.55], crack: { n: 14, len: [0.2, 0.6], w: 0.0045, max: 5.5, chips: 14, chipC: '#9DA2AE' },
    treeBB: { px: [1470, 665], r: 225, d: 16, seed: 23, balls: 70, ol: false }, leaf: '#323A4A' },
  // 9: the post as his (sampled across it at three heights): a narrow warm edge on the left, then cool blue-grey falling to navy
  9: { poleShade: [[1.0, 0.9, 0.82], [0.28, 0.36, 0.5]], poleK: [0.7, 1.2], poleRim: [0.5, 0.78], poleHL: [-0.5, 0.18, 0.07] },
  // 10: the mannequin tells: trapezius slopes run up into a short neck, no ink round the shoulder balls, ink of one even width
  10: { ink: [1, 0.08, 0, 6], hero: { trap: true, deltInk: false } },
  // 11: drawn, not modelled: one closed bold line round the whole figure and round each arm (screen-space ink from depth, no line
  // where parts meet, so no ball joints), two flat tones with a crisp edge, no highlights, a flat sky light (no 3D gradient)
  11: { cel: { at: 0.1, soft: 0.04, rim: 0.1 }, inkPost: { K: 12, min: 2, max: 10, thr: 0.03, gap: 0.035, color: '#17131B' }, flatAmb: true },
  // 12: the line as wide as his (about 11 px at this distance, the same round the head, the trunk and the thin arms), a line wherever
  // one part lies in front of another (the arm by the trunk), none where parts meet; the shadow only a crescent on the far side
  12: { cel: { at: -0.3, soft: 0.03, rim: 0, other: 0.93 }, inkPost: { K: 21, min: 2, max: 16, thr: 0.004, gap: 0.012, color: '#16141F', rim: { color: '#FFB878', K: 13, max: 9, a: 0.9 } },
    keyDir: [-0.55, 0.62, 0.56], key: 1.15, hero: { delt: 0.62, neckY: 0.172, skin: '#DED6D4', head: '#E9E2E1', rim: 0 } },
  // 13: his neck: the line round the head closed under the chin, a short neck (about 25 px showing) whose sides curve out into the
  // shoulders, the head's shadow across its top, the light more from above (the shadow of the head a crescent along its bottom)
  13: { keyDir: [-0.42, 0.75, 0.5], hero: { neckY: 0.196, neckFlare: true, headEdge: true, neckShadow: true, neckShade: 1 } },
  // 14: the neck and the trapezius as one drawn piece, measured on his frame: the neck straight for 18 px under the head, right under
  // the ball (it follows the head's tilt), its sides curving out (concave) into the shoulder line; the head's shadow painted on its
  // top, its lower edge sloping down to his left; the trunk's top tucked under it
  14: { hero: { trap: 'yoke', neckFlare: false, neckShadow: false, neckShade: 0,
    yoke: { r: 0.055, yv: 0.155, prof: [[0, 0.055], [0.006, 0.058], [0.012, 0.0635], [0.018, 0.075], [0.024, 0.0935], [0.03, 0.117], [0.036, 0.128], [0.042, 0.134], [0.05, 0.135], [0.06, 0.13]],
      follow: 0.5, back: 0.07, band: { y: 0.149, slope: -0.105, soft: 0.0012 } } },
    pose: { shrugR: 0.008, shrugL: -0.016 } },      // the punching arm's shoulder up, the other down (his shoulder line tilts)
  // 15: his light, measured on the frame: a cool blue-grey lit side over a lavender shadow (little contrast: a strong bluish sky,
  // a weak key), a warm orange light from behind on his right that grades softly across the shoulders, neck and head (a ramp,
  // not a step), the shadow a crescent down the far flank, only a thin one on the head; the head the trunk's colour
  15: { ambC: '#A6AFCD', keyC: '#DFF7D1', key: 0.52, warmC: '#FFB51E', warm: 3.1, warmP: [-1.59, 1.83, 0.1],
    cel: { at: 0.15, soft: 0.02, rim: 0, other: 0.1, otherHi: 0.75 }, headCel: { at: -0.38, other: 0.3, otherHi: 0.8 },
    hero: { head: '#DED6D4', delt: 0.72 } },
  // 16: his strokes, measured on the frame and mapped onto our trunk (rest coordinates: the shrug lifts the outer ends): bold
  // collarbones low on the chest, each rising to its shoulder (the raised arm's side steeper), the sternum lower and longer, no
  // abs, the belly lines running down and out, the navel lower; a slimmer waist; the head's shadow on the neck 1 cm longer; the trapezius
  // line set per side (the raised arm's side up 16 mm, the other down 9)
  16: { hero: { yoke: { band: { y: 0.14, slope: -0.105, soft: 0.0012 }, lift: [0.016, -0.0088] },
    clav: { w: 0.0045, color: '#55546E', R: [[-0.062, 0.116], [-0.032, 0.11], [-0.004, 0.094]], L: [[0.024, 0.088], [0.057, 0.0905], [0.088, 0.094]] },
    sternum: [[-0.003, 0.045], [-0.009, -0.014]], absRows: [], belly: [[0.047, -0.09], [0.056, -0.12], [0.066, -0.148]], flank: false,
    navel: [[-0.024, -0.118], [-0.016, -0.126], [-0.008, -0.121]],
    waist: [[-0.3, 1], [-0.2, 0.95], [-0.16, 0.9], [-0.1, 0.85], [-0.05, 0.87], [0, 0.92], [0.05, 0.97], [0.09, 1]] },
    cel: { at: 0.3, soft: 0.02, rim: 0, other: 0.1, otherHi: 0.75 } },      // the shadow down his far flank as wide as his (armpit to hip)
};

// ---- the set: a night street of tall offices seen from low down, a lamp post beside him --------------------------------------------
const POLE = { x: -0.398, z: -0.62, r: 0.139 };
function facadeTex({ cols = 10, rows = 20, base = '#363A4A', mull = '#555A6C', lit = 0.03, warm = '#D8B486', seed = 1, w = 1024, h = 2048, pane = 1 } = {}) {
  return canvasTex(w, h, (g) => {
    const r = srand(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
    const cw = w / cols, ch = h / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = i * cw, y = j * ch, on = r() < lit;
      const gr = g.createLinearGradient(x, y, x + cw * 0.6, y + ch);
      if (on) { gr.addColorStop(0, warm); gr.addColorStop(1, '#9A7A62'); } else { const k = (0.8 + 0.4 * r()) * pane; gr.addColorStop(0, `rgb(${58 * k | 0},${60 * k | 0},${76 * k | 0})`); gr.addColorStop(1, `rgb(${36 * k | 0},${37 * k | 0},${50 * k | 0})`); }
      g.fillStyle = gr; g.fillRect(x + 4, y + 5, cw - 8, ch - 10);
    }
    g.strokeStyle = mull; g.lineWidth = 7;
    for (let i = 0; i <= cols; i++) { g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, h); g.stroke(); }
    for (let j = 0; j <= rows; j++) { g.beginPath(); g.moveTo(0, j * ch); g.lineTo(w, j * ch); g.stroke(); }
    g.strokeStyle = 'rgba(14,13,20,0.95)'; g.lineWidth = 3;                                  // ink along every mullion, as drawn
    for (let i = 0; i <= cols; i++) { g.beginPath(); g.moveTo(i * cw + 4, 0); g.lineTo(i * cw + 4, h); g.stroke(); }
    for (let j = 0; j <= rows; j++) { g.beginPath(); g.moveTo(0, j * ch + 4); g.lineTo(w, j * ch + 4); g.stroke(); }
  });
}
function shopTex() {
  return canvasTex(2048, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4A3036'); gr.addColorStop(0.3, '#9A6A66'); gr.addColorStop(0.85, '#B88A76'); gr.addColorStop(1, '#5A4044');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#B5524A'; g.fillRect(0, 0, w, 18);
    const r = srand(4);
    g.strokeStyle = 'rgba(50,34,40,0.85)'; g.lineWidth = 7; for (let x = 0; x < w; x += 150 + r() * 70) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x, h); g.stroke(); }
    // people inside and in front: pale outlines, as Miko draws a background crowd
    g.strokeStyle = 'rgba(206,226,232,0.9)'; g.lineWidth = 4; g.lineJoin = 'round';
    for (let i = 0; i < 14; i++) {
      const x = 60 + i * 140 + r() * 60, s = 0.75 + r() * 0.3, y0 = h - 8, hh = 175 * s;
      g.beginPath(); g.arc(x, y0 - hh + 15 * s, 14 * s, 0, TAU); g.stroke();
      g.beginPath(); g.moveTo(x - 17 * s, y0); g.lineTo(x - 15 * s, y0 - hh * 0.64); g.quadraticCurveTo(x, y0 - hh * 0.8, x + 15 * s, y0 - hh * 0.64); g.lineTo(x + 17 * s, y0); g.stroke();
      if (r() < 0.4) { g.beginPath(); g.moveTo(x + 13 * s, y0 - hh * 0.64); g.lineTo(x + 26 * s, y0 - hh * 0.98); g.stroke(); }
    }
  });
}
function shopTex2() {
  return canvasTex(2048, 420, (g, w, h) => {
    const r = srand(9);
    g.fillStyle = '#2A2228'; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 30, 0, h - 40); gr.addColorStop(0, '#8A6450'); gr.addColorStop(0.35, '#C49A78'); gr.addColorStop(0.8, '#B08468'); gr.addColorStop(1, '#6A4E44');
    g.fillStyle = gr; g.fillRect(0, 30, w, h - 70);
    g.fillStyle = '#C0583E'; g.fillRect(0, 24, w, 9);                                                     // the red-orange line on top
    g.fillStyle = 'rgba(120,84,66,0.55)'; for (let y = 70; y < h - 120; y += 34 + r() * 10) g.fillRect(0, y, w, 7 + r() * 5);   // shelves
    g.strokeStyle = 'rgba(40,30,36,0.9)'; g.lineWidth = 9; for (let x = 40; x < w; x += 170 + r() * 120) { g.beginPath(); g.moveTo(x, 30); g.lineTo(x, h - 40); g.stroke(); }
    g.fillStyle = '#231C22'; g.fillRect(0, h - 44, w, 44);                                                // the kerb in front
    g.strokeStyle = 'rgba(214,232,238,0.92)'; g.lineWidth = 4; g.lineJoin = 'round';
    const people = [130, 170, 205, 520, 560, 610, 800, 850, 1010, 1060, 1100, 1290];
    for (const x0 of people) {
      const x = x0 + r() * 20, s = 0.85 + r() * 0.25, y0 = h - 44, hh = 150 * s;
      g.beginPath(); g.arc(x, y0 - hh + 13 * s, 12 * s, 0, TAU); g.stroke();
      g.beginPath(); g.moveTo(x - 13 * s, y0); g.lineTo(x - 13 * s, y0 - hh * 0.66); g.quadraticCurveTo(x, y0 - hh * 0.8, x + 13 * s, y0 - hh * 0.66); g.lineTo(x + 13 * s, y0); g.stroke();
      if (r() < 0.35) { g.beginPath(); g.moveTo(x + 12 * s, y0 - hh * 0.66); g.lineTo(x + 24 * s, y0 - hh * 1.02); g.stroke(); }
    }
    g.fillStyle = '#17141A'; g.strokeStyle = '#0E0C10'; g.lineWidth = 5;                                   // the truck, the car
    g.fillRect(1420, h - 175, 420, 140); g.fillRect(1840, h - 130, 90, 95); g.fillRect(1440, h - 205, 140, 40);
    for (const x of [1500, 1780, 1880]) { g.beginPath(); g.arc(x, h - 34, 26, 0, TAU); g.fill(); }
    g.fillStyle = '#5A2026'; g.fillRect(20, h - 95, 190, 52); g.fillStyle = '#E04A3A'; g.fillRect(28, h - 84, 30, 10); g.fillRect(170, h - 84, 30, 10);
    g.fillStyle = '#17141A'; for (const x of [55, 175]) { g.beginPath(); g.arc(x, h - 40, 16, 0, TAU); g.fill(); }
  });
}
function glowTex() { return canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); }
function makeSet(LK, atPx) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1A1920');
  scene.fog = new THREE.FogExp2(new THREE.Color(LK.fog || '#2E2D3A'), LK.fogD ?? 0.011);
  const keyDir = V(...(LK.keyDir || [-0.62, 0.5, 0.6])).normalize();
  const hemi = new THREE.HemisphereLight(LK.sky || '#8A90BC', LK.gnd || '#3A3140', LK.hemi ?? 0.8);
  const key = new THREE.DirectionalLight(LK.keyC || '#DCE0F0', LK.key ?? 0.9), fill = new THREE.DirectionalLight('#7F86D0', 0.2);
  const warm = new THREE.PointLight(LK.warmC || '#FF8F45', LK.warm ?? 5, 0, 2); warm.position.set(...(LK.warmP || [-1.7, 0.55, -0.75]));
  const rim = new THREE.DirectionalLight('#FF9A50', LK.rim ?? 0.8); rim.position.set(-6, 1.5, -5);
  key.position.copy(keyDir).multiplyScalar(10); fill.position.set(8, 3, 4);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2.5, bottom: -0.5, near: 1, far: 30 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  scene.add(hemi, key, key.target, fill, fill.target, warm, rim, rim.target);
  const OLs = { w: 0.03, min: 1.2, max: 3 };
  const flat = c => toonMat({ color: c, bands: [-0.6, -0.6, 1] });
  // ground and kerb
  const ground = part(new THREE.PlaneGeometry(400, 400), toonMat({ color: LK.groundC || '#2A2933' }), { outline: false }); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const walk = part(box(80, 0.15, 5), toonMat({ color: '#35343E' }), { outline: OLs }); walk.position.set(0, 0.075, -24); walk.rotation.y = -0.6; scene.add(walk);
  // the lamp post he hits: grey-blue steel, a joint ring, two pale streaks of reflection drawn down its lit side
  const poleTex = canvasTex(512, 64, (g, w, h) => { g.fillStyle = '#7A8292'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(226,232,242,0.9)'; g.fillRect(w * 0.6, 0, 6, h); g.fillRect(w * 0.645, 0, 4, h); });
  const poleM = toonMat({ map: poleTex, rim: LK.poleRim?.[0] ?? 0.25, rimEdge: LK.poleRim?.[1] ?? 0.66, rimColor: '#FFB070', bands: LK.propBands || [-0.25, 0.1, 0.55] });
  const poleG = cyl(POLE.r, POLE.r * 1.03, 8, 48);
  if (LK.poleShade) {      // [lit, dark] multipliers by the side's world normal (x: right of the camera), linear colours
    const [L0, D0] = LK.poleShade, pos = poleG.attributes.position, nor = poleG.attributes.normal, col = new Float32Array(pos.count * 3), rot = new THREE.Matrix4().makeRotationY(-0.95);
    for (let i = 0; i < pos.count; i++) {
      const n = V(nor.getX(i), nor.getY(i), nor.getZ(i)).applyMatrix4(rot), k = clamp((n.x + (LK.poleK?.[0] ?? 0.25)) / (LK.poleK?.[1] ?? 1.05));
      const hl = LK.poleHL ? LK.poleHL[1] * Math.exp(-(((n.x - LK.poleHL[0]) / LK.poleHL[2]) ** 2)) : 0;    // a pale streak down the lit side
      col[i * 3] = lerp(L0[0], D0[0], k) + hl; col[i * 3 + 1] = lerp(L0[1], D0[1], k) + hl; col[i * 3 + 2] = lerp(L0[2], D0[2], k) + hl * 1.05;
    }
    poleG.setAttribute('color', new THREE.BufferAttribute(col, 3)); poleM.vertexColors = true;
  }
  const pole = part(poleG, poleM, { outline: LK.poleOL || { w: 0.009, min: 1.5, max: 6 } }); pole.position.set(POLE.x, 4, POLE.z); pole.rotation.y = -0.95; scene.add(pole);
  const ring = part(cyl(POLE.r * 1.025, POLE.r * 1.025, 0.025, 48), toonMat({ color: '#4E5462', bands: LK.propBands }), { outline: { w: 0.005, min: 1.2, max: 4 } }); ring.position.set(POLE.x, 1.62, POLE.z); ring.visible = !LK.noRing; scene.add(ring);
  // far city, all on one grid turned to face the camera's left: a tall office front behind him, a tower with a sloped roof on
  // the left, a dark corner on the right
  const officeM = toonMat({ map: facadeTex({ cols: LK.officeCols || 16, rows: LK.officeRows || 26, seed: 3, lit: LK.officeLit ?? 0.025, base: LK.officeBase || '#363A4A', mull: LK.mull || '#555A6C', pane: LK.pane ?? 1, warm: LK.officeWarm || '#D8B486' }), bands: [-0.6, -0.6, 1] });
  officeM.map.wrapS = officeM.map.wrapT = THREE.RepeatWrapping; officeM.map.repeat.set(4, 3);
  const office = part(box(110, 120, 30), officeM, { outline: OLs }); office.position.set(10, 60, -70); office.rotation.y = -0.6; scene.add(office);
  const towerM = toonMat({ map: facadeTex({ cols: LK.towerCols || 8, rows: LK.towerRows || 14, seed: 7, lit: LK.towerLit ?? 0.18, base: LK.towerBase || '#3C3D48', mull: LK.towerMull || '#555A6C', warm: LK.towerWarm || '#D8B486' }), bands: [-0.6, -0.6, 1] });
  const tower = part(box(22, 15, 22), towerM, { outline: OLs }); tower.position.set(-28, 7.5, -45); tower.rotation.y = -0.6; scene.add(tower);
  const roof = part(new THREE.ConeGeometry(16.5, 7, 4, 1), flat('#4A4B57'), { outline: OLs }); roof.position.set(-28, 18.5, -45); roof.rotation.y = -0.6 + Math.PI / 4; scene.add(roof);
  const corner = part(box(10, 90, 10), flat(LK.cornerC || '#1E1D25'), { outline: OLs }); corner.position.set(13, 45, -14); corner.rotation.y = -0.6; scene.add(corner);
  // shops along the far kerb, warm inside, a crowd drawn in pale lines; a dark truck, small trees in front
  const shop = new THREE.Mesh(new THREE.PlaneGeometry(26, 3.2), new THREE.MeshBasicMaterial({ map: shopTex(), fog: true, color: LK.shopK ? new THREE.Color().setScalar(LK.shopK) : 0xffffff })); shop.position.set(12, 1.6, -27); shop.rotation.y = -0.45; scene.add(shop);
  const awning = part(box(27, 0.5, 1.2), flat('#3A343E'), { outline: OLs }); awning.position.set(12, 3.45, -26.6); awning.rotation.y = -0.45; scene.add(awning);
  const leaf = toonMat({ color: LK.leaf || '#23282B' }), bark = toonMat({ color: '#272224' });
  const r = srand(11);
  for (const [x, z, s] of LK.trees || [[3.2, -13, 1], [5.8, -15.5, 1.1]]) {
    const t = part(cyl(0.1 * s, 0.14 * s, 3, 10), bark, { outline: OLs }); t.position.set(x, 1.5, z); t.userData.tree = 1; scene.add(t);
    for (let k = 0; k < 6; k++) { const b = part(ellipsoid(rr(r, 0.9, 1.4) * s, rr(r, 0.7, 1.0) * s, rr(r, 0.9, 1.3) * s), leaf, { outline: OLs }); b.position.set(x + rr(r, -1.1, 1.1) * s, rr(r, 2.6, 3.6) * s, z + rr(r, -0.7, 0.7)); b.userData.tree = 1; scene.add(b); }
  }
  const truck = part(rbox(5.5, 2.4, 2.4, 0.15), flat(LK.truckC || '#1C1B22'), { outline: OLs }); truck.position.set(8.2, 1.4, -19); truck.rotation.y = -0.45; scene.add(truck);
  // a traffic light and a street lamp on the left, a teal sign behind his arm
  const sigPole = part(cyl(0.07, 0.07, 3.2, 10), flat('#2A2B33'), { outline: OLs }); sigPole.position.set(-5.6, 1.6, -14); scene.add(sigPole);
  const sigBox = part(box(0.45, 1.1, 0.35), flat('#2E3036'), { outline: OLs }); sigBox.position.set(-5.6, 2.9, -14); scene.add(sigBox);
  const green = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 10), new THREE.MeshBasicMaterial({ color: '#7DFFC0', fog: false })); green.position.set(-5.6, 2.55, -13.8); scene.add(green);
  const teal = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 1.6), new THREE.MeshBasicMaterial({ color: '#2A6E66', fog: true })); teal.position.set(-0.75, 1.75, -10); scene.add(teal);
  const lampPole = part(cyl(0.08, 0.1, 3.4, 10), flat('#2B2C34'), { outline: OLs }); lampPole.position.set(-6.2, 1.7, -11.5); scene.add(lampPole);
  const arm = part(new THREE.TorusGeometry(0.5, 0.05, 8, 20, Math.PI), flat('#2B2C34'), { outline: OLs }); arm.position.set(-5.7, 3.4, -11.5); scene.add(arm);
  const lampHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10), new THREE.MeshBasicMaterial({ color: '#FFDDA8', fog: false })); lampHead.position.set(-5.2, 3.3, -11.5); scene.add(lampHead);
  // pixel placement (the camera never moves): things put where the reference has them, sized in pixels at a distance
  const pxm = d => (H / 2) / (Math.tan(15 * DEG) * d);          // pixels per metre at distance d (fov ~30)
  const gnd = (px, d) => { const p = atPx(px, 800, d); p.y = 0; return p; };
  if (LK.lampPx) { const [px, d] = LK.lampPx, p = gnd(px, d); lampPole.position.set(p.x, 1.7, p.z); arm.position.set(p.x + 0.5, 3.4, p.z); lampHead.position.set(p.x + 1.0, 3.3, p.z); lampHead.scale.setScalar(LK.lampK ?? 1); }
  if (LK.lampHeadPx) { const [px, py, d] = LK.lampHeadPx, p = atPx(px, py, d); lampHead.position.copy(p); arm.position.set(p.x - 0.5, p.y + 0.1, p.z); lampPole.position.set(p.x - 1.0, p.y / 2, p.z); lampPole.scale.y = p.y / 3.4; lampHead.scale.setScalar(LK.lampK ?? 1); }
  if (LK.greenPx) { const [px, py, d] = LK.greenPx; green.position.copy(atPx(px, py, d)); }
  if (LK.sigPx) { const [px, d] = LK.sigPx, p = gnd(px, d); sigPole.position.set(p.x, 1.6, p.z); sigBox.position.set(p.x, 2.9, p.z); green.position.set(p.x, 2.55, p.z + 0.2); green.scale.setScalar(LK.greenK ?? 1); }
  if (LK.tealPx) { const [px, py, wpx, hpx, d] = LK.tealPx, p = atPx(px, py, d), k = 1 / pxm(d); teal.position.copy(p); teal.scale.set(wpx * k / 0.45, hpx * k / 1.6, 1); teal.lookAt(atPx(px, py, 0.01)); if (LK.tealC) teal.material.color.set(LK.tealC); }
  if (LK.cornerPx) { const [px, wpx, d] = LK.cornerPx, p = atPx(px, 300, d), wd = wpx / pxm(d); corner.scale.set(wd / 10, 1, wd / 10); corner.position.set(p.x, 45, p.z); }
  if (LK.shopBB) {        // the lit shop fronts as one strip facing the camera
    const { px, w, h, d, k = 1 } = LK.shopBB, p = atPx(px[0], px[1], d), m = 1 / pxm(d);
    shop.geometry = new THREE.PlaneGeometry(w * m, h * m); shop.position.copy(p); shop.rotation.set(0, 0, 0); shop.lookAt(atPx(px[0], px[1], 0.01)); shop.material.color.setScalar(k);
    if (LK.shopBB.v2) shop.material.map = shopTex2();
    awning.visible = false; truck.visible = !!LK.truckOn;
  }
  if (LK.treeBB) {        // one big street tree: a dark crown of many balls, the trunk down to the kerb
    const { px, r: rpx, d, seed = 21 } = LK.treeBB, C = atPx(px[0], px[1], d), R = rpx / pxm(d), rt = srand(seed);
    for (const o of scene.children.filter(o => o.userData.tree)) o.visible = false;
    const tl = toonMat({ color: LK.leaf || '#23282B', rim: 0.25, rimColor: LK.leafRim || '#5A6A86', bands: [-0.2, 0.25, 0.45] });
    const tr = part(cyl(R * 0.05, R * 0.08, C.y, 10), toonMat({ color: '#272224' }), { outline: OLs }); tr.position.set(C.x, C.y / 2, C.z); scene.add(tr);
    const NB = LK.treeBB.balls ?? 16, bs = Math.sqrt(16 / NB);
    for (let k = 0; k < NB; k++) { const a = rt() * TAU, rad = Math.sqrt(rt()) * R * 0.66, s = R * rr(rt, 0.34, 0.5) * bs;
      const b = part(ellipsoid(s, s * rr(rt, 0.75, 0.95), s), tl, { outline: LK.treeBB.ol === false ? false : OLs }); b.position.set(C.x + Math.cos(a) * rad, C.y + Math.sin(a) * rad * 0.78 + R * 0.05, C.z + rr(rt, -0.4, 0.4) * R); scene.add(b); }
  }
  // a soft light on the glass behind him, and the few lit windows where his are (camera-facing cards)
  if (LK.glowBB) { const { px, r: rp, d, c, a } = LK.glowBB, m = 1 / pxm(d), gl = new THREE.Mesh(new THREE.PlaneGeometry(2 * rp * m, 2 * rp * m), new THREE.MeshBasicMaterial({ map: glowTex(), color: c, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    gl.position.copy(atPx(px[0], px[1], d)); gl.lookAt(atPx(px[0], px[1], 0.01)); scene.add(gl); }
  for (const [px, py, wp, hp, d] of LK.litPx || []) { const m = 1 / pxm(d), win = new THREE.Mesh(new THREE.PlaneGeometry(wp * m, hp * m), new THREE.MeshBasicMaterial({ color: LK.litC || '#C9A070', fog: true }));
    win.position.copy(atPx(px, py, d)); win.lookAt(atPx(px, py, 0.01)); scene.add(win); }
  let fistL = null;
  if (LK.fistLight) { const { c, i, p, d } = LK.fistLight; fistL = new THREE.PointLight(c, i, d, 2); fistL.position.set(...p); scene.add(fistL); }
  return { scene, keyDir, key, warm, rim, fill, hemi, pole, ring, fistL, update() {}, focus() {} };
}

// cracks on the post round the fist, and chips of its paint in the air
function cracks(scene, hit, seed = 5, o = {}) {
  const r = srand(seed), g = new THREE.Group(), C = V(POLE.x, 0, POLE.z);
  const a0 = Math.atan2(hit.x - C.x, hit.z - C.z), surf = (a, y, lift = 0.0015) => [V(C.x + Math.sin(a) * (POLE.r + lift), y, C.z + Math.cos(a) * (POLE.r + lift)), V(Math.sin(a), 0, Math.cos(a))];
  const NC = o.n ?? 9, LEN = o.len || [0.12, 0.45];
  for (let i = 0; i < NC; i++) {
    const ang = (i / NC) * TAU + rr(r, -0.3, 0.3), len = rr(r, LEN[0], LEN[1]), pts = [], nor = [];
    let a = a0 + Math.cos(ang) * 0.12, y = hit.y + Math.sin(ang) * 0.05;
    const n = 10; for (let k = 0; k <= n; k++) { const [p, q] = surf(a, y); pts.push(p); nor.push(q); a += Math.cos(ang) * len / n / POLE.r * 0.45 + rr(r, -0.04, 0.04); y += Math.sin(ang) * len / n * 1.2 + rr(r, -0.006, 0.006); }
    g.add(inkLine(pts, nor, { w: o.w ?? 0.0024, min: 1.2, max: o.max ?? 3.2, color: '#1A1820', taper: [0.1, 0.6] }));
  }
  const chipM = toonMat({ color: o.chipC || '#C3C8D2', rim: 0.3, rimColor: '#FFB070', bands: [-0.4, 0.1, 0.6] });
  for (let i = 0; i < (o.chips ?? 26); i++) {
    const s = rr(r, 0.012, 0.03), sh = new THREE.Shape(); const k = 4 + (r() * 2 | 0);
    for (let j = 0; j < k; j++) { const a = j / k * TAU + rr(r, -0.3, 0.3), rad = s * rr(r, 0.6, 1.2); j ? sh.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : sh.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); }
    const m = part(new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false }), chipM, { outline: { w: 0.004, min: 1.2, max: 3 } });
    const side = r() < 0.55 ? -1 : 1, d = rr(r, 0.06, 0.34);
    m.position.set(hit.x + side * d * rr(r, 0.4, 1.0) - 0.02, hit.y + rr(r, -0.3, 0.28), hit.z + rr(r, 0.0, 0.12) + 0.02);
    m.rotation.set(rr(r, -1, 1), rr(r, -1, 1), rr(r, 0, TAU)); g.add(m);
  }
  scene.add(g); return g;
}

export async function build(S, timing, q) {
  const TL = new Timeline(timing, { lead: 0 }), it = +(q.get('it') || 99);
  const lv = it === 1 ? [LOOKS[1]] : Object.keys(LOOKS).map(Number).filter(k => k <= it).sort((a, b) => a - b).map(k => LOOKS[k]);
  const LK = Object.assign({}, ...lv);
  for (const k of ['hero', 'pose', 'post']) LK[k] = Object.assign({}, ...lv.map(l => l[k] || {}));
  if (LK.hero.yoke) LK.hero.yoke = Object.assign({}, ...lv.map(l => l.hero?.yoke || {}));      // a later look changes one setting of the neck
  for (const k of ['hero', 'pose']) if (q.get(k + 'J')) Object.assign(LK[k], JSON.parse(q.get(k + 'J').replace(/;/g, ',')));      // --q 'heroJ={"delt":0.8;"arm":0.7}' (trials; ; for , since --q splits on ,)
  const qv = k => q.get(k) ? q.get(k).split(',').map(Number) : null;
  drawnOn(!!LK.drawn);
  if (LK.ink) U.uInkStyle.value.set(...LK.ink);
  const CAM = { pos: V(...(LK.cam?.pos || [0.05, 1.139, 1.95])), tgt: V(...(LK.cam?.tgt || [0.017, 1.324, 0])), fov: LK.cam?.fov || 30.51 };      // FIT() against the reference
  look(S.camera, CAM.pos, CAM.tgt, CAM.fov, LK.cam?.roll || 0); S.camera.updateMatrixWorld(true);
  const atPx = (px, py, d) => { const v = V((px / W) * 2 - 1, -(py / H) * 2 + 1, 0.5).unproject(S.camera); return S.camera.position.clone().add(v.sub(S.camera.position).normalize().multiplyScalar(d)); };
  const set = makeSet(LK, atPx), hero = makeMikoHero({ R: LK.heroR ?? 0.18, o: LK.hero || {} });
  set.scene.add(hero.fig.root);
  hero.fig.handLModel.group.visible = false;                   // in his pocket
  const FIST = V(...(LK.fist || [-0.27, 1.02, -0.33]));
  // pose: the right fist in the post behind him, the left hand in the pocket, head cocked to his left, a smirk
  const pose = {
    hip: [0, 0.8, 0], hipRot: [0, -4, 0], chest: [-3, -6, 1], head: [-3, -10, -14],
    handR: FIST.toArray(), elbowR: [-0.3, -0.6, 0.6], fingersR: [-0.55, 0, -0.8], palmR: [-0.8, 0.05, 0.55], curlR: [0.9, 1, 1, 1, 1],
    handL: [0.115, 0.76, 0.075], elbowL: [1, -0.25, -0.5], fingersL: [0, -1, 0], palmL: [-1, 0, 0],
    footL: [0.1, 0.065, 0.02], footR: [-0.1, 0.065, -0.02], ...(LK.pose || {}),
  };
  if (qv('fd')) pose.fingersR = qv('fd'); if (qv('pn')) pose.palmR = qv('pn'); if (qv('hr')) pose.handR = qv('hr');
  hero.fig.pose(pose); hero.setFace({ ...MIKO.smug, ...(LK.face || {}) });
  if (LK.drawn) {
    if (LK.lookHero) { lookOf(hero.skull, LK.lookHero.head); lookOf(hero.fig.root, LK.lookHero.body); if (LK.fistDetail) handDetail(hero.fig.handRModel).show(true); }
    else decorate({ fig: hero.fig, _drawn: null }, { folds: 0, seed: 4 });
    lookOf(set.pole, LK.lookPole || 'prop'); lookOf(set.ring, LK.lookPole || 'prop'); lookOf(set.scene, LK.lookSet || 'set');
  }
  if (q.get('celJ')) LK.cel = { ...LK.cel, ...JSON.parse(q.get('celJ').replace(/;/g, ',')) };      // trials: --q 'celJ={"at":0.25}'
  if (LK.cel) { inkRoot(hero.fig.root, { shadows: false }); celLook(hero.fig.root, LK.cel); if (LK.headCel) celLook(hero.skull, { ...LK.cel, ...LK.headCel }); }
  if (LK.flatAmb) set.scene.traverse(o => { if (o.isHemisphereLight) { const c = LK.ambC ? new THREE.Color(LK.ambC) : o.color.clone().lerp(o.groundColor, 0.35); o.color.copy(c); o.groundColor.copy(c); } });
  hero.fig.handRModel.group.updateMatrixWorld(true);
  const hit = hero.fig.handRModel.group.localToWorld(V(0, 0.1, 0.0));
  cracks(set.scene, hit, LK.crackSeed ?? 5, LK.crack || {});

  const frame = c => {
    S.use(set);
    look(S.camera, CAM.pos, CAM.tgt, CAM.fov, LK.cam?.roll || 0);
    hero.update(c.t, { shade: 1 });
    const hd = hero.fig.world('headC');
    return { post: { focus: S.camera.position.distanceTo(hd), blur: 8, range: 0.08, nearGain: 1, bloom: [0.3, 0.6, 0.9], exposure: 1, contrast: 1.05, sat: 1.0, vig: 0.3, time: c.t, ...(LK.post || {}), ...(LK.inkPost ? { ink: { ...LK.inkPost, ...(q.get('inkdbg') ? { color: '#FF0000' } : {}), ...(q.get('norim') ? { rim: null } : {}) } } : {}) },
      overlay: g => HUD.grain(g, c.f, LK.grain ?? 0.028) };
  };
  // pixel positions of the head, its radius, the fist, the post, the horizon straight ahead (to fit the camera to the reference)
  globalThis.HERO = hero; globalThis.CAMS = S.camera;
  globalThis.PROBE = () => {
    const hd = hero.fig.world('headC'), top = hd.clone().add(V(0, hero.R, 0)), px = v => project(v, S.camera).slice(0, 2).map(Math.round);
    return { head: px(hd), headR: px(hd)[1] - px(top)[1], fist: px(hit), poleL: px(V(POLE.x - POLE.r, 1.05, POLE.z)), poleR: px(V(POLE.x + POLE.r, 1.05, POLE.z)),
      belt: px(hero.fig.world('hip').add(V(0, 0.115, 0.085))), shL: px(hero.fig.world('shL')), shR: px(hero.fig.world('shR')), elR: px(hero.fig.world('elR')), hor: px(V(S.camera.position.x, 0, -400)) };
  };
  // fit the camera to the reference: head centre and size, the belt and the horizon (pixels), coarse to fine over fov, aim and height
  globalThis.FIT = (T = { head: [978, 428], headR: 176, belt: [935, 968], hor: 900 }) => {
    const cam = S.camera, err = () => { look(cam, CAM.pos, CAM.tgt, CAM.fov, 0); const p = PROBE(); return Math.hypot(p.head[0] - T.head[0], p.head[1] - T.head[1]) + 2 * Math.abs(p.headR - T.headR) + 0.5 * Math.hypot(p.belt[0] - T.belt[0], p.belt[1] - T.belt[1]) + 0.3 * Math.abs(p.hor[1] - T.hor); };
    const keys = [['fov', 0.4], ['ty', 0.01], ['tx', 0.01], ['py', 0.03], ['pz', 0.03]], get = k => k === 'fov' ? CAM.fov : k === 'ty' ? CAM.tgt.y : k === 'tx' ? CAM.tgt.x : k === 'py' ? CAM.pos.y : CAM.pos.z;
    const set = (k, v) => { if (k === 'fov') CAM.fov = v; else if (k === 'ty') CAM.tgt.y = v; else if (k === 'tx') CAM.tgt.x = v; else if (k === 'py') CAM.pos.y = v; else CAM.pos.z = v; };
    let best = err();
    for (let round = 0; round < 80; round++) for (const [k, st0] of keys) { const st = st0 * Math.pow(0.85, round / 4); for (const d of [-st, st]) { const v0 = get(k); set(k, v0 + d); const e = err(); if (e < best) best = e; else set(k, v0); } }
    return { best: +best.toFixed(1), fov: +CAM.fov.toFixed(2), tgt: CAM.tgt.toArray().map(x => +x.toFixed(3)), pos: CAM.pos.toArray().map(x => +x.toFixed(3)), probe: PROBE() };
  };
  // pose an arm by pixels: the elbow and the wrist on the rays through two pixels of the reference, at the bone lengths from the
  // shoulder (far: the solution farther from the camera). Returns handR, elbowR (pole) and the fist direction for the pose
  globalThis.ARMFIT = (elPx = [707, 790], wrPx = [655, 805], kPx = [575, 808], far = [1, 1, 1], side = 'R') => {
    look(S.camera, CAM.pos, CAM.tgt, CAM.fov, 0); hero.fig.pose(pose);
    const cam = S.camera, ray = px => { const v = V((px[0] / W) * 2 - 1, -(px[1] / H) * 2 + 1, 0.5).unproject(cam); return v.sub(cam.position).normalize(); };
    const onRay = (P0, px, L, f) => { const d = ray(px), o = cam.position.clone().sub(P0), b = o.dot(d), c = o.lengthSq() - L * L, disc = b * b - c; if (disc < 0) return null; const t = -b + (f ? 1 : -1) * Math.sqrt(disc); return cam.position.clone().addScaledVector(d, t); };
    const d = hero.fig.dim, Sh = hero.fig.world('sh' + side), E = onRay(Sh, elPx, d.upperArm, far[0]); if (!E) return 'elbow out of reach';
    const Wr = onRay(E, wrPx, d.foreArm, far[1]); if (!Wr) return 'wrist out of reach';
    const Kn = onRay(Wr, kPx, 0.1 * (LK.hero?.hand ?? 1), far[2]); if (!Kn) return 'knuckles out of reach';
    const mid = Sh.clone().add(Wr).multiplyScalar(0.5), pole = E.clone().sub(mid), dir = Kn.clone().sub(Wr).normalize();
    const r3 = v => v.toArray().map(x => +x.toFixed(3));
    return { ['hand' + side]: r3(Wr), ['elbow' + side]: r3(pole.normalize()), ['fingers' + side]: r3(dir), knuckles: r3(Kn), elbow: r3(E) };
  };
  TL.line('m1', frame); TL.finish();
  return { duration: TL.duration, cues: [], shots: TL.shots, frame: (t, f) => TL.frame(t, f) };
}
