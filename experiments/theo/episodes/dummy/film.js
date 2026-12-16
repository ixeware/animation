// Episode 2, "What If You Were the Training Dummy for 1,000 Superheroes?". The narration drives every cut (engine/film.js); the
// shots are in the section files, one per chapter of the script.
//   node render.mjs --ep dummy --q part=s00       build only these sections (their lines; the rest are grey cards)
import { Timeline } from '../../engine/film.js';
import { makeKit } from './kit.js';

const PARTS = ['s00_hook', 's01_nine', 's02_honor', 's03_hands', 's04_defective', 's05_nothere', 's06_hands', 's07_years', 's08_grad', 's09_picture', 's10_thousand', 's11_paragon', 's12_ordered'];
// sections that replay another section's frames (TL.frame at that section's time) load it too; its shots and sound stay out of the
// build's shot list and cues, so a check or a render of the section covers only its own lines
const NEEDS = { s09: ['s00'], s10: ['s00'], s11: ['s00'] };
export async function build(S, timing, q) {
  const TL = new Timeline(timing, { lead: 0.08 }), cues = [], K = makeKit(S, TL, cues, q), only = q.get('part');
  K.preps = [];
  const asked = only ? only.split(',') : null, deps = new Set(asked ? asked.flatMap(p => NEEDS[p] || []).filter(p => !asked.includes(p)) : []), hidden = new Set();
  for (const p of PARTS) {
    const k = p.slice(0, 3), dep = deps.has(k); if (asked && !asked.includes(k) && !dep) continue;
    const ids = new Set(TL.shots.map(s => s.id)), nc = cues.length;
    (await import(`./${p}.js`)).add(K);
    if (dep) { for (const s of TL.shots) if (!ids.has(s.id)) hidden.add(s.id); cues.length = nc; }
  }
  const made = new Set(TL.shots.map(s => s.id)), last = Math.max(0, ...TL.shots.map(s => s.t1));
  for (const l of TL.lines) if (!made.has(l.id)) TL.line(l.id, K.todo);      // lines without shots yet: a grey card with the line's number
  TL.finish();
  return { duration: only ? last : TL.duration, cues: cues.sort((a, b) => a.t - b.t), shots: only ? TL.shots.filter(s => made.has(s.id) && !hidden.has(s.id)) : TL.shots, frame: (t, f) => TL.frame(t, f),
    prepare: K.preps.length ? async snap => { for (const p of K.preps) await p(snap); } : null };
}
