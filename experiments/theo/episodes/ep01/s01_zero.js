// I · Level Zero (lines 010-029): who he is, the dryer that dinged and its ticket, and the first save and load, in front
// of three hundred people at lunch.
import { look } from '../../engine/stage.js';
import { lerpE } from '../../engine/faces.js';
import { glint } from '../../engine/overlay.js';
import { yardGround } from '../../world/school.js';
import { V, THREE, A, HUD, TF, W, H, DEG, TAU, clamp, lerp, smooth, noise1, ease, pulse, mixPose, CAF, LM, POSE, srand, rr, lensRain } from './kit.js';

const hdr = (c, k) => new THREE.Color(c).multiplyScalar(k);
const X7 = LM.dryerX(7), ALL = [1, 1, 1, 1, 1, 1], HEAD = [1, 1, 0, 0, 0, 0];

export function add(K) {
  const { TL, cam } = K, C = K.camera;
  const shot = (pos, tgt, fov, roll = 0) => { look(C, pos, tgt, fov, roll); K.pos.copy(pos); K.tgt.copy(tgt); };
  const shake = (c, a, f = 19) => V(noise1(c.t * f, 1) * a, noise1(c.t * f * 1.13, 2) * a, noise1(c.t * f * 0.9, 3) * a);
  // a drawn arrow with an ink edge, from a label to the thing it names
  const arrow = (g, x0, y0, x1, y1) => {
    const mx = (x0 + x1) / 2 + (y1 - y0) * 0.18, my = (y0 + y1) / 2 - (x1 - x0) * 0.18, a = Math.atan2(y1 - my, x1 - mx); g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [w, col] of [[20, HUD.INK], [9, '#FFFFFF']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke(); g.beginPath(); g.moveTo(x1 - 38 * Math.cos(a - 0.5), y1 - 38 * Math.sin(a - 0.5)); g.lineTo(x1, y1); g.lineTo(x1 - 38 * Math.cos(a + 0.5), y1 - 38 * Math.sin(a + 0.5)); g.stroke(); }
    g.restore();
  };

  // ================================================== the yard ==================================================================
  const pk = d => { const p = A.pockets(d); return { handL: p.handL, handR: p.handR, elbowL: [0.45, -0.1, -1], elbowR: [-0.45, -0.1, -1], curlL: p.curlL, curlR: p.curlR }; };      // elbows back, not out: walking, not posing
  const stride = (th, z, o = {}) => A.walk(th.d, (((-z / 1.08) % 1) + 1) % 1, { stride: 0.27, swing: 0.1, lean: 4, ...o });

  // ---- 010 "Your name is Theo. You're sixteen. Your stats are not impressive." ---------------------------------------------------
  TL.line('l010',
    c => {      // one more face in the stream to the doors
      K.in(c, 'yard'); const z = 1.6 - 1.0 * c.lt, th = K.theo.at(4.3, z, 180, yardGround(4.3, z)).face('sleepy');
      th.pose({ ...stride(th, z), ...pk(th.d), head: [6, 0, 0] });
      const hd = th.w('headC'); cam(c, [5.55, 1.38, z - 3.3], [hd.x - 0.3, hd.y - 0.04, hd.z], 30, { hand: 0.5 });
      return K.out(c, { focus: 3.5, blur: 4, range: 1.4 }, g => HUD.nameCard(g, 'THEO', 'AGE 16  ·  HARBOR HILL HIGH', c.lt - c.word('theo') + 0.08));
    }, "you're",
    c => {      // from above: one of several hundred
      K.in(c, 'yard'); const z = -0.1 - 1.0 * c.lt, th = K.theo.at(4.3, z, 180, yardGround(4.3, z)).face('sleepy'); th.pose({ ...stride(th, z), ...pk(th.d) });
      cam(c, [13, 6.2, 5.5], [1.2, 1.2, -5.2], 34, { push: 0.04, hand: 0.4 });
      const p = K.px(th.w('headC'));
      return K.out(c, {}, g => { arrow(g, p[0] + 170, p[1] - 200, p[0] + 30, p[1] - 50); HUD.label(g, 'YOU', p[0] + 240, p[1] - 245, 120, { rot: -0.08, pop: c.lt / 0.15 }); });
    }, 'your#2',
    c => {      // the character sheet
      K.in(c, 'yard'); const th = K.theo.at(4.3, -2.6, 195, yardGround(4.3, -2.6)).face('deadpan'); th.pose({ ...A.pockets(th.d), head: [0, -12, 0] });
      const hd = th.w('headC'); cam(c, [hd.x + 0.25, hd.y + 0.02, hd.z - 1.8], [hd.x - 0.45, hd.y - 0.06, hd.z], 30, { push: 0.05 });
      return K.out(c, { focus: 1.85, blur: 6, range: 0.3 }, g => HUD.stats(g, ['THEO', 'LEVEL 0'], [['GRADES', 'C', 0.42], ['SPORTS', 'PICKED LAST', 0.08], ['FRIENDS', '1', 0.1]], c.lt - 0.05, { x: 1120, y: 230 }));
    });

  // ================================================== the laundromat ============================================================
  // the inside of No. 7, for the one shot that looks out of it
  let drum = null;
  function drumOf(lm) {
    if (drum) return drum;
    drum = new THREE.Group(); drum.position.set(X7, LM.doorY, 0); lm.scene.add(drum);
    const holes = new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 512, height: 256 })), g = holes.image.getContext('2d');
    g.fillStyle = '#B98A5A'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#5A3A22'; for (let j = 0; j < 10; j++) for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(i * 20 + (j % 2) * 10 + 6, j * 26 + 12, 4.4, 0, TAU); g.fill(); }
    holes.colorSpace = THREE.SRGBColorSpace; holes.wrapS = THREE.RepeatWrapping; holes.repeat.set(2, 1);
    drum.userData.wall = new THREE.MeshBasicMaterial({ map: holes, side: THREE.BackSide, fog: false });
    const cylG = new THREE.CylinderGeometry(0.31, 0.31, 0.74, 40, 1, true); cylG.rotateX(Math.PI / 2);
    const wall = new THREE.Mesh(cylG, drum.userData.wall); wall.position.z = -2.79; drum.add(wall);
    drum.userData.back = new THREE.MeshBasicMaterial({ color: '#6E4A2C', fog: false });
    const back = new THREE.Mesh(new THREE.CircleGeometry(0.31, 40), drum.userData.back); back.position.z = -3.16; drum.add(back);
    const front = new THREE.Mesh(new THREE.RingGeometry(LM.doorR - 0.004, 1.6, 48), new THREE.MeshBasicMaterial({ color: '#160C08', side: THREE.DoubleSide, fog: false })); front.position.z = -2.425; drum.add(front);
    const lip = new THREE.Mesh(new THREE.RingGeometry(LM.doorR - 0.004, LM.doorR + 0.02, 48), new THREE.MeshBasicMaterial({ color: hdr('#FFB060', 1.5), side: THREE.DoubleSide, fog: false })); lip.position.z = -2.43; drum.add(lip);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.7), new THREE.MeshBasicMaterial({ color: '#8A5E3A', fog: false })), a = i * TAU / 3 + 0.5; b.position.set(Math.cos(a) * 0.29, Math.sin(a) * 0.29, -2.79); b.rotation.z = a + Math.PI / 2; drum.add(b); }
    return drum;
  }
  const wash = (c, lights = 'on') => { const lm = K.in(c, 'laundry', { lights }); drumOf(lm).visible = false; return lm; };
  const S0 = POSE.stand;
  const crouch = { ...S0, hip: [0, 0.4, -0.06], hipRot: [18, 0, 0], chest: [40, 0, 0], head: [-18, 0, 0], footL: [0.12, 0.065, 0.06], footR: [-0.12, 0.065, 0.0], footRotL: [0, 16, 0], footRotR: [0, -16, 0], kneeL: [0.35, 0.3, 1], kneeR: [-0.35, 0.3, 1],
    handL: [0.19, 0.42, 0.26], handR: [-0.19, 0.42, 0.26], elbowL: [1, -0.3, -0.3], elbowR: [-1, -0.3, -0.3], curlL: 0.5, curlR: 0.5 };
  const floorSit = { ...S0, hip: [0, 0.13, 0], hipRot: [-6, 0, 0], chest: [14, 0, 0], head: [-4, 0, 0], footL: [-0.1, 0.07, 0.34], footR: [0.12, 0.07, 0.3], footRotL: [0, -50, 0], footRotR: [0, 50, 0], kneeL: [1, 0.35, 0.5], kneeR: [-1, 0.35, 0.5],
    handL: [0.075, 0.36, 0.3], handR: [-0.075, 0.36, 0.3], elbowL: [1, -0.4, -0.2], elbowR: [-1, -0.4, -0.2], fingersL: [-0.5, 0.1, 0.9], fingersR: [0.5, 0.1, 0.9], palmL: [-0.6, 0.6, -0.3], palmR: [0.6, 0.6, -0.3], curlL: 0.6, curlR: 0.6 };
  // soft curls of steam rising from a point on screen
  function steam(g, x, y, t, k, seed = 1, scale = 1) {
    if (k <= 0.01) return;
    g.save(); g.filter = `blur(${Math.round(9 * scale)}px)`; g.lineCap = 'round'; const r = srand(seed);
    for (let i = 0; i < 7; i++) {
      const ph = (t * rr(r, 0.32, 0.5) + r()) % 1, x0 = x + rr(r, -150, 150) * scale, hgt = rr(r, 260, 480) * scale, sway = rr(r, 26, 60) * scale, a = k * Math.sin(ph * Math.PI) * 0.5;
      g.strokeStyle = `rgba(255,236,214,${a})`; g.lineWidth = rr(r, 16, 34) * scale; g.beginPath();
      for (let s = 0; s <= 8; s++) { const u = s / 8, yy = y - (ph * 0.6 + u * 0.5) * hgt, xx = x0 + Math.sin(u * 5 + t * 1.6 + i) * sway * (0.3 + u); s ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
      g.stroke();
    }
    g.restore();
  }
  const dust = (g, c) => { const r = srand(3); for (let i = 0; i < 22; i++) { const x = (r() * W + c.t * rr(r, -14, 14)) % W, y = (r() * H - c.t * rr(r, 6, 22) + H * 4) % H, a = rr(r, 0.15, 0.5) * (0.5 + 0.5 * Math.sin(c.t * rr(r, 1, 3) + i)); g.fillStyle = `rgba(255,244,214,${a})`; g.beginPath(); g.arc(x, y, rr(r, 1.5, 4.5), 0, TAU); g.fill(); } };
  const atSeven = () => K.theo.at(X7 + 0.03, -1.48, 180);

  // ---- 011 "You live above your grandma June's laundromat." ----------------------------------------------------------------------
  TL.line('l011',
    c => {      // the sign from the street, in the rain
      const st = K.in(c, 'street', { night: true }), k = ease.inOut(c.u);
      shot(V(-7.6 + 0.5 * k, 1.1, -1.9), V(0.7, lerp(3.3, 4.7, k), 6.5), 31, -3);
      st.neonMat.color.setScalar(1.3 * (0.94 + 0.06 * Math.sin(c.t * 37)));      // dimmer than the street's night setting, or the bloom eats the word LAUNDROMAT
      return K.out(c, { bloom: [0.3, 0.6, 0.96], exposure: 0.88, vig: 0.42, sat: 1.1 }, g => lensRain(g, c.t, { alpha: 0.2 }), { focus: [0, 5], set: { rainAmt: 1, sheen: 0.2 }, grain: 0.04 });
    }, 'grandma',
    c => {      // June at the folding table
      const lm = wash(c), up = smooth(clamp((c.lt - 0.4) / 0.35)), ju = K.june.at(-1.6, 1.17, 180).face(up > 0.5 ? 'warm' : 'firm'), pat = pulse(c.lt, 0.2, 0.2) + pulse(c.lt, 0.5, 0.2), top = lm.stackTop(3);
      lm.towel.visible = true; lm.towel.position.set(top.x, top.y - 0.004 * pat, top.z); lm.towel.scale.set(1, 1 - 0.08 * pat, 1); lm.towel.rotation.set(0, 0.03, 0);
      const y = top.y + 0.05 - 0.012 * pat;
      ju.pose({ ...A.stand(ju.d, { lean: 10 }), handL: [0.12, y, 0.37], handR: [-0.12, y, 0.37], elbowL: [1, -0.5, -0.2], elbowR: [-1, -0.5, -0.2], fingersL: [-0.16, 0.04, 1], fingersR: [0.16, 0.04, 1], palmL: [0, -1, 0.06], palmR: [0, -1, 0.06], curlL: 0.15, curlR: 0.15, head: [lerp(16, -6, up), 10 * up, 0] });
      const hd = ju.w('headC'); cam(c, [-0.85, 1.22, -0.25], [hd.x + 0.12, hd.y - 0.12, hd.z], 32, { push: 0.06 });
      return K.out(c, { focus: 1.6, blur: 5, range: 0.5 }, g => HUD.nameCard(g, 'GRANDMA JUNE', 'OWNER  ·  FORTY YEARS OF LINT', c.lt - 0.2, { color: '#DDA722' }));
    });

  // ---- 012 "Dryer number seven has been broken for twenty years. Last night, it dinged." ------------------------------------------
  TL.line('l012',
    c => {      // No. 7
      wash(c); const k = ease.inOut(c.u);
      shot(V(X7 - 0.16 + 0.12 * k, lerp(0.98, 0.84, k), lerp(-0.72, -1.3, k)), V(X7 - 0.02, lerp(0.84, 0.72, k), -2.4), 32, -2.5);
      return K.out(c, { focus: lerp(1.7, 1.1, k), blur: 6, range: 0.1, bloom: [0.35, 0.65, 0.92], vig: 0.4 }, null, { grain: 0.035 });
    }, 'broken',
    c => {      // tape gone brown, then her handwriting
      wash(c); const k = ease.inOut(clamp(c.u * 1.15)), tg = V(X7 - 0.19, 0.775, LM.front + 0.07).lerp(V(X7 + 0.04, 0.5, LM.front + 0.07), k);
      shot(tg.clone().add(V(-0.07 + 0.13 * k, 0.03, 0.33)), tg, 26, 4 - 7 * k);
      return K.out(c, { focus: 0.34, blur: 9, range: 0.04, bloom: [0.3, 0.65, 0.95], vig: 0.45 }, g => dust(g, c), { grain: 0.035 });
    }, 'last',
    c => {      // closing time: he is on the floor by the TV; behind him one window lights up
      const lm = wash(c, 'dim'), td = c.word('dinged') + 0.04, dt = c.lt - td, on = dt < 0 ? 0 : dt < 0.07 ? 1 : dt < 0.13 ? 0.25 : clamp(0.6 + dt * 1.5, 0, 1), dg = pulse(c.lt, td, 0.3);
      const turn = ease.inOut(clamp((dt - 0.22) / 0.4)), th = K.theo.at(4.0, 1.25, 90).face(turn > 0.3 ? 'curious' : 'deadpan').tint([0.55, 0.66, 0.95]);
      th.pose({ ...floorSit, head: [-4 + 6 * turn, 78 * turn, 0], chest: [14, 26 * turn, 0] });
      lm.tvL.intensity = 0.16; th.raw.headMat.color.setRGB(0.3, 0.33, 0.46);      // from behind his head is a dark shape, not a lamp in the foreground
      shot(V(4.1, 0.76, 2.42).add(shake(c, 0.004 * dg, 23)), V(X7 + 0.1, 0.76, -2.4), lerp(34, 32.5, ease.out(c.u)));
      return K.out(c, { focus: 5.2, blur: 6, range: 0.2, nearGain: 1.6, bloom: [0.6, 0.7, 0.82], vig: 0.46, exposure: 1.02 }, g => {
        if (dt > 0 && dt < 0.6) {      // a small drawn "ding" at the dryer
          const [x, y] = K.px(V(X7 + 0.31, 1.045, LM.front + 0.03)), a = clamp(1 - dt / 0.6), R = 30 + dt * 260;
          g.strokeStyle = `rgba(255,214,150,${0.9 * a})`; g.lineWidth = 5 * a + 1.5; g.lineCap = 'round';
          for (let i = 0; i < 9; i++) { const an = i / 9 * TAU + 0.3; g.beginPath(); g.moveTo(x + Math.cos(an) * R * 0.55, y + Math.sin(an) * R * 0.55); g.lineTo(x + Math.cos(an) * R, y + Math.sin(an) * R); g.stroke(); }
          glint(g, x, y, 40 + 60 * a, a);
        }
      }, { set: { d7: on, ding: dg }, grain: 0.045 });
    });

  // ---- 013 "One laundry ticket. Still warm." ------------------------------------------------------------------------------------
  TL.line('l013',
    c => {      // from the drum: his face in the round door, the ticket in front
      const lm = wash(c, 'dim'); lm.dryers[6].g.visible = false; drum.visible = true; K.bis.root.visible = false;
      const gl = 0.85 + 0.15 * noise1(c.t * 9, 4); drum.userData.wall.color.copy(hdr('#FFB070', 1.25 * gl)); drum.userData.back.color.copy(hdr('#FF9A4A', 0.9 * gl));
      lm.d7L.position.set(X7, LM.doorY + 0.2, -2.46);
      const k = ease.out(clamp(c.u * 1.2)), reach = ease.inOut(clamp((c.lt - 0.4) / 0.65));
      const th = K.theo.at(X7 + 0.07, lerp(-1.6, -1.72, k), 180).face(lerpE(TF.curious, TF.skeptic, 0.3)).tint([1.0, 0.82, 0.62]);
      const hand = th.fig.root.worldToLocal(V(X7 - 0.05 - 0.02 * reach, lerp(0.56, 0.5, reach), lerp(-2.02, -2.36, reach)));
      th.pose({ ...crouch, hip: [0, 0.36, -0.1], chest: [34 + 8 * k, 0, 0], head: [-26 - 6 * k, 0, 0], handL: [hand.x, hand.y, hand.z], elbowL: [1, -0.4, 0], fingersL: [0, -0.25, 1], palmL: [0, -1, -0.2], curlL: [0.2, 0.08 + 0.2 * reach, 0.1 + 0.2 * reach, 0.12 + 0.2 * reach, 0.16 + 0.2 * reach] });
      const t = K.show('ticket', X7 + 0.035, LM.doorY - 0.215, -2.6); t.root.rotation.set(0.95, Math.PI, 0.16); t.root.scale.setScalar(1); t.set({ rev: HEAD, loads: 0, stamp: 0, wear: 0, wet: 0 }); t.glow(0.1 + 0.04 * gl);
      shot(V(X7 + 0.01, LM.doorY - 0.04, -3.07).add(shake(c, 0.002)), V(X7 + 0.01, LM.doorY + 0.02 - 0.05 * k, -2.0), lerp(60, 56, k), 0);
      return K.out(c, { focus: 1.2, blur: 4, range: 0.3, nearGain: 0.6, bloom: [0.5, 0.7, 0.9], vig: 0.5, exposure: 1.0 }, g => steam(g, W * 0.52, H * 0.86, c.t, 0.55, 3, 1.3), { set: { d7: 0.42 }, shade: 0.92, grain: 0.045 });
    }, 'still',
    c => {      // in his hand: only the heading is printed yet
      const lm = wash(c, 'dim'), th = atSeven(); th.fig.head.visible = false; lm.d7L.position.set(X7, 0.5, -2.2);
      K.readTicket({ rev: HEAD }, { glow: 0.4 });
      const tg = K.ticketPoint(0.5, 0.5), cp = th.fig.root.localToWorld(V(0.02 + noise1(c.t * 0.9, 4) * 0.008, 1.42 - 0.07 * ease.out(c.u), 0.13 + 0.04 * ease.out(c.u)));
      shot(cp, tg, 22, noise1(c.t * 0.7, 6) * 0.8 - 3);
      return K.out(c, { focus: cp.distanceTo(tg), blur: 9, range: 0.03, bloom: [0.4, 0.65, 0.93], vig: 0.5 }, g => { const [x, y] = K.px(K.ticketPoint(0.5, 0.2)); steam(g, x, y, c.t, 0.75, 7, 1.4); }, { set: { d7: 0.3, open: 1 }, grain: 0.045 });
    });

  // ---- 014-015: the dryer types the ticket in his hand ------------------------------------------------------------------------------
  // rows -> reveal of the six typed rows; uv / uv2: where the camera looks at the start and the end of the shot
  function typing(c, { rows, uv, uv2 = uv, crop, dist = [0.2, 0.17], roll = -4, fov = 20, tick = null }) {
    const lm = wash(c, 'dim'), th = atSeven(); th.fig.head.visible = false; lm.d7L.position.set(X7, 0.5, -2.2);
    K.readTicket({ rev: rows, hot: 1, crop });
    const k = ease.inOut(c.u), tg = K.ticketPoint(lerp(uv[0], uv2[0], k), lerp(uv[1], uv2[1], k)), n = V(0, 0, 1).applyQuaternion(K.ticket.root.getWorldQuaternion(new THREE.Quaternion()));
    const kick = tick ? tick(c) : 0, d = lerp(dist[0], dist[1], ease.out(c.u)) - 0.004 * kick;
    const cp = tg.clone().addScaledVector(n, d).add(V(0, 0.012, 0)).add(shake(c, 0.0005 + 0.0012 * kick, 31));
    shot(cp, tg, fov, roll + noise1(c.t * 0.6, 9) * 0.6);
    return K.out(c, { focus: cp.distanceTo(tg), blur: 8, range: 0.02, bloom: [0.4, 0.62, 0.94], vig: 0.52 }, null, { set: { d7: 0.3, open: 1 }, grain: 0.045 });
  }
  // a row types itself between two moments of the shot (seconds from its start)
  const typed = (c, t0, t1) => clamp((c.lt - t0) / Math.max(0.01, t1 - t0));
  const keyKick = (c, t0, t1, n) => { const u = typed(c, t0, t1); return u <= 0 || u >= 1 ? 0 : 1 - ((u * n) % 1); };
  TL.line('l014',
    c => { const a = c.word('one') - 0.02, b = c.word('slot') + 0.4; return typing(c, { rows: [1, 1, typed(c, a, b), 0, 0, 0], uv: [0.42, 0.46], uv2: [0.5, 0.47], crop: [0.08, 0.22, 0.92, 0.74], dist: [0.235, 0.2], roll: -3, tick: c => keyKick(c, a, b, 11) }); }, 'say',
    c => { const a = c.word('say') - 0.02, b = c.word('save#3') + 0.36; return typing(c, { rows: [1, 1, 1, typed(c, a, b), 0, 0], uv: [0.36, 0.6], uv2: [0.48, 0.6], crop: [0.08, 0.36, 0.92, 0.88], dist: [0.19, 0.165], roll: 4, tick: c => keyKick(c, a, b, 19) }); }, 'say#2',
    c => { const a = c.word('say#2') - 0.02, b = c.word('return') + 0.5; return typing(c, { rows: [1, 1, 1, 1, typed(c, a, b), 0], uv: [0.38, 0.685], uv2: [0.52, 0.69], crop: [0.08, 0.42, 0.92, 0.94], dist: [0.19, 0.165], roll: -4, tick: c => keyKick(c, a, b, 21) }); });
  TL.line('l015',
    c => { const a = c.word('a') - 0.02, b = c.word('no') + 0.12; return typing(c, { rows: [1, 1, 1, 1, 1, typed(c, a, b)], uv: [0.32, 0.77], uv2: [0.6, 0.775], crop: [0.06, 0.52, 0.94, 1], dist: [0.14, 0.125], roll: 2, tick: c => keyKick(c, a, b, 42) }); }, 'refunds',
    c => {      // one eyebrow
      const lm = wash(c, 'dim'), th = atSeven(), k = ease.out(clamp((c.lt - 0.12) / 0.22)); lm.d7L.position.set(X7 - 0.25, 1.25, -2.3);
      K.readTicket({ rev: ALL }, { headPitch: 20 });
      th.face(lerpE(TF.deadpan, TF.skeptic, k), { blink: 0 }).tint([0.98, 0.84, 0.7]);
      th.pose({ ...S0, handL: [0.142, 0.922, 0.305], elbowL: [1, -0.6, -0.3], fingersL: [-0.85, 0.28, 0.44], palmL: [-0.05, 0.85, -0.5], curlL: [0.72, 0.1, 0.12, 0.14, 0.18], head: [lerp(20, 12, k), 0, -3 * k], chest: [8, 0, 0] });
      const hd = th.fig.root.localToWorld(V(0, 1.425, 0.02));
      shot(hd.clone().add(V(-0.2, -0.1, -lerp(0.74, 0.68, ease.out(c.u)))), hd, 30, 2);
      return K.out(c, { focus: 0.62, blur: 8, range: 0.06, bloom: [0.35, 0.65, 0.93], vig: 0.48 }, null, { set: { d7: 0.27, open: 1 }, shade: 0.9, grain: 0.045 });
    });

  // ================================================== lunch =====================================================================
  const TX = CAF.theo[0], TZ = CAF.theo[1], DZ = CAF.dev[1], UP = 0.3, TY = CAF.tableY, FROZEN = 77.7;
  const seat = (a, o = {}) => A.sit(a.d, { seat: CAF.seatY, table: TY, lean: 8, reach: 0.3, ...o });
  const shS = a => CAF.seatY + 0.085 + a.d.spine + a.d.shoulder[1];      // a seated shoulder
  // the two of them at their table with their trays; every lunch shot starts from this
  function lunch(c, { theo = 'neutral', dev = 'chew', up = false } = {}) {
    const caf = K.in(c, 'caf'), th = K.theo.at(TX, TZ, 0).face(theo), dv = K.dev.at(TX, DZ, 180).face(dev);
    th.pose(seat(th)); dv.pose(up ? { ...seat(dv, { lean: -8 }), head: [-26, -14, 0] } : { ...seat(dv, { lean: 12 }), head: [6 + 3 * Math.sin(c.t * 9), 0, 0] });
    K.show('trayT', TX, TY, -0.2); K.show('trayD', TX, TY, 0.2, Math.PI);
    return { caf, th, dv };
  }
  const holdT = th => ({ ...seat(th, { lean: 4 }), handL: [0.1, shS(th) - 0.06, 0.3], elbowL: [1, -0.8, 0], fingersL: [0, 1, 0.1], palmL: [0, 0, 1], curlL: [0.55, 0.5, 0.55, 0.6, 0.65] });
  const flatTicket = (x, z, rz = 0.1, glow = 0.12) => { const t = K.show('ticket', x, TY + 0.004, z); t.root.rotation.set(-Math.PI / 2, 0, rz); t.root.scale.setScalar(1); t.set({ rev: ALL, stamp: 0, wear: 0, wet: 0, loads: 0 }); t.glow(glow); return t; };
  const onTable = (face, rot = 32) => K.theo.at(UP, 0, rot, TY).face(face);
  // a finger at the boy on the table, the other hand by the mouth
  const callOut = a => { const P0 = A.point(a.d, 'R', [0.1, 0.26, 1], A.stand(a.d, { lean: 10 })); a.pose(P0); const h = a.fig.root.worldToLocal(a.w('headC').clone());
    return a.pose({ ...P0, handL: [h.x + 0.175, h.y - 0.13, h.z + 0.1], elbowL: [1, -0.7, 0.1], fingersL: [-0.2, 0.35, 0.9], palmL: [-1, 0, 0.1], curlL: 0.2, head: [-8, 0, 0] }); };
  const stare = th => ({ eat: 0, look: th.w('headC'), lookK: 1, face: 'shock', freeze: FROZEN });
  const roar = (th, la = 1, aim = 1) => ({ eat: 0, laugh: la, face: la > 0.4 ? 'laugh' : 'shock', look: th.w('headC'), aim });
  // laughter written in the air
  const ha = (g, c, k) => { if (k <= 0.05) return; const r = srand(8); for (let i = 0; i < 16; i++) { const t0 = r(), x = rr(r, 0.06, 0.94) * W, y = rr(r, 0.1, 0.9) * H, s = rr(r, 60, 150), rot = rr(r, -0.3, 0.3), word = r() < 0.5 ? 'HA' : 'HA!', u = (c.lt * 1.4 + t0) % 1; if (u < 0.6) HUD.label(g, word, x, y - 30 * u, s, { rot, alpha: k * (1 - u / 0.6), color: '#FFE08A', pop: u / 0.1 }); } };
  // a pale copy of him leaving through the top of his head
  function soul(g, x, y, k, t) {
    if (k <= 0.01) return; const up = 390 * ease.out(k), wob = Math.sin(t * 5) * 16 * k, s = 1.0 + 0.4 * k;
    g.save(); g.translate(x + wob, y - up); g.scale(s, s); g.globalAlpha = 0.88 * Math.min(1, k * 4); g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = 'rgba(110,140,200,0.95)'; g.fillStyle = 'rgba(236,244,255,0.95)';
    const tx = -wob / s, ty = (up - 30) / s;
    g.beginPath(); g.arc(0, 0, 96, Math.PI, 0); g.bezierCurveTo(96, 120, 40, 150 + ty * 0.4, tx, ty); g.bezierCurveTo(-40, 150 + ty * 0.4, -96, 120, -96, 0); g.closePath(); g.fill(); g.stroke();
    for (const [sx, sh, sw] of [[-52, 52, 40], [-4, 78, 46], [46, 54, 40]]) { g.beginPath(); g.moveTo(sx - sw / 2, -78); g.lineTo(sx + 8, -92 - sh); g.lineTo(sx + sw / 2, -78); g.closePath(); g.fill(); g.stroke(); }
    g.fillStyle = 'rgba(90,112,170,0.95)'; g.beginPath(); g.ellipse(-34, -6, 11, 21, 0, 0, TAU); g.ellipse(34, -6, 11, 21, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(0, 50, 14, 19, 0, 0, TAU); g.fill();
    g.restore();
  }

  // ---- 016 "You bring it to school. Obviously." -----------------------------------------------------------------------------------
  TL.line('l016',
    c => {      // up the steps with it
      K.in(c, 'yard'); const x = 4.9, z = -0.4 - 1.15 * c.lt, th = K.theo.at(x, z, 180, yardGround(x, z)).face('curious');
      th.pose({ ...A.holdUp(th.d, 'L', { h: 0.42, out: 0.32, x: 0.3, base: stride(th, z, { swing: 0.06 }), palm: [0, 0, -1] }), head: [-6, 18, 0] }); K.hold(th, 'L', { rev: ALL }, { glow: 0.12 });
      cam(c, [x - 0.68, 1.12, z + 1.75], [x - 1.15, 3.4, -12], 38, { hand: 0.6 });
      return K.out(c, {});
    }, 'obviously',
    c => {      // lunch: the whole school in one room
      lunch(c); cam(c, [-9.5, 3.4, 7.6], [0.5, 0.8, -1.2], 38, { push: 0.07, drift: [1.2, 0, 0] });
      return K.out(c, {}, g => HUD.title(g, 'LUNCH', c.lt - 0.1, { y: H * 0.2, size: 210 }));
    });

  // ---- 017 "This is Dev. Your one friend. Since second grade." ---------------------------------------------------------------------
  TL.line('l017',
    c => {      // Dev, mid-bite
      const { th, dv } = lunch(c, { dev: 'chew' }); th.off(); const hd = dv.w('headC');
      cam(c, [hd.x + 0.32, hd.y + 0.02, hd.z - 1.15], [hd.x + 0.1, hd.y - 0.05, hd.z], 30, { push: 0.06 });
      return K.out(c, { focus: 1.15, blur: 6, range: 0.25 }, g => HUD.nameCard(g, 'DEV', 'YOUR ONE FRIEND', c.lt - c.word('dev') + 0.08, { color: '#E8533A' }));
    }, 'your',
    c => {      // across the table: he slides the ticket over
      const { th, dv } = lunch(c, { theo: 'smirk', dev: 'deadpan' }), k = smooth(clamp((c.lt - 0.2) / 0.55)), hz = 0.3 + 0.34 * k;
      th.pose({ ...seat(th, { lean: 6 + 10 * k }), handR: [-0.13, shS(th) - 0.1 + 0.03 * k, hz], elbowR: [-1, -0.7, 0], fingersR: [0, 1, 0.1], palmR: [-0.8, 0, 0.6], curlR: [0.55, 0.5, 0.55, 0.6, 0.65] }); K.hold(th, 'R', { rev: ALL }, { glow: 0.16 });
      dv.pose({ ...seat(dv, { lean: 10 }), head: [14 * k, 0, 0] });
      cam(c, [-2.3, 1.46, -0.04], [-0.25, 0.9, 0], 36, { push: 0.05 });
      const a = K.px(th.w('headC')), b = K.px(dv.w('headC')), s = c.lt - c.word('since');
      return K.out(c, { focus: 2.1, blur: 3, range: 0.8 }, g => { if (s > -0.05) HUD.label(g, 'SINCE 2ND GRADE', (a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 150, 84, { pop: (s + 0.05) / 0.15, rot: -0.03 }); });
    });

  // ---- 018 "Bro. That's a laundry ticket." ----------------------------------------------------------------------------------------
  const devHolds = dv => { dv.pose({ ...seat(dv, { lean: 6 }), handR: [-0.16, shS(dv) - 0.02, 0.3], elbowR: [-1, -0.7, 0], fingersR: [0, 1, 0.1], palmR: [0, 0, 1], curlR: [0.6, 0.92, 0.92, 0.92, 0.92], head: [4, 0, -4] }); return K.hold(dv, 'R', { rev: ALL }, { glow: 0.1, y: 0.158 }); };      // fist on its bottom edge: half-bent fingers went through the ticket
  TL.line('l018',
    c => {      // "Bro."
      const { th, dv } = lunch(c, { dev: 'deadpan' }); th.off(); devHolds(dv);
      const hd = dv.w('headC'); cam(c, [hd.x + 0.2, hd.y, hd.z - 1.25], [hd.x - 0.08, hd.y - 0.07, hd.z], 30, { push: 0.04 });
      const p = K.px(hd);
      return K.out(c, { focus: 1.25, blur: 5, range: 0.3 }, g => HUD.bubble(g, 'Bro.', p[0] - 420, p[1] - 220, { tx: p[0] - 150, ty: p[1] - 40, k: (c.lt - 0.02) / 0.12, size: 130 }));
    }, "that's",
    c => {      // "That's a laundry ticket."
      const { th, dv } = lunch(c, { dev: 'deadpan' }); th.off(); const t = devHolds(dv), tp = t.root.getWorldPosition(V(0, 0, 0));
      cam(c, [tp.x + 0.1, tp.y + 0.03, tp.z - 0.5], [tp.x - 0.05, tp.y + 0.03, tp.z], 28, { push: 0.08 });
      return K.out(c, { focus: 0.5, blur: 7, range: 0.08 }, g => HUD.bubble(g, "That's a laundry ticket.", W * 0.5, 170, { tx: W * 0.62, ty: 420, k: (c.lt - 0.02) / 0.12, size: 96 }));
    });

  // ---- 019 "He's right. So you test it right there. In a cafeteria holding three hundred people." ------------------------------------
  TL.line('l019',
    c => {      // he is right
      const { th, dv } = lunch(c, { theo: 'deadpan' }); dv.off(); const nod = pulse(c.lt, 0.32, 0.3);
      th.pose({ ...seat(th), head: [6 + 12 * nod, 0, 0] }); flatTicket(TX + 0.3, TZ + 0.5, 0.2);
      const hd = th.w('headC'); cam(c, [hd.x + 0.25, hd.y + 0.03, hd.z + 1.2], [hd.x + 0.05, hd.y - 0.06, hd.z], 30, { push: 0.05 });
      return K.out(c, { focus: 1.2, blur: 5, range: 0.3 });
    }, 'so',
    c => {      // so: one look round the room
      const { th, dv } = lunch(c, { theo: 'resolve' }); dv.off();
      th.pose({ ...holdT(th), head: [0, 30 * Math.sin((c.lt - 0.1) * 3.6), 0] }); K.hold(th, 'L', { rev: ALL }, { glow: 0.14 });
      const hd = th.w('headC'); cam(c, [hd.x - 0.25, hd.y + 0.04, hd.z + 1.45], [hd.x + 0.03, hd.y - 0.1, hd.z], 30, { push: 0.05 });
      return K.out(c, { focus: 1.45, blur: 5, range: 0.35 });
    }, 'in',
    c => {      // three hundred people
      const { th } = lunch(c); cam(c, [-10.8, 2.3, 8.0], [0.2, 0.7, -0.4], 40, { to: [[-11.6, 4.3, 9.0], [0.2, 0.3, -0.6]], ease: ease.out });
      const p = K.px(th.w('headC')), n = Math.round(300 * smooth(clamp(c.lt / (c.word('hundred') + 0.3))));
      return K.out(c, {}, g => { HUD.label(g, `${n}`, W * 0.2, H * 0.7, 300, { pop: c.lt / 0.12 }); HUD.label(g, 'PEOPLE', W * 0.2, H * 0.7 + 200, 110, { color: HUD.ORANGE, pop: (c.lt - c.word('people') + 0.05) / 0.15 }); arrow(g, p[0] + 150, p[1] - 170, p[0] + 26, p[1] - 40); HUD.label(g, 'YOU', p[0] + 215, p[1] - 210, 84, { rot: -0.08 }); });
    });

  // ---- 020 "Save." -----------------------------------------------------------------------------------------------------------------
  TL.line('l020',
    c => {
      const { th } = lunch(c, { theo: c.lt > 0.06 && c.lt < 0.42 ? 'say' : 'resolve', dev: 'deadpan' }); th.pose(holdT(th)); K.hold(th, 'L', { rev: ALL }, { glow: 0.2 + 0.16 * pulse(c.lt, 0.12, 0.4) });
      const hd = th.w('headC'); cam(c, [0.38, 1.28, 1.36], [hd.x + 0.02, hd.y - 0.06, hd.z], 30, { push: 0.06 });
      return K.out(c, { focus: 2.0, blur: 5, range: 0.4 }, g => HUD.save(g, C, V(TX, 0.02, TZ), c.lt - 0.1));
    }, { at: 0.62 },
    c => {      // the ring runs out over three hundred trays
      const { th } = lunch(c, { theo: 'resolve', dev: 'deadpan' }); th.pose(holdT(th)); K.hold(th, 'L', { rev: ALL }, { glow: 0.24 });
      cam(c, [-8.6, 4.3, 7.8], [0, 0.5, -0.4], 40, { push: 0.04 });
      return K.out(c, {}, g => HUD.save(g, C, V(TX, TY + 0.02, TZ), c.lt + 0.1, { speed: 11, life: 1.3, width: 9, tint: 0 }));
    });

  // ---- 021 "Then you do the thing from your nightmares." ----------------------------------------------------------------------------
  TL.line('l021',
    c => {      // both hands on the table
      const { th, dv } = lunch(c, { theo: 'resolve', dev: 'deadpan' }), sl = ease.in(clamp(c.lt / 0.12)), up = smooth(clamp((c.lt - 0.45) / 0.7)), y = TY + 0.03 + 0.12 * (1 - sl);
      th.pose({ ...seat(th, { lean: 24 - 8 * up }), hip: [0, CAF.seatY + 0.085 + 0.22 * up, 0.06 * up], handL: [0.22, y, 0.4], handR: [-0.22, y, 0.4], curlL: 0.05, curlR: 0.05, spreadL: 1, spreadR: 1, head: [-16, 0, 0] });
      flatTicket(TX, TZ + 0.55, -0.1, 0.2);
      dv.off(); cam(c, [TX + 0.42, TY + 0.15, TZ + 1.0], [TX, 1.05, TZ + 0.12], 42, { shake: 0.014, decay: 7, from: 0.12, push: 0.04 });
      return K.out(c, { focus: 1.1, blur: 5, range: 0.3 }, g => { const p = K.px(V(TX, TY, TZ + 0.42)), h = c.lt - 0.12; if (h >= 0 && h < 0.3) HUD.speedLines(g, p[0], p[1], { n: 40, inner: 0.3, reach: 0.5, alpha: 0.7 * (1 - h / 0.3), seed: c.f }); });
    }, 'from',
    c => {      // Dev has seen this face before
      const { th, dv } = lunch(c, { dev: 'shock' }); th.off(); const sy = shS(dv) - 0.02;
      dv.pose({ ...seat(dv, { lean: -8 }), handL: [0.2, sy, 0.26], handR: [-0.2, sy, 0.26], elbowL: [1, -0.8, 0], elbowR: [-1, -0.8, 0], fingersL: [0, 1, 0.2], fingersR: [0, 1, 0.2], palmL: [0, 0, 1], palmR: [0, 0, 1], curlL: 0.05, curlR: 0.05, spreadL: 1, spreadR: 1, head: [-22, 0, 0] });
      const hd = dv.w('headC'); cam(c, [hd.x + 0.3, hd.y + 0.62, hd.z - 0.95], [hd.x, hd.y - 0.04, hd.z], 32, { push: 0.07 });
      const p = K.px(hd);
      return K.out(c, { focus: 1.15, blur: 5, range: 0.3 }, g => HUD.bubble(g, 'Theo. No.', p[0] - 400, p[1] - 240, { tx: p[0] - 130, ty: p[1] - 60, k: (c.lt - 0.15) / 0.12, size: 96 }));
    });

  // ---- 022 "You climb on the table and yell, 'I LOVE CAFETERIA PIZZA!'" --------------------------------------------------------------
  const crouchT = d => ({ ...A.stand(d, { lean: 34 }), hip: [0, d.hipH * 0.56, -0.08], head: [-24, 0, 0], handL: [0.2, 0.2, 0.26], handR: [-0.2, 0.2, 0.26], kneeL: [0.5, 0, 1], kneeR: [-0.5, 0, 1], curlL: 0.6, curlR: 0.6 });
  const fists = (d, br = 0) => ({ ...A.stand(d, { lean: -4 - 10 * br }), hip: [0, d.hipH, 0], head: [-6 - 10 * br, 0, 0], handL: [0.26, d.hipH - 0.02, 0.02], handR: [-0.26, d.hipH - 0.02, 0.02], kneeL: [0.5, 0, 1], kneeR: [-0.5, 0, 1], curlL: 1, curlR: 1 });
  const yell = (th, o = {}) => th.pose(A.armsUp(th.d, { spread: 0.34, lean: -12, head: -18, ...o }));
  TL.line('l022',
    c => {      // up
      lunch(c, { dev: 'shock', up: true }); const th = onTable('resolve', 44), k = ease.out(clamp(c.lt / 0.5)), br = smooth(clamp((c.lt - c.word('yell') + 0.15) / 0.5));
      th.pose(mixPose(crouchT(th.d), fists(th.d, br), k));
      const hd = th.w('headC'); cam(c, [1.9, 1.05, 1.85], [UP + 0.05, lerp(1.22, 1.78, k), 0], 40, { push: 0.06 });
      return K.out(c, {}, null, { set: { crowd: { look: hd, lookK: p => (p.ph < 0.35 * k ? 1 : 0) } } });
    }, 'i',
    c => {      // "I LOVE CAFETERIA PIZZA!"
      lunch(c, { dev: 'shock', up: true }); const th = onTable('shout'); yell(th);
      cam(c, [1.05, 0.9, 1.45], [0.4, 2.08, 0], 48, { shake: 0.018, push: 0.05 });
      const w2 = c.lt - c.word('cafeteria'), w3 = c.lt - c.word('pizza');
      return K.out(c, {}, g => { HUD.speedLines(g, W * 0.56, H * 0.5, { n: 60, inner: 0.55, reach: 0.4, alpha: 0.5, seed: c.f >> 1 }); HUD.bigWord(g, 'I LOVE', W * 0.2, 230, c.lt - 0.05, { size: 190, rot: -0.08, seed: 1, f: c.f, star: false }); HUD.bigWord(g, 'CAFETERIA', W * 0.235, 450, w2, { size: 150, rot: -0.05, seed: 2, f: c.f, star: false }); HUD.bigWord(g, 'PIZZA!', W * 0.8, 330, w3, { size: 270, rot: 0.07, seed: 3, f: c.f }); }, { set: { crowd: { look: th.w('headC'), lookK: 1, eat: 0, face: 'shock' } } });
    });

  // ---- 023 "Silence. Then one voice." -----------------------------------------------------------------------------------------------
  TL.line('l023',
    c => {      // silence
      lunch(c, { dev: 'shock', up: true }); const th = onTable('say'); yell(th, { lean: -8, head: -10 });
      cam(c, [-0.75, 3.05, -2.5], [1.3, 1.05, 3.2], 40, { hand: 0, push: 0.03 });
      const p = K.px(th.w('headC'));
      return K.out(c, { sat: 0.9 }, g => HUD.label(g, '. . .', p[0] + 10, p[1] - 190, 150, { pop: (c.lt - 0.25) / 0.15 }), { set: { crowd: stare(th) } });
    }, 'then',
    c => {      // then one voice
      lunch(c, { dev: 'shock', up: true }); const th = onTable('panic'); yell(th, { lean: -6, head: -6, k: 0.9 });
      const turn = smooth(clamp((c.lt - 0.25) / 0.45)), br = K.brick.at(CAF.brick[0], CAF.brick[1], 180).face(turn > 0.6 ? 'glare' : 'bored');
      br.pose({ ...seat(br, { lean: 4 }), chest: [4, 24 * turn, 0], head: [0, 50 * turn, 0] });
      const hd = br.w('headC'); cam(c, [hd.x - 1.9, hd.y + 0.08, hd.z - 0.5], [hd.x, hd.y - 0.03, hd.z], 28, { push: 0.1 });
      return K.out(c, { focus: 1.9, blur: 5, range: 0.4 }, null, { set: { crowd: stare(th) } });
    });

  // ---- 024 "Sit down, laundry boy." -------------------------------------------------------------------------------------------------
  TL.line('l024',
    c => {      // "Sit down,"
      lunch(c, { dev: 'sad', up: true }); const th = onTable('panic'); yell(th, { lean: -4, head: -4, k: 0.85 });
      const br = K.brick.at(CAF.brick[0] - 0.1, 1.3, -108).face('shout'); callOut(br);
      const hd = br.w('headC'); cam(c, [hd.x - 2.1, hd.y - 0.2, hd.z - 0.75], [hd.x, hd.y - 0.06, hd.z], 30, { push: 0.07, shake: 0.008 });
      const p = K.px(hd);
      return K.out(c, { focus: 2.2, blur: 5, range: 0.4 }, g => HUD.bubble(g, 'SIT DOWN,', p[0] - 440, p[1] - 250, { tx: p[0] - 150, ty: p[1] - 40, k: (c.lt - 0.02) / 0.1, size: 120, font: 'Anton', shake: 6, seed: c.f }), { set: { crowd: stare(th) } });
    }, 'laundry',
    c => {      // "laundry boy."
      lunch(c, { dev: 'sad', up: true }); const e = ease.out(clamp(c.lt / 0.5)), th = onTable('panic'); yell(th, { lean: -2 + 6 * e, head: -2 + 8 * e, k: lerp(0.85, 0.5, e) });
      cam(c, [0.98, 1.72, 1.12], [0.33, 2.2, 0], 36, { push: 0.06 });
      return K.out(c, {}, g => HUD.bigWord(g, 'LAUNDRY BOY.', W * 0.5, H * 0.82, c.lt - 0.02, { size: 210, rot: -0.03, seed: 5, f: c.f, fill2: '#1F3F6E', star: false }), { set: { crowd: stare(th) } });
    });

  // ---- 025 "Three hundred people laugh at once. Your soul leaves your body." ----------------------------------------------------------
  const slump = th => th.pose(A.armsUp(th.d, { spread: 0.3, lean: 4, head: 8, k: 0.45 }));
  TL.line('l025',
    c => {      // all of them at once
      lunch(c, { dev: 'sad' }); const th = onTable('panic'), la = smooth(clamp((c.lt - 0.4) / 0.35)); slump(th);
      cam(c, [-3.3, 3.1, -3.1], [2.4, 0.9, 2.6], 40, { shake: 0.02 * la, push: 0.04 });
      return K.out(c, {}, g => ha(g, c, la), { set: { crowd: roar(th, la, la) } });
    }, 'laugh',
    c => {      // phones out
      lunch(c, { dev: 'sad' }); const th = onTable('panic'); slump(th);
      cam(c, [2.0, 1.28, 1.62], [5.4, 1.24, 3.6], 32, { drift: [0.7, 0, 0], shake: 0.008 });
      return K.out(c, { focus: 3.2, blur: 3, range: 1.2 }, g => ha(g, c, 1), { set: { crowd: roar(th) } });
    }, 'your',
    c => {      // his soul leaves his body
      lunch(c, { dev: 'sad' }); const k = smooth(clamp((c.lt - 0.1) / 1.2)), th = onTable({ ...TF.dread, gloom: 0.6 * k }); th.pose({ ...A.stand(th.d, { lean: 6 }), head: [16, 0, 0] });
      const hd = th.w('headC'); cam(c, [1.3, 1.75, 1.95], [0.3, 2.52, 0], 34, { push: 0.05 });
      const p = K.px(hd);
      return K.out(c, { sat: lerp(1.1, 0.3, k), vig: 0.5 }, g => soul(g, p[0], p[1] - 40, k, c.t), { set: { crowd: roar(th) } });
    });

  // ---- 026 "Load." -------------------------------------------------------------------------------------------------------------------
  TL.line('l026', c => {
    lunch(c, { dev: 'sad' }); const sp = c.lt > 0.03 && c.lt < 0.4, th = onTable({ ...TF.dread, gloom: 0.6, shut: 1, mouthO: sp ? 0.07 : 0.01, mouthW: 0.1 }); th.pose({ ...A.stand(th.d, { lean: 6 }), head: [16, 0, 0] });
    const hd = th.w('headC'); cam(c, [0.95, 2.0, 1.1], [hd.x, hd.y - 0.02, hd.z], 24, { push: 0.08 });
    const p = K.px(hd);
    return K.out(c, { sat: 0.3, vig: 0.5, focus: 1.3, blur: 5, range: 0.3 }, null, { set: { crowd: roar(th) }, load: clamp((c.lt - 0.46) / 0.26), loadAt: [p[0], p[1] + 40] });
  });

  // ---- 027 "You're in your seat. Tray full. Nobody's looking." -------------------------------------------------------------------------
  TL.line('l027',
    c => {      // in his seat
      const { th } = lunch(c, { theo: c.lt < 0.55 ? 'panic' : 'curious' }); th.pose(holdT(th)); K.hold(th, 'L', { rev: ALL, loads: 1 }, { glow: 0.2 });
      const hd = th.w('headC'); cam(c, [0.38, 1.28, 1.36], [hd.x + 0.02, hd.y - 0.06, hd.z], 30, { push: 0.04 });
      return K.out(c, { focus: 2.0, blur: 5, range: 0.4 }, g => HUD.loads(g, 1, { k: (c.lt - 0.3) / 0.25 }), { loadIn: 0.26, loadAt: [W * 0.5, H * 0.45] });
    }, 'tray',
    c => {      // tray full
      const { th } = lunch(c, { theo: 'curious' }); th.pose({ ...seat(th, { lean: 10 }), handL: [0.28, TY + 0.03, 0.38], handR: [-0.28, TY + 0.03, 0.38], head: [30, 0, 0] }); th.fig.head.visible = false;
      cam(c, [TX, 1.22, TZ + 0.15], [TX, TY, TZ + 0.45], 52, { push: 0.08, hand: 0.5 });
      return K.out(c, {}, g => HUD.loads(g, 1));
    }, "nobody's",
    c => {      // nobody is looking
      const { th } = lunch(c, { theo: 'curious' }); th.pose({ ...seat(th), head: [0, 40 * Math.sin(c.lt * 2.6), 0] });
      cam(c, [6.4, 2.8, -4.4], [-0.3, 0.95, -0.62], 28, { drift: [-1.4, 0, 0] });      // over the heads: the near benches are full now
      return K.out(c, {}, g => HUD.loads(g, 1));
    });

  // ---- 028 "Three hundred people. Zero memories. Just you." ----------------------------------------------------------------------------
  TL.line('l028',
    c => {      // along the tables
      lunch(c); cam(c, [-7.6, 1.38, 1.62], [3, 1.02, 1.95], 36, { drift: [1.6, 0, 0] });
      return K.out(c, { focus: 4, blur: 3, range: 2 }, g => HUD.loads(g, 1));
    }, 'zero',
    c => {      // Brick has a story of his own going
      lunch(c); const br = K.brick.at(CAF.brick[0], CAF.brick[1], 180).face('laugh'), w = Math.sin(c.lt * 7);
      br.pose({ ...seat(br, { lean: 2 }), chest: [2, -22, 0], head: [-4, -26, 0], handR: [-0.3, shS(br) - 0.05 + 0.04 * w, 0.3], elbowR: [-1, -0.6, 0], palmR: [0.4, 0, 1], fingersR: [0, 1, 0.2], curlR: 0.1 });
      const hd = br.w('headC'); cam(c, [hd.x - 1.5, hd.y + 0.1, hd.z - 1.5], [hd.x + 0.15, hd.y - 0.08, hd.z], 30, { push: 0.05 });
      return K.out(c, { focus: 2.1, blur: 4, range: 0.5 }, g => HUD.loads(g, 1));
    }, 'just',
    c => {      // just you
      const { th } = lunch(c); th.face(lerpE(TF.curious, TF.smirk, smooth(clamp((c.lt - 0.25) / 0.4))), { blink: 0 }); th.pose(holdT(th)); K.hold(th, 'L', { rev: ALL, loads: 1 }, { glow: 0.24 }); th.tint([1, 0.95, 0.88]);
      const hd = th.w('headC'); cam(c, [hd.x + 0.2, hd.y - 0.03, hd.z + 1.05], [hd.x, hd.y - 0.02, hd.z], 26, { push: 0.1 });
      return K.out(c, { focus: 1.0, blur: 7, range: 0.15 }, g => HUD.loads(g, 1));
    });

  // ---- 029 "You do it nine more times. For science." -------------------------------------------------------------------------------------
  const BITS = ['MOO!', 'I AM THE PIZZA', 'FREE HUGS!', 'BEEP BEEP', 'GO GULLS!', 'ACHOO!', 'TAXES!', 'ONE MORE!', 'PIZZA!!'];
  function bit(d, i) {
    const { shY } = A.dimsOf(d), S = A.stand(d, { lean: -4 });
    return [A.armsUp(d, { spread: 0.5, lean: -10 }), A.point(d, 'R', [0.3, 0.5, 1], S), A.cup(d, { lean: 14 }), A.wave(d, 'R', 0.2, S), { ...A.crossed(d, { lean: -10 }), head: [-16, 0, 0] },
      { ...S, handL: [0.62, shY, 0], handR: [-0.62, shY, 0], elbowL: [0, -1, -0.3], elbowR: [0, -1, -0.3], curlL: 0.05, curlR: 0.05 }, { ...S, chest: [46, 0, 0], head: [-30, 0, 0], handL: [0.3, shY - 0.3, 0.3], handR: [-0.3, shY - 0.3, 0.3] },
      { ...A.armsUp(d, { spread: 0.16, lean: -4 }), footR: [-0.12, d.ankleH + 0.3, 0.2], kneeR: [-0.3, 0, 1] }, A.armsUp(d, { spread: 0.34, lean: -14, head: -20 })][i];
  }
  TL.line('l029',
    c => {      // nine more, each one worse
      const n = 9, seg = c.dur / n, i = Math.min(n - 1, Math.floor(c.lt / seg)), u = c.lt / seg - i, r = srand(i * 13 + 5), a = rr(r, -0.9, 0.9), dist = rr(r, 1.9, 2.5), hgt = rr(r, 0.95, 2.0), tilt = rr(r, -0.08, 0.08);
      lunch(c, { dev: ['shock', 'sad', 'deadpan'][i % 3], up: true }); const th = onTable(i % 2 ? 'shout' : 'grin', a / DEG + rr(r, -15, 15)); th.pose(bit(th.d, i));
      cam(c, [UP + Math.sin(a) * dist, hgt, Math.cos(a) * dist], [UP, 1.98, 0], 39, { hand: 0, shake: 0.02 * (1 - u) });
      return K.out(c, {}, g => { HUD.bigWord(g, BITS[i], W * 0.5, H * 0.8, u * seg, { size: 170, rot: tilt, seed: i, f: c.f, star: false }); HUD.loads(g, 2 + i); HUD.flash(g, 0.7 * (1 - u / 0.14)); }, { set: { crowd: roar(th, 1, i > 2 ? 1 : 0.3) } });
    }, 'for',
    c => {      // for science
      const { th, dv } = lunch(c, { theo: 'smirk', dev: 'deadpan' }), b = pulse(c.lt, 0.7, 0.5);
      th.pose({ ...seat(th, { lean: 6 }), handR: [-0.1 + 0.05 * b, lerp(TY + 0.05, shS(th) + 0.14, b), lerp(0.3, 0.2, b)], elbowR: [-1, -0.6, 0], head: [4 * b, 0, 0] });
      dv.pose({ ...seat(dv, { lean: 14 }), head: [10, 0, 6] });
      cam(c, [-2.3, 1.42, -0.04], [-0.25, 0.92, 0], 36, { push: 0.04 });
      const a = K.px(th.w('headC'));
      return K.out(c, { focus: 2.1, blur: 3, range: 0.8 }, g => { HUD.loads(g, 10); HUD.label(g, 'n = 10', a[0] + 250, Math.max(150, a[1] - 60), 96, { rot: -0.05, pop: (c.lt - 0.3) / 0.15, color: '#FFE08A' }); });
    });

  // ================================================== sound =====================================================================
  const s = K.sfx, T = K.time, cues = K.cues;
  const keys = (id, a, b, n, db) => { const t0 = T(id, a) - 0.07, t1 = T(id, b) - 0.05 + db; for (let i = 0; i < n; i++) cues.push({ t: +(t0 + (t1 - t0) * (i + 0.5) / n).toFixed(3), sfx: 'key', gain: 0.5 }); };
  s('l010', { at: -0.05 }, 'music', { id: 'lofi', to: T('l012', 'last') - 0.1 }); s('l013', 0, 'music', { id: 'mystery', to: T('l016', 0) - 0.25 });
  s('l016', 'obviously', 'music', { id: 'pizz', to: T('l020', 0) - 0.15 }); s('l027', { at: 0.3 }, 'music', { id: 'pizz', to: T('l030', 0) - 0.12 });
  s('l010', 0, 'birds', { dur: 4.8, gain: 0.5 }); s('l010', 'theo', 'whoosh', { gain: 0.4 }); s('l010', 'your#2', 'click');
  s('l011', 0, 'rain', { dur: 1.0, gain: 0.7 }); s('l011', 0, 'neon', { dur: 1.0 }); s('l011', 'grandma', 'room', { to: T('l016', 0) - 0.15, gain: 0.8 }); s('l011', 'grandma', 'pat', { dt: 0.2 }); s('l011', 'grandma', 'pat', { dt: 0.5 });
  s('l012', 'dinged', 'ding'); s('l012', 'dinged', 'hum7', { dt: 0.25 }); s('l013', 0, 'steam', { dur: 1.6 }); s('l013', 'still', 'paper');
  keys('l014', 'one', 'slot', 11, 0.4); keys('l014', 'say', 'save#3', 19, 0.36); keys('l014', 'say#2', 'return', 21, 0.5); keys('l015', 'a', 'no', 42, 0.12);
  s('l016', 0, 'birds', { dur: 1.4, gain: 0.5 }); s('l016', 'obviously', 'murmur', { to: T('l022', 'i'), gain: 0.8 }); s('l017', 'dev', 'whoosh', { gain: 0.4 }); s('l018', 0, 'paper'); s('l019', 'in', 'riser', { dur: 1.2, gain: 0.5 });
  s('l020', 0, 'save', { dt: 0.1 }); s('l021', 0, 'thud', { dt: 0.12 }); s('l021', 0, 'clatter', { dt: 0.14 }); s('l021', 'from', 'gasp'); s('l022', 0, 'creak'); s('l022', 'i', 'impact'); s('l022', 'pizza', 'boom', { gain: 0.6 });
  s('l021', 0, 'dark', { to: T('l022', 'i') }); s('l021', 0, 'heart', { dt: 0.5 }); s('l021', 0, 'heart', { dt: 1.4 }); s('l023', 0, 'air', { to: T('l025', 0) + 0.4 }); s('l023', 'then', 'tick'); s('l024', 0, 'impact', { gain: 0.6 }); s('l024', 'laundry', 'thud');
  s('l025', 0, 'laughs', { dt: 0.4, to: T('l026', 0) + 0.5 }); s('l025', 'your', 'ghosts', { dur: 1.4 }); s('l026', 0, 'load', { dt: 0.46 });
  s('l027', 0, 'murmur', { to: T('l029', 0) - 0.1, gain: 0.8 }); s('l027', 0, 'blip', { dt: 0.35 });
  { const t0 = T('l029', 0) - 0.08, t1 = T('l029', 'for') - 0.1; for (let i = 0; i < 9; i++) { const t = +(t0 + (t1 - t0) * i / 9).toFixed(3); cues.push({ t, sfx: 'whoosh', gain: 0.45, dur: 0.2 }, { t: t + 0.03, sfx: 'laughs', gain: 0.6, dur: (t1 - t0) / 9 - 0.02 }, { t, sfx: 'blip', gain: 0.5 }); } }
  s('l029', 'for', 'murmur', { to: T('l029', 'for') + 1.4, gain: 0.8 });
}
