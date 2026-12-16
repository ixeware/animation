// Episode 2, "What If You Were the Training Dummy for 1,000 Superheroes?". The narration drives every cut (engine/film.js); the
// shots are in the section files, one per chapter of the script.
//   node render.mjs --ep dummy --q part=s00       build only these sections (their lines; the rest are grey cards)
import { Timeline } from '../../engine/film.js';
import { makeKit } from './kit.js';

const PARTS = ['s00_hook', 's01_nine', 's02_honor', 's03_hands', 's04_defective', 's05_nothere', 's06_hands', 's07_years', 's08_grad'];
export async function build(S, timing, q) {
  const TL = new Timeline(timing, { lead: 0.08 }), cues = [], K = makeKit(S, TL, cues, q), only = q.get('part');
  for (const p of PARTS) if (!only || only.split(',').includes(p.slice(0, 3))) (await import(`./${p}.js`)).add(K);
  const made = new Set(TL.shots.map(s => s.id)), last = Math.max(0, ...TL.shots.map(s => s.t1));
  for (const l of TL.lines) if (!made.has(l.id)) TL.line(l.id, K.todo);      // lines without shots yet: a grey card with the line's number
  TL.finish();
  return { duration: only ? last : TL.duration, cues: cues.sort((a, b) => a.t - b.t), shots: only ? TL.shots.filter(s => made.has(s.id)) : TL.shots, frame: (t, f) => TL.frame(t, f) };
}
