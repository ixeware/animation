// The kit of the episode "dummy": the locations (the stadium, the Room), the cast (Theo as the Target: a painted cel figure;
// the drawn people of world/heroes.js), the thousand, and what their powers do. A shot is made of a few calls:
//   K.in(c, 'stadium');                                  choose the location; everyone leaves the stage, the effects are cleared
//   K.theo.at(x, z, deg).pose(K.pocket()).face('deadpan');
//   K.crowd((p, t, o, seat) => POSES.rise(p, t, o, 1, 1));   what each of the thousand does in this shot (default: in his seat)
//   K.cam(c, [pos], [target], fov, { push, to, orbit, shake });
//   return K.out(c, post, overlay, { set: {...location options}, key: [x, y, z] (the light on faces, in the camera's frame) });
import * as THREE from 'three';
import { look, project } from '../../engine/stage.js';
import { W, H, DEG, TAU, clamp, lerp, smooth, noise1, srand, rr, ease, pulse } from '../../engine/util.js';
import { mixPose } from '../../engine/rig.js';
import { inkRoot } from '../../engine/ink.js';
import * as A from '../../world/acts.js';
import * as HUD from '../../world/hud.js';
import * as CH from '../../world/chalk.js';
import { standPose, walkPose } from '../../world/people.js';
import { makeStadium, SD, studentSeats } from '../../world/stadium.js';
import { makeRoom, RM } from '../../world/room.js';
import { makeLaundromat, LM } from '../../world/laundromat.js';
import { makeStreet, ST } from '../../world/street.js';
import { makeHall, HALL } from '../../world/school.js';
import { makeHeroCrowd, POSES, FACES } from '../../world/herocrowd.js';
import * as HR from '../../world/heroes.js';
import { makeTarget, DAY, ROOM, pocketPose } from '../../world/targetkit.js';
import { THEO, PAL } from '../../world/theocel.js';
import { LOOK } from '../../world/theo.js';
LOOK.plaster = false;      // nothing has ever hit him in this film: no plaster on his cheek
import { CAST_DAY, CAST_ROOM } from '../../world/comic.js';
import * as FX from '../../world/powers.js';
import { speedLines, burstStar, inkBurst, glint, impactFrame } from '../../engine/overlay.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export { THREE, A, HUD, CH, FX, HR, W, H, DEG, TAU, clamp, lerp, smooth, noise1, srand, rr, ease, pulse, mixPose, project, SD, RM, LM, ST, HALL, POSES, FACES, standPose, walkPose, pocketPose, speedLines, burstStar, inkBurst, glint };
// Theo at night in the laundromat (the dusk tones; the dryer's glow is a warm light per shot) and on Gull Street by day (grey sky)
export const NIGHT = { ...PAL.dusk, bib: DAY.bib };
export const GREY = { ...DAY, all: { ...DAY.all, key: [-0.3, 0.8, 0.5] }, head: { c: ['#F6F2EE', '#AAA8CC'], at: -0.02 }, jacket: { c: ['#474A60', '#2A2B40'] } };
const YAX = V(0, 1, 0), _k = V(0, 0, 0);
const blinkAt = (t, seed) => { const p = 3.3 + (seed % 1.4), x = (t + seed * 1.7) % p; return x < 0.13 ? Math.sin(x / 0.13 * Math.PI) : 0; };

// Theo's faces in this episode
export const TF = { ...THEO,
  say: { ...THEO.neutral, mouthW: 0.1, mouthO: 0.085, lid: 0.3 },
  up: { ...THEO.deadpan, lookY: 0.5 },
};
// where things happen on the field (x along it: the scoreboard at -X, the stage at +X). Theo stands on the seal and faces east; the fire
// comes up the field behind him, the bus drops on the spot, the light is fired from the east and goes on into the scoreboard. He ends one
// step to his own left (STEP).
export const SPOT = { x: 0, z: 0, rot: 90, step: -1.15, fire: [-36.6, 0], cade: [6.6, -0.25] };

export function makeKit(S, TL, cues, q) {
  const camera = S.camera, sets = {}, cast = {};
  const K = { S, TL, cues, q, camera, set: null, name: null, tgt: V(0, 0, 0), pos: V(0, 0, 0), post0: {}, set0: {}, keyCam: null };
  const MAKE = {
    stadium: () => {
      const st = makeStadium(); st.people = st.fill();
      st.hc = makeHeroCrowd(1000, { seed: 3 }); st.scene.add(st.hc.group); st.seats = studentSeats();
      st.cloud = new FX.Cloud(st.scene, 1600); st.beam = FX.makeBeam(); st.scene.add(st.beam.group);
      st.bus = FX.makeTeamBus(); st.scene.add(st.bus.root); st.bus.root.visible = false; st.crater = FX.makeCrater(1.05); st.scene.add(st.crater.group);
      st.turf = new FX.Chunks(st.scene, 90, { colors: ['#4E8A3A', '#6B4A2A', '#5E4630', '#3F7A30'], size: [0.08, 0.34], seed: 4 });
      st.shards = new FX.Chunks(st.scene, 70, { colors: ['#2A2F45', '#3A4060', '#C9CCD8', '#F2B92E'], size: [0.2, 0.8], seed: 9, flatK: 0.4 });
      st.clods = new FX.Chunks(st.scene, 70, { colors: ['#4E8A3A', '#6B4A2A', '#5E4630', '#3F7A30'], size: [0.04, 0.15], seed: 6 });      // a man-sized hole: small clods
      return st;
    },
    laundromat: () => { const lm = makeLaundromat(); lm.setLights('dim'); return lm; },
    street: () => { const sr = makeStreet(); sr.setMood(false); sr.cloud = new FX.Cloud(sr.scene, 300); return sr; },
    hall: () => { const h = makeHall(); h.cloud = new FX.Cloud(h.scene, 200); return h; },      // the school's hallway by day: lockers, the one that sticks (jam)
    room: () => { const rm = makeRoom(); rm.cloud = new FX.Cloud(rm.scene, 500); rm.beam = FX.makeBeam({ core: [1.3, 0.82, 0.22], sheath: [0.95, 0.4, 0.08], blend: 'normal' }); rm.scene.add(rm.beam.group); rm.chunks = new FX.Chunks(rm.scene, 60, { colors: ['#E9EBF3', '#CDD1DE', '#AEB3C8'], size: [0.04, 0.18], seed: 5, flatK: 0.5 }); return rm; },      // light on white reads only in colour
  };
  K.loc = name => sets[name] || (sets[name] = MAKE[name]());

  // ---- the cast -------------------------------------------------------------------------------------------------------------------
  class Actor {
    constructor(name, raw, faces, kind, seed) { Object.assign(this, { name, raw, fig: raw.fig, d: raw.fig.dim, faces, kind, on: false, opts: {}, seed: seed ?? name.length * 7.3 }); raw.fig.root.visible = false; }
    // into the current location: a place on the floor, heading in degrees (0 faces +Z, 90 faces +X), height of the floor
    at(x, z, rot = 0, y = 0) { const r = this.fig.root; if (r.parent !== K.set.scene) K.set.scene.add(r); r.visible = true; r.position.set(x, y, z); r.rotation.set(0, rot * DEG, 0); r.scale.setScalar(1); r.updateMatrixWorld(true); this.on = true; this.opts = {}; this.rot = rot * DEG; return this; }
    off() { this.on = false; this.fig.root.visible = false; return this; }
    // tilt the whole figure (thrown, lying): Euler angles in degrees, applied after the heading
    tilt(x = 0, z = 0) { this.fig.root.rotation.set(x * DEG, this.rot, z * DEG, 'YXZ'); return this; }
    pose(p) { this.fig.pose(p); return this; }
    face(e, o) { this.raw.setFace(typeof e === 'string' ? this.faces[e] : e); if (o) Object.assign(this.opts, o); return this; }
    // world position of a solved joint: 'headC', 'chest', 'wrL', 'wrR', 'hip' ...
    w(j = 'headC') { this.fig.root.updateMatrixWorld(true); return this.fig.world(j); }
    // head angles [pitch, yaw, 0] that look at a world point, for a pose's `head`
    eyes(p, chest = 0, max = 70) {
      const r = this.fig.root.position, dx = p.x - r.x, dz = p.z - r.z, c = Math.cos(this.rot), s = Math.sin(this.rot), x = dx * c - dz * s, z = dx * s + dz * c, hy = r.y + A.dimsOf(this.d).headY;
      return [clamp(-Math.atan2(p.y - hy, Math.hypot(x, z)) / DEG, -40, 40), clamp(Math.atan2(x, z) / DEG - chest, -max, max), 0];
    }
  }
  const comic = (make, faces, seed) => () => [make(), faces, 'comic', seed];
  const MAKERS = {
    theo: () => { const t = makeTarget(); inkRoot(t.fig.root, { shadows: false }); t.pockets(true); return [t, TF, 'cel', 3.1]; },      // hands in the pockets unless a shot takes them out
    crane: comic(() => HR.makeCrane(), HR.CRANE, 5.2), paragon: comic(() => HR.makeCrane({ hero: true }), HR.CRANE, 5.2), cade: comic(() => HR.makeCade(), HR.CADE, 9.4), hog: comic(() => HR.makeHog(), HR.HOG, 13.7),
    tally: comic(() => HR.makeTally(), HR.TALLY, 17.9), sloane: comic(() => HR.makeSloane(), HR.SLOANE, 21.3), hollis: comic(() => HR.makeHollis(), HR.HOLLIS, 27.7),
    ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(v => ['s' + v, comic(() => HR.makeStudent(v), HR.STUDENT, 31.1 + v * 4.3)])),
    senior: comic(() => HR.makeStudent(1, { H: 1.95, heavy: 1.3, skin: '#E2AE88', hair: '#4A3020', style: 'crop', iris: '#5A4632' }), HR.STUDENT, 57.3),      // the senior in the hallway
    dev: comic(() => HR.makeFriend('dev'), HR.STUDENT, 61.9), mia: comic(() => HR.makeFriend('mia'), HR.STUDENT, 66.1), brick: comic(() => HR.makeFriend('brick'), HR.STUDENT, 70.3),      // Theo's three
  };
  for (const n of Object.keys(MAKERS)) Object.defineProperty(K, n, { get() { return cast[n] || (cast[n] = new Actor(n, ...MAKERS[n]())); } });
  K.cast = cast;
  // ---- props: made on first use, hidden by K.in; K.give(name, make, parent, pos, rot, scale) shows one on a hand or in the scene ------
  const props = {};
  K.give = (name, make, parent, pos = [0, 0, 0], rot = [0, 0, 0], s = 1) => { const o = props[name] || (props[name] = make()); if (o.parent !== parent) parent.add(o); o.visible = true; o.position.set(...pos); o.rotation.set(...rot); o.scale.setScalar(s); return o; };
  // Theo's stance with his hands in his pockets; o: { lean, sway, head, open }
  K.pocket = (o = {}) => pocketPose(K.theo.d, o);
  K.hands = on => { K.theo.raw.pockets(!on); return K; };      // on: his hands are out of the pockets and drawn
  // Theo's fist on one hand, called after his pose: the fingers rolled up, the thumb across them, the gaps drawn; K.in undoes it
  K.fist = (n = 'R', k = 1) => { const h = K.theo.raw.arms[n].hand; h.fist(k); h.drawFist(); return K; };

  // ---- a shot ---------------------------------------------------------------------------------------------------------------------
  K.in = (c, name, o = {}) => {
    const set = K.loc(name); K.set = set; K.name = name; S.use(set);
    for (const a of Object.values(cast)) a.off();
    for (const o of Object.values(props)) o.visible = false;
    K.keyCam = o.key ?? null; K.crowdFn = null; K.set0 = {}; K.near = o.near ?? 0.3;
    if (set.cloud) set.cloud.begin();
    if (set.beam) set.beam.group.visible = false;
    if (set.chunks) set.chunks.mesh.visible = false;
    if (set.jam) set.jam(0);
    if (set.sheetKey) { set.drawSheet(); set.sheetKey = null; }      // the Room's schedule back to its own words (K.sheet)
    K.bibOn = name === 'stadium' || name === 'room';
    if (name === 'laundromat' || name === 'street') {
      K.post0 = { blur: 0, range: 0.3, nearGain: 0, bloom: [0.45, 0.5, 1.0], exposure: 1.0, contrast: 1.03, sat: 1.04, vig: name === 'laundromat' ? 0.34 : 0.26, tint: [1, 1, 1] };
      K.pal = name === 'laundromat' ? NIGHT : GREY; K.castPal = CAST_DAY;
      if (name === 'street') { set.setMood(!!o.night); K.set0 = { rainAmt: 0, wet: o.night ? 0.35 : 0, sheen: 0 }; if (o.night) K.pal = NIGHT; }
    } else if (name === 'hall') {
      K.post0 = { blur: 0, range: 0.3, nearGain: 0, bloom: [0.45, 0.55, 1.05], exposure: 1.0, contrast: 1.02, sat: 1.04, vig: 0.26, tint: [1, 1, 1] };
      K.pal = DAY; K.castPal = CAST_DAY; K.set0 = { empty: true };      // the old sphere-headed walkers stay hidden: the drawn students fill the hall
    } else if (name === 'stadium') {
      set.bus.root.visible = false; set.crater.group.visible = false; set.crater.group.scale.setScalar(1); set.turf.mesh.visible = false; set.shards.mesh.visible = false; set.clods.mesh.visible = false; set.hc.group.visible = true;
      if (K.boardKey) { set.board.draw(); K.boardKey = null; } for (const p of set.posts) p.rotation.z = 0;      // the scoreboard back to its own words, the goalposts still
      K.post0 = { blur: 0, range: 0.3, nearGain: 0, bloom: [0.4, 0.55, 1.1], exposure: 1.0, contrast: 1.02, sat: 1.04, vig: 0.3, tint: [0.99, 0.99, 1.02] };
      K.pal = DAY; K.castPal = CAST_DAY;
    } else {
      K.post0 = { blur: 0, range: 0.3, nearGain: 0, bloom: [0.5, 0.5, 1.0], exposure: 1.0, contrast: 1.0, sat: 1.0, vig: 0.16, tint: [1, 1, 1.01] };
      K.pal = ROOM; K.castPal = CAST_ROOM;
    }
    if (cast.theo) {
      cast.theo.raw.pockets(true);
      for (const n of ['L', 'R']) { const h = cast.theo.raw.arms[n].hand, t1 = h.thumb[1].rotation; h.drawFist(false); h.thumb[0].scale.setScalar(1); t1.set(t1.x, 0, 0); }      // undo K.fist
    }
    return set;
  };
  // what the thousand do in this shot: fn(p, t, o, seat). Without it they sit in their seats.
  K.crowd = fn => { K.crowdFn = fn; return K; };
  // the scoreboard's words in this shot (world/stadium.js scoreboard draw options); drawn again only when they change
  K.board = o => { const k = JSON.stringify(o); if (K.boardKey !== k) { K.set.board.draw(o); K.boardKey = k; } return K; };
  // pos, tgt: [x, y, z]. o.to: [[pos], [tgt]] to travel to; push: part of the way to the target; orbit: degrees round the target;
  // drift: [x, y, z] sideways travel; shake: metres (decay: per second, from: seconds into the shot); hand: breath of a hand-held camera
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
  // o.set: options of the location's update; o.key: the light on the figures in the camera's frame ([x right, y up, z towards the
  // camera]; without it the sun of the palette); o.flash: 0..1 white over the frame; o.grain
  const palCache = new Map();
  K.out = (c, post = {}, overlay = null, o = {}) => {
    const set = K.set, t = o.time ?? c.t; camera.updateMatrixWorld(true);
    const keyCam = o.key ?? K.keyCam; let theoPal = K.pal;
    if (keyCam) {      // Theo's palette with this key (world space)
      _k.set(...keyCam).normalize().applyQuaternion(camera.quaternion); const id = K.name + _k.toArray().map(v => v.toFixed(2)).join();
      theoPal = palCache.get(id); if (!theoPal) { theoPal = { ...K.pal, all: { ...K.pal.all, key: _k.toArray() } }; if (palCache.size > 400) palCache.clear(); palCache.set(id, theoPal); }
    }
    for (const a of Object.values(cast)) {
      if (!a.on) continue; const blink = a.opts.blink ?? blinkAt(c.t, a.seed);
      if (a.kind === 'cel') {
        if (a.raw.pal !== theoPal) { a.raw.palette(theoPal); a._warm = true; }
        if (o.warm || a._warm) { a.raw.warm(o.warm || { k: 0 }); a._warm = !!o.warm; }      // o.warm: a warm light on Theo ({ k, dir, ramp })
        if (a.raw.kit) a.raw.kit.show(K.bibOn !== false);
        a.raw.update(t, { wind: a.opts.wind ?? 0.12, blink }); a.raw.shade(camera); }
      else { if (a.raw.pal !== K.castPal) a.raw.palette(K.castPal); a.raw.update(t, { blink }); a.raw.light(camera, keyCam); a.raw.shade(camera); }
    }
    if (set.hc && set.hc.group.visible) { const seats = set.seats, fn = K.crowdFn; set.hc.update(t, (p, tt, oo) => { const se = seats[p.i]; oo.x = se.x; oo.y = se.y; oo.z = se.z; oo.rot = se.rot; if (fn) fn(p, tt, oo, se); else POSES.sit(p, tt, oo); }); }
    const f = o.focus || [K.tgt.x, K.tgt.z]; if (set.focus) set.focus(f[0], f[1], o.shadowBox ?? (K.name === 'stadium' ? 14 : 9));
    set.update(t, camera, { ...K.set0, ...(o.set || {}) });
    if (set.cloud) set.cloud.end(camera, set.keyDir);
    const fpx = (H / 2) / Math.tan(camera.fov * DEG / 2), ink = { K: 0.0102 * fpx, min: 2, max: 18, thr: 0.004, gap: 0.012, color: K.pal.ink, smooth: 1, ...(o.ink || {}) };
    const pp = { focus: K.pos.distanceTo(K.tgt), time: c.t, near: K.near, ink, ...K.post0, ...post };
    const fl = o.flash || 0;
    return { post: pp, overlay: g => { if (overlay) overlay(g); if (fl > 0.004) HUD.flash(g, fl, o.flashColor || '#FFFFFF'); HUD.grain(g, c.f, o.grain ?? 0.024); } };
  };
  K.flat = (c, bg, overlay, o = {}) => ({ blank: bg, overlay: g => { overlay(g); HUD.grain(g, c.f, o.grain ?? 0.035); } });
  K.todo = c => ({ blank: '#2A2733', overlay: g => { g.fillStyle = '#8E88A6'; g.font = '60px Bebas'; g.textAlign = 'center'; g.fillText(`${c.line.id}  ·  ${c.shot.t0.toFixed(1)} s`, W / 2, H / 2); } });
  K.px = v => project(v, camera);
  // a drawn impact frame over this frame's picture (engine/overlay.js): negative ink (invert) then positive, lines bursting from x, y
  K.impactFrame = (g, x, y, seed = 1, invert = true) => impactFrame(g, S.glc, x, y, seed, { invert });
  // pixels per metre at a world point (for drawn effects sized to a body)
  const _pv = new THREE.Vector3();
  K.ppm = v => { camera.updateMatrixWorld(true); const z = -_pv.copy(v).applyMatrix4(camera.matrixWorldInverse).z; return (H / 2) / Math.tan(camera.fov * DEG / 2) / Math.max(0.05, z); };
  // the Room's schedule for this shot: extra(g, w, h) draws on the sheet (cached by key; K.in restores it)
  K.sheet = (key, extra) => { const s = K.set; if (s.drawSheet && s.sheetKey !== key) { s.drawSheet(extra); s.sheetKey = key; } };
  // sound: a cue on a line. where: a word of the line, a fraction of it, or { at / after / before } seconds
  K.sfx = (id, where, sfx, o = {}) => { const l = TL.byId.get(id), t = TL.cutTime(l, where) + (typeof where === 'string' ? 0.05 : 0) + (o.dt || 0); const { dt, ...rest } = o; cues.push({ t: +Math.max(0, t).toFixed(3), sfx, ...rest }); return t; };
  K.time = (id, where) => TL.cutTime(TL.byId.get(id), where) + (typeof where === 'string' ? 0.05 : 0);
  // a free camera for looking at a shot from elsewhere:  --q cam=x;y;z;tx;ty;tz;fov
  const qc = q.get('cam'); if (qc) { const v = qc.split(';').map(Number), cam0 = K.cam; K.cam = (c, pos, tgt, fov, o) => { cam0(c, pos, tgt, fov, o); look(camera, V(v[0], v[1], v[2]), V(v[3], v[4], v[5]), v[6] || 40, 0); K.pos.set(v[0], v[1], v[2]); K.tgt.set(v[3], v[4], v[5]); return K; }; }
  return K;
}
