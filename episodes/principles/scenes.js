// Chessigma video 2 (Principles): the hook, built alone as the author asked on 29.11 — «пусть не будет там никакой музыки,
// просто сделай чтоб этот момент был вначале и выглядел как на скрине» (the carousel slide, reference/prime_carousel/slide2.jpg).
// One continuous shot, no music, no voice. It opens over Fischer's shoulder — the back of his head near, Magnus far off in
// the dark with his line under him (the author on the first draft: «в начале нужно также как от лица магнуса сначала от
// лица фишера»); the camera whips round the room and stops in the slide's framing — the back of Magnus's head in the
// foreground, Fischer standing behind a table with a board far off under a lamp — and Fischer's line comes in on a hit.
// Both lines stand exactly where the slide has them, all through, and say the slide's words (the author: «сделай цитату
// магнуса именно как на том скрине», then «в цитате сделай просто I don't really enjoy playing chess, убрав classical»;
// rule 83). Magnus said it of classical chess (Norway Chess 2025, IDEAS.md); the slide and we drop the word.
// The picture comes from Blender (the author: «а попробуй блендер для этого ролика, типо 2д интегрированное в 3д, ведь
// блендер лучше с тенями и светом работает»): blender/cards.mjs paints both men in our house style (rule 81) as cards,
// blender/hook.py stands them in a lit 3D room with the table, the board and a haze, and renders the shot with the camera of
// hook.js. Its frames come in as photos/rec/hook.mp4 (tools/frames.py makes build/rec/hook). Here the lines go over them in
// TikTok Sans, sized and placed as on the slide (its 1605 px tall frame sits 157 px down in ours), the heads are marked for
// the guard and the layout check, and the hits are set.
import { W, H, clamp, lerp, ease, qaRect } from '../../engine/js/core.js';
import { CAM } from '../../engine/js/stage.js';
import { BOOM_HIT, MOVE_HIT } from '../../engine/js/movefx.js';
import { Board } from '../../engine/js/board.js';
import { loadImage } from '../../engine/js/photo.js';
import { DUR, WHIP, HATE, CARD, camAt, magnusK, magnusView, fischerView } from './hook.js';
import * as K from './bong.js';
import { story1 } from './story.js';
import { story2 } from './story2.js';

const RECI = await fetch('../episodes/principles/build/rec/index.json').then(r => (r.ok ? r.json() : null)).catch(() => null);
if (!RECI?.hook) throw new Error('principles: no build/rec/hook — run python3 tools/frames.py episodes/principles');
const SHOT = await Promise.all(Array.from({ length: RECI.hook.n }, (_, k) =>
  loadImage(`../episodes/principles/build/rec/hook/${String(k + 1).padStart(3, '0')}.jpg`)));
const frameAt = lt => SHOT[clamp(Math.round(lt * RECI.hook.fps), 0, SHOT.length - 1)];   // Blender's frame f is f / 30 s
// where the faces are on screen (Blender rendered with this camera): rig units -> decimetres by the card's k (Magnus's
// changes with the shot, hook.js magnusK). Only while we see a face (from behind it is the back of a head); none in the
// whip, where everything is a smear.
const B = new Board();
function heads(g, lt) {
  if (lt > WHIP[0] - 0.05 && lt < WHIP[1] + 0.05) return;
  const cam = camAt(lt);
  B.setCam(cam);
  for (const [who, c] of [['Magnus', CARD.magnus], ['Fischer', CARD.fischer]]) {
    if ((who === 'Magnus' ? magnusView(cam) : fischerView(cam)).front < 0.2) continue;
    if (B.toCam(...c.at)[2] < 1) continue;
    const q = B.project(...c.at), u = (who === 'Magnus' ? magnusK(lt) : c.k) * q.s;   // pixels per rig unit
    const x = q.x, y = q.y;
    const x0 = x - 115 * u, x1 = x + 115 * u, y0 = y - 145 * u, y1 = y + 135 * u;
    if (x1 < 0 || x0 > W || y1 < 0 || y0 > H) continue;
    qaRect(g, x0, y0, x1 - x0, y1 - y0, 'face', who);
  }
}

// ---------------------------------------------------------------- the lines, as on the slide
function lines(g, rows, cx, base, size, pitch, a = 1) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  g.font = `400 ${size}px "TikTok Sans"`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#FFFFFF'; g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 4; g.shadowOffsetY = 1;
  rows.forEach((s, i) => {
    const y = base + i * pitch, m = g.measureText(s);
    g.fillText(s, cx, y);
    qaRect(g, cx - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent, m.actualBoundingBoxLeft + m.actualBoundingBoxRight, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, 'text', s);
  });
  g.restore();
}
// Both lines exactly where and as large as the slide has them (rule 83): Fischer's over his head, its first row above his
// hair and the second beside his face; Magnus's under the back of his head. Where the picture fought a line (our Magnus's
// white collar under the start of his, in the first draft) the picture was changed: the collar is in shadow now.
function hud(g, lt) {
  lines(g, ['"I don\'t really enjoy playing', 'chess" - Magnus Carlsen'], 550, 1050, 31, 43);   // the slide's words too (the author)
  lines(g, ['"I hate chess" - Bobby', 'Fischer'], 774, 882.5, 27.5, 38.5, lt >= HATE ? 1 : 0);
}

function draw(g, lt) {
  g.drawImage(frameAt(lt), 0, 0, W, H);
  heads(g, lt);
}

export async function build(T) {
  await document.fonts.load('400 31px "TikTok Sans"');
  // Blender has done the light, the blur of the whip and the colour: the grade only warms the highlights a touch and
  // leaves the blacks black, as on the slide; no push-in or jump of our own (the camera is Blender's)
  const grade = { con: 1.0, sat: 1.0, bri: 1.0, tone: ['#FFB27A', 0.04], lift: null, bloom: 0 };   // no bloom: on black it rings the frame with a warm edge
  const shots = [{ a: 0, b: DUR, draw: (g, lt) => draw(g, lt), hud: (g, lt) => hud(g, lt), grade, kb: 0, noJump: true, vig: 0.3, grain: 0.05 }];
  const cues = [];
  const cue = (t, id, gain = 1) => cues.push({ t: +Math.max(0, t).toFixed(3), id, gain });
  cue(WHIP[0] - 0.02, 'whoosh_fast', 0.9); cue(WHIP[0] + 0.11, 'whoosh_deep', 0.7); cue(WHIP[1] - 0.02, 'thud', 0.6); cue(HATE - 0.12, 'boom_cine', 1.0);
  // the film after the hook: the toolkit of the Bongcloud and Nobrilliant episodes
  const shot = (a, draw, o = {}) => shots.push({ a, draw, grade: 'neutral', trans: 'cut', noJump: true, ...o });
  const len = sh => sh.b - sh.a + 0.35;
  const Kc = (yaw, pitch, dist, target, o = {}) => ({ yaw, pitch, dist, fov: 1500, cy: H * 0.5, target, ...o });
  const lin = x => x, glide = x => 0.35 * x + 0.65 * ease.inOut(x);
  const popW = (t, t0) => ({ scale: lerp(1.2, 1, ease.back(clamp((t - t0) / 0.25))) });
  const boom = (t, gain = 0.85) => cue(t - BOOM_HIT, 'boom_move', gain);
  const landCue = (t, cap = false, gain = 0.7) => cue(t - MOVE_HIT, cap ? 'move_capture' : 'move', gain);
  const kickAt = (t, t0, amt = 0.07, d = 0.45) => { const dt = t - t0; return dt < 0 ? 1 : 1 + amt * Math.min(1, dt / 0.04) * Math.exp(-3 * dt / d); };
  const kicks = list => (lt, t) => list.reduce((z, [t0, amt, d]) => z * kickAt(t, t0, amt, d), 1);
  // the frame of another scene on a screen: its rig() moves the shot's own camera, so the camera is put back after
  const feedx = K.FEED.getContext('2d');
  const feed = drawIt => {
    const B = K.B, c = { yaw: B.yaw, pitch: B.pitch, dist: B.dist, fov: B.f, target: B.T, cx: B.cx, cy: B.cy }, px = CAM.px;
    feedx.setTransform(1, 0, 0, 1, 0, 0); feedx.globalAlpha = 1; drawIt(feedx);
    B.setCam(c); CAM.px = px;
    return K.FEED;
  };
  const A = { shot, cue, Kc, len, lin, glide, popW, boom, landCue, kicks, feed, DUR, WHIP, hook: draw, hookHud: hud, hookGrade: grade };
  story1(T, A);
  story2(T, A);
  shots.sort((a, b) => a.a - b.a);
  return { shots, cues, duration: T.duration, autoWhoosh: false };
}
