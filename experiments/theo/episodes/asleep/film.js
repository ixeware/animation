// Episode 3, "What If You Were UNBEATABLE… But Only in Your SLEEP?" (the drawn engine, engine/mk).
//   node render.mjs --ep asleep --q part=hook --stills 1,2     one chapter (its own clock from 0);  part=hook.one  two of them;  no part: the whole film
// Every chapter is a module: export default async K => { ...K.shot(...)... }. People and places are made when a chapter first asks for them.
import { mkStage } from '../../engine/mk/stage.js';
import { makeReel } from '../../engine/mk/reel.js';
import { CAST } from '../../engine/mk/cast/index.js';
import { PLACES } from './places.js';

export const CHAPTERS = [['hook', () => import('./c00_hook.js')], ['bed', () => import('./c01_bed.js')], ['seven', () => import('./c02_seven.js')], ['iron', () => import('./c03_iron.js')], ['plan', () => import('./c04_plan.js')], ['shift', () => import('./c05a_shift.js')], ['shift2', () => import('./c05b_shift.js')], ['shift3', () => import('./c05c_shift.js')], ['robe', () => import('./c06_robe.js')], ['heavy', () => import('./c07_heavy.js')], ['june', () => import('./c08_june.js')], ['june2', () => import('./c08b_june.js')], ['night', () => import('./c09a_night.js')], ['night2', () => import('./c09b_night.js')], ['siege', () => import('./c10a_siege.js')], ['siege2', () => import('./c10b_siege.js')], ['siege3', () => import('./c10c_siege.js')], ['pocket', () => import('./c11a_pocket.js')], ['pocket2', () => import('./c11b_pocket.js')], ['pocket3', () => import('./c11c_pocket.js')], ['head', () => import('./c12_head.js')], ['half1', () => import('./c13a_half.js')], ['half2', () => import('./c13b_half.js')], ['half3', () => import('./c13c_half.js')], ['after', () => import('./c14_after.js')]];
// not in the film: --q part=look,place=laundry,cams=x;y;z;tx;ty;tz;fov|...   a place seen from one camera per second
const LABS = [['look', () => import('./look.js')], ['faces', () => import('./faces.js')], ['teaser', () => import('./c00m_teaser.js')], ['reflect', () => import('./reflect.js')], ['girls', () => import('./girls.js')]];      // teaser: the shots asleep and awake of the hook
export async function build(S, timing, q) {
  const M = mkStage(S, { shadow: 3072 }), script = await (await fetch(new URL('./script.json', import.meta.url).href)).json(), K = makeReel({ S, M, timing, script }), who = {}, where = {}, want = q.get('part') ? q.get('part').split('.') : null;
  K.q = q; K.cast = async (name, o = {}, key = name) => (who[key] ||= await CAST[name](o)); K.place = async (name, ...a) => (where[name] ||= await PLACES[name](K, ...a)); K.who = who;
  for (const [name, load] of [...CHAPTERS, ...LABS]) if (want ? want.includes(name) : !LABS.some(l => l[0] === name)) { K.part(name); await (await load()).default(K); }
  return K.done();
}
