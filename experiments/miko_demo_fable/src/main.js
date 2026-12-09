// Film runner: builds the stage and the film once, then renders any frame on demand (window.renderFrame(t, f)),
// so frames can be rendered in any order and in parallel by render.mjs.
import { FPS } from './util.js';
import { makeStage } from './stage.js';
import { buildFilm } from './shots.js';

const q = new URLSearchParams(location.search);
const canvas = document.getElementById('c'), ctx = canvas.getContext('2d');
await document.fonts.ready;
for (const f of ['40px Graduate', '700 40px Caveat', '40px Marker', '40px Bebas', '40px Elite', '40px Anton']) await document.fonts.load(f);

const S = makeStage();
const film = buildFilm(S, q);

function renderFrame(t, f) {
  const fr = film.frame(t, f ?? Math.round(t * FPS));
  // tuning overrides from the query string: ?shaft=0.02&bs=0.3&bt=1.05&exp=0.95&blur=6
  if (q.has('shaft')) fr.post.shaft = +q.get('shaft');
  if (q.has('bs')) fr.post.bloom = [+q.get('bs'), +(q.get('br') ?? fr.post.bloom[1]), +(q.get('bt') ?? fr.post.bloom[2])];
  if (q.has('exp')) fr.post.exposure = +q.get('exp');
  if (q.has('blur')) fr.post.blur = +q.get('blur');
  if (q.has('sat')) fr.post.sat = (fr.post.sat ?? 1) * +q.get('sat');
  if (q.has('con')) fr.post.contrast = (fr.post.contrast ?? 1) * +q.get('con');
  S.render(fr.post);
  ctx.drawImage(S.glc, 0, 0);
  if (fr.overlay) fr.overlay(ctx);
}
window.DURATION = film.duration; window.CUES = film.cues; window.renderFrame = renderFrame; window.READY = true;
