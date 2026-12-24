// lab
import * as THREE from 'three';
import { mkStage } from '../../engine/mk/stage.js';
import { makeTheo, THEO } from '../../engine/mk/theo.js';
import { sticker } from '../../engine/mk/sticker.js';
import { film, frame, glide, turn } from '../../engine/mk/lens.js';
import { cel, SHADOW_LAYER } from '../../engine/mk/cel.js';
import { makeNotes, face, Strokes } from '../../engine/mk/explain.js';
import { elephant } from '../../engine/mk/sculpt.js';
import { makeWrecker } from '../../engine/mk/metal.js';
import { makeReel } from '../../engine/mk/reel.js';
import { act, put, alive, TP, aim, mixP } from '../../engine/mk/act.js';
export async function build(S, timing, q) {
  const M = mkStage(S), K = makeReel({ S, M, timing, post: { blur: 0 } }), T = await makeTheo(), sc = new THREE.Scene(); sc.add(T.root);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), cel({ color: '#F3E6CC', shade: '#B9A6CE' })); fl.layers.enable(SHADOW_LAYER); sc.add(fl);
  if (q.get('old') !== '1') sticker(M, T);
  K.world('lab', { scene: sc, reset: () => { M.light({ key: [0.55, 0.75, 0.6], lit: '#ffffff', shade: '#A492C6', rim: 0, fog: { color: '#F6EEDC', from: 8, len: 40, k: 0.6 }, bg: '#E9DDF0' }); M.sun({ center: [0, 1, 0], size: 2.4 }); T.pocket(1); T.root.visible = true; B.reset(); B.group.visible = false; T.dent(); if (q.get('old') === '1') T.tone(); } }); K.in('lab');
  const N = makeNotes(), el = elephant({ gather: 1 }), eg = [el.body, el.head, ...el.tusks, ...el.ears].map(g => new THREE.Mesh(g)); el.hinge.forEach((h, i) => { const m = eg[4 + i]; m.position.set(...h); m.rotation.set(0, (i ? -1 : 1) * 0.7, 0.1); });
  const E = N.ghost(eg, { w: 0.045, min: 3, max: 12 }), A = N.word('5 TONS', { size: 0.62 }), P = N.pipe({ r: 0.06 }), TM = N.timer({ r: 0.5 });
  const B = makeWrecker({ r: 0.53, chain: 8 }); sc.add(B.group);
  const pose = (c, P = TP.pocket) => { put(T, { yaw: 0 }, alive(P, c.t, { k: 0.6 })); T.face(THEO.deadpan).apply(c.t, {}); };
  K.shot('close', 1, c => { pose(c); film(S.camera, c, frame([0, 1.5, 0], 0.72, 14, 2, 24)); return {}; });
  K.shot('bust', 1, c => { pose(c); film(S.camera, c, frame([0, 1.28, 0], 1.15, -24, 4, 26)); return {}; });
  K.shot('macro', 1, c => { pose(c); T.stick.dir = [0.85, 0.5]; T.face({ ...THEO.deadpan, macro: 1 }).apply(c.t, {}); film(S.camera, c, frame([0, 1.49, 0], 0.3, 10, 0, 22, 4)); return {}; });
  K.shot('mid', 1, c => { pose(c); T.stick.dir = [0.85, 0.5]; T.face({ ...THEO.smirk, lookX: 0.8 }).apply(c.t, {}); film(S.camera, c, frame([0, 1.45, 0], 0.62, -18, 3, 24)); return {}; });
  K.shot('body', 1, c => { pose(c, TP.show); film(S.camera, c, frame([0, 0.95, 0], 2.1, 20, 6, 30)); return {}; });
  K.shot('hand', 1, c => { pose(c, TP.show); T.stick.dir = [0.85, 0.5]; film(S.camera, c, frame([-0.42, 1.25, 0.2], 0.75, 0, 4, 26)); return {}; });
  K.shot('wide', 1, c => { pose(c); film(S.camera, c, frame([0, 1.4, 0], 5, 30, 8, 34)); return {}; });
  K.shot('notes', 1, c => { N.begin(); T.root.visible = false; film(S.camera, c, frame([0, 1.9, 0], 4.4, 0, -4, 30)); E.show({ grow: c.lt * 2 }); E.group.scale.setScalar(0.62); E.group.position.set(0, 1.2, 0); face(A, S.camera, { roll: 6, yaw: -14 }).show(c.lt); A.group.position.set(2.2, 2.2, 0); P.show([[-3, 2, 0], [-1.6, 0.8, 0], [0, 0.4, 0.3], [2, 0.5, 0]], 0, c.lt * 1.6); face(TM, S.camera).show('0:14', 0.7, { t: c.lt }); TM.group.position.set(-2.6, 3, 0); return { bg: '#3E74C4', notes: N.scene }; });
  const steel = (c, k, t) => { B.group.visible = true; pose(c); T.stick.dir = [-0.5, 0.8]; const h = T.headAt(); B.hang([h.x - 0.62, h.y - 0.02, h.z - 0.1]).press(h, 0.186); B.crack(k); T.comb(B.center(), 0.53); if (t >= 0) B.burst(t, { away: [-2.3, 0.4, 0.3], keep: { x: 0, z: 0, r: 0.27 } }); };
  K.shot('steel', 1, c => { steel(c, 0, -1); film(S.camera, c, frame([-0.42, 1.52, 0], 1.45, 0, 2, 26)); return {}; });
  K.shot('crack', 1, c => { steel(c, c.lt * 1.1, -1); film(S.camera, c, frame([-0.42, 1.52, 0], 1.45, 0, 2, 26)); return {}; });
  K.shot('burst', 1, c => { steel(c, 1, c.lt); film(S.camera, c, frame([-0.3, 0.95, 0], 2.4, 0, 4, 30)); return {}; });
  return K.done();
}
