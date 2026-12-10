// Episode 1, "One Save Point", about nine minutes. The narration drives every cut (engine/film.js); the shots are in
// the section files, one per chapter of the script.
//   node render.mjs --ep ep01 --q part=s00,s01       build only these sections (their lines; the rest are grey cards)
import { Timeline } from '../../engine/film.js';
import { makeKit } from './kit.js';

const PARTS = ['s00_cold', 's01_zero', 's02_cheater', 's03_untouch', 's04_smooth', 's05_legend', 's06_psychic', 's07_friday', 's08_three', 's09_witness', 's10_listener', 's11_load612', 's12_notperfect', 's13_save', 's14_savewhat'];
export async function build(S, timing, q) {
  const TL = new Timeline(timing, { lead: 0.08 }), cues = [], K = makeKit(S, TL, cues, q), only = q.get('part');
  for (const p of PARTS) if (!only || only.split(',').includes(p.slice(0, 3))) (await import(`./${p}.js`)).add(K);
  const made = new Set(TL.shots.map(s => s.id)), last = Math.max(0, ...TL.shots.map(s => s.t1));
  for (const l of TL.lines) if (!made.has(l.id)) TL.line(l.id, K.todo);      // lines without shots yet: a grey card with the line's number
  TL.finish();
  return { duration: only ? last : TL.duration, cues: cues.sort((a, b) => a.t - b.t), shots: only ? TL.shots.filter(s => made.has(s.id)) : TL.shots, frame: (t, f) => TL.frame(t, f) };
}
