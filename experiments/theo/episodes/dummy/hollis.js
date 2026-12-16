// Mr. Hollis, shared by the chapters he is in (III, IV, VI ...): his mop and bucket, the token over his shoulder, the falls he
// teaches, and the 2D pieces the Room chapters share (his file card, the school's camera, the recalibration line).
//   const HK = hollisKit(K);
//   HK.hollis(t, { amp, lean, h, toss, fist, face, look, ph, at, bucket });   HK.token(t, R, F, t0, t1, o);   HK.fall(tau, kind, face, at, h)
import { V, A, HUD, HR, W, H, TAU, clamp, lerp, ease, standPose, glint } from './kit.js';

// In the Room after hours he mops at HO with his back to the door (heading HOH); Theo comes in and stops at TS facing him.
export const HO = V(0.55, 0, 0.85), HOH = 10, TS = V(0.02, 0, -1.3), EVE = { door: 1, dim: 1 };

// an index card from the Room's archive: the Target of 1986, a faded photo of a boy in the bib
export function fileCard(g, k, typed, o = {}) {      // o.lines: the four typed lines (default: Hollis's)
  if (k <= 0) return;
  g.save(); g.translate(W * 0.5, H * 0.52 + 60 * (1 - ease.out(clamp(k)))); g.rotate(-0.035); g.globalAlpha = clamp(k * 3);
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-596, -326, 1200, 660); g.fillStyle = '#EFE4C8'; g.fillRect(-600, -330, 1200, 660);
  g.strokeStyle = 'rgba(190,80,70,0.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-600, -228); g.lineTo(600, -228); g.stroke();
  g.strokeStyle = 'rgba(110,130,170,0.3)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-600, -150 + i * 78); g.lineTo(600, -150 + i * 78); g.stroke(); }
  // the photo: sepia, a white room, a thin boy with his hands at his sides and a target on his chest
  g.save(); g.translate(-330, 40); g.rotate(0.04); g.fillStyle = '#F7F1E2'; g.fillRect(-200, -230, 400, 470);
  const gr = g.createLinearGradient(0, -200, 0, 190); gr.addColorStop(0, '#D8C6A0'); gr.addColorStop(1, '#B89E74'); g.fillStyle = gr; g.fillRect(-176, -206, 352, 380);
  g.strokeStyle = 'rgba(90,64,36,0.35)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-176, 80 + i * 18); g.lineTo(176, 80 + i * 18 + (i - 2.5) * 22); g.stroke(); }
  g.fillStyle = '#5A4128'; g.beginPath(); g.arc(0, -96, 34, 0, TAU); g.fill(); g.fillRect(-14, -66, 28, 22);
  g.beginPath(); g.moveTo(-58, -46); g.lineTo(58, -46); g.lineTo(46, 64); g.lineTo(-46, 64); g.closePath(); g.fill(); g.fillRect(-42, 60, 32, 104); g.fillRect(10, 60, 32, 104);
  g.fillRect(-76, -40, 20, 100); g.fillRect(56, -40, 20, 100);
  g.fillStyle = '#E9DCC0'; g.fillRect(-34, -30, 68, 70); g.strokeStyle = '#5A4128'; g.lineWidth = 5; g.beginPath(); g.arc(0, 2, 22, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 2, 9, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,248,230,0.25)'; g.fillRect(-176, -206, 120, 380);
  g.restore();
  g.fillStyle = '#2A2C3A'; g.font = '52px Elite'; g.textAlign = 'left';
  g.fillText('ROOM 0  ·  TARGET FILE', -560, -258);
  const L = o.lines || ['NAME:    E. HOLLIS', 'YEAR:    1986', 'LASTED:  365 DAYS', 'STATUS:  RETIRED'];
  g.font = '50px Elite'; L.forEach((ln, i) => { const n = Math.floor(ln.length * clamp(typed - i)); if (n > 0) g.fillText(ln.slice(0, n), -70, -110 + i * 104); });
  g.restore();
}
// a security camera's frame: grey, lines, the time and a red dot
export function cctv(g, t, cam = 'CAM 04  EAST HALL', clock = '07:42') {
  g.save(); g.fillStyle = 'rgba(20,24,30,0.18)'; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2);
  g.fillStyle = '#F2F2F2'; g.font = '34px Pixel'; g.textAlign = 'left'; g.fillText(cam, 70, 90); g.textAlign = 'right'; g.fillText(clock + ':' + String(13 + Math.floor(t * 4) % 2).padStart(2, '0'), W - 70, 90);
  if (Math.floor(t * 2) % 2 === 0) { g.fillStyle = '#E8443A'; g.beginPath(); g.arc(W - 120, H - 90, 16, 0, TAU); g.fill(); g.fillStyle = '#F2F2F2'; g.textAlign = 'right'; g.fillText('REC', W - 150, H - 76); }
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 4; for (const [x, y, sx, sy] of [[60, 130, 1, 1], [W - 60, 130, -1, 1], [60, H - 60, 1, -1], [W - 60, H - 60, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * 60); g.lineTo(x, y); g.lineTo(x + sx * 60, y); g.stroke(); }
  g.restore();
}
// recalibration: a bright line comes down the frame and leaves white above it (k 0..1)
export function wipeLine(g, k) {
  const y = lerp(-20, H + 20, k);
  g.save(); g.fillStyle = 'rgba(243,244,249,0.94)'; g.fillRect(0, 0, W, y);
  const gr = g.createLinearGradient(0, y - 60, 0, y + 30); gr.addColorStop(0, 'rgba(120,220,255,0)'); gr.addColorStop(0.8, 'rgba(90,200,255,0.65)'); gr.addColorStop(1, 'rgba(90,200,255,0)'); g.fillStyle = gr; g.fillRect(0, y - 60, W, 90);
  g.fillStyle = '#5AC8FF'; g.fillRect(0, y - 3, W, 6); g.restore();
}

export function hollisKit(K) {
  // a point in an actor's own frame (x to its left, z ahead, y up from the floor) in the world
  const toW = (a, x, y, z) => { const r = a.fig.root.position, cs = Math.cos(a.rot), sn = Math.sin(a.rot); return V(r.x + x * cs + z * sn, r.y + y, r.z - x * sn + z * cs); };
  // Hollis with the mop. o: { amp (the sweep, 0 = still), lean (0 mopping .. 1 both hands on top of the upright mop), h (heading),
  // toss (0..1 the right hand flicks over the shoulder; held at 0.5 it waits up there: grab 0..1 closes it), fist (0..1 the right hand comes off the mop and closes at his side), pocket
  // (0..1 with fist: that hand goes down into his trouser pocket), face,
  // curl, palm (of that hand while fist > 0), over (where the tossing hand waits, his local [x, y, z]), look (head turned, degrees), ph (the stroke's clock), at (where he stands, default HO),
  // bucket (false: no bucket) }
  const hollis = (t, o = {}) => {
    const hl = K.hollis, d = hl.d, sh = A.dimsOf(d), amp = o.amp ?? 1, ln = o.lean ?? 0, ph = (o.ph ?? t) * TAU * 0.55, at = o.at || HO;
    const mx = 0.3 * Math.sin(ph) * amp * (1 - ln), mz = lerp(0.6 + 0.05 * Math.cos(2 * ph) * amp, 0.4, ln);
    const P0 = V(lerp(mx, -0.2, ln), 0.02, mz), Q = V(lerp(0.08, -0.17, ln), lerp(sh.shY - 0.32, 1.5, ln), lerp(0.12, 0.33, ln)), u = Q.clone().sub(P0).normalize();
    const up = P0.clone().addScaledVector(u, lerp(1.08, 1.17, ln)), lo = P0.clone().addScaledVector(u, lerp(0.8, 1.09, ln));
    const tk = clamp(o.toss ?? 0), flick = Math.sin(tk * Math.PI), over = o.over || [-sh.sx - 0.04, sh.shY + 0.2, -0.14];
    const fk = ease.inOut(clamp(o.fist ?? 0)), pk = clamp(o.pocket ?? 0), fistP = [lerp(-sh.sx - 0.05, -sh.sx + 0.05, pk), lerp(sh.shY - 0.46, d.hipH - 0.04, pk), lerp(0.16, 0.07, pk)];
    const hr = [lerp(lerp(lo.x, over[0], flick), fistP[0], fk), lerp(lerp(lo.y, over[1], flick), fistP[1], fk), lerp(lerp(lo.z, over[2], flick), fistP[2], fk)];
    hl.at(at.x, at.z, o.h ?? HOH).face(o.face || 'kind').pose({ ...standPose(d, { lean: lerp(14, 6, ln) }), hip: [mx * 0.12, d.hipH - 0.03, 0],
      handL: [up.x + (ln ? 0.02 : 0), up.y, up.z], handR: hr, elbowL: [1, -0.4, -0.2], elbowR: [-1, lerp(lerp(-0.6, 0.2, flick), -0.7, fk), 0], curlL: 0.85,
      curlR: lerp(lerp(lerp(0.85, 0.3, flick), o.curl ?? 1, fk), 1, clamp(o.grab ?? 0)), palmR: flick > 0.3 ? [0, 0, -1] : fk > 0.3 ? (o.palm || [0.2, 0, 1]) : undefined,
      head: [lerp(26, 6, ln) - 10 * flick, mx * 30 + (o.look ?? 0), 0] });
    const mop = K.give('mop', HR.makeMop, hl.fig.root, [P0.x, 0, P0.z]); mop.quaternion.setFromUnitVectors(V(0, 1, 0), u);
    if (o.bucket !== false) K.give('bucket', HR.makeBucket, K.set.scene, [at.x + 0.78, 0, at.z + 0.3], [0, -0.6, 0]);
    return { hl, head: toW(hl, P0.x, 0.03, P0.z), over: toW(hl, over[0], over[1] + 0.04, over[2]) };
  };
  // the wet track behind the mop: a pale sheen on the floor (in an overlay; the same stroke clock as hollis())
  const sheen = (g, t, o = {}) => {
    const amp = o.amp ?? 1;
    g.save(); g.globalAlpha = o.alpha ?? 0.3; g.strokeStyle = '#9FB4D8'; g.lineWidth = o.width ?? 30; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i <= 16; i++) { const tt = t - i * 0.07, ph = tt * TAU * 0.55, p = toW(K.hollis, 0.3 * Math.sin(ph) * amp, 0.004, 0.6 + 0.05 * Math.cos(2 * ph) * amp), [x, y] = K.px(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke(); g.restore();
  };
  // the token: from R at t0 to F at t1 on an arc, then back off the face and down to the floor (o.stick: it stays at F, caught)
  const tokPos = (t, R, F, t0, t1, o = {}) => {
    if (t < t0) return null;
    if (t <= t1) { const s = (t - t0) / (t1 - t0), p = R.clone().lerp(F, s); p.y += 4 * (o.arc ?? 0.3) * s * (1 - s); return p; }
    if (o.stick) return o.stick();
    const tau = t - t1, dir = R.clone().sub(F).setY(0).normalize(), p = F.clone().addScaledVector(dir, 0.6 * tau); p.y = Math.max(0.012, F.y + 1.2 * tau - 4.9 * tau * tau); return p;
  };
  const token = (t, R, F, t0, t1, o = {}) => {
    const p = tokPos(t, R, F, t0, t1, o); if (!p) return null;
    const flying = t <= t1 || (!o.stick && p.y > 0.013), spin = flying ? t * 23 : 0;
    K.give('token', HR.makeToken, K.set.scene, [p.x, p.y, p.z], [o.stick && t > t1 ? 0.3 : spin, spin * 0.6, 0], o.scale ?? 1);
    return p;
  };
  // a gold streak behind the flying token, for when it is small on the screen
  const tokTrail = (g, t, R, F, t0, t1, o = {}) => {
    if (t < t0 || t > t1 + 0.02) return;
    const pts = []; for (let i = 0; i <= 6; i++) { const p = tokPos(Math.max(t0, t - i * 0.025), R, F, t0, t1, o); if (p) pts.push(K.px(p)); }
    g.save(); g.lineCap = 'round'; for (let i = 1; i < pts.length; i++) { g.strokeStyle = `rgba(255,214,90,${0.7 * (1 - i / pts.length)})`; g.lineWidth = 12 * (1 - i / (pts.length + 1)); g.beginPath(); g.moveTo(...pts[i - 1]); g.lineTo(...pts[i]); g.stroke(); } g.restore();
  };
  const tokGlint = (g, p, r = 26, a = 0.9) => { if (!p) return; const [x, y] = K.px(p); glint(g, x, y, r, a); };
  // a controlled fall: down into a squat, then back (or to his right side) onto the floor, arms out to slap it, chin in.
  // at: where he stands, h: his heading
  const fall = (tau, kind = 'back', face = 'resolve', at = TS, h = 0) => {
    K.hands(true);
    const th = K.theo.face(face), d = th.d, sh = A.dimsOf(d), sq = ease.inOut(clamp(tau / 0.3)), u = ease.inOut(clamp((tau - 0.22) / 0.45));
    const base = { ...standPose(d, { lean: 6 * sq }), hip: [0, d.hipH - 0.28 * sq * (1 - u), 0.06 * sq], kneeL: [0.2, 0, 1], kneeR: [-0.2, 0, 1],
      footL: [d.hipW + 0.04, d.ankleH, 0.06 + 0.25 * u], footR: [-d.hipW - 0.04, d.ankleH, 0.06 + 0.25 * u],
      handL: [sh.sx + 0.1 + 0.35 * u, sh.shY - 0.25 - 0.2 * u, 0.25 - 0.45 * u], handR: [-sh.sx - 0.1 - 0.35 * u, sh.shY - 0.25 - 0.2 * u, 0.25 - 0.45 * u],
      elbowL: [1, -0.3, 0], elbowR: [-1, -0.3, 0], curlL: 0.1, curlR: 0.1, palmL: [0, -1, 0], palmR: [0, -1, 0], head: [22 * u, 0, 0] };
    const hr = h * Math.PI / 180, bx = -Math.sin(hr), bz = -Math.cos(hr), rx = -Math.cos(hr), rz = Math.sin(hr);      // behind him; to his right
    if (kind === 'back') th.at(at.x + bx * 0.55 * u, at.z + bz * 0.55 * u, h, 0.16 * u).tilt(-86 * u, 0);
    else th.at(at.x + rx * 0.45 * u, at.z + rz * 0.45 * u, h, 0.16 * u).tilt(0, -84 * u);
    th.pose(base);
    return th;
  };
  return { toW, hollis, sheen, tokPos, token, tokTrail, tokGlint, fall };
}
