// The episode's kit: the cast and the locations (built on first use), and the few calls every shot is made of.
//   K.in(c, 'gym', { fill: 'rally' })      choose the location; everyone leaves the stage
//   K.theo.at(x, z, deg).pose(...).face('smirk')
//   K.cam(c, [pos], [target], fov, { push, to, orbit, shake })
//   return K.out(c, post, overlay, { set: {...location options}, loadOut: 0.25 })
// Drawn inserts with no 3D return K.flat(c, colour, overlay).
import * as THREE from 'three';
import { look, project } from '../../engine/stage.js';
import { W, H, DEG, TAU, clamp, lerp, smooth, noise1, srand, rr, ease, pulse, overshoot } from '../../engine/util.js';
import { mixPose, poseTrack } from '../../engine/rig.js';
import { toonMat, part } from '../../engine/toon.js';
import { canvasTex } from '../../engine/util.js';
import { makeTheo, makeGhost, THEO, POSE, runPose } from '../../world/theo.js';
import * as P from '../../world/people.js';
import * as A from '../../world/acts.js';
import * as HUD from '../../world/hud.js';
import { makeGym, makeClassroom, makeCafeteria, makeYard, makeHall, makeTray, GYM, ROOM, CAF, YARD, HALL } from '../../world/school.js';
import { makeStreet, ST } from '../../world/street.js';
import { makeLaundromat, LM } from '../../world/laundromat.js';
import { makeVan } from '../../world/van.js';
import { makeTicket, makeChalk, makeSplash, makeUmbrella } from '../../world/props.js';
import { lensRain } from '../../world/weather.js';
import { makeBiscuit } from '../../world/biscuit.js';
import { makeStudio } from '../../world/studio.js';
import * as SK from '../../world/sketch.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export { THREE, A, P, HUD, W, H, DEG, TAU, clamp, lerp, smooth, noise1, srand, rr, ease, pulse, overshoot, mixPose, poseTrack, project, GYM, ROOM, CAF, YARD, HALL, ST, LM, POSE, runPose, lensRain };
const YAX = V(0, 1, 0), _sv = V(0, 0, 0);
// the picture of a school day: clear contrast, a little cool in the shadows
// school interiors at golden hour, as in the Fable demo: warm tint, lilac shadows, sun shafts from the windows (post.js),
// more glow, and a stronger depth of field (dofK multiplies every shot's blur)
const DAY = { bloom: [0.42, 0.7, 0.9], vig: 0.3, sat: 1.12, contrast: 1.08, tint: [1.04, 1.0, 0.92], shadowTint: [0.022, 0.006, 0.042], shaft: 0.03, shaftColor: [1.0, 0.8, 0.55], dofK: 1.5 };

// Theo's faces in this episode
export const TF = { ...THEO,
  say: { ...THEO.neutral, mouthW: 0.1, mouthO: 0.085, lid: 0.18 },
  grin: { ...THEO.smirk, lid: 0.16, browIn: 0.33, browOut: 0.36, mouthW: 0.2, mouthC: 0.06, mouthO: 0.07, teeth: 1, bags: 0.2 },
  proud: { ...THEO.smirk, lid: 0.34, browIn: 0.3, browOut: 0.35, mouthW: 0.16, mouthC: 0.055, bags: 0.2 },
  panic: { ...THEO.dread, gloom: 0, shine: 0, mouthW: 0.17, mouthO: 0.07, bags: 0.4 },
  ouch: { ...THEO.scream, eye: 0.6, lid: 0.5, mouthW: 0.2, mouthO: 0.16, sweat: 0, tongue: 0 },
  calm: { ...THEO.neutral, lid: 0.3, mouthC: 0.02, bags: 0.3 },
  tired: { ...THEO.deadpan, lid: 0.5, bags: 1 },
  shout: { ...THEO.scream, sweat: 0, eye: 1, eyeS: 0.9 },
};
// the loop of Friday 4:07 PM: loop time tau runs from the save (0) to the hit (3 s)
export const LOOP = { hit: [24.3, -2.3], vanV: 14, vanFront: 2.85, devV: 1.25, run: 107.4 * DEG, runV: 7.4, toMia: -72 };
const blinkAt = (t, seed) => { const p = 3.3 + (seed % 1.4), x = (t + seed * 1.7) % p; return x < 0.13 ? Math.sin(x / 0.13 * Math.PI) : 0; };

export function makeKit(S, TL, cues, q) {
  const camera = S.camera, sets = {}, cast = {}, props = {};
  const K = { S, TL, cues, q, camera, set: null, name: null, tgt: V(0, 0, 0), pos: V(0, 0, 0), shade: 1, post0: {}, set0: {} };
  const MAKE = { gym: makeGym, room: makeClassroom, caf: makeCafeteria, yard: makeYard, hall: makeHall, street: makeStreet, laundry: makeLaundromat, studio: makeStudio };
  K.loc = name => sets[name] || (sets[name] = MAKE[name]());

  // ---- the cast -------------------------------------------------------------------------------------------------------------
  class Actor {
    constructor(name, raw, faces, seed) { Object.assign(this, { name, raw, fig: raw.fig, d: raw.fig.dim, faces, on: false, opts: {}, seed: seed ?? name.length * 7.3 }); raw.fig.root.visible = false; }
    // into the current location: a place on the floor, heading in degrees (0 faces +Z, 90 faces +X), height of the floor
    at(x, z, rot = 0, y = 0) { const r = this.fig.root; if (r.parent !== K.set.scene) K.set.scene.add(r); r.visible = true; r.position.set(x, y, z); r.rotation.set(0, rot * DEG, 0); r.scale.setScalar(1); r.updateMatrixWorld(true); this.on = true; this.opts = {}; this.tintC = null; this.rot = rot * DEG; return this; }
    off() { this.on = false; this.fig.root.visible = false; return this; }
    // the drawn face multiplied by a colour for this shot (the glow of a dryer, a TV)
    tint(rgb) { this.tintC = rgb; return this; }
    pose(p) { this.fig.pose(p); return this; }
    // a face by name or as an object; o: options of the character's update (shade, wind ...)
    face(e, o) { this.raw.setFace(typeof e === 'string' ? this.faces[e] : e); if (o) Object.assign(this.opts, o); return this; }
    // world position of a solved joint: 'headC', 'chest', 'wrL', 'wrR', 'hip' ...
    w(j = 'headC') { return this.fig.world(j); }
    // head angles [pitch, yaw, 0] that look at a world point, for a pose's `head` (chest: the pose's chest yaw)
    eyes(p, chest = 0, max = 70) {
      const r = this.fig.root.position, dx = p.x - r.x, dz = p.z - r.z, c = Math.cos(this.rot), s = Math.sin(this.rot), x = dx * c - dz * s, z = dx * s + dz * c, hy = r.y + A.dimsOf(this.d).headY;
      return [clamp(-Math.atan2(p.y - hy, Math.hypot(x, z)) / DEG, -40, 40), clamp(Math.atan2(x, z) / DEG - chest, -max, max), 0];
    }
  }
  const MAKERS = { theo: () => { const t = makeTheo({ bag: true }); t.holdBag(null); return [t, TF]; }, dev: () => [P.makeDev(), P.DEV], brick: () => [P.makeBrick(), P.BRICK], mia: () => [P.makeMia(), P.MIA], june: () => [P.makeJune(), P.JUNE], teacher: () => [P.makeTeacher(), P.TEACH], principal: () => [P.makePrincipal(), P.PRINC],
    // Brick's team, in the same jackets: three linemen and the quarterback
    m1: () => [P.makeBrick({ skin: '#8A5A3C', hair: '#17141A', num: '54', stubble: false, faceSize: 1024, look: { iris: '#4A3020', irisRim: '#20140C', brow: '#17141A', scar: false } }), P.BRICK, 11.3],
    m2: () => [P.makeBrick({ skin: '#F0C3A0', hair: '#B5532A', num: '66', stubble: false, faceSize: 1024, look: { iris: '#5E8A5A', irisRim: '#2A4028', brow: '#8A3E1E', scar: false } }), P.BRICK, 23.9],
    m3: () => [P.makeBrick({ skin: '#C9925F', hair: '#2A2220', num: '71', faceSize: 1024, look: { iris: '#5A3A22', irisRim: '#2A1A10', brow: '#2A2220', scar: false } }), P.BRICK, 37.1],
    qb: () => [P.makeBrick({ skin: '#E8B58E', hair: '#D9B45A', num: '12', stubble: false, faceSize: 1024, look: { iris: '#4E7FB8', irisRim: '#24405E', brow: '#A8843A', scar: false } }), P.BRICK, 51.7] };
  for (const n of Object.keys(MAKERS)) Object.defineProperty(K, n, { get() { return cast[n] || (cast[n] = new Actor(n, ...MAKERS[n]())); } });
  // another episode's cast member: K.addCast('brute', () => [raw, faces, seed])
  K.addCast = (n, make) => { if (!MAKERS[n]) { MAKERS[n] = make; Object.defineProperty(K, n, { get() { return cast[n] || (cast[n] = new Actor(n, ...MAKERS[n]())); } }); } return K; };

  // ---- props ----------------------------------------------------------------------------------------------------------------
  // an object made on first use; put(parent) shows it in this shot (K.in hides them all)
  const prop = (name, make) => Object.defineProperty(K, name, { get() { if (!props[name]) { props[name] = make(); props[name].root.visible = false; } return props[name]; } });
  const show = (o, parent) => { if (o.root.parent !== parent) parent.add(o.root); o.root.visible = true; return o; };
  prop('ticket', () => { const t = makeTicket({ px: 2048 }); t.root = t.group; return t; });
  // the ticket in someone's hand (fingers +Y, palm +Z in the hand's frame); state: what is printed on it. Held up by its lower
  // edge as people hold a card: fingers flat behind it, the thumb's pad on the stub (u 0.1), clear of the stamp and the load
  // counter along the bottom. Numbers from `node tools/grip.mjs --card` (Theo's hands are smaller and chunkier); tipX: the
  // thumb's tip across a right hand, mirrored on the left, where the card sits elsewhere and so the fingers bend differently.
  const TICKET_GRIP = { theo: { tipX: 0.0103, y: 0.1102, z: 0.0231, curlR: [0, 0.05, 0.04, 0.06, 0.45], curlL: [0, 0.06, 0.04, 0.05, 0.07], thumb: [48, -14, 14, -40] },
    other: { tipX: 0.012, y: 0.12, z: 0.024, curlR: [0, 0.05, 0.05, 0.06, 0.45], curlL: [0, 0.06, 0.05, 0.04, 0.06], thumb: [44, 18, 30, -40] } };
  K.hold = (actor, side = 'L', state = {}, { glow = 0.12, s = 1 } = {}) => {
    const hm = actor.fig['hand' + side + 'Model'], g = TICKET_GRIP[hm.group.children[0].scale.y < 0.9 ? 'theo' : 'other'], t = show(K.ticket, actor.fig['hand' + side]);
    t.root.position.set((side === 'L' ? -1 : 1) * g.tipX + 0.4 * K.ticket.TW, g.y, g.z); t.root.rotation.set(0, 0, 0); t.root.scale.setScalar(s);
    hm.curl(g['curl' + side], 0.3, g.thumb); t.set({ stamp: 0, wear: 0, wet: 0, loads: 0, ...state }); t.glow(glow); return t;
  };
  // the ticket held up to read, as the dryer types it: it sits in front of his chest and the left hand takes it by the corner
  const TK = { pos: V(0.02, 1.0, 0.36), x: V(-1, 0, 0), y: V(0, 0.5, 0.866) };
  K.readTicket = (state = {}, { headPitch = 34, raise = 0, glow = 0.42 } = {}) => {
    const th = K.theo, t = show(K.ticket, th.fig.root), z = TK.x.clone().cross(TK.y).normalize();
    t.root.scale.setScalar(1); t.root.position.copy(TK.pos).add(V(0, raise, 0)); t.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(TK.x, TK.y, z));
    t.set({ stamp: 0, wear: 0, wet: 0, loads: 0, ...state }); t.glow(glow); const tp = t.root.position;
    th.pose({ ...POSE.stand, handL: [tp.x + 0.122, tp.y - 0.078, tp.z - 0.055], elbowL: [1, -0.6, -0.3], fingersL: [-0.85, 0.28, 0.44], palmL: [-0.05, 0.85, -0.5], curlL: [0.72, 0.1, 0.12, 0.14, 0.18], head: [headPitch, 0, 0], chest: [8, 0, 0] });
    th.fig.root.updateMatrixWorld(true); return t;
  };
  K.ticketPoint = (u, v) => K.ticket.root.localToWorld(V((u - 0.5) * K.ticket.TW, (0.5 - v) * K.ticket.TH, 0.002));
  // a test paper with a grade in red
  prop('paper', () => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 800; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; let cur = 0;      // not null: the first draw(null) must paint the blank sheet
    const mesh = part(new THREE.BoxGeometry(0.215, 0.003, 0.28), [0, 1, 2, 3, 4, 5].map(i => (i === 2 ? toonMat({ map: tex, bands: [-0.5, 0.1, 0.9] }) : toonMat({ color: '#FFFFFF' }))), { outline: { w: 0.002, min: 1, max: 2.4 } });
    const draw = grade => { if (grade === cur) return; cur = grade; g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, 600, 800); g.fillStyle = '#1B1524'; g.font = '34px Elite'; g.textAlign = 'left'; g.fillText('POP QUIZ  ·  PERIOD 5', 40, 62); g.font = '700 40px Caveat'; g.fillText('Name:  Theo', 40, 116);
      const r = srand(5); for (let i = 0; i < 10; i++) { const y = 176 + i * 60; g.fillStyle = '#1B1524'; g.font = '26px Elite'; g.fillText(`${i + 1}.`, 40, y); g.fillStyle = 'rgba(27,21,36,0.5)'; g.fillRect(86, y - 12, rr(r, 180, 330), 7); g.fillStyle = '#2A4FA8'; g.font = '700 40px Caveat'; g.fillText('ABCD'[Math.floor(r() * 4)], 470, y + 4); }
      if (grade) { g.save(); g.translate(430, 150); g.rotate(-0.16); g.strokeStyle = '#D9362F'; g.fillStyle = '#D9362F'; g.lineWidth = 9; g.font = '700 150px Caveat'; g.textAlign = 'center'; g.fillText(grade, 0, 40); g.beginPath(); g.ellipse(0, 0, 150, 92, 0, 0.3, TAU + 0.5); g.stroke(); g.restore(); }
      tex.needsUpdate = true; };
    draw(null); return { root: mesh, draw };
  });
  // a stack of quiz papers
  prop('stack', () => ({ root: part(new THREE.BoxGeometry(0.215, 0.032, 0.28), toonMat({ color: '#F1EDE2' }), { outline: { w: 0.003, min: 1, max: 2.6 } }) }));
  // an open book: its reader stands at its -Z, pages up. K.read(actor) holds it in front of the chest of whoever reads it
  prop('book', () => { const g = new THREE.Group(), cover = toonMat({ color: '#2FA39B' }), page = toonMat({ color: '#FBF6EA' });
    for (const s of [-1, 1]) { const h = new THREE.Group(), cv = part(new THREE.BoxGeometry(0.15, 0.012, 0.21), cover, { outline: { w: 0.003, min: 1, max: 2.6 } }), pg = part(new THREE.BoxGeometry(0.138, 0.014, 0.196), page, { outline: false }); cv.position.set(s * 0.075, 0, 0); pg.position.set(s * 0.073, 0.011, 0); h.add(cv, pg); h.rotation.z = s * 0.2; g.add(h); }
    g.rotation.order = 'YXZ'; return { root: g }; });
  K.read = (actor, { tilt = 0.95, out = 0.25, drop = 0.26 } = {}) => { const b = show(K.book, K.set.scene), r = actor.fig.root.position, sh = A.dimsOf(actor.d).shY; b.root.position.set(r.x + Math.sin(actor.rot) * out, r.y + sh - drop, r.z + Math.cos(actor.rot) * out); b.root.rotation.set(-tilt, actor.rot, 0); return b; };
  // a band over Theo's eyes
  prop('blindfold', () => { const g = new THREE.Group(), m = toonMat({ color: '#1F3F6E' }), R = 0.175; const band = part(new THREE.CylinderGeometry(R * 1.035, R * 1.035, 0.074, 36, 1, true), m, { outline: { w: 0.006, min: 1.2, max: 3.4 } }); band.material.side = THREE.DoubleSide; g.add(band);
    for (const [x, r] of [[0.05, 0.5], [-0.045, -0.35]]) { const tail = part(new THREE.BoxGeometry(0.05, 0.16, 0.012), m, { outline: { w: 0.005, min: 1, max: 3 } }); tail.position.set(x, -0.07, -R * 1.06); tail.rotation.set(0.25, 0, r); g.add(tail); } const knot = part(new THREE.SphereGeometry(0.03, 12, 8), m, { outline: false }); knot.position.set(0, 0, -R * 1.07); g.add(knot); return { root: g }; });
  K.blind = () => { const b = show(K.blindfold, K.theo.fig.head); b.root.position.set(0, K.theo.d.headUp + 0.012, 0); return b; };
  prop('van', () => { const v = makeVan(); return v; });
  prop('umbrella', () => makeUmbrella());
  prop('chalk', () => { const c = makeChalk(26, ''); const g = new THREE.Group(); g.add(c); return { root: g }; });
  // water thrown up by a foot: update(seconds since the foot came down, { dir: [x, z] drift, k: height })
  prop('splash', () => { const sp = makeSplash(); return { root: sp.mesh, update: sp.update }; });
  prop('trayT', () => ({ root: makeTray({ color: '#2FB6B0' }) })); prop('trayD', () => ({ root: makeTray({ color: '#E8533A', pile: true }) }));
  // loose burritos, for when they leave Dev's fists (his own two stay parented to his hands): plain foil, and the one with the tape
  prop('burA', () => ({ root: P.makeBurrito() })); prop('burB', () => ({ root: P.makeBurrito('THEO (sorry)') }));
  K.show = (name, x, y, z, ry = 0) => { const o = show(K[name], K.set.scene); o.root.position.set(x, y, z); o.root.rotation.set(0, ry, 0); return o; };
  // a section's own prop, made on first use and hidden by K.in like the rest: K.prop('fries', () => ({ root, ... })); K.put('fries')
  K.prop = (name, make) => { if (!Object.getOwnPropertyDescriptor(K, name)) prop(name, make); return K; };
  K.put = (name, parent = K.set.scene) => show(K[name], parent);
  // an actor by the centre of his hips, tipped over: yaw as in at() (degrees), pitch forward, roll to his left. For a figure in the
  // air or on the ground (call at() first; it puts him upright again)
  const _eu = new THREE.Euler(0, 0, 0, 'YXZ'), _hv = V(0, 0, 0);
  K.place = (a, c, yaw, pitch = 0, roll = 0, hipY = a.d.hipH) => {
    const r = a.fig.root; _eu.set(pitch * DEG, yaw * DEG, roll * DEG, 'YXZ'); r.quaternion.setFromEuler(_eu); _hv.set(0, hipY, 0).applyEuler(_eu);
    r.position.set(c.x - _hv.x, c.y - _hv.y, c.z - _hv.z); r.updateMatrixWorld(true); a.rot = yaw * DEG; return a;
  };

  // ---- a shot -----------------------------------------------------------------------------------------------------------------
  K.in = (c, name, o = {}) => {
    const set = K.loc(name); K.set = set; K.name = name; S.use(set);
    for (const n of Object.keys(cast)) { cast[n].on = false; cast[n].fig.root.visible = false; }
    for (const n of Object.keys(props)) props[n].root.visible = false;
    K.shade = o.shade ?? 1; K.post0 = name === 'gym' || name === 'room' || name === 'caf' || name === 'hall' ? { ...DAY } : name === 'yard' ? { ...DAY, bloom: [0.3, 0.7, 0.95] } : {}; K.set0 = {}; K.pre = name === 'yard' ? sunLeak : null;
    if (cast.dev && cast.dev.b1) cast.dev.b1.visible = cast.dev.b2.visible = false;      // his burritos stay on the street
    if (cast.theo) { const t = cast.theo; t.raw.holdBag(null); t.fig.head.visible = true; t.raw.headMat.color.setScalar(1); }
    if (name === 'gym') { set.fill(o.fill || 'rally'); set.board(...(o.board || [''])); set.balls.forEach(b => { b.visible = false; b.scale.setScalar(1); }); set.bball.visible = false; set.hoops.forEach(h => h.net.scale.set(1, 1, 1)); }
    if (name === 'room' || name === 'caf') set.board(...(o.board || ['']));
    if (name === 'hall') set.jam(0);
    if (name === 'street') { set.setMood(!!o.night); set.hydrant.position.x = ST.hydrant[0]; set.windowL.position.y = 1.7; set.shelterL.intensity = 6; K.shade = o.shade ?? 0.86; K.post0 = { bloom: [0.4, 0.65, 0.9], vig: 0.32, sat: 1.08 }; K.set0 = { rainAmt: 1, sheen: 0.12 }; }
    if (name === 'laundry') {      // o.lights: 'on' (open, warm) | 'dim' (closing time) | 'off'
      const on = (o.lights || 'on') === 'on'; set.setLights(o.lights || 'on'); K.post0 = { bloom: [0.4, 0.65, 0.9], vig: 0.34, sat: 1.06 }; K.shade = o.shade ?? (on ? 1 : 0.5); K.set0 = { d7: 0, ding: 0, open: 0 }; K.bisFx = { eye: 0, ear: 0, look: 0 };
      if (!K.bis) { K.bis = makeBiscuit(); set.scene.add(K.bis.root); }
      K.bis.root.visible = true; K.bis.root.position.set(LM.dryerX(6), LM.top, -2.8); set.towel.visible = false; set.dryers.forEach(d => { d.g.visible = true; d.drawer.position.z = LM.front + 0.012; });
      set.d7L.position.set(LM.dryerX(7), LM.doorY + 0.12, LM.front + 0.95); set.tvL.intensity = set.tvBase;
    }
    return set;
  };
  // out of doors: warm light leaking in from the side of the frame the sun is on
  function sunLeak(g) {
    _sv.copy(K.set.keyDir).transformDirection(camera.matrixWorldInverse);
    const x = W * (0.5 + 0.62 * clamp(_sv.x * 1.6, -1, 1)), y = -H * 0.12, k = _sv.z > 0 ? 0.6 : 1, gr = g.createRadialGradient(x, y, 0, x, y, W * 0.85);
    gr.addColorStop(0, `rgba(255,228,176,${0.3 * k})`); gr.addColorStop(0.5, `rgba(255,216,150,${0.08 * k})`); gr.addColorStop(1, 'rgba(255,216,150,0)');
    g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
  }
  // pos, tgt: [x, y, z]. o.to: [[pos], [tgt]] to travel to; push: part of the way to the target; orbit: degrees round the target;
  // drift: [x, y, z] sideways travel; shake: metres (decay: per second); hand: breath of a hand-held camera (0 for none)
  K.cam = (c, pos, tgt, fov = 30, o = {}) => {
    const e = o.lin ? c.u : (o.ease || smooth)(c.u), p = V(...pos), t = V(...tgt);
    if (o.to) { p.lerp(V(...o.to[0]), e); t.lerp(V(...o.to[1]), e); }
    if (o.push) p.lerp(t, o.push * e);
    if (o.orbit) { const d = p.clone().sub(t); d.applyAxisAngle(YAX, o.orbit * DEG * (e - 0.5)); p.copy(t).add(d); }
    if (o.drift) { const dv = V(...o.drift).multiplyScalar(e - 0.5); p.add(dv); t.add(dv); }
    if (o.shake) { const a = o.shake * (o.decay ? Math.exp(-Math.max(0, c.lt - (o.from || 0)) * o.decay) : 1) * (c.lt >= (o.from || 0) ? 1 : 0); p.add(V(noise1(c.t * 19, 1) * a, noise1(c.t * 21, 2) * a, noise1(c.t * 17, 3) * a)); t.add(V(noise1(c.t * 23, 4) * a, noise1(c.t * 18, 5) * a, 0)); }
    const hd = (o.hand ?? 1) * 0.004 * p.distanceTo(t); p.add(V(noise1(c.t * 0.8, 11) * hd, noise1(c.t * 0.95, 12) * hd, 0));
    look(camera, p, t, o.zoom ? fov * lerp(1, o.zoom, e) : fov, o.roll || 0);
    K.tgt.copy(t); K.pos.copy(p); return K;
  };
  // post: overrides of the picture (blur, focus, range, bloom, exposure, vig, sat ...); overlay: g => 2D drawing;
  // o.set: options of the location's update; o.loadOut / o.loadIn: seconds of the LOAD fold at the end / start of the shot
  K.out = (c, post = {}, overlay = null, o = {}) => {
    const set = K.set;
    for (const n of Object.keys(cast)) { const a = cast[n]; if (!a.on) continue; const u = { blink: blinkAt(c.t, a.seed), shade: o.shade ?? K.shade, ...a.opts }; a.raw.update(o.time ?? c.t, n === 'theo' ? { wind: 0.04, swing: 0, ...u } : u); if (a.tintC && a.raw.face && a.raw.face.mat) a.raw.face.mat.color.setRGB(...a.tintC); }
    if (K.name === 'laundry') K.bis.update(o.time ?? c.t, K.bisFx);
    const f = o.focus || [K.tgt.x, K.tgt.z]; if (set.focus) set.focus(f[0], f[1]);
    set.update(o.time ?? c.t, camera, { ...K.set0, ...(o.set || {}) });
    const lo = o.loadOut ? clamp((c.lt - (c.dur - o.loadOut)) / o.loadOut) : 0, li = o.loadIn ? 1 - clamp(c.lt / o.loadIn) : 0, k = Math.max(lo, li, o.load || 0), at = o.loadAt || null, pre = K.pre;
    const pp = { blur: 0, bloom: [0.35, 0.6, 0.92], exposure: 1, vig: 0.2, sat: 1.1, time: c.t, dofK: 1.3, ...K.post0, ...post }; pp.blur *= pp.dofK;
    return { post: pp,
      overlay: g => { if (pre) pre(g); if (overlay) overlay(g); if (k > 0) HUD.collapse(g, k, at); HUD.grain(g, c.f, o.grain ?? 0.028); } };
  };
  // ---- drawn inserts (Miko style): the cast in the studio, the frame drawn on as it plays (lines first, then colour) --------------
  // K.in(c, 'studio') then K.set.look(bg, keyDir); pose the cast; return K.out(c, K.drawn(c, t0), overlay).
  // t0: when the insert began (it may run over several shots); line / color: seconds the lines and the colour take.
  K.SK = SK; K.THREE = THREE; K.toonMat = toonMat; K.part = part;
  K.drawn = (c, t0, { line = 0.5, color = 0.45, delay = 0.3, paper = [0.97, 0.945, 0.89], ...post } = {}) => {
    const lt = c.t - t0, bg = K.set.bg;
    return { blur: 0, bloom: [0, 0, 1], vig: 0.14, sat: 1.1, contrast: 1.04, tint: [1, 1, 1], shadowTint: [0, 0, 0], shaft: 0, dofK: 1,
      sketch: { line: clamp(lt / line), color: clamp((lt - delay) / color), seed: SK.boil(c.f), paper, bg: [bg.r, bg.g, bg.b] }, ...post };
  };
  K.flat = (c, bg, overlay, o = {}) => ({ blank: bg, overlay: g => { overlay(g); const lo = o.loadOut ? clamp((c.lt - (c.dur - o.loadOut)) / o.loadOut) : 0, li = o.loadIn ? 1 - clamp(c.lt / o.loadIn) : 0; if (Math.max(lo, li) > 0) HUD.collapse(g, Math.max(lo, li), o.loadAt || null); HUD.grain(g, c.f, o.grain ?? 0.04); } });
  K.todo = c => ({ blank: '#2A2733', overlay: g => { g.fillStyle = '#8E88A6'; g.font = '60px Bebas'; g.textAlign = 'center'; g.fillText(`${c.line.id}  ·  ${c.shot.t0.toFixed(1)} s`, W / 2, H / 2); } });
  // pixel of a world point; and of an actor's joint
  K.px = v => project(v, camera);
  // sound: a cue on a line. where: a word of the line, a fraction of it, or { at / after / before } seconds
  K.sfx = (id, where, sfx, o = {}) => { const l = TL.byId.get(id), t = TL.cutTime(l, where) + (typeof where === 'string' ? 0.05 : 0) + (o.dt || 0); const { dt, ...rest } = o; cues.push({ t: +Math.max(0, t).toFixed(3), sfx, ...rest }); return t; };
  K.time = (id, where) => TL.cutTime(TL.byId.get(id), where) + (typeof where === 'string' ? 0.05 : 0);

  // ---- Friday 4:07 PM: everyone at their place at loop time tau (ported from the first version of the cold open) -----------------
  // the name on the tape of the second burrito faces out of his fist, towards his other hand
  const burritos = () => { if (K.dev.b1) { K.dev.b1.visible = K.dev.b2.visible = true; return; } const d = K.dev; d.b1 = P.makeBurrito(); d.b2 = P.makeBurrito('THEO (sorry)'); const G = P.BURRITO_GRIP;      // slimmer (r 3.4 cm) and against the palm, so that the fist in K.carry closes round it
    d.b1.position.set(...G.pos); d.fig.handR.add(d.b1); d.b2.position.set(-G.pos[0], G.pos[1], G.pos[2]); d.b2.rotation.set(-1.9, Math.PI, 0); d.fig.handL.add(d.b2);
    for (const b of [d.b1, d.b2]) b.scale.set(...G.scale); };
  // fingers and thumb round a burrito, solved so that nothing goes inside it (tools/grip.mjs); a curl of 0.75 put the fingers 3-4 cm into it
  K.GRIP_BURRITO = P.BURRITO_GRIP;
  K.carry = (d, ph, bite = 0) => {
    const w = P.walkPose(d, ph, { stride: 0.25, swing: 0, lean: 2 }), y = d.hipH + d.spine - 0.02, cu = K.GRIP_BURRITO.curl, th = K.GRIP_BURRITO.thumb, bob = 0.012 * Math.cos(2 * TAU * ph);
    return { ...w, handL: [0.15, y - 0.05 + bob, 0.25], handR: [-0.13 + 0.07 * bite, y + 0.05 + 0.2 * bite + bob, 0.25 - 0.03 * bite], elbowL: [0.9, -0.7, -0.3], elbowR: [-0.9, -0.7, -0.3],
      fingersL: [-0.3, 0.12, 1], fingersR: [0.3 + 0.2 * bite, 0.12 + 0.5 * bite, 1], palmL: [-1, 0, 0.1], palmR: [1, 0, 0.1], curlL: cu, curlR: cu, thumbL: th, thumbR: th, head: [10 + 6 * bite, 6 * Math.sin(TAU * ph), 0] };
  };
  K.firm = { ...POSE.stand, hip: [0, 0.79, 0], chest: [4, 0, 0], handL: [0.215, 0.7, 0.02], handR: [-0.215, 0.7, 0.02], footL: [0.115, 0.065, 0.03], footR: [-0.115, 0.065, -0.03], footRotL: [0, 14, 0], footRotR: [0, -14, 0], curlL: 0.9, curlR: 0.95 };
  K.brickWait = d => ({ ...P.standPose(d, { armOut: 0.02, lean: -2 }), hip: [0.02, d.hipH - 0.012, 0], handL: [0.17, 0.99, 0.1], handR: [-0.17, 0.99, 0.1], elbowL: [1, -0.1, -0.7], elbowR: [-1, -0.1, -0.7], curlL: 0.9, curlR: 0.9, footL: [0.14, d.ankleH, 0.05], footRotL: [0, 24, 0] });
  K.miaWait = d => ({ ...P.standPose(d), handR: [-0.08, 0.98, 0.16], elbowR: [-0.9, -0.5, -0.3], fingersR: [0.4, 0.9, 0.1], palmR: [0.3, 0, 1], curlR: 0.7, head: [0, 0, 0] });
  K.loop = (c, { tau = 0, bite = 0, night = false } = {}) => {
    const st = K.in(c, 'street', { night }); burritos();
    const vx = LOOP.hit[0] + LOOP.vanFront + LOOP.vanV * (3 - tau), van = show(K.van, st.scene); van.root.position.set(vx, 0, ST.vanZ); van.root.rotation.y = -Math.PI / 2; van.update(c.t, { dist: LOOP.vanV * tau, speed: LOOP.vanV });
    const dz = LOOP.hit[1] - LOOP.devV * (3 - tau), dev = K.dev.at(LOOP.hit[0], dz, 0, dz < -ST.ROAD - 0.05 ? ST.CURB : 0).face('hum'); dev.pose(K.carry(dev.d, (((dz / 1.0) % 1) + 1) % 1, bite));
    const th = K.theo.at(ST.theo[0], ST.theo[2], LOOP.run / DEG, ST.theo[1]).face('dread').pose(K.firm); th.raw.holdBag('R'); th.opts = { wind: 0.12 };
    K.mia.at(-2.2, 6.0, 109, ST.CURB).face('ask').pose(K.miaWait(K.mia.d));
    K.brick.at(25.9, -5.25, -62, ST.CURB).face('bored').pose(K.brickWait(K.brick.d));
    st.hemi.intensity = 1.5; st.shelterL.intensity = 6;
    return { st, vx, dz, van };
  };

  // ---- the loop, load after load ------------------------------------------------------------------------------------------------
  // Gull Street at loop time tau with Theo where the save left him. turn: 0 = he faces Mia, 1 = he has turned to the crosswalk
  // (by way of the street). Before the save (tau < 0) Dev and the van are not in the street yet.
  K.fri = (c, { tau = 0, turn = 0, face = 'dread', night = false } = {}) => {
    const L = K.loop(c, { tau: Math.max(0, tau), night });
    if (tau < 0) { K.dev.off(); K.van.root.visible = false; }
    const th = K.theo.at(ST.theo[0], ST.theo[2], LOOP.toMia - (360 + LOOP.toMia - LOOP.run / DEG) * turn, ST.CURB).face(face).pose(K.firm); th.raw.holdBag('R'); th.opts = { wind: 0.12 };
    return { ...L, th, mia: K.mia, dev: K.dev, brick: K.brick };
  };
  // his run from the awning to the crosswalk, s metres along it: it bows to the road side round the hydrant and drops off the kerb
  const RUN = V(Math.sin(LOOP.run), 0, Math.cos(LOOP.run)), RN = V(RUN.z, 0, -RUN.x), bow = s => 0.6 * Math.sin(Math.PI * clamp(s / 9));
  K.runAt = s => { const b = bow(s), x = ST.theo[0] + RUN.x * s + RN.x * b, z = ST.theo[2] + RUN.z * s + RN.z * b; return V(x, ST.CURB * clamp((z - (ST.ROAD - 0.45)) / 0.45), z); };
  K.runner = (s, { stride = 1.45, lean = 20, face = 'shout', wind = 0.7 } = {}) => {
    const p = K.runAt(s), q = K.runAt(s + 0.3), th = K.theo.at(p.x, p.z, Math.atan2(q.x - p.x, q.z - p.z) / DEG, p.y).face(face).pose(runPose(s / (1.853 * stride), { lean, stride }));
    // the window's fill light hangs at head height right on his way: it goes up out of his way as he passes, or his head burns out
    const wl = K.set.windowL; wl.position.y = 1.7 + 1.4 * (1 - smooth(clamp((Math.hypot(p.x - wl.position.x, p.z - wl.position.z) - 0.6) / 1.8)));
    th.raw.holdBag(null); th.opts = { wind }; return th;
  };
  // the earlier runs: see-through orange copies of Theo leaving him for the crosswalk (ported from the first cold open).
  // lt: seconds since they set off; near: slow motion at his feet, peeling off him one after another
  prop('ghosts', () => { const root = new THREE.Group(), list = [...Array(7)].map(() => { const g = makeGhost('#FF6A10'); g.mat.blending = THREE.NormalBlending; root.add(g.fig.root); return g; }); return { root, list }; });
  K.ghostRuns = (lt, { near = 0, n = 7 } = {}) => {
    const G = show(K.ghosts, K.set.scene), T0 = V(ST.theo[0], 0, ST.theo[2]);
    G.list.forEach((gh, i) => {
      const s = near ? LOOP.runV * 0.42 * (lt - i * 0.2) : LOOP.runV * (lt + 1.25 - i * 0.2), reach = [22, 12, 17, 8, 20, 14, 10][i], lat = near ? [0.1, -0.16, 0.2, -0.06, 0.14, -0.2, 0.04][i] : (i - 3) * 0.3;
      if (i >= n || s < (near ? 0.12 : 0.4)) { gh.setAlpha(0); return; }
      const p = T0.clone().addScaledVector(RUN, s).add(V(-RUN.z * lat, 0, RUN.x * lat)); p.y = p.z > ST.ROAD + 0.1 ? ST.CURB : 0;
      gh.fig.root.position.copy(p); gh.fig.root.rotation.set(0, LOOP.run, 0); gh.fig.pose(runPose(((s / 3.7 + i * 0.37) % 1 + 1) % 1));
      gh.setAlpha(near ? 0.85 * clamp((s - 0.12) / 0.3) : 0.8 * clamp(1 - s / reach) * clamp(s / 1.2));
    });
  };
  // the game's notice in the corner through the loop: which of Friday's loads this is, and the clock of the loop (tau: seconds
  // since the save). t: seconds since the number changed; bar: the three seconds running out
  // over: the clock is allowed past 4:07:34 (load 612): the seconds past the end count up in gold
  K.loadTag = (g, n, { t = 1, tau = 0, bar = false, x = 84, y = 60, over = false, clock = null, alpha = 1 } = {}) => {
    if (t < 0) return; const k = ease.out(clamp(t / 0.14)), pop = 1 + 0.2 * pulse(t, 0.02, 0.25), left = clamp(1 - tau / 3), h = bar ? 168 : 150, txt = 'LOAD ' + n, hot = left < 0.34 ? '#FF5A4A' : HUD.ORANGE;
    g.save(); g.font = '56px Pixel'; const w = Math.max(470, g.measureText(txt).width + (bar ? 250 : 90));
    g.translate(x - 40 * (1 - k), y); g.globalAlpha = k * alpha; g.fillStyle = 'rgba(20,14,30,0.78)'; g.beginPath(); g.roundRect(0, 0, w, h, 14); g.fill(); g.fillStyle = HUD.ORANGE; g.fillRect(0, 0, 12, h);
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#FFFFFF'; g.font = '36px Elite'; g.fillText(clock || 'FRI  4:07:' + (31 + Math.min(over ? 9 : 3, Math.floor(tau + 1e-6))) + ' PM', 40, 44);
    g.save(); g.translate(40, 102); g.scale(pop, pop); g.fillStyle = HUD.ORANGE; g.font = '56px Pixel'; g.fillText(txt, 0, 0); g.restore();
    if (bar && over && tau > 3) { g.textAlign = 'right'; g.fillStyle = '#FFD23F'; g.font = '44px Pixel'; g.fillText('+' + (tau - 3).toFixed(1), w - 26, 102); g.fillRect(12, h - 12, w - 12, 12); }
    else if (bar) { g.textAlign = 'right'; g.fillStyle = left < 0.34 ? '#FF5A4A' : '#FFFFFF'; g.font = '44px Pixel'; g.fillText((3 * left).toFixed(1), w - 26, 102); g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(12, h - 12, w - 12, 12); g.fillStyle = hot; g.fillRect(12, h - 12, (w - 12) * left, 12); }
    g.restore();
  };
  // a chalk measure between two points of the world: a dashed line with ticks at its ends and a label over its middle. k: drawn 0..1
  K.measure = (g, a, b, text, { k = 1, color = '#FFFFFF', size = 96, dy = -58, lw = 7 } = {}) => {
    if (k <= 0) return; const [ax, ay] = K.px(a), [bx, by] = K.px(b), L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L, ny = (bx - ax) / L, ex = lerp(ax, bx, clamp(k)), ey = lerp(ay, by, clamp(k));
    g.save(); g.lineCap = 'round';
    for (const [col, w] of [[HUD.INK, lw + 8], [color, lw]]) {
      g.strokeStyle = col; g.lineWidth = w; g.setLineDash([26, 24]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]);
      for (const [px, py] of k >= 1 ? [[ax, ay], [bx, by]] : [[ax, ay]]) { g.beginPath(); g.moveTo(px - nx * 24, py - ny * 24); g.lineTo(px + nx * 24, py + ny * 24); g.stroke(); }
    }
    g.restore(); if (text && k > 0.6) HUD.label(g, text, (ax + bx) / 2, (ay + by) / 2 + dy, size, { pop: ease.out(clamp((k - 0.6) / 0.3)) });
  };
  K.rainFx = (g, c, a = 0.12) => lensRain(g, c.t, { alpha: a });
  // ---- the loop's shared pieces (sections IX on; section VIII keeps its own copies) -------------------------------------------
  K.upF = th => ({ ...A.holdUp(th.d, 'L', { h: 0.5, out: 0.2, x: 0.3, palm: [0, 0, 1] }), head: [-3, -8, 0], chest: [-2, 0, 0] });      // the ticket up beside his face
  K.TICKET = n => ({ rev: [1, 1, 1, 1, 1, 1], loads: 273 + n, stamp: 1 });      // the ticket at Friday's load n
  K.walkPh = dz => (((dz / 1.0) % 1) + 1) % 1;
  // the anchor of the loop: the same smile, the same two words. n: which load; post: overrides of the picture (the colour drains
  // as the loads pile up)
  K.again = (n, fov = 22, post = {}) => c => {
    const tau = 0.3 + 0.2 * c.lt, { mia } = K.fri(c, { tau }), k = c.lt - 0.16, z = 22 / fov;
    mia.face(k > 0 && k < 0.75 ? 'talk' : 'ask').pose({ ...K.miaWait(mia.d), head: [-2, 6, 4] });
    const hd = mia.w('headC'); K.cam(c, [-0.95, 1.5, 5.2], [hd.x, hd.y - 0.04, hd.z], fov, { push: 0.1 });
    return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.25, ...post }, g => { const [x, y] = K.px(hd); HUD.bubble(g, 'Save what?', x + 430 * z, y - 210 * z, { tx: x + 150 * z, ty: y + 40 * z, k: clamp(k / 0.12), size: 84 }); K.loadTag(g, n, { t: c.lt - 0.2, tau }); }, { loadIn: 0.22 });
  };
  // digits in fixed cells with their right edge at x, so a running clock does not jitter
  K.clock = (g, v, x, y, size, { color = '#FFFFFF', dec = 2, unit = 's' } = {}) => {
    const cells = []; let cx = x; for (const ch of [...v.toFixed(dec)].reverse()) { const w = size * (ch === '.' ? 0.26 : 0.5); cx -= w; cells.push([ch, cx + w / 2]); }
    g.save(); g.font = `${size}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = HUD.INK; g.lineWidth = size * 0.16;
    for (const [ch, px] of cells) g.strokeText(ch, px, y); g.fillStyle = color; for (const [ch, px] of cells) g.fillText(ch, px, y);
    if (unit) { g.font = `${size * 0.5}px Anton`; g.textAlign = 'left'; g.lineWidth = size * 0.1; g.strokeText(unit, x + size * 0.1, y + size * 0.17); g.fillText(unit, x + size * 0.1, y + size * 0.17); }
    g.restore();
  };
  // a dial of the three seconds with the part already spent
  K.dial = (g, x, y, r, spent, color) => {
    g.save(); g.translate(x, y); g.fillStyle = 'rgba(20,14,30,0.82)'; g.beginPath(); g.arc(0, 0, r + 16, 0, TAU); g.fill(); g.fillStyle = color; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(spent / 3)); g.closePath(); g.fill();
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * TAU / 3; g.beginPath(); g.moveTo(Math.cos(a) * (r - 26), Math.sin(a) * (r - 26)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); }
    g.restore();
  };
  return K;
}
