// The places of episode 3. Each returns what its shots need and registers a world with the reel.
import * as THREE from 'three';
import { makeArena, FLOORS } from '../../engine/mk/arena.js';
import { makeBed, TS } from '../../engine/mk/bed.js';
import { makeFx } from '../../engine/mk/fx.js';
import { SIM } from '../../engine/mk/soft.js';
import { THEO } from '../../engine/mk/theo.js';
import { noonLight } from '../../engine/mk/sets.js';
import { makeLaundry } from '../../engine/mk/laundry.js';
import { makeStreet, SZ } from '../../engine/mk/street.js';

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
  // June's laundromat. P.light('night' lamps on | 'dark' only the dryers | 'day' | 'dawn', more options); P.L: the set (engine/mk/laundry.js)
  async laundry(K) {
    const sc = new THREE.Scene(), L = await makeLaundry(), X = makeFx({ puffs: 420, shards: 260, rings: 8, cam: K.cam }), here = new Set(), P = { sc, L, X, sun: (x, y, z, s) => K.M.sun({ center: [x, y, z], size: s }) }; sc.add(L.group, X.group);
    P.on = (...Q) => { for (const p of Q) for (const g of [p.root || p.group || p, p.extra3d]) { if (!g) continue; if (g.parent !== sc) sc.add(g); g.visible = true; here.add(g); } return Q[0]; };
    P.light = (m = 'night', o = {}) => { const q = L.dryer(7).at, lamp = { pos: [q.x, q.y + 0.1, q.z + 1.1], r: 4.6, color: '#FFB866', at: [0.06, 0.1], mix: 0.75, k: 1 }; L.lamps(m === 'night' ? 1 : m === 'dark' ? 0 : 0.25); if (m !== 'night' && m !== 'dark') L.view(m); else L.view('night');
      K.M.light(m === 'night' ? { key: [0.2, 0.92, 0.42], lit: '#FFF0D2', shade: '#8E7CB4', rim: 0, fog: { color: '#4A3A68', from: 11, len: 30, k: 0.25 }, bg: '#1B1736', ...o } : m === 'dark' ? { key: [0.45, 0.8, 0.5], lit: '#8C86C4', shade: '#4A4286', rim: lamp, fog: { color: '#241E48', from: 8, len: 26, k: 0.3 }, bg: '#14102C', ...o } : m === 'day' ? { key: [0.3, 0.75, 0.75], lit: '#FFFDF4', shade: '#A895C8', rim: 0, fog: { color: '#DCE6EE', from: 12, len: 40, k: 0.3 }, bg: '#CBE6FA', ...o } : { key: [0.35, 0.55, 0.85], lit: '#FFE3C0', shade: '#9A84BC', rim: 0, fog: { color: '#F0C8B0', from: 11, len: 40, k: 0.3 }, bg: '#F0C0A0', ...o }); };
    K.world('laundry', { scene: sc, post: { focus: 4, blur: 0, range: 0.1, glow: [0.34, 0.93], vig: [0.24, '#1E1030'] }, reset(c) { if (P.ST) P.ST.group.visible = false; L.group.visible = true; L.outside.visible = true; L.reset(); P.light(); P.sun(0, 1, 0, 6.5); for (const g of here) { g.visible = false; if (g.userData.cheat) { g.scale.setScalar(1); g.userData.cheat = 0; } } X.begin(); }, end(c) { L.update(c.t); if (!SIM.dry) X.end(); } }); return P;
  },
  // Main Street, in the same scene as the laundromat (its room can be seen through the shop window). P.light('night' | 'dawn' | 'day' | 'dark': lamps out)
  async street(K) {
    const PL = await K.place('laundry'), { sc, L } = PL, ST = makeStreet(), X = makeFx({ puffs: 900, shards: 420, rings: 10, cam: K.cam }), here = new Set(), P = { sc, L, ST, X, SZ, sun: (x, y, z, s) => K.M.sun({ center: [x, y, z], size: s }) }; PL.ST = ST; ST.group.visible = false; sc.add(ST.group, X.group);
    P.on = (...Q) => { for (const p of Q) for (const g of [p.root || p.group || p, p.extra3d]) { if (!g) continue; if (g.parent !== sc) sc.add(g); g.visible = true; here.add(g); } return Q[0]; };
    // the lamp nearest to a place gives the warm edge there
    P.lampAt = (x, z) => ST.L.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
    P.light = (m = 'night', o = {}) => { const d = m === 'dark' ? 'night' : m; if (ST.modeName !== d) ST.mode(d); if (m === 'dark') ST.lamps(0).neon(0).spill(0); const n = o.near ? P.lampAt(...o.near) : null, { near, ...q } = o, lamp = n && n.k > 0.05 ? { pos: [n.x, n.y, n.z], r: 7.5, color: '#FFC070', at: [0.05, 0.16], mix: 0.7, k: n.k } : 0;
      K.M.light(m === 'day' ? { key: [0.35, 0.85, 0.45], lit: '#FFFAEA', shade: '#9C8CC4', rim: 0, fog: { color: '#CFE4F6', from: 24, len: 130, k: 0.6 }, bg: '#CBE6FA', ...q } : m === 'dawn' ? { key: [0.85, 0.5, 0.3], lit: '#FFE0B4', shade: '#9480C0', rim: 0, fog: { color: '#F2B8A0', from: 18, len: 110, k: 0.62 }, bg: '#F2B8A0', ...q } : { key: [0.45, 0.8, -0.42], lit: m === 'dark' ? '#8E94DC' : '#A6A4E6', shade: m === 'dark' ? '#4A4694' : '#5C509C', rim: lamp, fog: { color: '#3A3478', from: 16, len: 100, k: 0.62 }, bg: '#2A2A66', ...q }); };
    K.world('street', { scene: sc, post: { focus: 8, blur: 0, range: 0.2, glow: [0.36, 0.92], vig: [0.24, '#1E1030'] }, reset(c) { ST.group.visible = true; L.group.visible = true; L.outside.visible = false; L.reset(); ST.reset(); P.light(); P.sun(0, 1, 10, 12); for (const g of here) { g.visible = false; if (g.userData.cheat) { g.scale.setScalar(1); g.userData.cheat = 0; } } X.begin(); }, end(c) { L.update(c.t); ST.update(c.t); if (!SIM.dry) X.end(); } }); return P;
  },
};
