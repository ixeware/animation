// The places of episode 3. Each returns what its shots need and registers a world with the reel.
import * as THREE from 'three';
import { makeArena, FLOORS } from '../../engine/mk/arena.js';
import { makeBed, TS } from '../../engine/mk/bed.js';
import { makeFx } from '../../engine/mk/fx.js';
import { SIM } from '../../engine/mk/soft.js';
import { THEO } from '../../engine/mk/theo.js';
import { EX, fit } from '../../engine/mk/moves.js';
import { noonLight } from '../../engine/mk/sets.js';
import { makeLaundry } from '../../engine/mk/laundry.js';
import { makeStreet, SZ } from '../../engine/mk/street.js';
import { builder, mat, canvasTex } from '../../engine/mk/build.js';
import { makeRoom } from '../../engine/mk/room.js';
import { makeRoofs } from '../../engine/mk/roofs.js';
import { nightSky } from '../../engine/mk/night.js';
import { makeHall } from '../../engine/mk/hall.js';
import { makeCrowd } from '../../engine/mk/crowd.js';

export const PLACES = {
  // the old fighting hall by day: a chalk ring (radius 3.3) in the middle, benches on four sides behind a barrier at 6 m, a chalkboard on the wall at -z.
  // P.crowd('laugh' | 'calm' | 'wince' | 'shock' | 'still' | 'cheer' | 'duck' | 'none'); P.free: places on the benches kept empty [[x, z], ...] (before the first shot); P.light(more)
  async hall(K) {
    const sc = new THREE.Scene(), H = makeHall(), X = makeFx({ puffs: 700, shards: 420, rings: 10, cam: K.cam }), C = await makeCrowd({}), here = new Set(), P = { sc, H, X, C, here, free: [], sun: (x, y, z, s) => K.M.sun({ center: [x, y, z], size: s }) }; sc.add(H.group, C.group, X.group); sc.userData.cull = C.cull;
    P.on = (...Q) => { for (const p of Q) for (const g of [p.root || p.group || p, p.extra3d]) { if (!g) continue; if (g.parent !== sc) sc.add(g); g.visible = true; here.add(g); } return Q[0]; };
    const pick = L => a => L[Math.floor(a * L.length * 0.9999)], CR = { calm: [['sit', 'calm'], ['sit', 'amused'], ['lean', 'amused'], ['arms', 'stern']], laugh: [['belly', 'howl'], ['point', 'howl'], ['lean', 'laugh'], ['sit', 'howl'], ['head', 'laugh']], wince: [['cheeks', 'wince'], ['head', 'wince'], ['sit', 'wince'], ['mouth', 'shock']], shock: [['head', 'shock'], ['mouth', 'shock'], ['cheeks', 'fear'], ['stand', 'shock']], still: [['sit', 'awe'], ['mouth', 'awe'], ['stand', 'awe'], ['lean', 'awe']], cheer: [['cheer', 'shout'], ['cheer', 'laugh'], ['head', 'shout'], ['stand', 'laugh']], duck: [['duck', 'wince'], ['shield', 'fear'], ['duck', 'fear'], ['shield', 'wince']] };
    P.crowd = name => { if (name !== 'none' && !C.sets[name]) C.seat(name, ['back', 'left', 'right', 'front'].flatMap((n, i) => H.seats(n, { sd: 3 + i * 3, pose: pick(CR[name]) })).filter(q => !P.free.some(([x, z]) => Math.hypot(q.x - x, q.z - z) < 0.62)).map(q => ({ ...q, r: 0.5 }))); C.show(name); P.mood = name; return P; };
    P.light = (o = {}) => { K.M.light({ key: [-0.5, 0.75, 0.55], lit: '#ffffff', shade: '#A492C6', rim: 0, fog: { color: '#F3E2BC', from: 9, len: 40, k: 0.55 }, bg: '#F3E2BC', ...o }); return P; };
    P.beams = on => { for (const o of [...H.patches, ...H.shafts]) o.visible = !!on; return P; };
    K.world('hall', { scene: sc, post: { focus: 3, blur: 0, range: 0.08, near: 0.08, glow: [0.35, 0.9], vig: [0.22, '#3A1E30'] }, reset() { H.group.visible = H.roof.visible = true; for (const w of Object.values(H.walls)) w.visible = true; for (const t of Object.values(H.tiers)) t.g.visible = true; P.beams(1); P.light(); P.sun(0, 1, 0, 5); for (const l of H.lamps) l.g.visible = true; P.crowd('calm'); H.board('301', 'CHALLENGER'); for (const g of here) { g.visible = false; if (g.userData.cheat) { g.scale.setScalar(1); g.userData.cheat = 0; } } X.begin(); }, end(c) { H.update(c.t); if (!SIM.dry) X.end(); } }); return P;
  },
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
  // a prize ring in an old film: a canvas floor, three ropes, a black crowd against the lamps. P.film(g, c): scratches, dust, the holes of the strip (an overlay)
  async ring(K) {
    const sc = new THREE.Scene(), G = new THREE.Group(), X = makeFx({ puffs: 160, shards: 60, rings: 4, cam: K.cam }), here = new Set(), P = { sc, X, G, sun: (x, y, z, s) => K.M.sun({ center: [x, y, z], size: s }) }; sc.add(G, X.group); const B = builder(G, { lw: 0.006 });
    B.box(7, 0.4, 5, 0, -0.2, 0, mat('#E9E2D6', '#A79CB4')); for (const x of [-2.6, 2.6]) { B.cyl(0.05, 0.05, 1.5, x, 0.75, -1.9, mat('#5A5262', '#2E2836')); B.box(0.16, 0.9, 0.08, x, 1.0, -1.82, mat('#D9D2DE', '#7E768E')); } for (let i = 0; i < 3; i++) { const Y = 0.6 + 0.36 * i; B.tube([-4.6, -2.6, 0, 2.6, 4.6].map((x, j) => [x, Y - (j === 2 ? 0.03 : 0), -1.82]), 0.024, mat('#F2ECE4', '#7E768E')); } B.done();
    const crowd = canvasTex(2048, 700, g => { const gr = g.createLinearGradient(0, 0, 0, 700); gr.addColorStop(0, '#E9E4EE'); gr.addColorStop(0.75, '#A79FB4'); g.fillStyle = gr; g.fillRect(0, 0, 2048, 700); let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let row = 0; row < 4; row++) { g.fillStyle = ['#8C8499', '#665E74', '#443C50', '#2A2333'][row]; for (let i = -1; i < 22 - row; i++) { const s = 46 + row * 9, x = i * (100 + row * 8) + r() * 40, y = 300 + row * 105 - r() * 46; g.beginPath(); g.ellipse(x, y, s * 0.62, s * 0.78, 0, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - s * 1.25, y + s * 0.8, s * 2.5, 700, s * 0.8); g.fill(); if (r() < 0.55) { g.fillRect(x - s * 1.05, y - s * 0.52, s * 2.1, s * 0.2); g.fillRect(x - s * 0.62, y - s * 1.12, s * 1.24, s * 0.66); } if (r() < 0.2) { g.save(); g.translate(x + s, y + s); g.rotate(-0.5 + r()); g.fillRect(-s * 0.16, -s * 2.6, s * 0.32, s * 2.4); g.beginPath(); g.arc(0, -s * 2.6, s * 0.3, 0, 7); g.fill(); g.restore(); } } } }), W0 = new THREE.Mesh(new THREE.PlaneGeometry(15, 5.1), new THREE.MeshBasicMaterial({ map: crowd })); W0.position.set(0, 1.55, -5.6); G.add(W0);
    P.on = (...L) => { for (const p of L) for (const g of [p.root || p.group || p, p.extra3d]) { if (!g) continue; if (g.parent !== sc) sc.add(g); g.visible = true; here.add(g); } return L[0]; };
    P.film = (g, c) => { const W = 1920, H = 1080; let q = Math.floor(c.f / 2) * 7919 + 13; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; g.fillStyle = 'rgba(30,16,16,0.5)'; for (let i = 0; i < 4; i++) g.fillRect(r() * W, 0, 2 + 3 * r(), H); for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(r() * W, r() * H, 2 + 9 * r(), 2 + 5 * r(), r() * 3, 0, 7); g.fill(); } g.fillStyle = '#1C1210'; const m = 74 + 4 * r(); g.fillRect(0, 0, m, H); g.fillRect(W - m, 0, m, H); g.fillStyle = '#E8CFA0'; for (let i = -1; i < 9; i++) for (const x of [18, W - 58]) { g.beginPath(); g.roundRect(x, i * 140 + ((c.f * 37) % 140), 40, 64, 10); g.fill(); } if (c.lt < 0.12) { g.fillStyle = `rgba(255,248,226,${0.9 - c.lt * 7})`; g.fillRect(0, 0, W, H); } };
    K.world('ring', { scene: sc, post: { focus: 3, blur: 0, glow: [0.7, 0.8], vig: [0.5, '#1A0E0C'], bg: '#CFC8D6', mono: 1, tint: '#F2D9A8' }, reset() { K.M.light({ key: [0.25, 0.9, 0.35], lit: '#F6F0EA', shade: '#5A5068', rim: 0, fog: 0, bg: '#CFC8D6' }); P.sun(0, 0.9, 0, 2.4); for (const g of here) g.visible = false; X.begin(); }, end() { if (!SIM.dry) X.end(); } }); return P;
  },
  // June's laundromat. P.light('night' lamps on | 'dark' only the dryers | 'day' | 'dawn', more options); P.L: the set (engine/mk/laundry.js)
  async laundry(K) {
    const sc = new THREE.Scene(), L = await makeLaundry(), X = makeFx({ puffs: 420, shards: 260, rings: 8, cam: K.cam }), here = new Set(), P = { sc, L, X, here, sun: (x, y, z, s) => K.M.sun({ center: [x, y, z], size: s }) }; sc.add(L.group, X.group);
    P.on = (...Q) => { for (const p of Q) for (const g of [p.root || p.group || p, p.extra3d]) { if (!g) continue; if (g.parent !== sc) sc.add(g); g.visible = true; here.add(g); } return Q[0]; };
    P.light = (m = 'night', o = {}) => { const q = L.dryer(7).at, lamp = { pos: [q.x, q.y + 0.1, q.z + 1.1], r: 4.6, color: '#D8A070', at: [-1, 0.06], mix: 0.15, k: 1 }; L.lamps(m === 'night' ? 1 : m === 'dark' ? 0 : 0.25); if (m !== 'night' && m !== 'dark') L.view(m); else L.view('night');
      K.M.light(m === 'night' ? { key: [0.2, 0.92, 0.42], lit: '#FFF0D2', shade: '#8E7CB4', rim: 0, fog: { color: '#4A3A68', from: 11, len: 30, k: 0.25 }, bg: '#1B1736', ...o } : m === 'dark' ? { key: [0.45, 0.8, 0.5], lit: '#8C86C4', shade: '#4A4286', rim: lamp, fog: { color: '#241E48', from: 8, len: 26, k: 0.3 }, bg: '#14102C', ...o } : m === 'day' ? { key: [0.3, 0.75, 0.75], lit: '#FFFDF4', shade: '#A895C8', rim: 0, fog: { color: '#DCE6EE', from: 12, len: 40, k: 0.3 }, bg: '#CBE6FA', ...o } : { key: [0.35, 0.55, 0.85], lit: '#FFE3C0', shade: '#9A84BC', rim: 0, fog: { color: '#F0C8B0', from: 11, len: 40, k: 0.3 }, bg: '#F0C0A0', ...o }); };
    K.world('laundry', { scene: sc, post: { focus: 4, blur: 0, range: 0.1, glow: [0.34, 0.93], vig: [0.24, '#1E1030'] }, reset(c) { if (P.ST) P.ST.group.visible = false; L.group.visible = true; L.outside.visible = true; L.reset(); P.light(); P.sun(0, 1, 0, 6.5); for (const g of here) { g.visible = false; if (g.userData.cheat) { g.scale.setScalar(1); g.userData.cheat = 0; } } X.begin(); }, end(c) { L.update(c.t); if (!SIM.dry) X.end(); } }); return P;
  },
  // Main Street, in the same scene as the laundromat (its room can be seen through the shop window). P.light('night' | 'dawn' | 'day' | 'dark': lamps out)
  async street(K) {
    const PL = await K.place('laundry'), { sc, L } = PL, ST = makeStreet(), X = makeFx({ puffs: 900, shards: 420, rings: 10, cam: K.cam }), here = PL.here, P = { sc, L, ST, X, SZ, sun: (x, y, z, s) => K.M.sun({ center: [x, y, z], size: s }) }; PL.ST = ST; ST.group.visible = false; sc.add(ST.group, X.group);
    P.on = (...Q) => { for (const p of Q) for (const g of [p.root || p.group || p, p.extra3d]) { if (!g) continue; if (g.parent !== sc) sc.add(g); g.visible = true; here.add(g); } return Q[0]; };
    // the lamp nearest to a place gives the warm edge there
    P.lampAt = (x, z) => ST.L.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
    P.light = (m = 'night', o = {}) => { const d = m === 'dark' ? 'night' : m; if (ST.modeName !== d) ST.mode(d); if (m === 'dark') ST.lamps(0).neon(0).spill(0); const n = o.near ? P.lampAt(...o.near) : null, { near, ...q } = o, lamp = n && n.k > 0.05 ? { pos: [n.x, n.y, n.z], r: 7.5, color: '#D8A878', at: [-1, 0.16], mix: 0.15, k: n.k } : 0;
      K.M.light(m === 'day' ? { key: [0.35, 0.85, 0.45], lit: '#FFFAEA', shade: '#9C8CC4', rim: 0, fog: { color: '#CFE4F6', from: 24, len: 130, k: 0.6 }, bg: '#CBE6FA', ...q } : m === 'dawn' ? { key: [0.85, 0.5, 0.3], lit: '#FFE0B4', shade: '#9480C0', rim: 0, fog: { color: '#F2B8A0', from: 18, len: 110, k: 0.62 }, bg: '#F2B8A0', ...q } : { key: [0.45, 0.8, -0.42], lit: m === 'dark' ? '#8E94DC' : '#A6A4E6', shade: m === 'dark' ? '#4A4694' : '#5C509C', rim: lamp, fog: { color: '#3A3478', from: 16, len: 100, k: 0.62 }, bg: '#2A2A66', ...q }); };
    K.world('street', { scene: sc, post: { focus: 8, blur: 0, range: 0.2, glow: [0.36, 0.92], vig: [0.24, '#1E1030'] }, reset(c) { ST.group.visible = true; L.group.visible = true; L.outside.visible = false; L.reset(); ST.reset(); P.light(); P.sun(0, 1, 10, 12); for (const g of here) { g.visible = false; if (g.userData.cheat) { g.scale.setScalar(1); g.userData.cheat = 0; } } X.begin(); }, end(c) { L.update(c.t); ST.update(c.t); if (!SIM.dry) X.end(); } }); return P;
  },
  // an empty stage for one thing at a time: a ridge under the moon, three houses cut open, the inside of a water tower, flour in the air. P.light('moon' | 'rooms' | 'water' | 'flour', more)
  async night(K) {
    const sc = new THREE.Scene(), X = makeFx({ puffs: 1100, shards: 420, rings: 10, cam: K.cam }), here = new Set(), NS = nightSky(), P = { sc, X, NS, sun: (x, y, z, s) => K.M.sun({ center: [x, y, z], size: s }) }; sc.add(NS.group, X.group); NS.moonAt(0, 60, 260);
    P.on = (...Q) => { for (const p of Q) for (const g of [p.root || p.group || p, p.extra3d]) { if (!g) continue; if (g.parent !== sc) sc.add(g); g.visible = true; here.add(g); } return Q[0]; };
    const LT = { moon: { key: [0.3, 0.72, -0.62], lit: '#A6A4E6', shade: '#4E469A', rim: 0, fog: { color: '#3A3478', from: 18, len: 120, k: 0.66 }, bg: '#2A2A66' }, rooms: { key: [0.15, 0.86, 0.5], lit: '#FFF0D2', shade: '#8E7CB4', rim: 0, fog: 0, bg: '#1B1736' }, water: { key: [0.1, 0.96, 0.25], lit: '#A8DCF4', shade: '#3E62A8', rim: 0, fog: { color: '#2F5FA4', from: 2.5, len: 9, k: 0.7 }, bg: '#2F5FA4' }, flour: { key: [0.2, 0.9, 0.4], lit: '#5E4A6E', shade: '#33244A', rim: 0, fog: { color: '#F6E8CE', from: 2.6, len: 8, k: 0.96 }, bg: '#F6E8CE' } };
    P.light = (m = 'moon', o = {}) => { NS.group.visible = m === 'moon' || m === 'rooms'; K.M.light({ ...LT[m], ...o }); return P; };
    K.world('night', { scene: sc, post: { focus: 6, blur: 0, range: 0.14, glow: [0.36, 0.92], vig: [0.24, '#1E1030'] }, reset() { P.light(); P.sun(0, 1, 0, 9); for (const g of here) { g.visible = false; if (g.userData.cheat) { g.scale.setScalar(1); g.userData.cheat = 0; } } X.begin(); }, end() { if (!SIM.dry) X.end(); } }); return P;
  },
  // the mother's bedroom upstairs (P.R) and the old quarter outside it (P.T), one scene. P.view('in' | 'out'): the room, or the front of her house from the street
  // P.light('night' | 'morning' | 'day' inside; 'roofs' | 'dawn' | 'noon' | 'dusk' outside). The bed P.B is hers: P.bed(c, pose, face)
  async home(K) {
    const sc = new THREE.Scene(), M = await K.cast('mother'), R = makeRoom(), TN = makeRoofs(), B = makeBed({ sleeper: M, seed: 6 }), X = makeFx({ puffs: 900, shards: 420, rings: 8, cam: K.cam }), here = new Set(), P = { sc, R, T: TN, B, X, M, Y0: TN.y0, sun: (x, y, z, s) => K.M.sun({ center: [x, y, z], size: s }) }; sc.add(R.group, TN.group, B.group, X.group);
    P.on = (...Q) => { for (const p of Q) for (const g of [p.root || p.group || p, p.extra3d]) { if (!g) continue; if (g.parent !== sc) sc.add(g); g.visible = true; here.add(g); } return Q[0]; };
    P.view = v => { const o = v === 'out'; R.group.visible = !o; TN.front.visible = o; B.group.visible = !o; SIM.floor = o ? TN.y0 : 0; return P; };
    P.bed = (c, pose = TS.back, face = {}, o = {}) => { P.on(M); const b = Math.sin(c.t * 1.9), q = { ...pose, chest: [(pose.chest?.[0] || 0) + 0.8 * b * (o.breath ?? 1), pose.chest?.[1] || 0, pose.chest?.[2] || 0] }; B.lie(M, fit(M)(q), o.at); M.F.set({ gaze: [0, 0], ...EX.asleep, ...face }); M.apply(c.t, { wind: o.wind || 0, windDir: o.windDir || [1, 0, 0] }); B.apply(); return M; };
    const LT = { night: { key: [0.22, 0.94, 0.3], lit: '#A6A4E6', shade: '#5C509C', rim: 0, fog: 0, bg: '#1B1736' }, morning: { key: [-0.12, 0.6, -0.8], lit: '#FFE9CC', shade: '#9C88C0', rim: 0, fog: 0, bg: '#E79A8E' }, day: { key: [0.2, 0.7, -0.7], lit: '#FFFAEA', shade: '#A594C6', rim: 0, fog: 0, bg: '#CBE6FA' },
        roofs: { key: [0.4, 0.8, -0.45], lit: '#A6A4E6', shade: '#5C509C', rim: 0, fog: { color: '#3A3478', from: 20, len: 110, k: 0.6 }, bg: '#2A2A66' }, dawn: { key: [0.62, 0.5, -0.6], lit: '#FFE0B4', shade: '#9480C0', rim: 0, fog: { color: '#F2B8A0', from: 22, len: 120, k: 0.6 }, bg: '#F2B8A0' }, noon: { key: [0.3, 0.85, -0.42], lit: '#FFFAEA', shade: '#9C8CC4', rim: 0, fog: { color: '#CFE4F6', from: 26, len: 140, k: 0.55 }, bg: '#CBE6FA' }, dusk: { key: [-0.7, 0.42, -0.55], lit: '#FFC79A', shade: '#7A5CA4', rim: 0, fog: { color: '#D9607A', from: 22, len: 120, k: 0.45 }, bg: '#D9607A' } };
    P.light = (m = 'night', o = {}) => { const out = m === 'roofs' || m === 'dawn' || m === 'noon' || m === 'dusk', sky = m === 'night' || m === 'roofs' ? 'night' : m === 'morning' || m === 'dawn' ? 'dawn' : m === 'dusk' ? 'dusk' : 'day'; if (TN.modeName !== sky) TN.mode(sky); const im = sky === 'night' ? 'night' : 'day'; if (!out && R.modeName !== im) R.mode(im);
      K.M.light({ ...LT[m], ...o }); };
    K.world('home', { scene: sc, post: { focus: 4, blur: 0, range: 0.12, glow: [0.34, 0.93], vig: [0.24, '#1E1030'] }, reset(c) { R.reset(); TN.reset(); P.view('in'); P.light(); P.sun(0, 1.2, 0, 3.4); for (const g of here) { g.visible = false; if (g.userData.cheat) { g.scale.setScalar(1); g.userData.cheat = 0; } } B.group.position.set(0, 0, 0); B.group.rotation.set(0, 0, 0); B.group.visible = true; B.hem(0); X.begin(); }, end(c) { TN.update(c.t); if (!SIM.dry) X.end(); } }); return P;
  },
};
