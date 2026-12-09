// Timeline: the narration drives the cut. Every voice-over line owns a stretch of time (from just before it starts
// until just before the next one), and its shots split that stretch at fractions of the line or on spoken words.
// So when the voice is re-recorded or a line changes, every cut moves with it and nothing is re-timed by hand.
import { FPS, clamp } from './util.js';

const snap = t => Math.round(t * FPS) / FPS;
const norm = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');

export class Timeline {
  // timing: { duration, lines: [{ id, t0, t1, words: [[word, start, end], ...] }] } in seconds (tools/narration.py)
  constructor(timing, { lead = 0.08 } = {}) {
    this.lines = timing.lines.map(l => ({ ...l }));
    this.duration = snap(timing.duration);
    this.byId = new Map(this.lines.map(l => [l.id, l]));
    this.lines.forEach((l, i) => { l.cutIn = i === 0 ? 0 : snap(l.t0 - lead); });
    this.lines.forEach((l, i) => { l.cutOut = i + 1 < this.lines.length ? this.lines[i + 1].cutIn : this.duration; });
    this.shots = [];
  }
  // absolute time of a spoken word in a line: 'burrito', or 'the#2' for its second occurrence
  wordTime(id, spec) {
    const l = this.byId.get(id), [w, n = '1'] = spec.split('#');
    let k = 0;
    for (const [word, s] of l.words) if (norm(word) === norm(w) && ++k === +n) return s;
    throw new Error(`timeline: no word "${spec}" in line ${id} (${l.words.map(x => x[0]).join(' ')})`);
  }
  cutTime(l, c) {
    if (typeof c === 'number') return l.t0 + c * (l.t1 - l.t0);
    if (typeof c === 'string') return this.wordTime(l.id, c) - 0.05;
    if (c.after !== undefined) return l.t1 + c.after;
    if (c.at !== undefined) return l.t0 + c.at;
    if (c.before !== undefined) return l.cutOut - c.before;
    throw new Error('timeline: bad cut ' + JSON.stringify(c));
  }
  // line('l04', shotA, 'puddle', shotB, 'burrito', shotC): shots alternate with cut points
  line(id, ...parts) {
    const l = this.byId.get(id);
    if (!l) throw new Error('timeline: unknown line ' + id);
    const fns = parts.filter((_, i) => i % 2 === 0), cuts = parts.filter((_, i) => i % 2 === 1).map(c => snap(this.cutTime(l, c)));
    const edges = [l.cutIn, ...cuts, l.cutOut];
    fns.forEach((fn, i) => {
      if (edges[i + 1] - edges[i] < 1.5 / FPS) throw new Error(`timeline: shot ${fn.name} in ${id} is shorter than 2 frames`);
      this.shots.push({ id, fn, name: fn.name || `${id}_${i}`, t0: edges[i], t1: edges[i + 1], line: l });
    });
    return this;
  }
  finish() {
    this.shots.sort((a, b) => a.t0 - b.t0);
    this.shots.forEach((s, i) => { s.n = i + 1; s.dur = s.t1 - s.t0; });
    return this;
  }
  shotAt(t) { return this.shots.find(s => t >= s.t0 - 1e-6 && t < s.t1 - 1e-6) || this.shots[this.shots.length - 1]; }
  // absolute time of the start of a named shot (for sound cues)
  at(name, dt = 0) { const s = this.shots.find(x => x.name === name); if (!s) throw new Error('timeline: no shot ' + name); return s.t0 + dt; }
  frame(t, f) {
    const s = this.shotAt(t), lt = t - s.t0, l = s.line;
    const c = { lt, dur: s.dur, u: clamp(lt / s.dur), t, f, shot: s, line: l,
      // seconds from the start of this shot to a spoken word of its line / to the start and end of the speech
      word: spec => this.wordTime(l.id, spec) - s.t0, say0: l.t0 - s.t0, say1: l.t1 - s.t0 };
    return s.fn(c);
  }
}
