// Model and set sheet for the episode "dummy": every whole second shows another view, so one run of stills gives a contact
// sheet.   node render.mjs --ep dummylab --stills 0,1,2,3,4,5 --cols 3 --cell 640 --q set=stadium   (set: stadium | theo)
import * as THREE from 'three';
import { look } from '../../engine/stage.js';
import { inkRoot, inkJoints, celLook } from '../../engine/ink.js';
import { drawnOn } from '../../engine/drawn.js';
import { makeBrick, BRICK, standPose } from '../../world/people.js';
import { W, H, DEG } from '../../engine/util.js';
import { makeStadium, SD, studentSeats } from '../../world/stadium.js';
import { makeHeroCrowd, POSES, FACES } from '../../world/herocrowd.js';
import { srand, rr, TAU } from '../../engine/util.js';
import * as HR from '../../world/heroes.js';
import { makeTarget, DAY, ROOM, pocketPose } from '../../world/targetkit.js';
import { THEO } from '../../world/theocel.js';
import { CAST_DAY, CAST_ROOM } from '../../world/comic.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// f=loud | shock: one kind of expression for everybody, by each one's own set
const FSETS = { loud: { crane: 'order', paragon: 'strain', cade: 'fire', hog: 'rage', tally: 'laugh', sloane: 'say', hollis: 'talk', student: 'fierce' }, shock: { crane: 'shock', paragon: 'shock', cade: 'shock', hog: 'stuck', tally: 'shock', sloane: 'shock', hollis: 'blank', student: 'shock' } };
export async function build(S, timing, q) {
  const set = q.get('set') || 'stadium', qv = (k, d) => (q.get(k) ? q.get(k).split(';').map(Number) : d), qn = (k, d) => (q.get(k) != null ? +q.get(k) : d);
  const st = makeStadium(); st.people = st.fill();
  if (qn('drawn', 1)) drawnOn(true);
  const CEL = { at: qn('celAt', -0.35), soft: 0.015, rim: 0, other: qn('celOther', 0.3) };
  const br = makeBrick(); st.scene.add(br.fig.root); br.fig.root.position.set(1.1, 0, 0); inkJoints(br.fig); inkRoot(br.fig.root, { shadows: false }); celLook(br.fig.root, CEL);
  const castList = [];
  if (set === 'cast' || set === 'faces') {
    const mk = [() => HR.makeCrane(), () => HR.makeCrane({ hero: true }), () => HR.makeCade(), () => HR.makeHog(), () => HR.makeTally(), () => HR.makeSloane(), () => HR.makeHollis(), null, ...[0, 1, 2, 3, 4, 5].map(v => () => HR.makeStudent(v))];
    mk.forEach((f, i) => { if (!f) return; const p = f(); p.fig.root.position.set((i - 6.5) * 1.0, 0, 0); st.scene.add(p.fig.root); castList.push(p); });
  }
  const seats = studentSeats(), hc = makeHeroCrowd(1000, { seed: 3 }); st.scene.add(hc.group);
  const rl = srand(8), lie = hc.people.map((p, i) => { const a = rl() * TAU, d = 2.5 + 30 * Math.sqrt(rl()); return { x: Math.cos(a) * d * 1.35, z: Math.sin(a) * d * 0.62, rot: rl() * TAU, dir: rl() < 0.5 ? 1 : -1 }; });
  const hero = makeTarget(); st.scene.add(hero.fig.root); inkRoot(hero.fig.root, { shadows: false });
  const SETS = {
    stadium: [
      { pos: [0, 150, 150], tgt: [0, 0, 0], fov: 40, near: 5 }, { pos: [-6, 1.6, 9], tgt: [0, 1.2, 0], fov: 40 }, { pos: [30, 14, -30], tgt: [-50, 6, 0], fov: 35 },
      { pos: [-20, 3, 0], tgt: [50, 3, 0], fov: 38 }, { pos: [8, 0.5, 5], tgt: [0, 2.2, 0], fov: 50 }, { pos: [0, 60, 0.01], tgt: [0, 0, 0], fov: 60, near: 5 }],
    crowd: [
      { pos: [0, 1.6, 4], tgt: [0, 5.2, 34], fov: 42 }, { pos: [0, 1.6, 4], tgt: [0, 5.2, 34], fov: 42 }, { pos: [0, 1.25, 9], tgt: [0, 0.95, 0], fov: 36 },
      { pos: [-30, 9, 0], tgt: [0, 4, 30], fov: 40 }, { pos: [0, 38, 52], tgt: [0, 0, 2], fov: 36, near: 3 }, { pos: [9, 3.2, 22], tgt: [0, 5, 34], fov: 30 }],
    cast: [
      { pos: [0, 1.3, 13.5], tgt: [0, 1.0, 0], fov: 50 }, { pos: [-5.0, 1.35, 4.6], tgt: [-5.0, 1.1, 0], fov: 42 }, { pos: [-2.0, 1.35, 4.6], tgt: [-2.0, 1.1, 0], fov: 42 },
      { pos: [1.0, 1.2, 4.6], tgt: [1.0, 1.0, 0], fov: 42 }, { pos: [4.5, 1.2, 4.6], tgt: [4.5, 1.0, 0], fov: 42 }, { pos: [-4.4, 1.8, 2.3], tgt: [-4.6, 1.72, 0], fov: 40 }],
    theo: [
      { pos: [0.3, 1.0, 4.4], tgt: [0, 0.92, 0], fov: 30 }, { pos: [0.5, 1.25, 1.9], tgt: [0, 1.2, 0], fov: 30 }, { pos: [-0.4, 1.1, -3.2], tgt: [0, 1.0, 0], fov: 30 },
      { pos: [2.6, 1.3, 2.4], tgt: [0, 1.0, 0], fov: 30 }, { pos: [-1.2, 0.35, 2.6], tgt: [0, 1.15, 0], fov: 38 }, { pos: [0.01, 9, 0.6], tgt: [0, 0, 0], fov: 30 }],
  };
  const VIEWS = SETS[set] || SETS.stadium;
  const frame = (t, f) => {
    S.use(st);
    const n = Math.min(VIEWS.length - 1, Math.floor(t + 1e-6)), v = VIEWS[n], c = qv('cam', null);
    if (c) look(S.camera, V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6] || 40, 0); else look(S.camera, V(...v.pos), V(...v.tgt), v.fov, 0);
    hc.group.visible = set !== 'theo' && set !== 'cast' && set !== 'faces';
    const cpal = q.get('pal') === 'room' ? CAST_ROOM : CAST_DAY, ckey = qv('key', [-0.7, 0.45, 0.55]);
    for (const p of castList) { p.fig.root.rotation.y = qn('rot', 0) * DEG; p.fig.pose(standPose(p.fig.dim, { lean: p.name === 'hollis' ? 9 : 2 })); const fk0 = q.get('f'), fk = (FSETS[fk0] && (FSETS[fk0][p.name] || FSETS[fk0][p.name.replace(/\d+$/, '')])) || fk0; if (fk && p.faces[fk]) p.setFace(p.faces[fk]); if (p.pal !== cpal) p.palette(cpal); p.update(t, {}); }
    if (set === 'faces') {      // one head per second
      const k = Math.floor(t + 1e-6), p = k >= castList.length ? hero : castList[k]; if (p === hero) { hero.fig.root.visible = true; hero.fig.root.position.set(8.5, 0, 0); hero.fig.pose(pocketPose(hero.fig.dim)); hero.update(t, { wind: 0.15, blink: 0 }); } p.fig.root.updateMatrixWorld(true);
      const c = p.fig.world('headC'), dd = qn('dist', 1.15), ya = qn('yaw', 6) * DEG; look(S.camera, V(c.x + Math.sin(ya) * dd, c.y + qn('up', 0.0), c.z + Math.cos(ya) * dd), V(c.x, c.y - 0.03, c.z), qn('fov', 22), 0);
    }
    for (const p of castList) { p.light(S.camera, q.get('sun') ? null : ckey); p.shade(S.camera); }
    st.focus(0, 0, 14); st.update(t, S.camera, { cheer: qn('cheer', 0), glass: qn('glass', 0), heat: qn('heat', 0), cut: qn('cut', 0), cutGlow: qn('cutGlow', 0) });
    if (hc.group.visible) hc.update(t, (p, tt, o) => {
      const se = seats[p.i]; o.x = se.x; o.y = se.y; o.z = se.z; o.rot = se.rot;
      if (n === 0) POSES.sit(p, tt, o);
      else if (n === 1 || n === 3 || n === 5) POSES.rise(p, tt, o, 1, 1);
      else if (n === 2) {
        const k = p.i; if (k > 8) { o.on = false; return; } o.x = -4 + k; o.y = 0; o.z = 0; o.rot = 0;
        if (k === 0) POSES.stand(p, tt, o); else if (k === 1) POSES.rise(p, tt, o, 1, 1); else if (k === 2) { o.rot = Math.PI / 2; POSES.run(p, tt, o, 6, 1); } else if (k === 3) { o.rot = Math.PI / 2; o.y = 1.1; POSES.fly(p, tt, o); }
        else if (k === 4) { o.rot = Math.PI / 2; o.y = 0.5; POSES.leap(p, tt, o, 0.5); } else if (k === 5) { o.rot = Math.PI / 2; POSES.fall(p, tt, o, 0.35, 1); } else if (k === 6) { o.rot = Math.PI / 2; POSES.fall(p, tt, o, 1, 1); } else if (k === 7) { o.rot = Math.PI / 2; POSES.fall(p, tt, o, 1, -1); } else POSES.sit(p, tt, o), o.y = 0.45;
      } else { const L = lie[p.i]; o.x = L.x; o.y = 0; o.z = L.z; o.rot = L.rot; POSES.fall(p, tt, o, 1, L.dir); }
    });
    const theoFace = set === 'faces' && Math.floor(t + 1e-6) >= castList.length;
    hero.fig.root.visible = set === 'theo' || set === 'cast' || theoFace || (set !== 'faces' && n === 4); if (set === 'cast') hero.fig.root.position.set(0.5, 0, 0); else if (theoFace) hero.fig.root.position.set(8.5, 0, 0); else hero.fig.root.position.set(0, 0, 0); hero.fig.root.rotation.y = qn('rot', 0) * DEG;
    hero.fig.pose(pocketPose(hero.fig.dim)); hero.pockets(!qn('hands', 0)); hero.setFace(THEO[q.get('face') || 'deadpan']);
    br.fig.root.visible = set === 'theo' && false; br.fig.pose(standPose(br.fig.dim)); br.setFace(BRICK.bored); br.update(t, {});
    const pal = hero.palette(q.get('pal') === 'room' ? ROOM : DAY);
    hero.update(t, { wind: 0.15, blink: 0 }); hero.shade(S.camera);
    const fpx = (H / 2) / Math.tan(S.camera.fov * DEG / 2), ink = { K: 0.0102 * fpx, min: 2, max: 18, thr: 0.004, gap: 0.012, color: pal.ink, smooth: 1 };
    const post = { focus: S.camera.position.distanceTo(V(0, 1, 0)), blur: set === 'theo' ? 5 : 0, range: 0.3, nearGain: 0, bloom: [0.4, 0.55, 1.1], exposure: 1.0, contrast: 1.0, sat: 1.0, vig: 0.3, tint: [0.99, 0.99, 1.02], time: t, near: set === 'faces' ? 0.1 : v.near || 0.3, ink };
    return { post };
  };
  return { duration: timing.duration, cues: [], shots: [{ n: 1, name: 'lab', t0: 0, t1: 60, id: 'lab' }], frame };
}
