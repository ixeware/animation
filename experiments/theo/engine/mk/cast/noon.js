// Number XII, Noon: two metres fifteen, white curls, a wide friendly smile, an open white robe with golden laurel, a black sash, bare feet.
//   const N = await makeNoon();  N.pose(P); N.F.set({...}); N.apply()
import { person, robe, muscles, hands, barefoot, curls, strip, Hair, dark, V, pleats } from '../wear.js';
import { laurel } from '../pattern.js';
import { lerp } from '../../util.js';

export const NC = { skin: '#EDBE97', shade: '#BC7F67', ink: '#24141A', line: '#B06C54', dark: '#6A332D', robe: '#F6F2F7', robeS: '#B6ABD3', gold: '#E2A83C', goldS: '#9C6540', kilt: '#F2E6CB', kiltS: '#BFAAA8', sash: '#322C3B', sashS: '#1C1826', hair: '#F4F1F8', hairS: '#A8A0C8' };
export async function makeNoon(o = {}) {
  const C = { ...NC, ...(o.C || {}) }, k = o.k ?? 0.96, T = await person('noon', { k, C, wide: o.wide, face: { ink: '#4A1F18', dark: '#1D1014', iris: '#C98A2E', ring: '#5A3014', brow: { h: 1.25, arch: 1.15, tail: 0.5, color: '#E9E4F0', line: 1.3, y: 1 }, lid: { w: 1.5, wing: 0.9, low: 0.8 }, lines: { fold: 0.9, cheek: 0.35, cleft: 1 }, crow: 0.9, nose: { side: 1, w: 1.15, shade: '#D79E7C' }, mouth: { w: 1.1 }, eyeGrow: 1.0, irisSize: 0.92, ...(o.face || {}) } });
  const mask = laurel();
  T.robe = robe(T, { color: C.robe, shade: C.robeS, gold: C.gold, goldS: C.goldS, mask, band: 0.066, v: { w: 0.115 }, kilt: { color: C.kilt, shade: C.kiltS }, sash: { color: C.sash, shade: C.sashS } });
  muscles(T, { legs: 1, back: 0, nip: 1, hair: null }); T.skinInk.done(); hands(T, { w: 1.2 }); barefoot(T);
  const K = T.hair = new Hair(T.F, { color: C.hair, shade: C.hairS, hi: '#FFFFFF', ink: C.ink, w: 0.0032 }), line = [[0, 44], [30, 40], [52, 26], [66, 6], [78, -2], [88, 8], [100, 14], [118, 0], [140, -16], [180, -26]];
  K.cap({ line, t: 0.014, ticks: 0 }); K.done(); curls(T, K, { line, n: 74, len: 0.105, w: 0.0165, t: 0.011, color: C.hair, shade: C.hairS, hi: '#FFFFFF', el: [-24, 88], roll: 1.5, outline: { color: '#3A3046' } });
  return T.done();
}
