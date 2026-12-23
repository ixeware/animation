// Everybody by name: CAST.noon() -> a figure { h, root, rig, F, pose, apply, at }
import { makeNoon } from './noon.js';
import * as clock from './clock.js';
import * as night from './night.js';
import * as extras from './extras.js';
import * as town from './town.js';
import { makePilot } from '../pilot.js';
import { makeTheo, THEO } from '../theo.js';
const theo = o => async () => { const T = await makeTheo({ wear: 'pajamas', ...o }); T.headC = T.center.clone(); T.faceR = T.R / 0.105; T.isTheo = true; return T; };
export const CAST = { noon: makeNoon, theo: theo({}), theoDay: theo({ wear: null }), theo6: theo({ kid: 1, asset: 'theo6', k: 0.84, R: 0.142 }), theo11: theo({ kid: 1, asset: 'theo11', k: 0.96, R: 0.168 }), one: clock.makeOne, twoa: clock.makeTwoA, twob: clock.makeTwoB, three: clock.makeThree, four: clock.makeFour, five: clock.makeFive, six: clock.makeSix, seven: clock.makeSeven, eight: clock.makeEight, nine9: clock.makeNine, ten: clock.makeTen, eleven: clock.makeEleven,
  june: night.makeJune, june25: night.makeJune25, boxer: night.makeBoxer, sumoxl: night.makeSumoXL, sumo: night.makeSumo, fencer: night.makeFencer, texas: night.makeTexas, ninja: night.makeNinja, brick: night.makeBrick, mother: night.makeMother, tourist: extras.makeTourist, racer: extras.makeRacer, walker: extras.makeWalker, student: extras.makeStudent, fireman: extras.makeFireman, baker: extras.makeBaker, pilot: makePilot, trucker: town.makeTrucker, neighbour: ({ body, ...o }) => town.makeNeighbour(body, o), ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(i => ['bro' + (i + 1), o => night.makeBro(i, o)])) };
