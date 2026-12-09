// Film runner: builds the stage and one episode, then renders any frame on demand (window.renderFrame(t, f)), so
// frames can be rendered in any order and in parallel by render.mjs.   index.html?ep=ep01_save_point
import { FPS, W, H } from './util.js';
import { makeStage } from './stage.js';

const q = new URLSearchParams(location.search);
const ep = q.get('ep') || 'ep01_save_point';
const canvas = document.getElementById('c'), ctx = canvas.getContext('2d');
await document.fonts.ready;
for (const f of ['40px Graduate', '700 40px Caveat', '40px Marker', '40px Bebas', '40px Elite', '40px Anton', '40px Pacifico', '40px Pixel']) await document.fonts.load(f);

const S = makeStage();
const timing = await (await fetch(`episodes/${ep}/timings.json`, { cache: 'no-store' })).json();
const film = await (await import(`../episodes/${ep}/film.js`)).build(S, timing, q);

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
    ctx.drawImage(S.glc, 0, 0);
  }
  if (fr.overlay) fr.overlay(ctx);
}
window.DURATION = film.duration; window.CUES = film.cues || []; window.SHOTS = (film.shots || []).map(s => ({ n: s.n, name: s.name, t0: s.t0, t1: s.t1, line: s.id }));
window.renderFrame = renderFrame; window.READY = true;
