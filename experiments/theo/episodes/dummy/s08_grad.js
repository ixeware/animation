// VIII · Graduation Day (lines 101-119): thirty thousand in the stands, the Honor Roll against the Target, four on one. Each of the
// four does the one thing sixty years taught them, and Theo is an inch, a step, a few metres away from it: Hog goes into the turf, Tally
// into the goalpost, Sloane sits down on the grass, Cade's light goes through the stage and the podium with his speech on it. Eleven
// seconds; then the stadium makes no sound.
//
// The fight is at the west end of the field. The spot S (a red tape X) is on the 20-yard line; Theo stands on it facing east, the way
// he stood in the Room (the Room's frame turned by -90°: FS). The west goalpost's padded base is 13 m behind him on Tally's line; Cade
// stands west of the spot, on the line that runs through it to the podium on the stage at the far east end.
import { V, THREE, A, HUD, CH, HR, FX, W, H, DEG, TAU, clamp, lerp, ease, srand, rr, mixPose, standPose, walkPose, speedLines, burstStar, inkBurst, glint } from './kit.js';
import { RED, GOLD, TEAL, INK, bump, cline, tkRing, balloon, crosshair, floorRing, canvasTex, decal, makeScorch, makeTapeX, bigPose, bothFists, runPose, cadePose } from './four.js';

const KEY = [-0.7, 0.45, 0.55], KEYR = [0.7, 0.45, 0.55];

// ---- 2D ---------------------------------------------------------------------------------------------------------------------------
// the TV feed: a channel bug, LIVE, the lower third, the count of viewers
function tvFeed(g, t, k = 1) {
  if (k <= 0) return; g.save(); g.globalAlpha = clamp(k * 3);
  g.fillStyle = 'rgba(14,20,48,0.86)'; g.beginPath(); g.roundRect(60, 54, 300, 74, 10); g.fill();
  g.fillStyle = '#FFFFFF'; g.font = '50px Bebas'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('HH NEWS 7', 82, 93);
  g.fillStyle = '#E5342B'; g.beginPath(); g.roundRect(376, 60, 140, 62, 8); g.fill(); g.fillStyle = '#FFFFFF'; g.font = '46px Anton'; g.fillText('LIVE', 404, 93);
  if (Math.sin(t * 6) > -0.3) { g.beginPath(); g.arc(392, 91, 0, 0, TAU); g.fill(); }
  const y = H - 230; g.fillStyle = 'rgba(14,20,48,0.9)'; g.fillRect(120, y, 1180, 96); g.fillStyle = '#FFD45A'; g.fillRect(120, y, 14, 96);
  g.fillStyle = '#FFFFFF'; g.font = '62px Anton'; g.fillText('GRADUATION DAY · HARBOR HILL ACADEMY', 160, y + 50);
  g.fillStyle = '#E5342B'; g.fillRect(120, y + 96, 1180, 52); g.fillStyle = '#FFFFFF'; g.font = '38px Bebas';
  g.fillText('CLOSING EVENT: THE HONOR ROLL VS THE TARGET  ·  WATCHING NOW: ' + (2.1 + 0.03 * Math.floor(t * 4) % 9 / 9).toFixed(1) + 'M', 150, y + 123);
  g.restore();
}
// her phone, still streaming: portrait frame, LIVE, the viewers, hearts going up
function streamFrame(g, t) {
  const w = Math.round(H * 9 / 16), x0 = (W - w) / 2;
  g.save(); g.fillStyle = 'rgba(12,14,22,0.94)'; g.fillRect(0, 0, x0, H); g.fillRect(x0 + w, 0, W - x0 - w, H);
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4; g.beginPath(); g.roundRect(x0 + 6, 6, w - 12, H - 12, 28); g.stroke();
  g.fillStyle = '#E5342B'; g.beginPath(); g.roundRect(x0 + 34, 40, 118, 54, 8); g.fill(); g.fillStyle = '#FFFFFF'; g.font = '40px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LIVE', x0 + 93, 68);
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.roundRect(x0 + 164, 40, 170, 54, 8); g.fill(); g.fillStyle = '#FFFFFF'; g.font = '38px Bebas'; g.fillText('👁 2.4M', x0 + 249, 68);
  g.textAlign = 'left'; g.font = '40px Bebas'; g.fillText('@TALLY.ZIPS', x0 + 36, H - 70);
  const r = srand(5); for (let i = 0; i < 9; i++) { const ph = (t * 0.55 + r()) % 1, x = x0 + w - 90 + 40 * Math.sin(ph * 7 + i), y = H - 140 - ph * 560; g.globalAlpha = 1 - ph; heart(g, x, y, 22 + 10 * r(), i % 3 ? '#FF4D6D' : '#FFFFFF'); }
  g.restore();
}
function heart(g, x, y, s, col) { g.save(); g.translate(x, y); g.scale(s / 20, s / 20); g.fillStyle = col; g.beginPath(); g.moveTo(0, 6); g.bezierCurveTo(-18, -8, -10, -22, 0, -12); g.bezierCurveTo(10, -22, 18, -8, 0, 6); g.fill(); g.restore(); }
// an eye with a red slash through it: what she cannot see
function eyeOff(g, x, y, s, k) {
  if (k <= 0) return; const sc = s * ease.out(clamp(k * 1.5)); g.save(); g.translate(x, y); g.scale(sc, sc);
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(-70, 0); g.quadraticCurveTo(0, -56, 70, 0); g.quadraticCurveTo(0, 56, -70, 0); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.fill();
  g.strokeStyle = RED; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(-62, 50); g.lineTo(62, -50); g.stroke(); g.restore();
}

// ---- 3D props ---------------------------------------------------------------------------------------------------------------------
// the speech: loose pages on the podium, one with the line he never got to say
const PAGES = 12;
function makePages() {
  const grp = new THREE.Group(), r = srand(31);
  const tex = big => canvasTex(256, 180, (g, w, h) => {
    g.fillStyle = '#FBF8EE'; g.fillRect(0, 0, w, h); g.fillStyle = '#5A6078';
    if (big) { g.font = '700 30px Caveat'; g.fillStyle = '#2A2C48'; g.textAlign = 'center'; g.fillText('"I never forget', w / 2, 70); g.fillText('a face."', w / 2, 108); }
    else for (let i = 0; i < 6; i++) g.fillRect(18, 22 + i * 24, w - 36 - (i % 3) * 30, 6);
  });
  const t0 = tex(true), t1 = tex(false);
  for (let i = 0; i < PAGES; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.2), new THREE.MeshBasicMaterial({ map: t1, side: THREE.DoubleSide, color: new THREE.Color(1, 1, 1) }));
    m.userData = { v: V(rr(r, -1.2, 1.6), rr(r, 2.6, 5.2), rr(r, -1.6, 1.6)), spin: V(rr(r, -6, 6), rr(r, -6, 6), rr(r, -6, 6)), burn: rr(r, 0.2, 1) }; grp.add(m);
  }
  return grp;
}

// the page with his line: drawn again each frame as it burns from the bottom (b 0..1)
function makeHeroPage() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 368; const g = cv.getContext('2d'), w = 512, h = 368;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.215), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, alphaTest: 0.05 }));
  m.userData.inkSkip = true; m.renderOrder = 9;
  const r = srand(61), edge = Array.from({ length: 33 }, () => rr(r, -1, 1));
  m.userData.draw = b => {
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = '#FBF8EE'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#C9C2AE'; for (let i = 0; i < 3; i++) g.fillRect(36, 40 + i * 26, w - 72 - i * 60, 7);
    g.fillStyle = '#2A2C48'; g.font = '700 60px Caveat'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('"I never forget', w / 2, 190); g.fillText('a face."', w / 2, 254);
    g.fillStyle = '#C9C2AE'; for (let i = 0; i < 2; i++) g.fillRect(36, 300 + i * 26, w - 72 - i * 90, 7);
    if (b > 0) {
      const yb = h * (1 - b), pts = edge.map((e, i) => [i / 32 * w, yb + e * 22 + Math.sin(i * 1.7) * 10]), path = () => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); };
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0, h); pts.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(w, h); g.closePath(); g.fill();
      g.globalCompositeOperation = 'source-atop'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(150,96,52,0.55)'; g.lineWidth = 80; path(); g.stroke(); g.strokeStyle = 'rgba(36,22,18,0.95)'; g.lineWidth = 34; path(); g.stroke();
      g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#FF9A2E'; g.lineWidth = 7; path(); g.stroke();
    }
    tex.needsUpdate = true;
  };
  m.userData.draw(0); return m;
}

export function add(K) {
  const TL = K.TL, L = id => TL.byId.get(id), T = (id, w) => (w ? TL.wordTime(id, w) : L(id).t0);
  const faceTo = (p, q) => Math.atan2(q.x - p.x, q.z - p.z) / DEG;
  const fwd = h => V(Math.sin(h * DEG), 0, Math.cos(h * DEG)), leftOf = h => V(Math.cos(h * DEG), 0, -Math.sin(h * DEG));
  // a frame: origin o, turned by phi; p/v map its (x, y, z) to the world, h its headings. FR is the Room of chapter VII (Theo on the
  // origin looking down -Z), FS the same set-up on the field with Theo looking east
  const frame = (o, phi) => { const c = Math.cos(phi * DEG), s = Math.sin(phi * DEG); return { o, phi, p: (x, y, z) => V(o.x + x * c + z * s, y, o.z + z * c - x * s), v: (x, y, z) => V(x * c + z * s, y, z * c - x * s), h: h => h + phi }; };
  const S = V(-44, 0, -2.0), FS = frame(S, -90), FR = frame(V(0, 0, 0), 0);
  const PAD = V(-56.91, 0, 0), TDIR = PAD.clone().sub(S).normalize();                       // Tally's line: on through the spot to the post's pad
  const T2 = FS.p(-1.15, 0, 0);                                                              // one step to his own left
  const SL = V(T2.x + 2.0, 0, T2.z - 2.24), SLH = faceTo(SL, T2), T3 = SL.clone().addScaledVector(leftOf(SLH), 0.8);
  const POD = V(47.85, 2.3, 0), BD = POD.clone().sub(V(S.x, 1.55, S.z)).normalize();       // the light: through his chest on the spot, on to the podium
  const C = V(S.x, 0, S.z).addScaledVector(V(BD.x, 0, BD.z).normalize(), -6.5), CHF = faceTo(C, S);
  const D = V(S.x - 1.5, 0, S.z + 2.1);                                                      // where Hog goes in

  const card = (g, c, name, sub) => HUD.nameCard(g, name, sub, c.lt - 0.05, { y: H - 300 });
  // the fight's own clock on the board: three seconds of Hog, two of Tally, three of Sloane, three of Cade
  const CLOCK = [[T('l104'), 0], [T('l109'), 3], [T('l112'), 5], [T('l116'), 8], [T('l117'), 11]];
  const clockAt = t => { if (t <= CLOCK[0][0]) return 0; for (let i = 1; i < CLOCK.length; i++) if (t < CLOCK[i][0]) return Math.floor(lerp(CLOCK[i - 1][1], CLOCK[i][1], (t - CLOCK[i - 1][0]) / (CLOCK[i][0] - CLOCK[i - 1][0]))); return 11; };
  const board = (t, o = {}) => ({ top: 'HARBOR HILL ACADEMY · GRADUATION DAY', left: 'HONOR ROLL', right: 'TARGET', a: '4', b: '1', clock: '0:' + String(clockAt(t)).padStart(2, '0'), note: t >= T('l118') ? 'FINAL' : 'LIVE', ...o });
  // Tally hits the post: it rings like a tuning fork
  const TLA = T('l110', 'now') - 0.12, TV = 38, TSP = TLA + S.clone().sub(tallyStart()).length() / TV, CLANG = TLA + PAD.clone().sub(tallyStart()).length() / TV - 0.45 / TV;
  function tallyStart() { return S.clone().addScaledVector(TDIR, -9); }
  const postWob = t => (t < CLANG ? 0 : 0.03 * Math.sin((t - CLANG) * TAU * 4.5) * Math.exp(-(t - CLANG) * 2.2));
  // the field: the X on the spot, the board, the post
  const field = (c, o = {}) => {
    const st = K.in(c, 'stadium', { near: o.near ?? 0.3 }); hogAt(FS, 0.2);      // measured before anyone is posed: it poses Theo and Hog itself
    K.give('tapeX', makeTapeX, st.scene, [S.x, 0.012, S.z]); K.board(o.board || board(c.t)); st.posts[0].rotation.z = postWob(c.t); return st;
  };
  // Theo: on the spot by default, looking east at the four, hands in his pockets
  const theo = (face = 'deadpan', pose = null, o = {}) => { const p = o.at || S; return K.theo.at(p.x, p.z, o.h ?? 90, o.y ?? 0).tilt(o.tilt ?? 0, o.roll ?? 0).face(face).pose(pose || K.pocket({ lean: -1 })); };
  const theoF = F => K.theo.at(F.o.x, F.o.z, F.h(180)).tilt(0, 0).face('deadpan').pose(K.pocket({ lean: -1 }));
  const pocketWalk = (ph, lean = 3) => { const d = K.theo.d, wp = walkPose(d, ph, {}); return { ...wp, ...K.pocket({ lean }), footL: wp.footL, footR: wp.footR, hip: wp.hip, kneeL: wp.kneeL, kneeR: wp.kneeR }; };
  const cheer = k => ({ cheer: k });

  // ---- 101  Graduation Day. Thirty thousand in the stands, and the whole city watching live. -------------------------------------------
  const gradDay = c => {
    const st = field(c, { near: 6 }); theo(); stance(c.t);      // 170 m to the scoreboard: a far near plane keeps its face from z-fighting
    K.cam(c, [95, 48, 60], [0, 0, 0], 46, { push: 0.12 });
    return K.out(c, {}, g => HUD.title(g, 'GRADUATION DAY', c.lt + 0.15, { y: H * 0.44, size: 210, gap: 0.028 }), { set: cheer(1), shadowBox: 60 });
  };
  const stands = c => {
    field(c); theo(); stance(c.t);
    K.cam(c, [-24, 1.7, 21], [-10, 9, 42], 44, { push: 0.08 });
    return K.out(c, {}, g => HUD.label(g, '30,000', W * 0.5, H * 0.5, 230, { pop: clamp(c.lt / 0.18), color: GOLD }), { set: cheer(1) });
  };
  const liveTV = c => {
    field(c); theo(); stance(c.t);
    K.cam(c, [12, 16, 36], [-30, 1, -2], 40, { drift: [-8, 0, 0] });
    return K.out(c, {}, g => tvFeed(g, c.t, clamp(c.lt / 0.15)), { set: cheer(1), shadowBox: 40 });
  };
  TL.line('l101', gradDay, 'thirty', stands, 'whole', liveTV);

  // ---- 102  Tradition closes the show: the Honor Roll against the Target. Four on one. It usually lasts nine seconds. ----------------
  // where the four stand before it starts (Hog steps up when it does)
  const HOG0 = () => { const g = hogAt(FS, 0.2); return V(g.x + 1.3, 0, g.z); };
  const TA = tallyStart();
  function stance(t, o = {}) {
    const h0 = HOG0(); if (!o.noHog) K.hog.at(h0.x, h0.z, FS.h(0)).face('grin').pose(A.crossed(K.hog.d, {}));
    if (!o.noTally) K.tally.at(TA.x + 1.5, TA.z + 2.5, faceTo(V(TA.x + 1.5, 0, TA.z + 2.5), S)).face('smirk').pose(standPose(K.tally.d, { lean: 2 }));
    if (!o.noSloane) K.sloane.at(SL.x, SL.z, SLH).face('cold').pose(standPose(K.sloane.d, { lean: 1 }));
    if (!o.noCade) cade('smug', 0, CHF, { read: 1 });
  }
  const boardShow = c => {
    field(c, { board: board(c.t, { top: 'TRADITION · THE CLOSING EVENT', clock: '0:00' }) }); theo(); stance(c.t);
    K.cam(c, [-43, 6.5, 0], [-61.2, 9.8, 0], 40, { push: 0.08 });
    return K.out(c, {}, null, { set: cheer(0.9), key: KEY });
  };
  // the four walk out abreast, the stage behind them
  const WALK4 = [['hog', -2.6, 'grin'], ['tally', -0.9, 'smirk'], ['sloane', 0.8, 'cold'], ['cade', 2.5, 'smug']];
  const honorRoll = c => {
    field(c); const x0 = -26 - 1.25 * c.lt;
    for (const [n, dz, f] of WALK4) { const a = K[n]; a.at(x0 + 0.2 * Math.abs(dz), dz, -90).face(f).pose(walkPose(a.d, c.lt * 1.9 + dz, { stride: 0.5 })); }
    K.cam(c, [x0 - 5.0, 0.6, 0.6], [x0, 1.25, 0], 38, {});
    return K.out(c, {}, null, { set: cheer(1), key: KEYR });
  };
  // the Target: the plate on his chest
  const target = c => {
    field(c); theo(); stance(c.t);
    const ch = K.theo.w('chest');
    K.cam(c, [ch.x + 1.25, ch.y - 0.05, ch.z + 0.25], [ch.x, ch.y + 0.04, ch.z], 30, { push: 0.1 });
    return K.out(c, {}, null, { set: cheer(0.8), key: KEY });
  };
  // four on one: the four in their places round the spot, numbered
  const fourOnOne = c => {
    field(c); stance(c.t);
    K.cam(c, [-42, 14, 14], [-42.5, 0, -2], 50, { push: 0.05 });
    return K.out(c, {}, g => {
      const ps = [['hog', 1], ['tally', 2], ['sloane', 3], ['cade', 4]];
      for (const [n, i] of ps) { const p = K[n].w('hip'), q = V(p.x, 0, p.z); floorRing(g, K.px, q, 0.6, RED, 7); const [x, y] = K.px(V(q.x, 2.3, q.z)); HUD.label(g, String(i), x, y, 72, { pop: clamp((c.lt - 0.08 * i) / 0.12), color: RED }); }
      floorRing(g, K.px, S, 0.6, '#FFFFFF', 7); const [sx, sy] = K.px(V(S.x, 0, S.z)); HUD.label(g, 'TARGET', sx, sy + 70, 54, { pop: 1 });
      HUD.label(g, '4 ON 1', W * 0.5, H * 0.13, 130, { pop: clamp(c.lt / 0.15), color: GOLD });
    }, { set: cheer(0.9), shadowBox: 22 });
  };
  // it usually lasts nine seconds: the board counts them
  const nineSec = c => {
    const n = Math.min(9, Math.floor(c.lt / (c.dur - 0.25) * 10));
    field(c, { board: board(c.t, { top: 'IT USUALLY LASTS', clock: '0:0' + n, note: 'AVG' }) }); theo(); stance(c.t);
    K.cam(c, [-47, 8.5, 0], [-61.2, 10.5, 0], 36, { push: 0.06 });
    return K.out(c, {}, null, { set: cheer(0.9), key: KEY });
  };
  TL.line('l102', boardShow, 'honor', honorRoll, 'target', target, 'four', fourOnOne, 'it', nineSec);

  // ---- 103  You walk out with your hands in your pockets. ---------------------------------------------------------------------------
  const W0 = T('l103'), WIN = T('l104') - 0.3;      // he walks in from the south to the spot, and turns to face them
  let WH = 180;
  const walkIn = t => {
    const u = clamp((t - W0 + 0.6) / (WIN - W0 + 0.6)), p = V(S.x, 0, S.z + lerp(5.2, 0, u)), turn = ease.inOut(clamp((t - WIN + 0.1) / 0.4)); WH = lerp(180, 90, turn);
    return theo('deadpan', u < 1 ? pocketWalk((t - W0) * 2.0) : K.pocket({ lean: -1 }), { at: p, h: WH });
  };
  const walkOut = c => {
    field(c); walkIn(c.t); stance(c.t);
    const p = K.theo.w('hip');
    K.cam(c, [p.x + 0.5, 0.75, p.z - 3.4], [p.x, 1.05, p.z + 1.0], 34, {});
    return K.out(c, {}, null, { set: cheer(1), key: KEYR });
  };
  const pocketsClose = c => {
    field(c); walkIn(c.t); stance(c.t);
    const p = K.theo.w('hip');
    const f = fwd(WH), l = leftOf(WH);
    K.cam(c, [p.x + f.x * 1.05 + l.x * 0.25, p.y + 0.05, p.z + f.z * 1.05 + l.z * 0.25], [p.x, p.y + 0.02, p.z], 34, {});
    return K.out(c, {}, null, { set: cheer(1), key: KEY });
  };
  TL.line('l103', walkOut, 'hands', pocketsClose);

  // ---- 104-108  Hog -------------------------------------------------------------------------------------------------------------------
  // where Hog stands so that the big one ends at Theo's face; lat: metres to the side of it (the frame's +X), so it misses
  const HGc = new Map();
  function hogAt(F, lat = 0) {
    const key = F.phi + ':' + lat; if (HGc.has(key)) return HGc.get(key);
    theoF(F); const hd = K.theo.w('headC');
    K.hog.at(0, 0, F.h(0)).tilt(0, 0).pose(bigPose(K.hog.d, { w: 1, k: 1, b: 0, f: 0 }, 0, hd.y - 0.02)); const w = K.hog.w('wrR');
    const off = F.v(lat, 0, -0.22), g = { x: hd.x - w.x + off.x, z: hd.z - w.z + off.z, fy: hd.y - 0.02 }; HGc.set(key, g); return g;
  }
  // the fight's Hog: he steps up, cocks both fists (slowly), throws in slow motion through the lesson, misses by an inch, and his
  // weight goes on over the front foot
  const HUP = T('l104'), HW0 = T('l104', 'both') - 0.05, HW1 = T('l105') - 0.1, HK1 = T('l106', 'inch') + 0.05, HF1 = T('l106', 'it') - 0.05;
  const hogFight = t => {
    const w = ease.inOut(clamp((t - HW0) / (HW1 - HW0))), k = ease.inOut(clamp((t - HW1) / (HK1 - HW1))), f = ease.out(clamp((t - HK1) / (HF1 - HK1)));
    return { sw: { w, k, b: 0, f }, wsh: lerp(0.85, 1, k), both: w };
  };
  const hogS = (t, face = null) => {
    const g = hogAt(FS, 0.2), d = K.hog.d, hf = hogFight(t), up = ease.inOut(clamp((t - HUP) / 0.55)), h0 = HOG0();
    let P = bigPose(d, hf.sw, hf.wsh, g.fy); P = bothFists(P, d, hf.both);
    return K.hog.at(lerp(h0.x, g.x, up), lerp(h0.z, g.z, up), FS.h(0)).tilt(0, 0).face(face || (hf.sw.w > 0.2 ? 'rage' : 'grin')).pose(up < 1 && hf.sw.w <= 0 ? mixPose(A.crossed(d, {}), P, up) : P);
  };
  // Theo's inch: he leans a little to his own left as the fist arrives, and stays there
  const INCH = HK1 - 0.45;
  const theoInch = (t, face = 'deadpan') => { const dk = ease.inOut(clamp((t - INCH) / 0.3)); return theo(face, dk > 0 ? A.dodge(K.theo.d, { dir: 0.16 * dk, duck: 0, base: K.pocket({ lean: -1 }) }) : null); };
  const others = (t, o = {}) => stance(t, { noHog: true, ...o });
  const hogFirst = c => {
    field(c); theo(); const a = hogS(c.t); others(c.t); const hh = a.w('headC');
    K.cam(c, FS.p(0.9, 1.55, 1.5).toArray(), [hh.x + 0.2, hh.y - 0.15, hh.z], 40, { push: 0.05 });      // over his right shoulder
    return K.out(c, {}, g => card(g, c, 'HOG', 'ROUND 1'), { set: cheer(0.9), key: KEYR });
  };
  const bothFistsShot = c => {
    field(c); theo(); const a = hogS(c.t); others(c.t);
    const hd = a.w('headC');
    K.cam(c, FS.p(0.7, 0.6, 0.3).toArray(), [hd.x, hd.y - 0.2, hd.z], 44, { push: 0.06 });      // low, from beside Theo: Hog's face between his fists
    return K.out(c, {}, null, { set: cheer(0.9), key: KEY });
  };
  // the lesson, in slow motion side on: from the back foot, through the hips, into the fist
  const SIDE = [FS.p(4.6, 1.2, -0.55).toArray(), FS.p(0, 1.15, -0.55).toArray(), 36];
  const inF = (x, y, m = 120) => [clamp(x, m * 1.6, W - m * 1.6), clamp(y, m, H - m)];
  const chain = (g, a, prog, broken = 0) => {
    const P = [a.w('anR'), a.w('hip'), a.w('chest'), a.w('wrR')].map(p => K.px(p));
    for (let i = 0; i < 3; i++) { const k = clamp(prog * 3 - i); if (k <= 0) continue; g.save(); if (broken > 0) { g.globalAlpha = 1 - 0.75 * broken; g.setLineDash([18, 22]); } CH.arrow(g, P[i], P[i + 1], { prog: k, w: 9, bend: 0.12, seed: i + 2 }); g.restore(); }
  };
  const chalkPunch = c => {
    field(c); theo(); const a = hogS(c.t); others(c.t);
    K.cam(c, ...SIDE.slice(0, 2), SIDE[2], { push: 0.03 });
    return K.out(c, {}, g => {
      chain(g, a, clamp(c.lt / 1.2));
      const qf = K.px(a.w('anR')), [fx, fy] = inF(qf[0] - 150, qf[1] - 40); CH.write(g, 'FEET', fx, fy, { size: 80, prog: clamp(c.lt * 3) });
      const qh = K.px(a.w('wrR')), [hx, hy] = inF(qh[0] + 60, qh[1] - 120); if (c.lt > 0.9) CH.write(g, 'FIST', hx, hy, { size: 80, prog: clamp((c.lt - 0.9) * 3) });
    }, { set: cheer(0.6), key: KEYR });
  };
  const noGround = c => {
    field(c); theo(); const a = hogS(c.t); others(c.t);
    K.cam(c, ...SIDE.slice(0, 2), SIDE[2], { push: 0.03 });
    const er = clamp((c.lt - 0.15) / 0.6), gone = clamp((c.lt - c.word('nothing') + 0.1) / 0.3);
    return K.out(c, {}, g => {
      chain(g, a, 1, gone);
      // the ground under his feet in chalk, then rubbed out
      const l = a.w('anL'), r = a.w('anR'), [x0, y0] = K.px(V(r.x, 0.01, r.z)), [x1, y1] = K.px(V(l.x, 0.01, l.z)), dx = (x1 - x0) * 0.35;
      if (er < 1) { const a = [lerp(x0 - dx, x1 + dx, er), lerp(y0, y1, er)]; cline(g, [a, [x1 + dx, y1]], '#FFFFFF', 12, 1); }      // rubbed out from the back foot forward
      if (gone > 0) CH.write(g, 'NOTHING BEHIND IT', W * 0.5, H * 0.88, { size: 96, prog: gone });
    }, { set: cheer(0.6), key: KEYR });
  };
  TL.line('l104', hogFirst, 'both', bothFistsShot);
  TL.line('l105', chalkPunch, 'take', noGround);

  // the inch: close on his face, the glove going past it
  const oneInch = c => {
    field(c); const th = theoInch(c.t); const a = hogS(c.t); others(c.t);
    const hd = th.w('headC');
    K.cam(c, [hd.x - 1.45, hd.y + 0.12, hd.z + 0.55], [hd.x + 0.35, hd.y - 0.02, hd.z + 0.12], 30, { push: 0.04 });
    return K.out(c, {}, g => {
      const w = a.w('wrR'), gap = clamp((c.t - INCH - 0.15) / 0.2); if (gap <= 0) return;
      const [ax, ay] = K.px(V(hd.x, hd.y - 0.02, hd.z + 0.19)), [bx, by] = K.px(V(w.x, w.y, w.z - 0.08)), y = Math.min(ay, by) - 90;
      cline(g, [[ax, ay - 30], [ax, y], [bx, y], [bx, by - 30]], '#FFFFFF', 7, gap); HUD.label(g, '1 INCH', (ax + bx) / 2, y - 55, 70, { pop: gap });
    }, { set: cheer(0.6), key: KEY });
  };
  // his feet: all of him on the front one, the back heel up; 100 % red as in the Room
  const frontFoot = c => {
    field(c); theoInch(c.t); const a = hogS(c.t); others(c.t);
    const f = a.w('anL'), b = a.w('anR');
    K.cam(c, [f.x + 0.2, 0.3, f.z + 1.9], [(f.x + b.x) / 2, 0.3, (f.z + b.z) / 2], 40, { push: 0.04 });
    return K.out(c, {}, g => {
      floorRing(g, K.px, f, 0.22, RED, 11); floorRing(g, K.px, b, 0.2, '#FFFFFF', 5);
      const [lx, ly] = K.px(V(f.x, 0, f.z)), [rx, ry] = K.px(V(b.x, 0, b.z));
      HUD.label(g, '100%', lx, ly + 80, 72, { pop: clamp(c.lt / 0.15), color: RED }); HUD.label(g, '0%', rx, ry + 80, 56, { pop: clamp(c.lt / 0.15) });
    }, { set: cheer(0.6), key: KEYR });
  };
  // sixty years of it: back in the Room for a moment, year 60
  const sixtyYears = c => {
    K.in(c, 'room'); K.hands(false); theoF(FR);
    const g = hogAt(FR, 0), d = K.hog.d, hit = c.t - c.lt + 0.45 + 0.55 * Math.floor(Math.max(0, c.lt - 0.2) / 0.55);
    const sw = (() => { const t = c.t, h = hit; if (t < h - 0.45) return { w: ease.inOut(clamp((t - h + 0.7) / 0.25)), k: 0, b: 0, f: 0 }; if (t < h + 0.1) return { w: 1, k: ease.in(clamp((t - h + 0.2) / 0.2)), b: 0, f: 0 }; return { w: 1, k: 1, b: ease.inOut(clamp((t - h - 0.1) / 0.35)), f: 0 }; })();
    const a = K.hog.at(g.x, g.z, 0).tilt(0, 0).face('rage').pose(bigPose(d, sw, 1, g.fy));
    K.cam(c, [-3.7, 1.0, -0.45], [0.0, 0.78, -0.5], 38, { push: 0.05 });
    return K.out(c, {}, g2 => {
      const fL = a.w('anL'), fR = a.w('anR'); floorRing(g2, K.px, fL, 0.2, RED, 11); floorRing(g2, K.px, fR, 0.2, '#FFFFFF', 5);
      const [lx, ly] = K.px(V(fL.x, 0, fL.z)); HUD.label(g2, '100%', lx, ly + 80, 64, { pop: 1, color: RED });
      HUD.label(g2, 'YEAR 60', W * 0.18, H * 0.14, 84, { pop: 1, color: GOLD });
    }, { key: KEY, flash: 0.5 * bump(c.lt, 0, 0.12) });
  };
  TL.line('l106', oneInch, 'all', frontFoot, 'it', sixtyYears);

  // he goes into the turf: the hips lead, he turns over them, head first into the ground up to the waist; the legs stay up and kick
  const DV0 = T('l107') + 0.02, DVH = T('l107', 'turf') - 0.06;
  const hogDive = t => {
    const g = hogAt(FS, 0.2), d = K.hog.d, H0 = V(g.x, 0, g.z), hd = faceTo(H0, D), f = fwd(hd), u = clamp((t - DV0) / (DVH - DV0)), th = 165 * ease.inOut(u);
    const hip = H0.clone().addScaledVector(f, 0.12).lerp(D, ease.inOut(u)); hip.y = lerp(d.hipH, 0.05, ease.in(u)) + 0.45 * Math.sin(Math.PI * u) * (1 - 0.5 * u);
    const root = hip.clone().addScaledVector(f, -d.hipH * Math.sin(th * DEG)); root.y = hip.y - d.hipH * Math.cos(th * DEG);
    const s = A.dimsOf(d), stuck = t >= DVH, kick = stuck ? (t - DVH) : 0;
    const P = { ...standPose(d, {}), handL: [0.18, s.shY + 0.32, 0.4], handR: [-0.18, s.shY + 0.32, 0.4], elbowL: [1, 0, 0], elbowR: [-1, 0, 0], curlL: 0.6, curlR: 0.6 };
    if (stuck) { const a = Math.sin(kick * 10), b = Math.sin(kick * 10 + 2.2), dm = Math.exp(-kick * 0.6); P.footL = [d.hipW + 0.06, d.ankleH + 0.18 * (0.5 + 0.5 * a) * dm, 0.18 * a * dm]; P.footR = [-d.hipW - 0.06, d.ankleH + 0.18 * (0.5 + 0.5 * b) * dm, 0.18 * b * dm]; P.kneeL = [0.2, 0, 1]; P.kneeR = [-0.2, 0, 1]; }
    else if (u > 0) { const P0 = bigPose(d, { w: 1, k: 1, b: 0, f: 1 }, 1, g.fy); return K.hog.at(root.x, root.z, hd, Math.max(0, root.y)).tilt(th, 0).face('rage').pose(mixPose(P0, P, ease.inOut(clamp(u * 1.6)))); }
    return K.hog.at(root.x, root.z, hd, root.y).tilt(th, 0).face('stuck').pose(P);
  };
  const crater = (st, t) => {
    const tau = t - DVH; if (tau < 0) return;
    st.crater.group.visible = true; st.crater.group.position.set(D.x, 0, D.z); st.crater.group.scale.setScalar(0.55); st.clods.update(tau, V(D.x, 0.1, D.z), { speed: 6, up: 1, g: 14 });
    for (let i = 0; i < 10; i++) { const r = srand(40 + i), a = r() * TAU, k = clamp(tau / 1.4), s = 0.2 + 0.5 * k * rr(r, 0.6, 1.2); st.cloud.add(D.x + Math.cos(a) * (0.3 + 1.1 * k), 0.12 + 0.7 * k * r(), D.z + Math.sin(a) * (0.3 + 1.1 * k), s, { seed: r(), alpha: 0.8 * (1 - k), heat: 0, tone: FX.TONES.dust }); }
  };
  const intoTurf = c => {
    const st = field(c); theoInch(c.t); if (c.t < DV0) hogS(c.t); else hogDive(c.t); others(c.t); crater(st, c.t);
    K.cam(c, [S.x - 6.0, 1.6, S.z + 3.2], [S.x - 0.4, 0.8, S.z + 0.9], 42, { shake: 0.12, from: DVH - (c.t - c.lt), decay: 5 });      // from the west-south-west: he goes past Theo's right, toward us
    return K.out(c, {}, g => { const tau = c.t - DVH; if (tau >= 0 && tau < 0.2) { const [x, y] = K.px(V(D.x, 0.2, D.z)); inkBurst(g, x, y, 90 + tau * 1800, 240 + tau * 2600, 5, { n: 18, alpha: 1 - tau / 0.2, lw: 8 }); } }, { set: cheer(0.7), key: KEY, flash: 0.35 * bump(c.t, DVH, 0.1) });
  };
  TL.line('l107', intoTurf);
  // "It resets, right?" He looks down at the legs.
  const toHog = faceTo(S, D);
  const resetsRight = c => {
    const st = field(c); hogDive(c.t); others(c.t); crater(st, c.t);
    const talk = c.t > T('l108') - 0.02 && c.t < T('l108', 'right') + 0.3;
    theo(talk ? 'say' : 'deadpan', { ...K.pocket({ lean: 2 }), head: [22, 0, 0] }, { h: toHog + 25 });
    K.cam(c, [S.x - 0.6, 0.6, S.z + 3.9], [S.x - 1.07, 1.0, S.z + 0.94], 46, { push: 0.04 });      // the legs on the left, Theo on the right looking down at them
    return K.out(c, {}, null, { set: cheer(0.3), key: KEYR });
  };
  TL.line('l108', resetsRight);

  // ---- 109-111  Tally -----------------------------------------------------------------------------------------------------------------
  // on a circle round him; a growing: she turns left, he is on her left
  const tallyAt = (F, a, ph, R = 1.6, face = 'race') => { const p = F.p(R * Math.sin(a), 0, R * Math.cos(a)), h = F.h(Math.atan2(Math.cos(a), -Math.sin(a)) / DEG); K.tally.at(p.x, p.z, h).tilt(0, 0).face(face).pose(runPose(K.tally.d, ph)); return p; };
  const trail = (g, F, a0, a1, R, w = 26) => { const n = 24, pts = Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return K.px(F.p(R * Math.sin(a), 0.9, R * Math.cos(a))); }); for (let i = 1; i <= n; i++) cline(g, [pts[i - 1], pts[i]], TEAL, w * (i / n), 1, 0.55 * (i / n)); };
  const hogStuck = (st, t) => { hogDive(Math.max(t, DVH + 0.01)); crater(st, Math.max(t, DVH + 2)); };
  const tallyBlur = c => {
    const st = field(c); theoInch(c.t); hogStuck(st, c.t); others(c.t, { noTally: true });
    const a = Math.PI + c.lt * TAU * 1.5, p = tallyAt(FS, a, c.t * 4.4);
    K.cam(c, FS.p(0.35, 1.9, 2.7).toArray(), FS.p(0, 0.95, -0.5).toArray(), 40, { push: 0.05 });
    return K.out(c, {}, g => { trail(g, FS, a - 1.6, a, 1.6, 34); const [x, y] = K.px(V(p.x, 1.0, p.z)); speedLines(g, x, y, { n: 36, inner: 0.2, reach: 0.6, alpha: 0.4, color: '40,150,150', seed: 7 + Math.floor(c.t * 30) }); card(g, c, 'TALLY', 'ROUND 2'); }, { set: cheer(0.6), key: KEY });
  };
  const ofCourse = c => {
    const st = field(c); theoInch(c.t); hogStuck(st, c.t); others(c.t, { noTally: true });
    const a = Math.PI * 0.6 + c.lt * TAU * 1.3, p = tallyAt(FS, a, c.t * 4.6);
    K.cam(c, FS.p(0, 4.6, 1.3).toArray(), FS.p(0, 0, -0.15).toArray(), 42, {});
    return K.out(c, {}, g => {
      trail(g, FS, a - 2.6, a, 1.6, 30);
      const [x, y] = K.px(FS.p(-1.9, 0, 0)); HUD.label(g, '← LEFT', x - 40, y, 84, { pop: clamp((c.lt - c.word('left') + 0.1) / 0.15) });
    }, { set: cheer(0.6), key: KEY });
  };
  TL.line('l109', tallyBlur, 'of', ofCourse);
  // she sets off from 9 m east of him, on the line through him to the post; he is a step to his left when she gets there
  const TST = T('l110', 'now') - 0.15, TSTEP = 0.17;
  const theoStep = (t, face = 'deadpan') => { const u = ease.inOut(clamp((t - TST) / TSTEP)), p = S.clone().lerp(T2, u); return theo(face, K.pocket({ lean: -1 }), { at: p, y: 0.05 * Math.sin(Math.PI * u) }); };
  const TEND = CLANG, TFALL = 0.5;
  const tallyRun = t => {
    const d = K.tally.d, h = faceTo(TA, PAD);
    if (t < TLA) { const crouch = ease.inOut(clamp((t - T('l110') + 0.2) / 0.5)), s = A.dimsOf(d);
      const P = { ...standPose(d, { lean: lerp(2, 38, crouch) }), hip: [0, d.hipH - 0.28 * crouch, -0.1 * crouch], footL: [d.hipW, d.ankleH, 0.35 * crouch], footR: [-d.hipW, d.ankleH, -0.35 * crouch], kneeL: [0, 0, 1], kneeR: [0, 0, 1], handL: [0.2, lerp(s.shY - 0.5, 0.32, crouch), lerp(0.05, 0.42, crouch)], handR: [-0.2, lerp(s.shY - 0.5, 0.32, crouch), lerp(0.05, 0.42, crouch)], curlL: 0.3, curlR: 0.3 };
      return { p: K.tally.at(TA.x, TA.z, h).tilt(0, 0).face('race').pose(P), run: 0 };
    }
    if (t < TEND) { const p = TA.clone().addScaledVector(TDIR, TV * (t - TLA)); return { p: K.tally.at(p.x, p.z, h).tilt(0, 0).face('race').pose(runPose(d, (t - TLA) * 9)), run: 1, at: p }; }
    const tau = t - TEND, u = ease.out(clamp(tau / TFALL)), p = TA.clone().addScaledVector(TDIR, TV * (TEND - TLA) - 0.45 * u);
    return { p: K.tally.at(p.x, p.z, h, 0.1 * Math.sin(Math.PI * u)).tilt(-84 * ease.in(clamp(tau / TFALL)), 0).face('shock').pose(mixPose(runPose(d, 0.3), { ...standPose(d, {}), handL: [0.3, 0.9, 0.2], handR: [-0.3, 0.9, 0.2] }, u)), run: 2 };
  };
  const tallyStreak = (g, t) => { if (t < TLA || t > TEND + 0.05) return; const p0 = TA.clone().addScaledVector(TDIR, Math.max(0, TV * (t - TLA) - 6)), p1 = TA.clone().addScaledVector(TDIR, TV * (Math.min(t, TEND) - TLA)); const a = K.px(V(p0.x, 1.0, p0.z)), b = K.px(V(p1.x, 1.0, p1.z)); cline(g, [a, b], TEAL, 40, 1, 0.5); cline(g, [a, b], '#FFFFFF', 12, 1, 0.6); };
  const beforePost = c => {
    const st = field(c); theoStep(c.t); hogStuck(st, c.t); others(c.t, { noTally: true }); tallyRun(c.t);
    const behind = TA.clone().addScaledVector(TDIR, -3.2);
    K.cam(c, [behind.x, 1.25, behind.z - 0.9], [S.x - 4, 1.6, S.z + 0.2], 22, { push: 0.08 });      // behind her: Theo, and the post right behind him
    return K.out(c, {}, g => tallyStreak(g, c.t), { set: cheer(0.6), key: KEYR });
  };
  const notThere = c => {
    const st = field(c); theoStep(c.t); hogStuck(st, c.t); others(c.t, { noTally: true }); const tr = tallyRun(c.t);
    const wp = ease.inOut(clamp((c.t - TSP + 0.02) / 0.2)), tg = V(T2.x, 1.1, T2.z + 0.5).lerp(V(PAD.x + 0.7, 1.0, PAD.z), wp);
    K.cam(c, [S.x + 2.5, 1.5, S.z + 5.0], tg.toArray(), lerp(36, 28, wp), { shake: 0.08, from: CLANG - (c.t - c.lt), decay: 5 });
    return K.out(c, {}, g => {
      tallyStreak(g, c.t);
      const tau = c.t - CLANG; if (tau >= 0 && tau < 0.45) { const [x, y] = K.px(V(PAD.x + 0.3, 1.5, PAD.z + 0.35)); if (tau < 0.15) burstStar(g, x + 40, y - 40, 70 * (1 - tau / 0.15), 9, { fill: '#FFFFFF', stroke: INK, lw: 5 }); HUD.label(g, 'CLANG!', x + 60, y - 170, 90, { pop: clamp(tau / 0.08), color: '#FFD45A' }); }
    }, { set: cheer(0.7), key: KEYR, flash: 0.25 * bump(c.t, CLANG, 0.08) });
  };
  TL.line('l110', beforePost, 'now', notThere);
  // her phone comes off her wrist as she goes by him, turns over in the air and lands at his feet, screen up, still streaming
  // the phone lands far enough from his feet that its lens does not clip his trousers
  const PH = T2.clone().addScaledVector(fwd(90), 0.75).add(V(0, 0, 0.12)), PL = T('l111', 'lands') + 0.02, PF = PL - TSP;
  const phoneAt = t => {
    const tau = t - TSP; if (tau < 0) return null; const u = clamp(tau / PF), y0 = 1.0, vy = (0.006 - y0 + 0.5 * 9.8 * PF * PF) / PF;
    if (tau < PF) { const p = S.clone().lerp(PH, u); p.y = y0 + vy * tau - 4.9 * tau * tau; return { p, r: [tau * 9, tau * 4, tau * 6] }; }
    const b = tau - PF, hop = 0.05 * Math.abs(Math.sin(b * 18)) * Math.exp(-b * 9); return { p: V(PH.x, 0.006 + hop, PH.z), r: [-Math.PI / 2, 0, 0.3] };
  };
  const phone = t => { const q = phoneAt(t); if (q) K.give('phone', HR.makePhone, K.set.scene, q.p.toArray(), q.r, 1.25); return q; };
  const fallen = (st, t) => { tallyRun(Math.max(t, TEND + TFALL + 0.1)); };
  const phoneFeet = c => {
    const st = field(c); theo('deadpan', { ...K.pocket({ lean: 2 }), head: [26, 0, 0] }, { at: T2 }); hogStuck(st, c.t); others(c.t, { noTally: true }); fallen(st, c.t); const q = phone(c.t);
    K.cam(c, [PH.x + 0.45, 0.6, PH.z + 0.32], [PH.x - 0.08, 0.05, PH.z - 0.02], 42, { push: 0.05 });
    return K.out(c, {}, g => {
      if (!q || c.t < PL) return; const [x, y] = K.px(PH), k = clamp((c.t - PL - 0.1) / 0.15);
      g.save(); g.globalAlpha = k; g.fillStyle = '#E5342B'; g.beginPath(); g.roundRect(x + 90, y - 150, 150, 64, 8); g.fill(); g.fillStyle = '#FFFFFF'; g.font = '46px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LIVE', x + 165, y - 117);
      g.font = '52px Bebas'; g.fillText('2.4M WATCHING', x + 165, y - 45); g.restore();
    }, { set: cheer(0.5), key: KEY });
  };
  // what the phone sees: him, from the grass, looking down into it. "Smile."
  const smilePOV = c => {
    const st = field(c); const talk = c.t > T('l111', 'smile') - 0.03 && c.t < T('l111', 'smile') + 0.45;
    theo(talk ? 'say' : 'deadpan', { ...K.pocket({ lean: 4 }), head: [30, 0, 0] }, { at: T2 }); hogStuck(st, c.t); others(c.t, { noTally: true }); fallen(st, c.t);
    const hd = K.theo.w('headC');
    K.cam(c, [PH.x, 0.15, PH.z], [hd.x, hd.y, hd.z], 64, { hand: 0 });
    return K.out(c, {}, g => streamFrame(g, c.t), { set: cheer(0.4), key: KEYR });
  };
  TL.line('l111', phoneFeet, 'smile', smilePOV);

  // ---- 112-115  Sloane ----------------------------------------------------------------------------------------------------------------
  const sloane = (face, sq = 0, o = {}) => { const d = K.sloane.d, P = A.holdUp(d, 'R', { h: 0.42, out: 0.36, x: 0.1, palm: [0, 1, 0.2], base: standPose(d, { lean: 2 }) }); return K.sloane.at(SL.x, SL.z, o.h ?? SLH).tilt(0, 0).face(face).pose(o.pose || { ...P, curlR: lerp(0.25, 1, sq) }); };
  const LIFT0 = T('l112') + 0.05, DROP = T('l113', 'cannot') + 0.05, DROPT = Math.sqrt(2 * 0.62 / 9.8), LAND = DROP + DROPT, WK0 = LAND + 0.2, WK1 = T('l113', 'opens') - 0.08;
  const grip = t => (t < DROP - 0.15 ? 1 : t < DROP ? 0.5 + 0.5 * Math.sin(t * 70) : 0);
  // Theo through Sloane's turn: lifted, dropped when her eyes are shut, then a walk round to her left side
  const theoS = (t, face = 'deadpan') => {
    if (t < DROP) { const lift = ease.inOut(clamp((t - LIFT0) / 0.7)); return theo(face, null, { at: T2, y: 0.62 * lift, h: 90 - 25 * lift, tilt: -5 * lift, roll: 3 * lift }); }
    if (t < LAND) { const tau = t - DROP; return theo(face, null, { at: T2, y: Math.max(0, 0.62 - 4.9 * tau * tau), h: 65 }); }
    if (t < WK0) { const sq = bump(t, LAND, 0.2); return theo(face, { ...K.pocket({ lean: 4 }), hip: [0, K.theo.d.hipH - 0.08 * sq, 0] }, { at: T2, h: 65 }); }
    const u = clamp((t - WK0) / (WK1 - WK0)), p = T2.clone().lerp(T3, ease.inOut(u)), hw = faceTo(T2, T3), turn = ease.inOut(clamp((t - WK1) / 0.35));
    return theo(face, u < 1 ? pocketWalk((t - WK0) * 2.2) : K.pocket({ lean: -1 }), { at: p, h: u < 1 ? lerp(65, hw, clamp((t - WK0) / 0.25)) : lerp(hw, SLH, turn) });
  };
  const fight3 = (st, t) => { hogStuck(st, t); fallen(st, t); phone(t); cade('smug', 0, CHF, { read: 1 }); };
  const PAIR = () => { const m = SL.clone().add(T2).multiplyScalar(0.5), n = V(SL.z - T2.z, 0, -(SL.x - T2.x)).normalize(); return { m, n }; };
  const sloaneLift = c => {
    const st = field(c); fight3(st, c.t); const sq = ease.inOut(clamp((c.t - LIFT0 - 0.4) / 0.3)); sloane('cold', sq); const th = theoS(c.t);
    const { m, n } = PAIR(), cam = m.clone().addScaledVector(n, -4.6);
    K.cam(c, [cam.x, 1.5, cam.z], [m.x, 1.45, m.z], 40, { push: 0.05 });
    return K.out(c, {}, g => { const p = th.w('chest'), [x, y] = K.px(p), [, yt] = K.px(V(p.x, p.y + 1.0, p.z)); tkRing(g, x, y, Math.abs(y - yt) * 0.85, grip(c.t)); const hw = K.sloane.w('wrR'), [hx, hy] = K.px(V(hw.x, hw.y + 0.08, hw.z)); tkRing(g, hx, hy, 90, 0.85); card(g, c, 'SLOANE', 'ROUND 3'); }, { set: cheer(0.6), key: KEYR });
  };
  // close on her: the eyes shut for the scream, and the scream does not come
  const shutsEyes = c => {
    const st = field(c); fight3(st, c.t); sloane(c.lt > c.word('shuts') - 0.1 ? 'shut' : 'cold', 1); theoS(c.t);
    const sl = K.sloane, hd = sl.w('headC'), f = fwd(SLH);
    K.cam(c, [hd.x + f.x * 1.15 + leftOf(SLH).x * 0.3, hd.y - 0.14, hd.z + f.z * 1.15 + leftOf(SLH).z * 0.3], [hd.x, hd.y - 0.04, hd.z], 32, { push: 0.04 });
    return K.out(c, {}, g => { const hw = sl.w('wrR'), [hx, hy] = K.px(V(hw.x, hw.y + 0.08, hw.z)); tkRing(g, hx, hy, 150, 0.9); balloon(g, W * 0.12, H * 0.3, (c.lt - c.word('scream') + 0.05) / 0.15, 0.8, '. . .', INK); }, { set: cheer(0.4), key: KEYR });
  };
  TL.line('l112', sloaneLift, 'shuts', shutsEyes);
  // she cannot hold what she cannot see: the grip goes, he lands, and walks round to her side
  const cannotHold = c => {
    const st = field(c); fight3(st, c.t); sloane('shut', 1); const th = theoS(c.t);
    const { m, n } = PAIR(), cam = m.clone().addScaledVector(n, -5.0);
    K.cam(c, [cam.x, 1.4, cam.z], [m.x + 0.4, 1.1, m.z - 0.3], 42, {});
    return K.out(c, {}, g => {
      const p = th.w('chest'), [x, y] = K.px(p), [, yt] = K.px(V(p.x, p.y + 1.0, p.z)); tkRing(g, x, y, Math.abs(y - yt) * 0.85, grip(c.t));
      const [sx, sy] = K.px(K.sloane.w('headC')); eyeOff(g, sx, sy - 150, 0.9, clamp((c.lt - c.word('see') + 0.1) / 0.15));
    }, { set: cheer(0.4), key: KEYR });
  };
  // her eyes open on empty air; then she turns her head, and he is beside her
  const OPEN = T('l113', 'opens'), TURN = T('l113', 'beside') - 0.35;
  const beside = c => {
    const st = field(c); fight3(st, c.t); theoS(c.t);
    const d = K.sloane.d, look = ease.inOut(clamp((c.t - TURN) / 0.3)), up = ease.inOut(clamp((c.t - OPEN) / 0.25)) * (1 - look);
    sloane(c.t < OPEN ? 'shut' : c.t > TURN + 0.15 ? 'shock' : 'cold', 0, { pose: { ...standPose(d, { lean: 1 }), head: [-14 * up, 55 * look, 0] } });
    const hd = K.sloane.w('headC'), f = fwd(SLH), cam = V(hd.x + f.x * 2.3, 1.45, hd.z + f.z * 2.3);
    K.cam(c, cam.toArray(), [hd.x + leftOf(SLH).x * 0.4, 1.4, hd.z + leftOf(SLH).z * 0.4], 34, { push: 0.04 });
    return K.out(c, {}, null, { set: cheer(0.3), key: KEY });
  };
  TL.line('l113', cannotHold, 'when', beside);
  // "Please."
  const please = c => {
    const st = field(c); fight3(st, c.t); sloane('shock', 0, { pose: { ...standPose(K.sloane.d, { lean: 1 }), head: [0, 40, 0] } });
    const talk = c.lt < 0.55; theo(talk ? 'say' : 'deadpan', { ...K.pocket({ lean: -1 }), head: [6, -30, 0] }, { at: T3, h: SLH });
    const hd = K.theo.w('headC'), f = fwd(SLH - 30);
    K.cam(c, [hd.x + f.x * 1.05, hd.y - 0.05, hd.z + f.z * 1.05], [hd.x, hd.y, hd.z], 30, { push: 0.04 });
    return K.out(c, {}, null, { set: cheer(0.2), key: KEYR });
  };
  TL.line('l114', please);
  const SIT0 = T('l115', 'sits') - 0.1;
  const sloaneSit = t => { const d = K.sloane.d, k = ease.inOut(clamp((t - SIT0) / 0.6)); return K.sloane.at(SL.x, SL.z, SLH).tilt(0, 0).face('shock').pose(mixPose({ ...standPose(d, { lean: 1 }), head: [0, 40, 0] }, A.sitLow(d, { seat: 0.02, lean: 12 }), k)); };
  const sitsDown = c => {
    const st = field(c); fight3(st, c.t); sloaneSit(c.t); theo('deadpan', null, { at: T3, h: SLH });
    const m = SL.clone().add(T3).multiplyScalar(0.5), f = fwd(SLH), r = leftOf(SLH);
    K.cam(c, [m.x + f.x * 3.4 - r.x * 0.8, 0.75, m.z + f.z * 3.4 - r.z * 0.8], [m.x, 0.75, m.z], 36, { push: 0.04 });
    return K.out(c, {}, null, { set: cheer(0.2), key: KEY });
  };
  TL.line('l115', sitsDown);

  // ---- 116-117  Cade ------------------------------------------------------------------------------------------------------------------
  // Cade: arms crossed (aim 0) or the palm out (1); read: the cards up in his left hand, his eyes on them
  function cade(face, aim, h = CHF, o = {}) {
    const d = K.cade.d, s = A.dimsOf(d);
    let P = cadePose(d, aim, 0);
    if (o.read !== undefined && aim <= 0) { const r = o.read; P = { ...standPose(d, { lean: 2 }), handL: [0.06, s.shY - 0.22, 0.3], elbowL: [1, -0.5, 0], fingersL: [-0.3, 0.6, 0.6], palmL: [-0.2, 0.3, 1], curlL: 0.55, head: [lerp(-4, 20, r), o.yaw ?? 0, 0] }; }
    else if (o.yaw) P = { ...P, head: [P.head ? P.head[0] : 0, o.yaw, 0] };
    const a = K.cade.at(C.x, C.z, h).tilt(0, 0).face(face).pose(P);
    if (o.read !== undefined && aim <= 0) K.give('cards', HR.makeCards, a.fig.handL, [-0.02, 0.085, 0.03], [0.2, 0, 1.2]);
    return a;
  }
  const fight4 = (st, t) => { hogStuck(st, t); fallen(st, t); phone(t); sloaneSit(t); theo('deadpan', null, { at: T3, h: SLH }); };
  const LOOK = T('l116', 'looks'), TO_T = faceTo(C, T3) - CHF;
  const cadeLooks = c => {
    const st = field(c); fight4(st, c.t); const lk = ease.inOut(clamp((c.t - LOOK + 0.05) / 0.4));
    const a = cade(lk > 0.5 ? 'shock' : 'smug', 0, CHF, { read: 1 - lk, yaw: TO_T * lk });
    const hd = K.theo.w('headC'), ch = a.w('headC');
    K.cam(c, [hd.x, hd.y, hd.z], [ch.x, ch.y - 0.05, ch.z], 9, { push: 0.0, hand: 0.5 });      // his eyes on Cade, a long lens
    return K.out(c, {}, g => card(g, c, 'CADE', 'ROUND 4'), { set: cheer(0.2), key: KEYR, blur: 0 });
  };
  // then what he has always done: the palm comes up, at the spot
  const FIRE = T('l116', 'fires') + 0.04, OFF = T('l118') - 0.1;
  const palmC = () => { const w = K.cade.w('wrR'), f = fwd(CHF); return V(w.x + 0.1 * f.x, w.y + 0.07, w.z + 0.1 * f.z); };
  const beamEnd = (a, x) => a.clone().add(POD.clone().sub(a).multiplyScalar((x - a.x) / (POD.x - a.x)));
  const beamK = t => clamp((t - FIRE) / 0.06) * (1 - clamp((t - OFF) / 0.25));
  const beam = (c, o = {}) => { const k = beamK(c.t); if (k <= 0) return 0; const a = palmC(); K.set.beam.set(a, beamEnd(a, o.x ?? 53.58), { k, t: c.t, hitK: o.hitK ?? 0, r: o.r ?? 0.14, glow: o.glow ?? 0.35 }); return k; };
  const AIM0 = T('l116', 'then') + 0.1;
  const aimOf = t => ease.inOut(clamp((t - AIM0) / 0.45));
  const alwaysDone = c => {
    const st = field(c); fight4(st, c.t); const aim = aimOf(c.t); cade(aim > 0.6 ? 'aim' : 'smug', aim, CHF, aim > 0 ? {} : { read: 0, yaw: TO_T * (1 - clamp((c.t - AIM0 + 0.4) / 0.4)) });
    if (aim > 0.5) { const a = palmC(); K.set.beam.set(a, beamEnd(a, 53.58), { k: 0, charge: clamp((c.t - AIM0 - 0.3) / 1.2), t: c.t, r: 0.1, glow: 0.45 }); }
    const f = fwd(CHF), r = leftOf(CHF), cam = C.clone().addScaledVector(f, -1.7).addScaledVector(r, -0.75);
    K.cam(c, [cam.x, 1.78, cam.z], [S.x, 1.05, S.z], 30, { push: 0.04 });
    return K.out(c, {}, g => { if (aim > 0.8) { const [x, y] = K.px(V(S.x, 1.55, S.z)); crosshair(g, x, y, 1, clamp((aim - 0.8) * 5)); } }, { set: cheer(0.15), key: KEYR });
  };
  const firesSpot = c => {
    const st = field(c); fight4(st, c.t); cade('fire', 1); const k = beam(c, { r: 0.16, glow: 0.5 });
    K.cam(c, [S.x - 3.2, 1.35, S.z + 8.8], [S.x - 2.6, 1.2, S.z - 1.5], 44, { shake: 0.05 * k, from: FIRE - (c.t - c.lt), decay: 3 });
    return K.out(c, { bloom: [0.4, 0.5, 1.2] }, null, { set: cheer(0.1), key: KEYR, flash: 0.5 * bump(c.t, FIRE, 0.12), flashColor: '#FFF4C8' });
  };
  TL.line('l116', cadeLooks, 'then', alwaysDone, 'fires', firesSpot);
  // he is not falling: the light goes by in front of him, he stands beside her with his hands in his pockets
  const notFalling = c => {
    const st = field(c); fight4(st, c.t); cade('fire', 1); beam(c, { r: 0.07, glow: 0.12 });
    K.cam(c, [T3.x + 0.2, 0.9, T3.z - 3.1], [T3.x - 0.4, 1.1, T3.z + 3.0], 40, { push: 0.03 });      // behind them: the light goes by in front of them
    return K.out(c, { bloom: [0.4, 0.5, 1.2] }, null, { set: cheer(0.1), key: KEY });
  };
  // the spot is empty: the X on the grass, the light over it
  const spotEmpty = c => {
    const st = field(c); fight4(st, c.t); cade('fire', 1); beam(c, { r: 0.06, glow: 0.1 });
    K.cam(c, [S.x + 2.0, 0.9, S.z + 2.2], [S.x, 0.8, S.z], 44, { push: 0.04 });
    return K.out(c, { bloom: [0.4, 0.5, 1.2] }, null, { set: cheer(0.1), key: KEY });
  };
  // the stage: the light comes down the field and goes through it; smoke, sparks, the burn on the wall with the seal
  const WALLX = 53.58, PODX = 47.53, HIT = T('l117', 'light') - 0.05;
  const burns = (st, t, k) => {
    if (t < HIT) return; const a = palmC(), w = beamEnd(a, WALLX), p = beamEnd(a, PODX), tau = t - HIT;
    K.give('wallBurn', makeScorch, st.scene, [w.x - 0.02, w.y, w.z], [0, 0, Math.PI / 2], lerp(0.8, 2.2, clamp(tau / 0.8))).userData.mat.opacity = 1;
    K.give('podBurn', makeScorch, st.scene, [p.x - 0.01, p.y, p.z], [0, 0, Math.PI / 2], lerp(0.3, 0.7, clamp(tau / 0.6))).userData.mat.opacity = 1;
    st.shards.update(tau, V(w.x - 0.3, w.y, w.z), { speed: 9, up: 0.6, g: 12, dir: V(-0.6, 0.2, 0), spread: 0.8 });
    for (let i = 0; i < 18; i++) { const r = srand(90 + i), q = ((tau * 0.6 + r()) % 1), s = 0.3 + 1.2 * q; st.cloud.add(w.x - 0.6 - 2.5 * q * r(), w.y + 0.4 + 3.2 * q, w.z + rr(r, -1.2, 1.2) * q, s, { seed: r(), alpha: 0.8 * (1 - q) * clamp(tau / 0.3), heat: q < 0.2 && k > 0 ? 0.8 : 0 }); }
    for (let i = 0; i < 6; i++) { const r = srand(140 + i), q = ((tau * 0.9 + r()) % 1); st.cloud.add(p.x - 0.1, p.y + 0.3 + 1.2 * q, p.z + rr(r, -0.3, 0.3), 0.15 + 0.5 * q, { seed: r(), alpha: 0.85 * (1 - q), heat: q < 0.35 ? 1.0 : 0 }); }
  };
  const throughStage = c => {
    const st = field(c); fight4(st, c.t); cade('fire', 1); const k = beam(c, { r: 0.2, glow: 0.3, hitK: 1 }); burns(st, c.t, k);
    K.cam(c, [46.0, 3.4, 5.6], [51.0, 2.6, 0], 42, { push: 0.05, shake: 0.04, decay: 2 });
    return K.out(c, { bloom: [0.4, 0.5, 1.2] }, null, { set: cheer(0.05), key: KEYR, flash: 0.3 * bump(c.lt, 0, 0.1), shadowBox: 18 });
  };
  // the podium, close: the light goes through it, the speech goes up in the air and burns
  const PAGE0 = T('l117', 'podium') - 0.3;
  const pages = (st, t) => {
    const grp = K.give('pages', makePages, st.scene, [0, 0, 0]), tau = Math.max(0, t - PAGE0);
    grp.children.forEach((m, i) => {
      const u = m.userData, drag = 1.6, e = (1 - Math.exp(-drag * tau)) / drag, y = 2.66 + u.v.y * e - 1.2 * tau * tau * 0.5;
      m.position.set(POD.x + u.v.x * e * 0.6 + 0.04 * i - 0.2, Math.max(1.62, y), POD.z + u.v.z * e * 0.6 + 0.02 * i - 0.1);
      m.rotation.set(-Math.PI / 2 + u.spin.x * tau * 0.4, u.spin.y * tau * 0.4, u.spin.z * tau * 0.4 + i);
      const b = clamp(tau * u.burn * 0.9); m.material.color.setRGB(1 - 0.75 * b, 1 - 0.85 * b, 1 - 0.9 * b);
      if (i % 2 && tau > 0.2 && b < 0.95) st.cloud.add(m.position.x, m.position.y + 0.04, m.position.z, 0.05 + 0.05 * b, { seed: i * 0.13, alpha: 0.9, heat: 1.1 - b });
    });
  };
  const CAMP = V(46.2, 3.25, 1.7), TGP = V(47.7, 3.0, 0.1);
  const heroPage = (st, t) => {
    const tau = Math.max(0, t - PAGE0), u = ease.out(clamp(tau / 1.5)), dir = TGP.clone().sub(CAMP).normalize();
    const P1 = CAMP.clone().addScaledVector(dir, 1.15).add(V(0.12, 0.04, 0)), p = V(POD.x, 2.72, POD.z).lerp(P1, u); p.y += 0.25 * Math.sin(Math.PI * u) * (1 - u);
    const m = K.give('heroPage', makeHeroPage, st.scene, p.toArray()); m.lookAt(CAMP); m.rotateZ(0.18 * Math.sin(t * 5.1)); m.rotateX(0.3 * Math.sin(t * 3.7) * (1 - 0.6 * u)); m.rotateY(0.25 * Math.cos(t * 2.9));
    const b = 0.85 * clamp((tau - 0.6) / 2.0); m.userData.draw(b);
    if (b > 0) for (let i = 0; i < 4; i++) { const r = srand(170 + i), q = (tau * 1.6 + r()) % 1, side = V(rr(r, -0.12, 0.12), -0.107 + 0.215 * b, 0).applyQuaternion(m.quaternion); st.cloud.add(p.x + side.x, p.y + side.y + 0.05 * q, p.z + side.z, 0.025 + 0.04 * q, { seed: r(), alpha: 0.9 * (1 - q), heat: 1.1 - q }); }
    return m;
  };
  const podiumSpeech = c => {
    const st = field(c); fight4(st, c.t); cade('fire', 1); const k = beam(c, { r: 0.07, glow: 0.15, hitK: 1 }); burns(st, c.t, k); pages(st, c.t); heroPage(st, c.t);
    K.cam(c, CAMP.toArray(), TGP.toArray(), 40, { push: 0.05 });
    return K.out(c, {}, null, { set: cheer(0.05), key: KEYR, shadowBox: 10 });
  };
  TL.line('l117', notFalling, 'spot', spotEmpty, 'light', throughStage, 'podium', podiumSpeech);

  // ---- 118  Four on one. Eleven seconds. Your hands never left your pockets. ----------------------------------------------------------
  const BELL = T('l118', 'eleven');
  const elevenSec = c => {
    const st = field(c, { board: board(c.t, { top: 'FINAL', clock: '0:11', note: 'FINAL' }) }); fight4(st, c.t); cade('shock', 1); burns(st, Math.max(c.t, HIT + 3), 0);
    K.cam(c, [-46.5, 1.4, 4.5], [-60, 6.6, -0.4], 44, { push: 0.05 });
    return K.out(c, {}, null, { set: cheer(0), key: KEYR });
  };
  // all of it behind him: Hog's legs, the X, Cade with his palm still out, Tally at the post, Sloane on the grass; and him, hands in
  // his pockets, low, looking at us
  const handsPockets = c => {
    const st = field(c); hogStuck(st, c.t); fallen(st, c.t); phone(c.t); sloaneSit(c.t); cade('shock', 1); burns(st, Math.max(c.t, HIT + 3), 0);
    const cam = V(T3.x + 3.1, 0.55, T3.z - 2.3), hh = faceTo(T3, cam);
    theo('deadpan', null, { at: T3, h: hh });
    K.cam(c, cam.toArray(), [T3.x - 3.2, 1.55, T3.z + 2.6], 40, { push: 0.05 });
    return K.out(c, {}, null, { set: cheer(0), key: KEYR, shadowBox: 24 });
  };
  TL.line('l118', elevenSec, 'your', handsPockets);

  // ---- 119  Thirty thousand people make no sound at all. ------------------------------------------------------------------------------
  const silence = c => {
    const st = field(c); hogStuck(st, c.t); fallen(st, c.t); phone(c.t); sloaneSit(c.t); cade('shock', 1); theo('deadpan', null, { at: T3, h: SLH });
    K.cam(c, [-14, 1.5, 19], [-8, 8.5, 40], 40, { push: 0.12, lin: true });
    return K.out(c, {}, null, { set: cheer(0), key: KEY });
  };
  TL.line('l119', silence);

  // ---- sound ------------------------------------------------------------------------------------------------------------------------
  const shot = name => { const x = TL.shots.find(q => q.name === name && q.id >= 'l101' && q.id <= 'l119'); if (!x) throw new Error('sound: no shot ' + name); return x; };
  const at = (name, dt = 0) => shot(name).t0 + dt, len = name => shot(name).t1 - shot(name).t0, wd = (id, w) => TL.wordTime(id, w);
  const fx = (t, sfx, o = {}) => K.cues.push({ t: +Math.max(0, t).toFixed(3), sfx, ...o });
  const END = L('l119').cutOut;
  // the stands: a roar for the walk-out, lower while it happens, gone for the last line
  fx(at('gradDay'), 'cheer', { to: at('hogFirst'), gain: 0.55 });
  fx(at('hogFirst'), 'murmur', { to: at('elevenSec'), gain: 0.4 });
  fx(at('silence'), 'air', { to: END, gain: 0.35, seed: 197 });
  fx(at('gradDay'), 'boom', { gain: 0.4 }); fx(at('liveTV', 0.05), 'blip', { gain: 0.4 }); fx(at('boardShow'), 'buzz', { gain: 0.45 });
  for (let t = at('honorRoll'); t < at('target'); t += 0.26) fx(t, 'step', { gain: 0.5, seed: 108 + Math.round(t * 10) % 7 });
  fx(at('target'), 'shing', { gain: 0.4 }); fx(at('fourOnOne'), 'impact', { gain: 0.35 });
  for (let i = 1; i <= 9; i++) { const t = at('nineSec') + (i / 10) * (len('nineSec') - 0.25); fx(t, 'tick', { gain: 0.45 }); }
  for (let t = at('walkOut', 0.1); t < at('hogFirst') - 0.3; t += 0.5) fx(t, 'step', { gain: 0.45, seed: 120 + Math.round(t * 10) % 9 });
  // Hog: the breath, the slow throw, the inch, sixty years, the turf
  fx(at('hogFirst', 0.05), 'step', { gain: 0.6, seed: 109 }); fx(at('bothFistsShot', 0.1), 'inhale', { dur: 1.2, gain: 0.4 });
  fx(at('chalkPunch'), 'freeze', { gain: 0.35 }); fx(at('chalkPunch', 0.1), 'scribble', { dur: 1.0, gain: 0.35 }); fx(at('noGround', 0.15), 'swish', { gain: 0.35, seed: 190 }); fx(wd('l105', 'nothing'), 'scribble', { dur: 0.6, gain: 0.3 });
  fx(INCH - 0.3, 'whoosh', { dur: 0.9, f0: 160, f1: 520, gain: 0.5, seed: 36 }); fx(at('frontFoot', 0.05), 'thud', { gain: 0.45 });
  fx(at('sixtyYears'), 'rewind', { dur: 0.3, gain: 0.35 }); fx(at('sixtyYears', 0.1), 'odometer', { dur: len('sixtyYears') - 0.3, gain: 0.35 });
  fx(DV0, 'whoosh', { dur: 0.5, f0: 300, f1: 900, gain: 0.5, seed: 37 }); fx(DVH, 'impact', { gain: 0.9 }); fx(DVH, 'boom', { gain: 0.6 }); fx(DVH + 0.05, 'clatter', { gain: 0.4, seed: 192 });
  // Tally: her laps, the launch, the post, the phone
  for (let t = at('tallyBlur'); t < at('beforePost') - 0.2; t += 0.3) fx(t, 'whoosh', { dur: 0.26, f0: 700, f1: 3000, gain: 0.22, seed: 50 + Math.round(t * 10) % 30 });
  fx(TLA - 0.4, 'skid', { dur: 0.4, gain: 0.3 }); fx(TLA, 'whoosh', { dur: 0.35, f0: 600, f1: 3400, gain: 0.6, seed: 58 });
  fx(CLANG, 'crash', { gain: 0.6 }); fx(CLANG, 'shing', { f: 1300, gain: 0.5 }); fx(CLANG + 0.02, 'bonk', { gain: 0.5 });
  fx(PL, 'clatter', { gain: 0.45, seed: 193 }); fx(PL + 0.25, 'blip', { gain: 0.3 });
  // Sloane: the hum of the grip, the silence where the scream was, the landing, her sitting down
  fx(LIFT0, 'riser', { dur: 0.8, gain: 0.3 }); fx(LIFT0 + 0.2, 'zap', { dur: DROP - LIFT0 - 0.2, gain: 0.22, seed: 230 });
  fx(LAND, 'pat', { gain: 0.7 }); for (let t = WK0 + 0.2; t < WK1; t += 0.45) fx(t, 'step', { gain: 0.4, seed: 130 + Math.round(t * 10) % 7 });
  fx(TURN + 0.15, 'gasp', { dur: 0.4, gain: 0.35 }); fx(SIT0 + 0.45, 'thud', { gain: 0.35, seed: 27 });
  // Cade: the cards, the charge, the light, the stage, the speech
  fx(LOOK, 'paper', { gain: 0.3 }); fx(AIM0 + 0.3, 'riser', { dur: FIRE - AIM0 - 0.3, gain: 0.35 });
  fx(FIRE, 'beam', { dur: OFF - FIRE + 0.2, gain: 0.5 }); fx(FIRE, 'boom', { gain: 0.5 });
  fx(HIT, 'crash', { gain: 0.6, seed: 242 }); fx(HIT + 0.05, 'glass', { dur: 0.8, gain: 0.3 }); fx(PAGE0 + 0.1, 'paper', { gain: 0.5, seed: 14 }); fx(PAGE0 + 0.2, 'flame', { dur: 1.6, gain: 0.35 });
  // the bell; then nothing
  fx(BELL, 'bell', { gain: 0.5 });
  // music: the school band for the walk-out; the fight; the choir for his hands; silence for the stands
  fx(at('gradDay'), 'music', { id: 'pep', to: at('hogFirst') });
  fx(at('hogFirst'), 'music', { id: 'clash', to: at('elevenSec') });
  fx(at('handsPockets') - 0.3, 'music', { id: 'after', to: at('silence') });
}
