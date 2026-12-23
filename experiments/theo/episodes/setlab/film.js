// The set lab: a place from any camera, one per second of "time".
//   node render.mjs --ep setlab --stills 0,1 --q "set=arena&cams=0:1:6:0:2:0:40;0:30:20:0:0:0:50&feel=hum&crater=1&off=9"
import * as THREE from 'three';
import { mkStage } from '../../engine/mk/stage.js';
import { makeArena, FLOORS } from '../../engine/mk/arena.js';
import { aim } from '../../engine/mk/act.js';
import { SIM, simReset } from '../../engine/mk/soft.js';
import * as SETS from '../../engine/mk/sets.js';

export async function build(S, timing, q) {
  const M = mkStage(S, { shadow: 3072 }), cam = S.camera, sc = new THREE.Scene(), set = q.get('set') || 'arena', cams = (q.get('cams') || '0:1.2:7:0:3:-20:45').split(';').map(c => c.split(':').map(Number)), num = (k, d) => (q.has(k) ? +q.get(k) : d);
  let draw = () => ({}), names = cams.length;
  if (set === 'arena') { const A = await makeArena({ people: q.get('people') !== '0' }); sc.add(A.group); sc.userData.cull = A.people?.cull; globalThis.ARENA = A;
    draw = t => { SETS.noonLight(M); M.sun({ center: [0, 2, 0], size: num('sun', 26) }); A.reset(); const k = num('ring', 0), c = num('crater', 0); if (k) A.floor.pose(FLOORS.flat, FLOORS.ring, k); if (c) A.floor.pose(FLOORS.ring, FLOORS.crater, c); if (q.has('off')) A.ruin(q.get('off') === 'all' ? 1 : q.get('off').split('.').map(Number)); if (q.has('lid')) A.roof(9, num('lid', 0)); A.update(t, { feel: q.get('feel') || 'calm', sway: num('sway', 0) }); return {}; }; }
  else { const P = await SETS[set](sc, M, q); draw = t => P.draw(t); }
  const frame = t => { const i = Math.min(cams.length - 1, Math.floor(t + 1e-6)), c = cams[i]; simReset(); SIM.key = 's' + i; SIM.i = 0; SIM.t = t; const r = draw(t, i, c) || {}; aim(cam, c); return { post: { near: 0.05, far: 700, focus: Math.hypot(c[0] - c[3], c[1] - c[4], c[2] - c[5]), blur: 0, glow: [0.25, 0.94], vig: [0.16, '#3A1E30'], scene: sc, ...r } }; };
  return { duration: names, shots: [{ name: set, t0: 0, t1: names, n: 1, dur: names }], cues: [], frame };
}
