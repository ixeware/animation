// Everybody in chapters 0 and I, by name: K.cast('atom') -> a figure { h, root, rig, pose, apply, at }.
import { makeTheo, THEO } from '../../engine/mk/theo.js';
import { sticker } from '../../engine/mk/sticker.js';
import { worn } from '../../engine/mk/worn.js';
import { makeSuitman, makeCrew, makeLimper, makeFreckle, makeOperator, makeWorker } from '../../engine/mk/cast/zone.js';
import { makeLucky, makeDoctor, makeColonel, makeLatch, makeVera, makeRoofman } from '../../engine/mk/cast/bosses.js';

import { makeNadia, makeLooter } from '../../engine/mk/cast/village.js';

const theo = (o, st = {}) => async (oo, M) => { const T = await makeTheo({ ...o, ...oo }); T.isTheo = true; sticker(M, T, st); return T; };
const SKIN = ['skin', 'hands'], COAT = { cloth: ['coat', 'pants', 'coatCollar', 'coatCuffL', 'coatCuffR'], skin: SKIN, coat: { hem: -0.09 } };
export const CAST = {
  atom: theo({ wear: 'tank' }, { color: '#B9F45A', band: 0.02, round: false }),      // ninety percent
  sweater30: theo({ wear: 'sweater', asset: 'theo30', bare: true }), sweater50: theo({ wear: 'sweater', asset: 'theo50' }), sweater70: theo({ wear: 'sweater', asset: 'theo70', loose: 0.7 }),      // the years between: his body fills the sweater
  trainee: async (o, M) => worn(await theo({ wear: 'whites' })(o, M), { cloth: ['jacket', 'pants', 'collar', 'cuffL', 'cuffR'], skin: ['arms'], seed: 4 }),
  yellow: async o => worn(await makeSuitman(o), { cloth: ['suit', 'pants'], ink: '#8A4E16', inkS: '#5A2E16', seed: 21, back: '07' }).grime(0.5),
  crew: async o => worn(await makeCrew(o.i || 0, o), { cloth: ['over', 'pants'], ink: '#2F3456', inkS: '#1D2039', seed: 31 + (o.i || 0) }).grime(0.42),
  // white clothes with folds and soot: how much, .grime(k)
  limper: async o => worn(await makeLimper(o), { ...COAT, seed: 7 }).grime(o.dirt ?? 0.8), freckle: async o => worn(await makeFreckle(o), { ...COAT, seed: 9 }).grime(o.dirt ?? 0.55),
  operator: async o => worn(await makeOperator(o), { cloth: ['dress', 'dressCollar'], skin: SKIN, ink: null, inkS: null, legs: false, pocket: false, arms: 1, seed: 5 }).grime(o.dirt ?? 0.3), worker: async o => worn(await makeWorker(o.i || 0, o), { cloth: ['outfit'], skin: ['skin'], seed: 11 + (o.i || 0) }).grime(o.dirt ?? 0.45),
  // the four who shut the door (nothing ever falls on Lucky: he has no soot), his sister, the men on the roof
  lucky: async o => worn(await makeLucky(o), { cloth: ['coat', 'pants', 'coatSkirt'], skin: SKIN, arms: 1, seed: 41 }).grime(0),
  doctor: async o => worn(await makeDoctor(o), { cloth: ['coat', 'coatSkirt'], skin: SKIN, legs: false, pocket: false, arms: 1, seed: 43 }).grime(o.dirt ?? 0.25),
  colonel: async o => worn(await makeColonel(o), { cloth: ['tunic', 'pants'], skin: SKIN, ink: '#5A4642', inkS: '#33242E', pocket: false, seed: 45 }).grime(o.dirt ?? 0.3),
  latch: async o => worn(await makeLatch(o), { cloth: ['shirt', 'pants'], skin: SKIN, ink: '#4E1E2A', inkS: '#2C1220', pocket: false, seed: 47 }).grime(o.dirt ?? 0.45),
  looter: async o => worn(await makeLooter(o.i || 0, o), { cloth: [['shirt', 'pants'], ['coat', 'pants', 'coatSkirt', 'shirt'], ['jacket', 'pants'], ['jacket', 'pants'], ['jacket', 'pants'], ['shirt', 'pants', 'vest']][(o.i || 0) % 6], skin: SKIN, ink: null, inkS: null, pocket: false, legs: false, seed: 61 + (o.i || 0) }).grime(o.dirt ?? 0.35), nadia: makeNadia, vera: makeVera, roofman: async o => worn(await makeRoofman(o.i || 0, o), { cloth: ['jacket', 'pants'], skin: ['skin'], ink: null, inkS: null, pocket: false, seed: 51 + (o.i || 0) }).grime(o.dirt ?? 0.5),
};
