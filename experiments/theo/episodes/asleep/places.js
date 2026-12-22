// The places of episode 3. Each returns what its shots need and registers a world with the reel.
import * as THREE from 'three';
import { makeArena, FLOORS } from '../../engine/mk/arena.js';
import { makeBed, TS } from '../../engine/mk/bed.js';
import { makeFx } from '../../engine/mk/fx.js';
import { SIM } from '../../engine/mk/soft.js';
import { THEO } from '../../engine/mk/theo.js';
import { noonLight } from '../../engine/mk/sets.js';

export const PLACES = {
  // nothing but paper: figures drawn on an empty page (K.worlds.void.on(who))
  async void(K) {
    const sc = new THREE.Scene(), X = makeFx({ puffs: 120, shards: 80, rings: 4, cam: K.cam }), here = new Set(); sc.add(X.group); const P = { sc, X, on: (...L) => { for (const p of L) for (const g of [p.root || p.group || p, p.extra3d]) { if (!g) continue; if (g.parent !== sc) sc.add(g); g.visible = true; here.add(g); } return L[0]; } };
    K.world('void', { scene: sc, on: P.on, X, post: { focus: 4, blur: 0, glow: null, vig: null, bg: '#FBF6E8' }, reset() { K.M.light?.({}); K.M.sun({ center: [0, 0.8, 0], size: 3 }); for (const g of here) g.visible = false; X.begin(); }, end() { if (!SIM.dry) X.end(); } }); return P;
  },
  // the wooden arena at noon, the stone clock, the bed in its middle
  async arena(K) {
    const sc = new THREE.Scene(), T = await K.cast('theo'), A = await makeArena(), B = makeBed({ sleeper: T }), X = makeFx({ puffs: 900, shards: 260, rings: 10, cam: K.cam }), here = new Set(), P = { sc, A, B, X, T, FLOORS, light: o => noonLight(K.M, o), sun: (x, y, z, s) => K.M.sun({ center: [x, y, z], size: s }) };
    sc.add(A.group, B.group, X.group);
    P.on = (...L) => { for (const p of L) for (const g of [p.root || p.group || p, p.extra3d]) { if (!g) continue; if (g.parent !== sc) sc.add(g); g.visible = true; here.add(g); } return L[0]; };
    // Theo asleep in his bed: a pose for bed.lie, a face; the blanket falls over him
    P.bed = (c, pose = TS.back, face = {}, o = {}) => { P.on(T); const b = Math.sin(c.t * 1.9), q = { ...pose, chest: [(pose.chest?.[0] || 0) + 0.8 * b * (o.breath ?? 1), pose.chest?.[1] || 0, pose.chest?.[2] || 0] }; B.lie(T, q, o.at); T.face({ ...THEO.asleep, ...face }).apply(c.t, { wind: o.wind || 0, windDir: o.windDir || [1, 0, 0] }); B.apply(); return T; };
    K.world('arena', { scene: sc, post: { focus: 4, blur: 0, range: 0.1, glow: [0.28, 0.94], vig: [0.2, '#3A1E30'] }, reset() { P.light(); P.sun(0, 0.8, 0, 4.5); for (const g of here) { g.visible = false; if (g.userData.cheat) { g.scale.setScalar(1); g.userData.cheat = 0; } } A.reset(); B.group.visible = true; B.group.position.set(0, 0, 0); B.group.rotation.set(0, 0, 0); B.hem(0); X.begin(); }, end() { if (!SIM.dry) X.end(); } });
    return P;
  },
};
