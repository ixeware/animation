// The boy of chapters IV and V: dirty whites, the belt with its gauge, the small green light of his right hand; and Lyuba. Made once, however many chapters ask for them.
import * as kit from './kit.js';
import { makeVeins } from '../../engine/mk/veins.js';
import { Surf } from '../../engine/mk/skin.js';
import { halo } from '../../engine/mk/reactor.js';
import { makeWolf } from '../../engine/mk/wolf.js';
import { belt } from './belt.js';

const made = new WeakMap();
export async function thin(K) {
  if (made.has(K)) return made.get(K); const T = await K.cast('trainee', {}, 'trainee4'), GA = belt(T), ar = T.h.meshes.arms.geometry, was = ar.userData.rest; if (!was || was.length !== ar.attributes.aR.array.length) ar.userData.rest = Float32Array.from(ar.attributes.aR.array);
  const VN = makeVeins(T, { part: 'arms', surf: new Surf(T.h, 'arms'), roads: [{ pts: [['hand', 'R', 0.02, 0.05], ['hand', 'R', 0.36, -0.16], ['hand', 'R', 0.7, 0.04], ['hand', 'R', 1.0, -0.2]], w: 0.0052, d: 0, twigs: 2, tip: 0.8, jag: 0.004 }], seed: 5, size: 0.62 }); ar.userData.rest = was; void kit;
  const R = { T, GA, VN, HG: halo('#8CF02A', 0.5, 0), LY: makeWolf({ col: 'dark', s: 1.2, torn: true, seed: 1 }) }; made.set(K, R); return R;
}
