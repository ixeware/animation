// Two shots of the hook, made of pieces of the night shift seen from other places: asleep he has never lost, awake he has never won.
// A part of its own (--q part=teaser) because it needs the people of three chapters; the finished film takes its frames for "asleep" and "awake" of part hook.
import { D, aim, decay, ez, V, W, H, clamp, lerp, smooth } from './kit.js';
export default async K => {
  const cam = K.cam, S1 = await K.borrow(() => import('./c05a_shift.js')), S2 = await K.borrow(() => import('./c05b_shift.js')), S3 = await K.borrow(() => import('./c05c_shift.js')), [a, b] = K.cuts('a007', 0, 'Awake', 'end'), X7 = K.worlds.laundry ? 2.07 : 2.07;
  // the same nought stays where it is: LOST 0, then WON 0
  const nought = (g, c, word, col, s) => { const k = ez('out3', clamp(s / 0.12)), hop = 0.07 * decay(s, 9); g.save(); g.translate(W * 0.115, H * 0.78); D.brushText(g, word, 0, -196, 104, { font: 'Anton', fill: '#FFF6DE', line: '#1C1226', lw: 0.13, dry: 0.2, rot: -0.03, scale: lerp(1.5, 1, k), alpha: k, seed: 2 }); D.brushText(g, '0', 0, 30, 300, { font: 'Anton', fill: col, line: '#FFF6DE', lw: 0.06, dry: 0.4, rot: -0.03, scale: 1 + hop, seed: 3 }); g.restore(); };
  const over = (r, f) => ({ overlay: g => { r.overlay?.(g); f(g); } }), five = a / 5, four = b / 4;
  const win = (i, s, from, view, o = {}) => K.again('asleep' + (i + 1), i < 4 ? five : a - 4 * Math.round(five * 30) / 30, s, { from, ...o, view: (c, q, r) => { const v = view(c, q, r) || {}; return { ...v, ...over({ ...r, ...v }, g => nought(g, c, 'LOST', '#D8392F', i ? 9 : c.lt - 0.1)) }; } });
  win(0, S1.fan, 0.5, c => { aim(cam, [X7 - 0.62, 1.52, -0.7, X7 + 0.0, 1.12, -2.3, 40, 12], [X7 - 0.5, 1.44, -0.86, X7 + 0.02, 1.13, -2.3, 40, 7], c.u, { t: c.t, shake: 0.03 }); return { overlay: undefined }; }).say('a007', 0).cue(0, 'flurry');
  win(1, S1.jelly, 0.0, c => { aim(cam, [X7 + 1.5, 0.5, -3.1, X7 - 0.05, 1.16, -2.1, 52, 9], [X7 + 1.62, 0.52, -3.2, X7 - 0.05, 1.18, -2.1, 52, 5], c.u, { t: c.t, shake: 0.08 * decay(c.lt, 7) }); }).cue(0, 'impact_soft');
  win(2, S1.fingers, 0.02, () => ({}), { speed: 1.4 }).cue(0, 'fingers_stop');
  win(3, S2.snap, 0.27, c => { aim(cam, [5.2, 2.5, 13.9, 1.75, 1.05, 10.5, 50, 8], [5.6, 2.8, 14.2, 1.7, 1.05, 10.5, 52, 4], c.u, { t: c.t, shake: 0.12 * decay(c.lt - 0.08, 5) }); return { overlay: undefined }; }).cue(0.04, 'sonic_boom');
  win(4, S3.take, 3.98, c => { aim(cam, [14.6, 2.7, 14.4, 9.0, 1.7, 10.6, 52, 8], [15.4, 3.1, 14.7, 9.0, 1.8, 10.6, 54, 4], c.u, { t: c.t, shake: 0.14 * decay(c.lt, 5) }); }, { speed: 2 }).cue(0, 'impact');
  const lose = (i, s, from, cm, o = {}) => K.again('awake' + (i + 1), i < 3 ? four : b - 3 * Math.round(four * 30) / 30, s, { from, ...o, view: (c, q, r) => { aim(cam, cm[0], cm[1] || cm[0], c.u, { t: c.t, shake: 0.05 * decay(c.lt - 0.17, 9) }); return over(r, g => nought(g, c, 'WON', '#3E4A86', i ? 9 : c.lt - 0.04)); } });
  lose(0, S2.fall, 0.38, [[10.35, 0.62, 10.0, 10.35, 0.98, 6.42, 43, 0]]).cue(0.2, 'thud'); lose(1, S3.down1, 0, [[23.85, 0.62, 9.7, 23.85, 0.98, 6.2, 43, 0]]).cue(0.17, 'thud'); lose(2, S3.down2, 0, [[-8.85, 0.46, 7.0, -8.62, 0.82, 10.4, 43, 0]]).cue(0.17, 'thud'); lose(3, S3.down3, 0, [[4.7, 0.46, 9.2, 1.2, 0.82, 9.2, 43, 0]]).cue(0.17, 'thud');
};
