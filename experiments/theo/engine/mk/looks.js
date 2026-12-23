// Forty people for the stands: the ten bodies of crowd.js, each in four sets of skin, hair and clothes; and what they do there. The pictures of the far crowd
// (episodes/crowdatlas) and the models of the near one (spectators.js) are made from the same list, so that a person looks the same near and far.
//   COLS[i]  the name of person i (a key of FOLK);  act(e, i, row)  puts the extra e = person i into the pose and the face of row FEELS[row]
import { FOLK, FEEL, pose as seatPose } from './crowd.js';

// skin, hair colour, clothes (as in FOLK: one colour per region of the garment), whose haircut
const G = '#C9A25C', SETS = {
  b: { c1: [['#A8694B', '#743F32'], '#1F1A20', ['#C9892F']], c2: [['#F1C7A4', '#C08E76'], '#C9793F', ['#8C3A3A', '#EFE6D4', G, G, G, '#8C3A3A']], c3: [['#D59A72', '#955D47'], '#4A3A34', ['#5A6E4E', '#E9E2D4', '#7E7A86', '#26252F', '#2F2E3A']], c4: [['#F2C8A6', '#C49079'], '#8A5A34', ['#B9A14A', '#6A4A7C']], c5: [['#8A5238', '#5C3128'], '#1C181E', ['#D9B48A', '#7C2430']],
    c6: [['#C98A64', '#8E5844'], '#5A2E22', ['#3F6F8E', '#4A3348', '#F0E4D2', G, '#4A3348', G, G, '#F0E4D2']], c7: [['#F3D0AC', '#C6967C'], '#E0B45A', ['#A3527A', '#7A5A3C']], c8: [['#EDBB96', '#B77E66'], '#9A948E', ['#4B5E8C', '#3A3544']], c9: [['#F0C8A8', '#BE8E78'], '#6B4A2E', ['#3B4A44', '#241C28', '#F0EAE0', '#241C28', '#241C28', '#241C28', '#E9B44C', '#F0EAE0']], c10: [['#B87A58', '#80503E'], '#241C22', ['#C46A4A', '#E9DEC8']] },
  c: { c1: [['#F0C6A2', '#C0907A'], '#B98A4A', ['#3F5A78'], 'c5'], c2: [['#8A5238', '#5C3128'], '#1C181E', ['#3F5F52', '#F1E2C8', G, G, G, '#3F5F52'], 'c8'], c3: [['#8F5A40', '#5F352B'], '#CFCBD0', ['#6B4A3A', '#EFE6D4', '#8C3A3A', '#3A2A2A', '#40302E'], 'c8'], c4: [['#E7B48E', '#AE7560'], '#3B2A22', ['#5A4A3E', '#4E8A8C'], 'c9'], c5: [['#F4D3B2', '#C89A80'], '#2C2430', ['#2E2F45', '#D96B3F'], 'c4'],
    c6: [['#8E563C', '#5E3429'], '#1B161C', ['#C98A3F', '#5A3A2E', '#F3E8D6', '#7C2430', '#5A3A2E', '#7C2430', '#7C2430', '#F3E8D6']], c7: [['#B87A58', '#80503E'], '#241C22', ['#D9A441', '#3A3A52'], 'c6'], c8: [['#7A4A34', '#4E2A23'], '#1E1A20', ['#D8C9A8', '#4A3A34']], c9: [['#9A6246', '#683C30'], '#1A161C', ['#E9DFCB', '#2A2330', '#F6F0E6', '#2A2330', '#2A2330', '#7C2430', '#2A2330', '#F6F0E6'], 'c4'], c10: [['#7E4C36', '#522C24'], '#19151B', ['#E3B23C', '#3F4A6A'], 'c7'] },
  d: { c1: [['#CE9068', '#8E5A46'], '#8C8A92', ['#5C6B4A'], 'c3'], c2: [['#F3D0AC', '#C6967C'], '#D9A648', ['#6A5A86', '#E9DFCB', G, G, G, '#6A5A86'], 'c5'], c3: [['#F0C8A8', '#BE8E78'], '#6A5140', ['#4E6A7E', '#F0EAE0', '#C98A3F', '#2E3A48', '#33404E'], 'c1'], c4: [['#6E4230', '#452620'], '#191519', ['#2F3B52', '#D9D2C4']], c5: [['#CF9468', '#925E48'], '#3A2620', ['#6B5A48', '#3E7A8C']],
    c6: [['#F4D2B4', '#C99C84'], '#D8B068', ['#5E7A5A', '#2F3A34', '#F0E4D2', G, '#2F3A34', G, G, '#F0E4D2'], 'c7'], c7: [['#F0C7A6', '#C08F78'], '#8E8A92', ['#8C4A4A', '#C9BBA4'], 'c6'], c8: [['#F0C29E', '#BC866E'], '#B4622E', ['#3F6B58', '#2C2A36'], 'c2'], c9: [['#E5B28C', '#AC745E'], '#7A4A2C', ['#2F3F66', '#1C2338', '#F0EAE0', '#1C2338', '#1C2338', '#1C2338', G, '#F0EAE0'], 'c1'], c10: [['#F6D8BC', '#CDA088'], '#C46A3A', ['#6FA08E', '#5A4A6A'], 'c7'] },
};
const BODIES = Object.keys(SETS.b); export const COLS = [...BODIES]; for (const [k, S] of Object.entries(SETS)) for (const n of BODIES) { const [skin, hair, pal, cut] = S[n], s = FOLK[n]; FOLK[n + k] = { ...s, body: n, skin, do: cut ? FOLK[cut].do : s.do, face: { ...s.face, brow: { ...s.face.brow, color: undefined } }, hair: { ...s.hair, color: hair, hi: undefined, shade: undefined }, pal: { ...s.pal, outfit: pal } }; COLS.push(n + k); }

// what a row of the picture is, and in which ways it is done; on: on the bench (behind the middle of the step) or on the feet (before it)
export const FEELS = ['calm', 'awe', 'cheer', 'shield', 'shock', 'hum', 'heart', 'duck'];
const DO = { calm: [['sit', 'calm'], ['arms', 'stern'], ['sit', 'amused'], ['lean', 'calm']], awe: [['lean', 'awe'], ['stand', 'awe'], ['sit', 'awe']], cheer: [['cheer', 'shout'], ['cheer', 'laugh']], shield: [['shield', 'wince'], ['duck', 'wince'], ['shield', 'fear']], shock: [['head', 'shock'], ['mouth', 'shock'], ['cheeks', 'fear'], ['head', 'shock']], hum: [['sit', 'hum'], ['hands', 'hum']], heart: [['heart', 'hum'], ['heart', 'hum']], duck: [['duck', 'wince']] };
FEEL.hum = { close: 1, browUp: 0.5, smile: 0.25, press: 0.4 };
export const STANDS_UP = new Set(['head', 'mouth', 'cheer', 'stand', 'heart']);
const which = (i, row) => { const D = DO[FEELS[row]], k = i % 10, v = Math.floor(i / 10); return [...D[(k * 3 + row + v) % D.length], ((k * 7 + v * 3) % 5) / 4, k]; };
export const back = (i, row) => (STANDS_UP.has(which(i, row)[0]) ? -0.05 : 0.1);      // how far behind the middle of the step
export function act(e, i, row) {
  const [ps, fe, r, k] = which(i, row), d = e.rig.dim, X = ps === 'hands' || ps === 'heart' ? { ...seatPose(e.rig, ps === 'heart' ? 'stand' : 'sit', r) } : { ...seatPose(e.rig, ps, r) };
  if (ps === 'heart') Object.assign(X, { handR: [0.05, d.shoulderY - 0.17, 0.2], palmR: [0.1, 0, -1], fingersR: [0.9, 0.3, 0], elbowR: [-0.8, -0.6, 0.1], curlR: 0.1 }); if (fe === 'hum') X.head = [6, 0, (k % 2 ? 1 : -1) * 7];
  if ((k === 5 || k === 6) && !STANDS_UP.has(ps)) Object.assign(X, { footL: [0.07, d.ankle, X.footL[2]], footR: [-0.07, d.ankle, X.footL[2] - 0.03], footRotL: [0, 3, 0], footRotR: [0, -3, 0], kneeL: [0.04, 0, 1], kneeR: [-0.04, 0, 1] });      // in a skirt: the knees together
  e.pose(X); e.F.set({ gaze: [0, 0], ...FEEL[fe] }); return e;
}
