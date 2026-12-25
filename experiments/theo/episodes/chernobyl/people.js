// Everybody in chapters 0 and I, by name: K.cast('atom') -> a figure { h, root, rig, pose, apply, at }.
import { makeTheo, THEO } from '../../engine/mk/theo.js';
import { sticker } from '../../engine/mk/sticker.js';
import { worn } from '../../engine/mk/worn.js';
import { makeSuitman, makeCrew, makeLimper, makeFreckle, makeOperator, makeWorker } from '../../engine/mk/cast/zone.js';

const theo = (o, st = {}) => async (oo, M) => { const T = await makeTheo({ ...o, ...oo }); T.isTheo = true; sticker(M, T, st); return T; };
const SKIN = ['skin', 'hands'], COAT = { cloth: ['coat', 'pants', 'coatCollar', 'coatCuffL', 'coatCuffR'], skin: SKIN, coat: { hem: -0.09 } };
export const CAST = {
  atom: theo({ wear: 'tank' }, { color: '#B9F45A', band: 0.02, round: false }),      // ninety percent
  trainee: async (o, M) => worn(await theo({ wear: 'whites' })(o, M), { cloth: ['jacket', 'pants', 'collar', 'cuffL', 'cuffR'], skin: ['arms'], seed: 4 }),
  yellow: async o => worn(await makeSuitman(o), { cloth: ['suit', 'pants'], ink: '#8A4E16', inkS: '#5A2E16', seed: 21, back: '07' }).grime(0.5),
  crew: async o => worn(await makeCrew(o.i || 0, o), { cloth: ['over', 'pants'], ink: '#2F3456', inkS: '#1D2039', seed: 31 + (o.i || 0) }).grime(0.42),
  // white clothes with folds and soot: how much, .grime(k)
  limper: async o => worn(await makeLimper(o), { ...COAT, seed: 7 }).grime(o.dirt ?? 0.8), freckle: async o => worn(await makeFreckle(o), { ...COAT, seed: 9 }).grime(o.dirt ?? 0.55),
  operator: async o => worn(await makeOperator(o), { cloth: ['dress', 'dressCollar'], skin: SKIN, ink: null, inkS: null, legs: false, pocket: false, arms: 1, seed: 5 }).grime(o.dirt ?? 0.3), worker: async o => worn(await makeWorker(o.i || 0, o), { cloth: ['outfit'], skin: ['skin'], seed: 11 + (o.i || 0) }).grime(o.dirt ?? 0.45),
};
