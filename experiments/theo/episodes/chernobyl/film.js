// Episode 4, "What If You Secretly Trained in CHERNOBYL for 10 YEARS?" (the drawn engine, engine/mk). Chapters 0 and I.
//   node render.mjs --ep chernobyl --q part=hook --stills 1,2     one chapter (its own clock from 0);  no part: the whole film
// Every chapter is a module: export default async K => { ...K.shot(...)... }. People and places are made when a chapter first asks for them.
import { mkStage } from '../../engine/mk/stage.js';
import { makeReel } from '../../engine/mk/reel.js';
import { CAST } from './people.js';
import { PLACES } from './places.js';

export const CHAPTERS = [['hook', () => import('./c00_hook.js')], ['night', () => import('./c01_night.js')], ['tails', () => import('./c02_tails.js')], ['wall', () => import('./c03_wall.js')], ['days', () => import('./c04_days.js')], ['ghost', () => import('./c05_ghost.js')]];
const LABS = [['lab', () => import('./lab.js')]];      // not in the film: --q part=lab,set=theo  things alone, one view per second
export async function build(S, timing, q) {
  const M = mkStage(S, { shadow: 3072 }), script = await (await fetch(new URL('./script.json', import.meta.url).href)).json(), K = makeReel({ S, M, timing, script, post: { blur: 0 } }), who = {}, where = {}, want = q.get('part') ? q.get('part').split('.') : null;
  M.aura = [0.5, 0.42]; K.q = q; K.cast = async (name, o = {}, key = name) => (who[key] ||= await CAST[name](o, M)); K.place = async (name, ...a) => (where[name] ||= await PLACES[name](K, ...a)); K.who = who;
  for (const [name, load] of [...CHAPTERS, ...LABS]) if (want ? want.includes(name) : !LABS.some(l => l[0] === name)) { K.part(name); await (await load()).default(K); }
  return K.done();
}
