// A five-second test of the drawn layer (Miko look) on the dodgeball gym of ep.1: Brick's grip, the wind-up, the throw,
// a freeze with chalk over it (how fast, how little Theo has to move), and the dodge. No narration: effects and music.
//   node render.mjs --ep miko5 --stills 0.4,1.2       ?plain=1 (--q plain=1): the same film in the old look, for comparison
import { Timeline } from '../../engine/film.js';
import { makeKit, V, A, HUD, W, H, TAU, clamp, lerp, smooth, ease, mixPose } from '../ep01/kit.js';
import { drawnOn, decorate, lookOf, inkLine } from '../../engine/drawn.js';
import { speedLines } from '../../engine/overlay.js';
import * as CH from '../../world/chalk.js';

const BX = -8, TX = 4, VB = 24;                       // Brick's line and Theo's (12 m apart), the ball's speed (m/s)
const REL = V(BX + 0.55, 1.85, 0.15);                  // where the ball leaves his hand
const EYE = V(TX - 0.3, 1.56, -0.15);                   // in front of Theo's face, where the throw is aimed (height set from his figure)
const FRZ = 2.1;                                       // the film's clock stops here (the freeze), on the ball 0.45 m from his face
const fly = s => { const d = EYE.clone().sub(REL), u = s * VB / d.length(); return REL.clone().addScaledVector(d, u).add(V(0, u > 0 && u < 1 ? 0.5 * u * (1 - u) : 0, 0)); };
let STOP = 0;                                          // seconds of flight to the freeze

export async function build(S, timing, q) {
  const TL = new Timeline(timing, { lead: 0 }), cues = [], K = makeKit(S, TL, cues, q), plain = q.get('plain') === '1';
  drawnOn(!plain);
  EYE.y = A.dimsOf(K.theo.d).headY - 0.01; STOP = (EYE.clone().sub(REL).length() - 0.45) / VB;
  const BOARD = ['dodge', (g, w, h) => { g.fillStyle = '#10131C'; g.fillRect(16, 16, w - 32, h - 32); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFD23A'; g.font = '170px Pixel'; g.fillText('DODGEBALL', w / 2, 190); g.fillStyle = '#E8EEF8'; g.font = '62px Bebas'; g.fillText('P.E.  ·  LAST ONE STANDING WINS', w / 2, 390); }];

  // the ball: red rubber with a moulding seam drawn round it; ghosts: the copies it leaves along its path (Miko's smear)
  const ball = (() => {
    const g = new K.THREE.Group(), m = K.part(new K.THREE.SphereGeometry(0.11, 40, 24), K.toonMat({ color: '#D9362F', rim: 0.18, spec: 0.3, specSize: 0.975 }), { outline: { w: 0.008, min: 1.5, max: 4.5 } });
    g.add(m);
    if (!plain) for (const [tilt, a] of [[0.35, 0], [-0.5, 1.3]]) {
      const pts = [], nor = []; for (let i = 0; i <= 64; i++) { const t = i / 64 * TAU, p = V(Math.cos(t), 0, Math.sin(t)).applyEuler(new K.THREE.Euler(tilt, a, 0.2)); nor.push(p.clone()); pts.push(p.multiplyScalar(0.1108)); }
      g.add(inkLine(pts, nor, { w: 0.0035, min: 1, max: 3.4, color: '#5A1214', taper: [0, 0] }));
    }
    // shaded see-through copies, fading and shrinking along the path
    const ghosts = [...Array(4)].map((_, i) => { const gm = new K.THREE.Mesh(new K.THREE.SphereGeometry(0.11, 24, 16), K.toonMat({ color: '#E2493A', rim: 0.2, transparent: true, opacity: 0.4 - i * 0.085, depthWrite: false })); gm.scale.setScalar(0.96 - i * 0.05); gm.renderOrder = 3; gm.visible = false; return gm; });
    return { root: g, ghosts, spin: m };
  })();
  K.prop('dball', () => ({ root: ball.root }));
  let looked = false;
  const look = () => {      // the drawn look for everything in the shot, once: figures first, then the ball, the crowd, the room
    if (looked || plain) return; looked = true;
    decorate(K.brick.raw, { seed: 3 }); decorate(K.theo.raw, { seed: 8 });
    lookOf(ball.root, 'prop'); for (const gh of ball.ghosts) lookOf(gh, 'prop');
    lookOf(K.set.scene, [[0, 0.12, 0.35, 0.2], [7, 2.2]], { skip: o => !o.isInstancedMesh });
    lookOf(K.set.scene, 'set');
  };
  const gym = c => { const g = K.in(c, 'gym', { fill: 'class', board: BOARD }); for (const gh of ball.ghosts) { if (gh.parent !== g.scene) g.scene.add(gh); gh.visible = false; } return g; };
  const putBall = (p, trail = 0, dir = null) => {
    const b = K.put('dball'); b.root.position.copy(p); b.root.rotation.set(p.x * 0.9, 0, p.x * 0.4);
    ball.ghosts.forEach((gh, i) => { gh.visible = trail > 0; if (trail > 0) gh.position.copy(p).addScaledVector(dir, -(i + 1) * trail); });
    return b;
  };
  const brick = (face = 'strain') => K.brick.at(BX, 0, 90).face(face);
  const theo = (face = 'deadpan') => K.theo.at(TX, 0, -90).face(face);
  const hands = on => { for (const a of [K.brick, K.theo]) if (a.raw._drawn) a.raw._drawn.hands(on); };

  // ---- 1 · the grip: Brick's hand closes on the ball, from behind his knuckles ---------------------------------------------
  const grip = c => {
    gym(c); const br = brick('strain'); br.pose(A.throwBall(br.d, 0.3 + 0.05 * c.u)); theo().pose(A.pockets(K.theo.d)); look(); hands(true);
    const hm = br.fig.handRModel; hm.curl([0.35, 0.42 + 0.12 * smooth(c.u), 0.45 + 0.12 * smooth(c.u), 0.5 + 0.1 * smooth(c.u), 0.55], 0.35);
    const hr = br.fig.handR; hr.updateMatrixWorld(true); const bp = hr.localToWorld(V(0.0, 0.085, 0.125)); putBall(bp);
    const tgt = hr.localToWorld(V(0.0, 0.08, 0.06)), eye = tgt.clone().add(V(-0.42, 0.2, 0.2));      // behind his knuckles, Theo far down the court
    K.cam(c, eye.toArray(), tgt.toArray(), 32, { push: 0.16, roll: -5, hand: 0.6 });
    return K.out(c, { focus: K.pos.distanceTo(tgt), blur: 7, range: 0.05, nearGain: 0.4 }, g => { if (c.lt < 0.12) HUD.flash(g, 1 - c.lt / 0.12); });
  };
  // ---- 2 · the wind-up, from low on his right: the crowd behind him ------------------------------------------------------
  const windup = c => {
    gym(c); const br = brick('strain'); br.pose(A.throwBall(br.d, 0.34 + 0.18 * ease.in(c.u))); theo().pose(A.pockets(K.theo.d)); look(); hands(false);
    br.fig.root.updateMatrixWorld(true); const hr = br.fig.handR; putBall(hr.localToWorld(V(0.0, 0.085, 0.125)));
    const hd = br.w('headC'); K.cam(c, [BX + 2.2, 0.42, 2.7], [BX + 0.15, 1.42, 0], 30, { orbit: 9, push: 0.06, hand: 0.5 });
    return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.45 });
  };
  // ---- 3 · the throw, down the line from Theo's eyes: it is on him in half a second --------------------------------------
  const throwS = c => {
    gym(c); const br = brick('strain'), s = c.lt - 0.12; br.pose(A.throwBall(br.d, (s + 0.39) / 0.7)); look(); hands(false);      // Theo's own view: he is not in it
    const p = s < 0 ? br.fig.handR.localToWorld(V(0.0, 0.085, 0.125)) : fly(Math.min(s, STOP)), dir = fly(0.01).sub(REL).normalize(); putBall(p, s > 0.02 ? 0.22 : 0, dir);
    K.cam(c, [EYE.x + 0.25, EYE.y + 0.04, EYE.z + 0.05], [BX + 0.3, 1.5, 0.08], 15, { push: 0.03, shake: 0.02, decay: 6, from: 0.12, hand: 0.5 });
    return K.out(c, { focus: K.pos.distanceTo(p), blur: 4, range: 0.3 }, g => {
      const [x, y] = K.px(p); if (s > 0) speedLines(g, x, y, { n: 70, inner: 0.22, reach: 0.75, alpha: 0.85, seed: c.f, color: '255,255,255', width: 1.4 });
      if (s > -0.02 && s < 0.08) HUD.flash(g, 0.7 * (1 - Math.abs(s - 0.02) / 0.08));
    });
  };
  // ---- 4 · the freeze: the ball stops a hand from his face, and chalk explains -------------------------------------------
  const freeze = c => {
    gym(c); const br = brick('strain'); br.pose(A.throwBall(br.d, 0.86)); const th = theo('deadpan'); th.pose({ ...A.pockets(th.d), head: [4, 6, 0] }); look(); hands(false);
    const p = fly(STOP); putBall(p);      // no smear: the chalk shows the path
    K.cam(c, [TX - 2.1, 1.42, 1.55], [TX - 0.6, 1.42, 0.02], 30, { push: 0.12, lin: true, hand: 0.3 });
    const lt = c.lt, k = clamp(lt / 0.12);
    return K.out(c, { focus: K.pos.distanceTo(p), blur: 5, range: 0.5, sat: lerp(1.1, 0.72, k), exposure: lerp(1, 0.86, k), contrast: 1.04 }, g => {
      CH.dim(g, 0.6 * k, W, H);
      const [bx, by] = K.px(p), hd = th.w('headC'), [hx, hy] = K.px(hd), R = Math.abs(K.px(p.clone().add(V(0, 0.11, 0)))[1] - by);
      CH.loop(g, bx, by, R * 1.55, R * 1.45, { prog: CH.sub(lt, 0.1, 0.4), seed: 3, w: 10 });
      const tail = K.px(fly(STOP - 0.075)); CH.dashes(g, CH.curve([tail[0] - 260, tail[1] - 50], [tail[0] - 80, tail[1] - 40], [bx - R * 1.7, by - 8]), { prog: CH.sub(lt, 0.25, 0.6), seed: 5, w: 9 });
      CH.write(g, '68 MPH', bx - 10, Math.max(110, by - R * 1.6 - 80), { size: 128, prog: CH.sub(lt, 0.5, 0.85), rot: -0.06 });      // above the loop, inside the frame
      CH.arrow(g, [hx + 40, hy - 150], [hx + 250, hy - 105], { prog: CH.sub(lt, 1.05, 1.35), bend: -0.25, seed: 9, w: 10 });
      CH.write(g, '4 INCHES', hx + 280, hy - 200, { size: 92, prog: CH.sub(lt, 1.25, 1.6), rot: -0.04 });
      // a stick figure leaning out of the way, low in the right corner, with two lines of its motion
      const sx = W - 230, sy = H - 250, sp = CH.sub(lt, 1.45, 1.95);
      CH.stick(g, { head: [sx + 70, sy - 140], r: 30, neck: [sx + 42, sy - 108], hip: [sx, sy], hands: [[sx - 30, sy - 40], [sx + 70, sy - 40]], feet: [[sx - 45, sy + 110], [sx + 45, sy + 110]] }, { prog: sp, seed: 12, w: 8 });
      CH.lines(g, [CH.arc(sx + 20, sy - 150, 70, 60, -2.6, -1.7, 12), CH.arc(sx + 20, sy - 150, 95, 82, -2.5, -1.8, 12)], { prog: CH.sub(lt, 1.85, 2.05), seed: 14, w: 7 });
    }, { time: FRZ });
  };
  // ---- 5 · and the clock runs again: one lean, the ball past his cheek ---------------------------------------------------
  const dodge = c => {
    // the clock comes back slowly (the ball crawls past his cheek), then at full speed
    const tau = c.lt < 0.5 ? 0.15 * c.lt : 0.075 + (c.lt - 0.5);
    gym(c); const br = brick('grin'); br.pose(A.throwBall(br.d, 0.9)); const s = STOP + tau, lean = smooth(clamp(c.lt / 0.14));
    const th = theo(c.lt > 0.35 ? 'proud' : 'deadpan'); th.pose(mixPose(A.pockets(th.d), A.dodge(th.d, { dir: 1.0 }), lean)); look(); hands(false);
    const p = fly(s).add(V(0, 0, 0)), dir = fly(0.01).sub(REL).normalize(); putBall(p, s < 1.0 ? 0.24 : 0, dir); th.opts = { wind: 0.5 * Math.exp(-Math.max(0, c.lt - 0.1) * 4) };
    // from in front of him, down the ball's path: the frame stays put, so the lean to the side shows
    K.cam(c, [TX - 1.75, EYE.y + 0.04, 0.32], [TX, EYE.y - 0.02, -0.02], 28, { push: 0.08, shake: 0.025, decay: 7, from: 0.1, hand: 0.4 });
    const hd = th.w('headC'); globalThis.GAP = p.distanceTo(hd) - 0.11 - 0.175; return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 }, g => {
      const [x, y] = K.px(p); if (c.lt < 0.5) speedLines(g, x, y, { n: 48, inner: 0.3, reach: 0.7, alpha: 0.55 * (1 - c.lt / 0.5), seed: c.f, color: '255,255,255', width: 1.2 });
    });
  };

  TL.line('m1', grip, { at: 0.8 }, windup, { at: 1.55 }, throwS, { at: 2.05 }, freeze, { at: 4.15 }, dodge);
  TL.finish();
  cues.push({ t: 0, sfx: 'murmur', gain: 0.35, to: 5 }, { t: 0, sfx: 'music', id: 'hook', gain: 0.8, to: 2.05 }, { t: 4.15, sfx: 'music', id: 'hook', gain: 0.8, to: 5 },      // the music drops out for the freeze
    { t: 0.05, sfx: 'squeak', gain: 0.35 }, { t: 0.82, sfx: 'swish', gain: 0.4 },
    { t: 1.62, sfx: 'whoosh', gain: 0.55 }, { t: 2.05, sfx: 'freeze', gain: 0.6 }, { t: 2.2, sfx: 'scribble', gain: 0.45 }, { t: 2.7, sfx: 'scribble', gain: 0.4 }, { t: 3.3, sfx: 'scribble', gain: 0.4 },
    { t: 4.15, sfx: 'whoosh', gain: 0.6 }, { t: 4.5, sfx: 'squeak', gain: 0.3 });
  return { duration: TL.duration, cues: cues.sort((a, b) => a.t - b.t), shots: TL.shots, frame: (t, f) => TL.frame(t, f) };
}
