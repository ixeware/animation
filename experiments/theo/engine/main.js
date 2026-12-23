// Film runner: builds the stage and one episode, then renders any frame on demand (window.renderFrame(t, f)), so
// frames can be rendered in any order and in parallel by render.mjs.   index.html?ep=ep01_save_point
import { FPS, W, H } from './util.js';
import { makeStage } from './stage.js';

const q = new URLSearchParams(location.search);
const ep = q.get('ep') || 'ep01_save_point';
const canvas = document.getElementById('c'), ctx = canvas.getContext('2d');
await document.fonts.ready;
for (const f of ['40px Graduate', '700 40px Caveat', '40px Marker', '40px Bebas', '40px Elite', '40px Anton', '40px Pacifico', '40px Pixel']) await document.fonts.load(f);

globalThis.DRAFT = Math.max(1, +q.get('draft') || 1);      // ?draft=2: the 3D picture at half the size (engine/mk only), to look at the motion soon
const S = makeStage();
if (q.has('near')) S.check.nearK = +q.get('near');      // ?near=1.37&quiet=1: what the frame check compares, for a look by eye
if (q.has('quiet')) globalThis.QUIET = true;
const timing = await (await fetch(`episodes/${ep}/timings.json`, { cache: 'no-store' })).json();
const film = await (await import(`../episodes/${ep}/film.js`)).build(S, timing, q);
// a film may take pictures of its own frames before the first one (a photograph in a hand that is a frame of the film):
// prepare(snap), snap(fr, w, h, crop = [x, y, w, h] of the frame) -> a canvas with the 3D picture of fr, no overlay
if (film.prepare) await film.prepare((fr, w, h, crop = [0, 0, W, H]) => {
  S.render(fr.post); const cv = document.createElement('canvas'), k = S.glc.width / W; cv.width = w; cv.height = h; cv.getContext('2d').drawImage(S.glc, ...crop.map(x => x * k), 0, 0, w, h); return cv;
});
globalThis.gc?.();      // what the building left behind (render.mjs opens the page with this door)

function renderFrame(t, f) {
  const fr = film.frame(t, f ?? Math.round(t * FPS));
  if (fr.blank) { ctx.fillStyle = fr.blank; ctx.fillRect(0, 0, W, H); }
  else {
    // tuning overrides from the query string: ?bs=0.3&bt=1.05&exp=0.95&blur=6
    if (q.has('bs')) fr.post.bloom = [+q.get('bs'), +(q.get('br') ?? fr.post.bloom[1]), +(q.get('bt') ?? fr.post.bloom[2])];
    if (q.has('exp')) fr.post.exposure = (fr.post.exposure ?? 1) * +q.get('exp');
    if (q.has('blur')) fr.post.blur = +q.get('blur');
    if (q.has('sat')) fr.post.sat = (fr.post.sat ?? 1) * +q.get('sat');
    if (q.has('con')) fr.post.contrast = (fr.post.contrast ?? 1) * +q.get('con');
    S.render(fr.post);
    ctx.drawImage(S.glc, 0, 0, W, H);
  }
  if (fr.overlay && !globalThis.QUIET) fr.overlay(ctx);
}

// ---- frame check (render.mjs --check) ---------------------------------------------------------------------------------
// A contact sheet shows a frame at a quarter of its size, and the faults that spoil a render are finer than that. Three
// kinds are found by rendering the same frame again:
//   order       a frame must come out the same whatever was rendered before it. It is rendered after a frame of the shot
//               before (or as the first frame of a fresh page) and once more after itself; the two must match to the pixel.
//               A difference is state left over from another frame, and in the film it shows as a one-frame flicker on a
//               cut or wherever a render worker starts;
//   z-fighting  with another near plane the depth buffer rounds differently, so faces that lie in one plane swap pixels;
//   aliasing    four renders, each shifted by a quarter of a pixel, average into a clean reference; moire, noisy shaders
//               and geometry thinner than a pixel differ from that reference over whole areas, clean edges only by a line.
// Overlays, rain and drop rings change on every frame by design, so they are off for these renders (globalThis.QUIET).
const BLOCK = 24, BW = Math.ceil(W / BLOCK), BH = Math.ceil(H / BLOCK), marks = {};
const grab = () => ctx.getImageData(0, 0, W, H).data;
function compare(a, ref, thr, share, kind) {      // ref: Uint8 RGBA or Float32 RGB
  const rgba = ref.length === a.length, cnt = new Uint16Array(BW * BH), mask = new Uint8Array(W * H); let px = 0;
  for (let y = 0, i = 0, j = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4, j += 3) {
    const k = rgba ? i : j, d = Math.max(Math.abs(a[i] - ref[k]), Math.abs(a[i + 1] - ref[k + 1]), Math.abs(a[i + 2] - ref[k + 2]));
    if (d > thr) { mask[y * W + x] = 1; cnt[((y / BLOCK) | 0) * BW + ((x / BLOCK) | 0)]++; }
  }
  // blocks where the fault is dense, joined into areas
  const hot = new Uint8Array(BW * BH), need = share * BLOCK * BLOCK, areas = [];
  for (let b = 0; b < hot.length; b++) if (cnt[b] >= need) hot[b] = 1;
  for (let b = 0; b < hot.length; b++) if (hot[b] === 1) {
    const st = [b]; hot[b] = 2; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0;
    while (st.length) {
      const c = st.pop(), cx = c % BW, cy = (c / BW) | 0; n += cnt[c]; x0 = Math.min(x0, cx); y0 = Math.min(y0, cy); x1 = Math.max(x1, cx); y1 = Math.max(y1, cy);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = cx + dx, ny = cy + dy, q = ny * BW + nx; if (nx >= 0 && ny >= 0 && nx < BW && ny < BH && hot[q] === 1) { hot[q] = 2; st.push(q); } }
    }
    px += n; areas.push({ x: x0 * BLOCK, y: y0 * BLOCK, w: (x1 - x0 + 1) * BLOCK, h: (y1 - y0 + 1) * BLOCK, px: n });
  }
  marks[kind] = mask;
  return { px, areas: areas.sort((p, q) => q.px - p.px).slice(0, 4) };
}
window.checkFrame = (t, f, before) => {
  const C = S.check, out = {};
  globalThis.QUIET = true;
  if (before != null) renderFrame(before, Math.round(before * FPS));
  renderFrame(t, f); const first = grab();
  renderFrame(t, f); const a = grab();
  out.order = compare(first, a, 1, 0.01, 'order');
  C.nearK = 1.37; renderFrame(t, f); out.zfight = compare(a, grab(), 24, 0.04, 'zfight'); C.nearK = 1;
  const acc = new Float32Array(W * H * 3);
  for (const j of [[0.25, 0.25], [-0.25, 0.25], [0.25, -0.25], [-0.25, -0.25]]) { C.jitter = j; renderFrame(t, f); const d = grab(); for (let i = 0, k = 0; i < d.length; i += 4, k += 3) { acc[k] += d[i] * 0.25; acc[k + 1] += d[i + 1] * 0.25; acc[k + 2] += d[i + 2] * 0.25; } }
  C.jitter = null; out.alias = compare(a, acc, 30, 0.22, 'alias');
  let blown = 0, dark = 0; for (let i = 0; i < a.length; i += 4) { if (Math.min(a[i], a[i + 1], a[i + 2]) >= 250) blown++; else if (Math.max(a[i], a[i + 1], a[i + 2]) <= 5) dark++; }
  out.blown = blown / (W * H); out.dark = dark / (W * H);
  globalThis.QUIET = false; renderFrame(t, f);      // the frame as the film shows it stays on the canvas for the screenshot
  shown = ctx.getImageData(0, 0, W, H);
  return out;
};
// paint the faulty pixels of the last check red for a marked copy of a crop; no kind: the clean frame again
let shown = null;
window.checkMark = kind => {
  const img = new ImageData(new Uint8ClampedArray(shown.data), W, H), d = img.data, m = kind && marks[kind];
  if (m) for (let i = 0; i < m.length; i++) if (m[i]) { d[i * 4] = 255; d[i * 4 + 1] = 0; d[i * 4 + 2] = 40; }
  ctx.putImageData(img, 0, 0);
};
window.DURATION = film.duration; window.CUES = film.cues || []; window.SHOTS = (film.shots || []).map(s => ({ n: s.n, name: s.name, t0: s.t0, t1: s.t1, line: s.id, part: s.part, w: s.w }));
// the location of every shot (null: a drawn insert with no 3D render); the check starts every location in a fresh page
window.shotLocs = () => { const ids = new Map(); return (film.shots || []).map(s => { const t = (s.t0 + s.t1) / 2; if (film.frame(t, Math.round(t * FPS)).blank) return null; if (!ids.has(S.loc)) ids.set(S.loc, ids.size); return ids.get(S.loc); }); };
window.S = S;      // for render.mjs --eval
// --eval "scanShots((s, t) => ...)": set up the middle frame of every shot (no render) and collect what fn returns, e.g. which shots show a prop
window.scanShots = fn => (film.shots || []).map(s => { const t = (s.t0 + s.t1) / 2; return film.frame(t, Math.round(t * FPS)).blank ? null : fn(s, t); }).filter(x => x != null);
window.film = film; window.renderFrame = renderFrame; window.READY = true;
