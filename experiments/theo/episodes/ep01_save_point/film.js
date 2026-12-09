// Episode 1, "One Save Point": the first minute. The narration drives every cut (engine/film.js).
//   node render.mjs --ep ep01_save_point --shots            one frame of every shot
//   node render.mjs --ep ep01_save_point --q part=hook      build only the cold open (faster while working on it)
import { Timeline } from '../../engine/film.js';

export async function build(S, timing, q) {
  const TL = new Timeline(timing, { lead: 0.08 }), cues = [], part = q.get('part'), shared = {};
  if (part !== 'scene1') await (await import('./hook.js')).addHook(S, TL, cues, q, shared);
  if (part !== 'hook') await (await import('./scene1.js')).addScene1(S, TL, cues, q, shared);
  TL.finish();
  const duration = part === 'hook' ? TL.byId.get('l10').cutIn : TL.duration;
  return { duration, cues: cues.sort((a, b) => a.t - b.t), shots: TL.shots, frame: (t, f) => TL.frame(t, f) };
}
