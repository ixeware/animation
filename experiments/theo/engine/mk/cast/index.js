// Everybody by name: CAST.noon() -> a figure { h, root, rig, F, pose, apply, at }
import { makeNoon } from './noon.js';
import * as clock from './clock.js';
import { makeTheo, THEO } from '../theo.js';
const theo = o => async () => { const T = await makeTheo({ wear: 'pajamas', ...o }); T.headC = T.center.clone(); T.faceR = T.R / 0.105; T.isTheo = true; return T; };
export const CAST = { noon: makeNoon, theo: theo({}), theo6: theo({ kid: 1, asset: 'theo6', k: 1, R: 0.158 }), theo11: theo({ kid: 1, asset: 'theo11', k: 0.96, R: 0.168 }), one: clock.makeOne, twoa: clock.makeTwoA, twob: clock.makeTwoB, three: clock.makeThree, four: clock.makeFour, five: clock.makeFive, six: clock.makeSix, seven: clock.makeSeven, eight: clock.makeEight, nine9: clock.makeNine, ten: clock.makeTen, eleven: clock.makeEleven };
