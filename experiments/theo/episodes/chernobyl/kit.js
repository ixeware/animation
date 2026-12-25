// What the chapters of episode 4 share: his light, food in his fist, a picture's pixels as places in the world, a stage that hides everybody at every cut.
import { THREE, V, put, fit, alive, clamp, lerp, smooth, DEG, W, H } from '../asleep/kit.js';
import { emit } from '../../engine/mk/cel.js';
import { hold } from '../../engine/mk/gear.js';
import { look } from '../../engine/stage.js';
import { makeCucumber, makeFork } from '../../engine/mk/zone.js';
export * from '../asleep/kit.js';
export { film, frame, glide, turn } from '../../engine/mk/lens.js';
export { track, step, gaze, blinks } from '../../engine/mk/motion.js';

export const up = (t, a, b) => clamp((t - a) / (b - a)), ease = u => smooth(clamp(u));
export const GREEN = { line: '#74F21E', body: '#7DF228', light: '#8CF02A' };
// the green contour of the man who is ninety percent radiation; k: 0 nothing .. 1 as on the thumbnail .. 1.6 before a blow
export const glow = (T, k = 1, w = 0.006) => { T.stick.halo(k > 0.02 ? w * lerp(0.55, 1, clamp(k)) : 0, GREEN.line); for (const g of T.stick.hm || []) emit(g, { k: clamp(k, 0, 2), color: GREEN.body }); return T; };
// breakfast: a glowing cucumber on a fork in his fist
export function feast(T, { S = 'L', slide = 0.052, turn = 0, tilt = 0, lean = 0, rx = 0.105, r = 0.0075 } = {}) {
  const G = new THREE.Group(), F = makeFork(), C = makeCucumber({ rx, ry: rx * 0.65 }); G.add(F.group, C.group); C.group.position.set(0.0, F.tip ? F.tip.y + 0.004 : 0.13, 0.008); hold(T, S, G, { r, slide, turn, tilt, lean });
  return { group: G, fork: F, cuc: C, bites: n => { C.bites(n); return G; }, show: on => { G.visible = on !== false; C.group.visible = on !== 'fork'; return G; },
    // which way the cut face looks: deg round the fork (0: ahead of him); side -1: its bitten side is on the other end
    face: (deg = 0, side = 1) => { C.group.rotation.y = deg * DEG; C.group.scale.x = side; return G; } };
}
// a camera that does not move, and the place in the world that lies under a pixel of the picture (1671 x 941, the thumbnail) at a depth of d metres
export function still(cam, A) { const c = new THREE.PerspectiveCamera(A[6], W / H, 0.05, 900); look(c, V(...A.slice(0, 3)), V(...A.slice(3, 6)), A[6], A[7] || 0); c.updateMatrixWorld(true); c.at = (x, y, d) => { const t = Math.tan(c.fov * DEG / 2) * d; return V((x / 1671 * 2 - 1) * t * W / H, (1 - y / 941 * 2) * t, -d).applyMatrix4(c.matrixWorld); }; return c; }
// a place of the film: everything that may stand in it is put away at every cut, a shot shows what it needs
export function stage(K, name, { scene = new THREE.Scene(), light = null, things = [], reset = null, end = null, post = null } = {}) {
  const all = new Set(), P = { name, scene, all, on(T) { const r = T.root || T.group || T; if (!all.has(r)) all.add(r); if (!r.parent || (T.root && r.parent !== scene)) scene.add(r); r.visible = true; return T; }, add(...L) { for (const o of L) { const r = o.root || o.group || o; all.add(r); scene.add(r); } return P; } }; P.add(...things);
  K.world(name, { scene, reset: c => { for (const r of all) r.visible = false; light?.(c); reset?.(c, P); }, end, ...(post ? { post } : {}) }); return P;
}
// how far the mouth is open while somebody's own line is heard: s seconds since it began (one swing for every syllable, nothing between the words)
export const lips = (K, id, s) => { for (const [w, a, b] of K.line(id).words || []) if (s >= a - 0.02 && s < b) { const n = Math.max(1, (w.match(/[aeiouy]+/gi) || [1]).length); return 0.12 + 0.6 * Math.abs(Math.sin(Math.PI * clamp((s - a + 0.02) / (b - a)) * n)); } return 0; };
// the place on the ground under a thing, for its shadow on uneven sets
export const flat = v => V(v.x, 0, v.z);
void put; void fit; void alive;
