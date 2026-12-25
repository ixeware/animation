// Everybody in chapters 0 and I, by name: K.cast('atom') -> a figure { h, root, rig, pose, apply, at }.
import { makeTheo, THEO } from '../../engine/mk/theo.js';
import { sticker } from '../../engine/mk/sticker.js';
import { makeSuitman, makeCrew, makeLimper, makeFreckle, makeOperator, makeWorker } from '../../engine/mk/cast/zone.js';

const theo = (o, st = {}) => async (oo, M) => { const T = await makeTheo({ ...o, ...oo }); T.isTheo = true; sticker(M, T, st); return T; };
export const CAST = {
  atom: theo({ wear: 'tank' }, { color: '#B9F45A', band: 0.02, round: false }),      // ninety percent
  trainee: theo({ wear: 'whites' }),
  yellow: makeSuitman,
  crew: o => makeCrew(o.i || 0, o), limper: makeLimper, freckle: makeFreckle, operator: makeOperator, worker: o => makeWorker(o.i || 0, o),
};
