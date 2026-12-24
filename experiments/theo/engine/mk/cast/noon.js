// Number XII, Noon: two metres fifteen, white curls, a wide friendly smile, an open white robe with golden laurel, a black sash, bare feet.
//   const N = await makeNoon();  N.pose(P); N.F.set({...}); N.apply()
import { person, pants, robe, muscles, hands, barefoot, curls, mane, spread, Hair } from '../wear.js';
import { laurel } from '../pattern.js';
import { lerp, clamp } from '../../util.js';

export const NC = { skin: '#EDBE97', shade: '#BC7F67', ink: '#24141A', line: '#B06C54', dark: '#6A332D', robe: '#F6F2F7', robeS: '#B6ABD3', gold: '#E2A83C', goldS: '#9C6540', kilt: '#F2E6CB', kiltS: '#BFAAA8', sash: '#322C3B', sashS: '#1C1826', hair: '#F4F1F8', hairS: '#A8A0C8' };
export async function makeNoon(o = {}) {
  const C = { ...NC, ...(o.C || {}) }, k = o.k ?? 0.96, T = await person('noon', { k, C, wide: o.wide, face: { ink: '#4A1F18', dark: '#1D1014', iris: '#C98A2E', ring: '#5A3014', brow: { h: 1.25, arch: 1.15, tail: 0.5, color: '#E9E4F0', line: 1.3, y: 1 }, lid: { w: 1.5, wing: 0.9, low: 0.8 }, lines: { fold: 0.9, cheek: 0.35, cleft: 1 }, crow: 0.9, nose: { side: 1, w: 1.15, shade: '#D79E7C' }, mouth: { w: 1.1 }, eyeGrow: 1.0, irisSize: 0.92, ...(o.face || {}) } });
  muscles(T, { legs: 1, back: 0, nip: 1, w: 1.6 }).done();
  T.robe = robe(T, { color: C.robe, shade: C.robeS, gold: C.gold, goldS: C.goldS, mask: laurel(), pitch: 0.5, band: 0.084, v: { w: 0.118 }, kilt: { color: C.kilt, shade: C.kiltS }, sash: { color: C.sash, shade: C.sashS }, sleeve: o.sleeve || {} });
  pants(T, { name: 'under', top: T.y.hip - 0.005 * k, low: T.y.knee - 0.16 * k, puff: [0.006, 0.03, 0.03], color: C.kilt, shade: C.kiltS, folds: 0 });
 hands(T, { w: 1.2 }); barefoot(T);
  // white waves: parted over the brow, over the ears, curling up at the ends
  const K = T.hair = new Hair(T.F, { color: C.hair, shade: C.hairS, hi: '#FFFFFF', ink: C.ink, w: 0.0032 }), line = [[0, 44], [30, 40], [52, 26], [66, 6], [78, -2], [88, 8], [100, 14], [118, 0], [140, -16], [180, -26]]; K.cap({ line, t: 0.012, ticks: 0 }); K.done();
  const HO = { w: 0.003, min: 1.2, max: 12, color: '#3A3048' }, tip = u => Math.pow(1 - u, 0.55) * (0.62 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.25 + 0.12)));
  const R = spread({ n: 62, el: [-18, 80], front: 24, back: 180, rows: 6, seed: 4, lenF: (a, e) => lerp(0.09, 0.17, clamp((e + 14) / 80)), dir: (a, e, r) => { const s = a < 0 ? -1 : 1, f = clamp(1 - Math.abs(a) / 80); return [s * lerp(0.1, 1.0, f), -0.7 + 0.4 * r(), 0.3 * f - 0.2 * (1 - f)]; } }).filter(([a, e]) => { const q = Math.abs(a); return q > 70 ? e > (q > 120 ? -22 : 10) : e > lerp(48, 12, q / 70); });
  for (const [a, e, l, d, w] of [[8, 60, 0.17, [0.9, -0.1, 0.8], 1.25], [-8, 60, 0.17, [-0.9, -0.1, 0.8], 1.25], [20, 52, 0.16, [0.9, -0.4, 0.6], 1.2], [-20, 52, 0.15, [-0.9, -0.4, 0.6], 1.2], [36, 40, 0.14, [0.8, -0.6, 0.4], 1.1], [-36, 40, 0.14, [-0.8, -0.6, 0.4], 1.1], [14, 74, 0.2, [1, 0.1, 0.5], 1.3], [-14, 74, 0.2, [-1, 0.1, 0.5], 1.3]]) R.push([a, e, l, d, w]);
  T.locks1 = mane(T, K, { roots: R, w: 0.031, t: 0.014, wave: [0.013, 1.0], color: C.hair, shade: C.hairS, strand: ['#9A92BC', 2, 0.1], prof: tip, n: 7, seg: 14, hold: [0.85, 0.4], comb: { out: 0.55, grav: 0.22, lift: 0.02 }, seed: 6, wide: false, weight: 0.5, drag: 5, outline: HO });
  curls(T, K, { line, n: 46, len: 0.085, w: 0.018, t: 0.011, color: C.hair, shade: C.hairS, hi: '#FFFFFF', el: [-24, 86], roll: 1.9, out: 1.1, outline: HO });
  return T.done();
}
