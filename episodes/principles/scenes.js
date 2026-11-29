// Chessigma video 2 (Principles): the hook, built alone as the author asked on 29.11 — «пусть не будет там никакой музыки,
// просто сделай чтоб этот момент был вначале и выглядел как на скрине» (the carousel slide, reference/prime_carousel/slide2.jpg).
// One continuous shot, no music, no voice. Magnus stands alone in the dark with his line; the camera whips 180° round him
// and stops in the slide's framing — the back of his head in the foreground, Fischer standing behind a table with a board
// far off under a lamp — and Fischer's line comes in on a hit.
// The picture comes from Blender (the author: «а попробуй блендер для этого ролика, типо 2д интегрированное в 3д, ведь
// блендер лучше с тенями и светом работает»): blender/cards.mjs paints both men in our house style (rule 81) as cards,
// blender/hook.py stands them in a lit 3D room with the table, the board and a haze, and renders the shot with the camera of
// hook.js. Its frames come in as photos/rec/hook.mp4 (tools/frames.py makes build/rec/hook). Here the lines go over them in
// TikTok Sans, sized and placed as on the slide (its 1605 px tall frame sits 157 px down in ours), the heads are marked for
// the guard and the layout check, and the hits are set.
import { W, H, clamp, qaRect } from '../../engine/js/core.js';
import { Board } from '../../engine/js/board.js';
import { loadImage } from '../../engine/js/photo.js';
import { DUR, WHIP, HATE, CARD, camAt, magnusView } from './hook.js';

const RECI = await fetch('../episodes/principles/build/rec/index.json').then(r => (r.ok ? r.json() : null)).catch(() => null);
if (!RECI?.hook) throw new Error('principles: no build/rec/hook — run python3 tools/frames.py episodes/principles');
const SHOT = await Promise.all(Array.from({ length: RECI.hook.n }, (_, k) =>
  loadImage(`../episodes/principles/build/rec/hook/${String(k + 1).padStart(3, '0')}.jpg`)));
const frameAt = lt => SHOT[clamp(Math.round(lt * RECI.hook.fps), 0, SHOT.length - 1)];   // Blender's frame f is f / 30 s

// where the faces are on screen (Blender rendered with this camera): rig units -> decimetres by the card's k. Magnus's
// only while we see his face (from behind it is the back of his head); none in the whip, where everything is a smear.
const B = new Board();
function heads(g, lt) {
  if (lt > WHIP[0] - 0.05 && lt < WHIP[1] + 0.05) return;
  const cam = camAt(lt);
  B.setCam(cam);
  for (const [who, c] of [['Magnus', CARD.magnus], ['Fischer', CARD.fischer]]) {
    if (who === 'Magnus' && magnusView(cam).front < 0.2) continue;
    if (B.toCam(...c.at)[2] < 1) continue;
    const q = B.project(...c.at), u = c.k * q.s;   // pixels per rig unit
    const x0 = q.x - 115 * u, x1 = q.x + 115 * u, y0 = q.y - 145 * u, y1 = q.y + 135 * u;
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
// Fischer's line sits over his head as on the slide: its first row just above his hair, the second beside his face.
// FISCHER_Y: his head is lower and larger than the slide's (the table hides him to the waist, rule 82), the line with it.
const FISCHER_Y = 20;
function hud(g, lt) {
  lines(g, ['"I didn\'t really enjoy playing', 'classical chess" - Magnus Carlsen'], 550, 1050, 31, 43);
  lines(g, ['"I hate chess" - Bobby', 'Fischer'], 774, 882.5 + FISCHER_Y, 27.5, 38.5, lt >= HATE ? 1 : 0);
}

function draw(g, lt) {
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.drawImage(frameAt(lt), 0, 0, W, H);
  heads(g, lt);
}

export async function build(T) {
  await document.fonts.load('400 31px "TikTok Sans"');
  // Blender has done the light, the blur of the whip and the colour: the grade only warms the highlights a touch and
  // leaves the blacks black, as on the slide; no push-in or jump of our own (the camera is Blender's)
  const grade = { con: 1.0, sat: 1.0, bri: 1.0, tone: ['#FFB27A', 0.04], lift: null, bloom: 0 };   // no bloom: on black it rings the frame with a warm edge
  const shots = [{ a: 0, b: DUR, draw: (g, lt) => draw(g, lt), hud: (g, lt) => hud(g, lt), grade, kb: 0, noJump: true, vig: 0.3, grain: 0.05 }];
  const cues = [
    { t: WHIP[0] - 0.02, id: 'whoosh_fast', gain: 0.9 },
    { t: WHIP[0] + 0.11, id: 'whoosh_deep', gain: 0.7 },
    { t: WHIP[1] - 0.02, id: 'thud', gain: 0.6 },
    { t: HATE - 0.12, id: 'boom_cine', gain: 1.0 },
  ];
  return { shots, cues, duration: DUR, autoWhoosh: false, shake: 0.5 };
}
