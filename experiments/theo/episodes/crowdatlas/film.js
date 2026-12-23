// Draws the sheets of the far crowd (engine/mk/crowdpics.js tells what is on them). Frame = ((person * sheets) + sheet) * 4 + pass; passes: the colours on white, on black,
// which way a spot faces, what the light from above reaches.   node tools/atlas.mjs   makes the pictures of assets/mk from them
import * as THREE from 'three';
import { mkStage } from '../../engine/mk/stage.js';
import { makeExtra, freeze } from '../../engine/mk/crowd.js';
import { cel, hullMat, SHADOW_LAYER } from '../../engine/mk/cel.js';
import { inkMat } from '../../engine/mk/ink.js';
import { COLS, act } from '../../engine/mk/looks.js';
import { SHEETS, VIEWS, CELL, GRID, PX, OVER } from '../../engine/mk/crowdpics.js';
import { look } from '../../engine/stage.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D2 = THREE.DoubleSide, RAD = Math.PI / 180;
export async function build(S) {
  const M = mkStage(S, { shadow: 4096 }), scene = new THREE.Scene(), extra = []; for (const n of COLS) extra.push(await makeExtra(n));
  const flat = cel({ color: '#ffffff', vcol: true, vown: true, side: D2, flat: true }), sun = cel({ color: '#ffffff', shade: '#000000', at: -2, side: D2 }), hm = hullMat({ w: 0.0026, min: 0.4, max: 3, color: '#20121A', smooth: true, wattr: true }), im = inkMat({ w: 0.0013, min: 0.8, max: 40, fade: 1 });
  const nrm = new THREE.ShaderMaterial({ side: D2, vertexShader: 'varying vec3 n; void main() { n = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: 'varying vec3 n; void main() { vec3 q = normalize( n ); if ( !gl_FrontFacing ) q = -q; if ( q.z < 0.0 ) q = normalize( vec3( q.xy, 0.0 ) ); gl_FragColor = vec4( q * 0.5 + 0.5, 1.0 ); }' });
  let who = -1, geo = [], sheet = -1, on = [];
  const lay = (i, s) => {
    if (who !== i) { for (const g of geo) { g.fill.dispose(); g.ink.dispose(); } who = i; sheet = -1; geo = Array.from({ length: 8 }, (_, row) => { act(extra[i], i, row).apply(); return freeze(extra[i].h); }); }
    if (sheet !== s) { sheet = s; scene.clear(); on = []; const [el, ...cells] = SHEETS[s], [w, h, foot] = CELL(el), [a, b] = GRID(el); cells.forEach(([row, v], k) => { const g = new THREE.Group(), f = new THREE.Mesh(geo[row].fill, flat), hu = new THREE.Mesh(geo[row].fill, hm), l = new THREE.Mesh(geo[row].ink, im); f.layers.enable(SHADOW_LAYER); l.renderOrder = 2; for (const o of [f, hu, l]) { o.frustumCulled = false; o.rotation.y = -VIEWS[v][0] * RAD; g.add(o); } g.rotation.x = el * RAD; g.position.set((k % a - (a - 1) / 2) * w, ((b - 1) / 2 - Math.floor(k / a)) * h - h / 2 + foot, 0); scene.add(g); on.push([f, hu, l]); }); }
  };
  const n = SHEETS.length, frame = (t, f) => {
    const q = f ?? Math.round(t * 30), pass = q % 4, s = Math.floor(q / 4) % n, i = Math.floor(q / 4 / n); lay(i, s); const el = SHEETS[s][0], a = -el * RAD, y = 0.93, z = 0.37;
    for (const [m, hu, l] of on) { m.material = pass < 2 ? flat : pass === 2 ? nrm : sun; hu.visible = l.visible = pass < 2; }
    M.light({ key: [0, y * Math.cos(el * RAD) - z * Math.sin(el * RAD), y * Math.sin(el * RAD) + z * Math.cos(el * RAD)], lit: '#ffffff', shade: '#ffffff', rim: 0, fog: { color: '#ffffff', from: 900, len: 1, k: 0 }, bg: ['#ffffff', '#000000', '#8080ff', '#ffffff'][pass] }); void a; M.sun({ center: [0, 0, 0], size: 5.4 });
    const fov = 4, dist = 1080 / (2 * PX(el) * OVER(el)) / Math.tan(fov * Math.PI / 360); look(S.camera, V(0, 0, dist), V(0, 0, 0), fov); return { post: { near: 1, far: 400, focus: dist, blur: 0, glow: null, vig: null, scene } };
  };
  const N = COLS.length * n * 4; return { duration: N / 30, shots: [{ name: 'atlas', t0: 0, t1: N / 30, n: 1, dur: N / 30 }], cues: [], frame };
}
