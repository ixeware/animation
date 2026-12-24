// The tools of chapter XI: the shop in the morning of the last day, the bedroom of ten years ago, the drum with a boy in it who is awake, what lies in a pocket.
//   const Q = await pocketOf(K)    Q.day({...}) first in every shot of the shop;  Q.night({...}) first in every shot of the bedroom;  Q.noon(c, at, pose, face, k) as big as somebody is afraid
import { actors, V, EX } from './kit.js';
import { AWAKE } from './c12_ring.js';
import { berthaOf } from './c07_bertha.js';
import { makeBuzzHole } from '../../engine/mk/siege.js';
import { makeSlip, makePajama, makePen, makeNotes, makeStopwatch, makeTumbler, LAST, NOTES, BLUE, pinkBg, stopwatch } from '../../engine/mk/pocket.js';
import { makeTicket, makeWad, makeSock } from '../../engine/mk/wash.js';

export { AWAKE, LAST, NOTES, BLUE, pinkBg, stopwatch };
export async function pocketOf(K) {
  if (K.pocketKit) return K.pocketKit;
  const VO = await K.place('void'), PS = await K.place('street'), P = await K.place('laundry'), PH = await K.place('home'), { L, X } = P, { R, T: TN, B, Y0 } = PH, XH = PH.X, cam = K.cam, WD = await berthaOf(K); K.berthaWrap();
  const T = await K.cast('theo'), TD = await K.cast('theoDay'), T6 = await K.cast('theo6'), T11 = await K.cast('theo11'), J = await K.cast('june'), M = await K.cast('mother'), N = await K.cast('noon'), HOLE = makeBuzzHole();
  N.tied = await K.cast('noon', { sleeve: { w: [0.017, 0.09], bag: 0.06, to: 1.32, drop: 0.55 } }, 'noonTied');
  const Q = { VO, PS, P, PH, L, X, R, TN, B, Y0, XH, cam, WD, T, TD, T6, T11, J, M, N, HOLE, X7: 2.07, A: actors(K, P), AH: actors(K, PH), AS: actors(K, PS), AV: actors(K, VO) };
  // the shop on the last morning: the sun comes in through the window, number seven has a hole where its buzzer was
  Q.day = (o = {}) => { P.light('day', { key: [-0.38, 0.62, 0.7], lit: '#FFF2DC', shade: '#9A8AC2', ...o }); L.clock(9, 0); L.dryer(7).set({ on: 0 }); L.jar.fill(9); P.on(HOLE); HOLE.at([Q.X7 + 0.2, 1.545, -3.585], { k: 1 }); return Q; };
  Q.clear = (...keep) => { for (const k of ['cot', 'table', 'piles', 'board', 'signs']) if (!keep.includes(k)) L[k].visible = false; if (!keep.includes('bin')) L.bin.group.visible = false; if (!keep.includes('carts')) for (const g of L.carts) g.visible = false; };
  // the shop at night, by the lamp of number seven
  Q.lamp = (k = 1, o = {}) => { P.light('dark', { key: [0.3, 0.6, 0.74], lit: '#B4ACE8', shade: '#574D9A', rim: k > 0 ? { pos: [Q.X7, 1.05, -3.3], r: 6.0, color: '#C88A4E', at: [-1, 0.06], mix: 0.14, k: 0.9 * k } : 0, ...o }); L.lamps(0); L.clock(2, 0); L.dryer(7).set({ on: 1 }); return Q; };
  // the bedroom: two in the morning, ten years ago
  Q.night = (o = {}) => { PH.light('night', o); R.clock(2, 0); return Q; };
  Q.noon = (c, at, pose, face, k = 1.6, o = {}) => Q.AH.noon(c, N, at, pose, face, { k, ...o });
  // her side of the bed may be moved for one shot
  { const W = K.worlds.home, r0 = W.reset, b0 = R.bedside.position.clone(); W.reset = c => { r0(c); R.bedside.position.copy(b0); }; }
  // how he looks out of a drum: the room behind the glass, the back of the drum away
  Q.inDrum = (o = {}) => { P.light('day', { key: [-0.2, 0.35, -0.9], lit: '#FFF6E8', shade: '#8E82BE', rim: 0, ...o }); L.clock(9, 0); L.walls.back.visible = false; Q.clear(); for (const q of Object.values(L.dryers)) q.group.visible = false; WD.see(0); WD.back.visible = false; };
  Q.AWAKE = { ...AWAKE, hurt: 1, browIn: 0.27, browOut: 0.31, lid: 0.42, mouthC: -0.02, mouthW: 0.11 };
  Q.head = F => (F.skull ? V(0, 0, 0).applyMatrix4(F.skull.matrixWorld) : F.at('head'));
  // the kind smile of a very large man who bends down to a child
  Q.KIND = { ...EX.kind, smile: 1.1, open: 0.25, gaze: [0, 4] };
  Q.watchOn = stopwatch;
  Q.props = { slip: () => (Q._slip ||= makeSlip({ lines: LAST })), paj: () => (Q._paj ||= makePajama()), pen: () => (Q._pen ||= makePen()), notes: () => (Q._notes ||= makeNotes({ n: 1200 })), watch: () => (Q._watch ||= makeStopwatch()), tumbler: () => (Q._tum ||= makeTumbler()), wad: i => ((Q._wads ||= {})[i] ||= makeWad({ seed: i + 1 })), ticket: no => ((Q._tick ||= {})[no] ||= makeTicket({ no })), sock: () => (Q._sock ||= makeSock({ k: 1.25 })), note: i => ((Q._note ||= {})[i] ||= makeSlip({ note: NOTES[i], seed: i + 3 })) };
  return (K.pocketKit = Q);
}
