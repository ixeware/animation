// The reel of an episode: shots one after another, each in a place (a world), lines of the voice, cues for the sound.
//   const K = makeReel({ S, M, timing, script });
//   K.world('arena', { scene, reset(c), end(c), post });   K.in('arena');
//   K.shot('blow', K.D('a001') + 2, c => { ...; return { focus, blur, overlay } }).say('a001', 0.1).cue(1.9, 'impact');
//   return K.done();
// c: { t, lt (seconds in the shot), i (frame in the shot), dur, u (0..1), left }. Cloth and hair follow from frame to frame: when a frame is
// asked out of turn the shot is played from its beginning first (without the picture: SIM.dry).
import * as THREE from 'three';
import { LIGHT, OWNED } from './cel.js';
import { SIM, simReset } from './soft.js';
import { remember } from './touch.js';
import { project } from '../stage.js';
import { FPS, clamp } from '../util.js';

export function makeReel({ S, M, timing = {}, script = null, post = {} }) {
  const cam = S.camera, shots = [], cues = [], worlds = {}, K = { S, M, cam, worlds, V: (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z) }; let n = 0, now = null, part = '';
  // ---- the voice: real times where a take was chosen, else a reading at the measured pace -----------------------------------------------------------
  const L = new Map(((script && script.lines) || []).map(l => [l.id, l])), memo = new Map(), real = timing.lines || {};
  const guess = id => { const l = L.get(id); if (!l) throw new Error('no such line: ' + id); let t = 0.05; const words = l.text.replace(/\[[^\]]*\]/g, ' ').trim().split(/\s+/).map(w => { const a = t, len = 0.12 + 0.047 * w.replace(/[^A-Za-z0-9']/g, '').length; t += len + (/[.!?]["”]?$/.test(w) ? 0.34 : /[,;:…]$/.test(w) ? 0.17 : 0); return [w, a, a + len]; }); return { dur: words[words.length - 1][2] + 0.08, words, guess: true }; };
  K.line = id => { if (!memo.has(id)) memo.set(id, real[id] || guess(id)); return memo.get(id); };
  K.D = id => K.line(id).dur;      // how long it lasts
  K.word = (id, w, k = 0) => { const W = K.line(id).words || [], s = String(w).toLowerCase().replace(/[^a-z0-9']/g, ''), j = typeof w === 'number' ? w : W.map((x, i) => [x[0].toLowerCase().replace(/[^a-z0-9']/g, ''), i]).filter(x => x[0] === s)[k]?.[1]; if (j === undefined || !W[j]) throw new Error(`no word ${w} in ${id}`); return W[j][1]; };      // when a word begins: its number, or the word itself (k: which of several)
  // lengths of the shots of one line, cut at its words: K.cuts('a004', 0, 'takes', "You'd", 'end')   word#1: its second use; +0.2 / -0.2 after it; end: with the silence
  K.cuts = (id, ...marks) => { const t = marks.map(m => { if (typeof m === 'number') return m; const [, w, k, d] = m.match(/^(.*?)(?:#(\d+))?([+-][\d.]+)?$/); return (w === 'end' ? K.D(id) + K.quiet(id) + 0.3 : K.word(id, w, +(k || 0)) - 0.05) + +(d || 0); }); return t.slice(1).map((b, i) => Math.max(2 / FPS, b - t[i])); };
  K.quiet = id => L.get(id)?.quiet_after || 0;
  // ---- places -------------------------------------------------------------------------------------------------------------------------------------------
  K.world = (name, w) => (worlds[name] = { name, ...w }); K.in = name => { if (!worlds[name]) throw new Error('no world ' + name); now = name; return K; }; K.part = name => { part = name; return K; };
  // ---- shots ---------------------------------------------------------------------------------------------------------------------------------------------
  K.shot = (name, dur, fn, o = {}) => { const k = Math.max(1, Math.round(dur * FPS)), s = { name, f0: n, t0: n / FPS, t1: (n + k) / FPS, n: shots.length + 1, dur: k / FPS, fn, w: o.w || now, part, ...o }; shots.push(s); n += k; const q = { say: (id, dt = 0) => { cues.push({ t: s.t0 + dt, name: 'voice', id }); return q; }, cue: (dt, nm, a = {}) => { cues.push({ t: s.t0 + dt, name: nm, shot: s.name, ...a }); return q; }, s }; return q; };
  // the shots of another chapter without putting them into the film: const S1 = await K.borrow(() => import('./c05a_shift.js')) -> { fan: {...}, jelly: {...} }
  K.borrow = async load => { const keep = [shots.splice(0), cues.splice(0), n, now]; n = 0; await (await load()).default(K); const r = Object.fromEntries(shots.map(s => [s.name, s])); shots.length = cues.length = 0; shots.push(...keep[0]); cues.push(...keep[1]); [, , n, now] = keep; return r; };
  // a piece of such a shot, seen anew: from its second `from` on; view(c, q, r) sets another camera and gives other options for the picture
  K.again = (name, dur, s, { from = 0, speed = 1, view } = {}) => K.shot(name, dur, c => { const lt = from + c.lt * speed, q = { ...c, lt, i: Math.round(lt * FPS), dur: s.dur, u: clamp(lt / Math.max(1e-6, s.dur - 1 / FPS)), left: s.dur - lt, s }, r = s.fn(q) || {}; return view ? { ...r, ...(view(c, q, r) || {}) } : r; }, { w: s.w, ...(s.sim === undefined ? {} : { sim: s.sim }) });
  K.cue = (t, name, o = {}) => cues.push({ t, name, ...o }); K.now = () => n / FPS; K.px = (p, c = cam) => project(p.isVector3 ? p : new THREE.Vector3(...p), c); K.mode = m => LIGHT.uMode.value.set(m, 0.055, 0.3, 0);
  const POST = { near: 0.06, far: 700, focus: 3, blur: 0, range: 0.1, glow: [0.3, 0.93], vig: [0.18, '#3A1E30'], ...post }, last = { n: -1, i: -1 };
  const once = (s, i) => { const lt = i / FPS, c = { t: (s.f0 + i) / FPS, f: s.f0 + i, lt, i, dur: s.dur, u: clamp(lt / Math.max(1e-6, s.dur - 1 / FPS)), left: s.dur - lt, s }, w = worlds[s.w]; simReset(); SIM.tick++; SIM.key = s.n + s.name; SIM.i = i; SIM.t = c.t; K.t = c.t; K.mode(0); M.sunDepth = undefined; for (const T of OWNED) T.lightFrom(null); OWNED.clear(); K.c = c; w?.reset?.(c); const r = s.fn(c) || {}; w?.end?.(c, r); return [c, r, w]; };
  // every frame twice: where does everybody stand? then for good, with arms and cloth that keep off the others (touch.js)
  const run = (s, i) => { SIM.near = SIM.free = null; if (s.touch === false || SIM.raw) return once(s, i); const dry = SIM.dry; SIM.frozen = SIM.dry = true; const [, r, w] = once(s, i); SIM.frozen = false; SIM.dry = dry; const sc = r.scene || w?.scene; if (sc && !r.blank) { remember(sc); SIM.free = SIM.solver; } const q = once(s, i); SIM.free = null; return q; };
  // once for a shot: its camera at a few moments, for those who have to know how close it will come (SIM.ahead: the stands). begin(), look(camera, scene), done()
  let seen = -1; const ahead = s => { if (seen === s.n || !SIM.ahead.size) return; seen = s.n; const dry = SIM.dry, m = Math.round(s.dur * FPS) - 1; SIM.near = SIM.free = null; SIM.frozen = SIM.dry = true; for (const q of SIM.ahead) q.begin(s); for (const u of [1, 0.84, 0.67, 0.5, 0.33, 0.16, 0]) { const [, r, w] = once(s, Math.round(u * m)), sc = r.scene || w?.scene; if (!r.blank && sc) for (const q of SIM.ahead) q.look(cam, sc); } for (const q of SIM.ahead) q.done(); SIM.frozen = false; SIM.dry = dry; };
  const frame = (t, f) => {
    const fr = Math.max(0, Math.min(n - 1, f ?? Math.round(t * FPS))), s = shots.find(x => fr >= x.f0 && fr < x.f0 + Math.round(x.dur * FPS)) || shots[shots.length - 1], i = fr - s.f0, from = s.sim === false ? i : last.n === s.n && last.i <= i ? last.i + 1 : 0;
    ahead(s); SIM.dry = true; for (let j = from; j < i; j++) run(s, j); SIM.dry = false; const [c, r, w] = run(s, i); last.n = s.n; last.i = i; if (r.blank) return r; const sc = r.scene || w.scene; M.use?.(sc); const m = LIGHT.uMode.value.x;
    return { post: { ...POST, ...(w.post || {}), ...(m ? { glow: null, vig: null, bg: m === 1 ? '#FBF8F0' : '#0E0A16' } : {}), scene: sc, time: c.t, ...r }, overlay: r.overlay };
  };
  K.done = () => { cues.sort((a, b) => a.t - b.t); globalThis.REEL = K; K.shots = shots; K.cues = cues; return { duration: n / FPS, shots, cues, frame }; };
  return K;
}
