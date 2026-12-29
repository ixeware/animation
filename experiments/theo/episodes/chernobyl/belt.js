// The gauge on his belt: a green glass that shows how much of him is light by now.
import { THREE, V } from './kit.js';
import { makeGauge } from '../../engine/mk/zone.js';
import { fix } from '../../engine/mk/tailor.js';
import { Surf } from '../../engine/mk/skin.js';
import { webbing } from '../../engine/mk/body.js';
export function belt(T, part = 'jacket') {
  const GA = makeGauge(), J = T.h.rig, hip = J.H[J.i.hips]; fix(T, 'hips', GA.group, V(0.02, hip.y + 0.115, 0.205)); const jg = T.h.meshes[part].geometry, was = jg.userData.rest; jg.userData.rest = Float32Array.from(jg.attributes.aR.array); const Sf = new Surf(T.h, part), P = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, q = Sf.near(V(Math.sin(a) * 0.21, hip.y + 0.115, Math.cos(a) * 0.17), 0.3); if (q) P.push(q.p.clone()); }
  webbing(T.h, part, P, { name: 'belt', w: 0.036, t: 0.004, lift: 0.004, closed: true, n: 72, taut: 3, mat: { color: '#8A5638', shade: '#4E2E3A', at: 0.04 }, outline: { w: 0.0018, min: 0.8, max: 8 } }); jg.userData.rest = was; void THREE; return GA;
}
