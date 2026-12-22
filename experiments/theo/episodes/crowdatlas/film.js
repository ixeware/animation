// Draws the pictures of the far crowd (engine/mk/spectators.js): 21 cells of 256 x 352 on a sheet, once on white and once on black, so the
// edge can be cut out exactly.   node render.mjs --ep crowdatlas --stills 0,1,...,31 ; then python3 -I tools/atlas.py
import * as THREE from 'three';
import { mkStage } from '../../engine/mk/stage.js';
import { makeExtra, FOLK, FEEL, pose as seatPose } from '../../engine/mk/crowd.js';
import { ATLAS } from '../../engine/mk/spectators.js';
import { look } from '../../engine/stage.js';
import { rgb } from '../../engine/mk/cel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// ten more people: the same bodies, other skins, hair and clothes
const MORE = { c1: [['#A8694B', '#743F32'], '#1F1A20', ['#C9892F']], c2: [['#F1C7A4', '#C08E76'], '#C9793F', ['#8C3A3A', '#EFE6D4', '#C9A25C', '#C9A25C', '#C9A25C', '#8C3A3A']], c3: [['#D59A72', '#955D47'], '#4A3A34', ['#5A6E4E', '#E9E2D4', '#7E7A86', '#26252F', '#2F2E3A']], c4: [['#F2C8A6', '#C49079'], '#8A5A34', ['#B9A14A', '#6A4A7C']], c5: [['#8A5238', '#5C3128'], '#1C181E', ['#D9B48A', '#7C2430']],
  c6: [['#C98A64', '#8E5844'], '#5A2E22', ['#3F6F8E', '#4A3348', '#F0E4D2', '#C9A25C', '#4A3348', '#C9A25C', '#C9A25C', '#F0E4D2']], c7: [['#F3D0AC', '#C6967C'], '#E0B45A', ['#A3527A', '#7A5A3C']], c8: [['#EDBB96', '#B77E66'], '#9A948E', ['#4B5E8C', '#3A3544']], c9: [['#F0C8A8', '#BE8E78'], '#6B4A2E', ['#3B4A44', '#241C28', '#F0EAE0', '#241C28', '#241C28', '#241C28', '#E9B44C', '#F0EAE0']], c10: [['#B87A58', '#80503E'], '#241C22', ['#C46A4A', '#E9DEC8']] };
for (const [n, [skin, hair, pal]] of Object.entries(MORE)) { const s = FOLK[n]; FOLK[n + 'b'] = { ...s, body: n, skin, hair: { ...s.hair, color: hair, hi: undefined, shade: undefined }, pal: { ...s.pal, outfit: pal } }; }
const DO = { calm: [['sit', 'calm'], ['arms', 'stern'], ['sit', 'amused'], ['lean', 'calm']], awe: [['lean', 'awe'], ['stand', 'awe'], ['sit', 'awe']], cheer: [['cheer', 'shout'], ['cheer', 'laugh']], shield: [['shield', 'wince'], ['duck', 'wince'], ['shield', 'fear']], shock: [['head', 'shock'], ['mouth', 'shock'], ['cheeks', 'fear'], ['head', 'shock']], hum: [['sit', 'hum'], ['hands', 'hum']], heart: [['heart', 'hum'], ['heart', 'hum']], duck: [['duck', 'wince']] };
FEEL.hum = { close: 1, browUp: 0.5, smile: 0.25, press: 0.4 };

export async function build(S) {
  const M = mkStage(S, { shadow: 2048 }), names = [...Object.keys(MORE), ...Object.keys(MORE).map(n => n + 'b')], scene = new THREE.Scene(), P = []; for (const n of names) { const e = await makeExtra(n, { outline: { w: 0.012, min: 2.2, max: 14 } }); scene.add(e.root); P.push(e); }
  const cw = ATLAS.cw / ATLAS.px, ch = ATLAS.ch / ATLAS.px, F = ATLAS.feel;
  const frame = t => {
    const i = Math.floor(t + 1e-6), page = i % 16, bg = i < 16 ? '#ffffff' : '#000000', row = page >> 1, half = page % 2; M.light({ key: [0.12, 0.9, 0.5], lit: '#ffffff', shade: '#8E7FB4', rim: 0, fog: { color: '#ffffff', from: 900, len: 1, k: 0 }, bg }); M.sun({ center: [0, 0, 0], size: 9 });
    P.forEach((e, k) => { const on = (k >= 10) === !!half; e.root.visible = on; if (!on) return; const q = k % 10, D = DO[F[row]], [ps, fe] = D[(k * 3 + row) % D.length], r = ((k * 7) % 5) / 4, X = ps === 'hands' || ps === 'heart' ? { ...seatPose(e.rig, ps === 'heart' ? 'stand' : 'sit', r) } : seatPose(e.rig, ps, r), d = e.rig.dim; if (ps === 'heart') Object.assign(X, { handR: [0.05, d.shoulderY - 0.17, 0.2], palmR: [0.1, 0, -1], fingersR: [0.9, 0.3, 0], elbowR: [-0.8, -0.6, 0.1], curlR: 0.1 }); if (fe === 'hum') X.head = [6, 0, (k % 2 ? 1 : -1) * 7]; e.pose(X); e.F.set({ ...FEEL[fe] }); e.root.position.set((q % 5 - 2) * cw, -(Math.floor(q / 5) - 0.5) * ch - ch / 2 + 0.03, 0); e.apply(); });
    const fov = 4, dist = (1080 / (2 * ATLAS.px * 2.4)) / Math.tan(fov * Math.PI / 360); look(S.camera, V(0, dist * 0.05, dist), V(0, 0, 0), fov); return { post: { near: 1, far: 400, focus: dist, blur: 0, glow: null, vig: null, scene } };
  };
  return { duration: 32, shots: [{ name: 'atlas', t0: 0, t1: 32, n: 1, dur: 32 }], cues: [], frame };
}
