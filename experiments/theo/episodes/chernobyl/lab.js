// Things of the episode alone, one view per second:  node render.mjs --ep chernobyl --q part=lab,set=theo --stills 0,1,2 --cols 3 --cell 640 --dir lab
import * as THREE from 'three';
import { cel, part, emit } from '../../engine/mk/cel.js';
import { put } from '../../engine/mk/act.js';
import { THEO } from '../../engine/mk/theo.js';
import { MV } from '../../engine/mk/moves.js';
import { look } from '../../engine/stage.js';

const glow = T => { T.stick.halo(0.006, '#74F21E'); for (const g of T.stick.hm) emit(g, { k: 1, color: '#7DF228' }); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export default async K => {
  const { M, cam } = K, q = K.q, set = q.get('set') || 'theo', scene = new THREE.Scene(), ground = part(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), cel({ color: '#C9C2B4' })); scene.add(ground);
  const lit = { key: [0.45, 0.8, 0.5], lit: '#FFFFFF', shade: '#8C84B8', rim: 0, fog: { color: '#BFD8F4', from: 20, len: 60, k: 0.8 }, bg: '#4E9BE8' }, SETS = {};
  const views = (n, f) => { K.world('lab', { scene, reset: () => { M.light(lit); M.sun({ center: [0, 1, 0], size: 3 }); } }); K.in('lab'); for (let i = 0; i < n; i++) K.shot('v' + i, 1, c => f(i, c) || { blur: 0 }); };
  SETS.theo = async () => {
    const T = await K.cast(q.get('who') || 'atom'); scene.add(T.root); const C = [[25, 1.05, 5.4, 24], [0, 1.45, 2.9, 24], [35, 1.45, 2.9, 24], [180, 1.35, 3.2, 26], [90, 1.3, 3.2, 26], [-40, 1.5, 1.7, 26]];
    const P = { ...MV.stand, handL: [0.42, 0.86, 0.14], handR: [-0.42, 0.86, 0.14], elbowL: [1, 0, -0.5], elbowR: [-1, 0, -0.5], curlL: 0.8, curlR: 0.8 }, P2 = { ...MV.stand, handL: [0.52, 1.5, 0.28], elbowL: [1, -0.5, 0], curlL: 1, palmL: [-1, 0.1, 0.2], fingersL: [0, 1, 0.1], handR: [-0.62, 1.62, 0.1], elbowR: [-1, -0.4, -0.1], curlR: [0.7, 0, 1, 1, 1], palmR: [0.2, 0, 1], fingersR: [0, 1, 0] };
    views(C.length * 2, (i, c) => { const [yaw, y, d, fov] = C[i % C.length]; put(T, { yaw }, i < C.length ? P : P2); T.face({ ...THEO.smirk }).apply(c.t, {}); T.veins?.set({ grow: 1, k: +(q.get('k') ?? 1) }); if (T.h.asset.name === 'theo90') glow(T); look(cam, V(0, y, d), V(0, y - 0.02, 0), fov); });
  };
  await SETS[set]();
};
