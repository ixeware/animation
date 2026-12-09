// Scene I, "Dryer No. 7": two weeks before the loop. Evening in June's laundromat, then closing time, the ding,
// and the ticket that prints itself in Theo's hand.
import * as THREE from 'three';
import { look, project } from '../../engine/stage.js';
import { W, H, DEG, TAU, clamp, lerp, smooth, ease, env, pulse, noise1, srand, rr } from '../../engine/util.js';
import { grain, glint } from '../../engine/overlay.js';
import { lerpE } from '../../engine/faces.js';
import { mixPose } from '../../engine/rig.js';
import { makeLaundromat, LM } from '../../world/laundromat.js';
import { makeBiscuit } from '../../world/biscuit.js';
import { makeStreet } from '../../world/street.js';
import { makeTheo, THEO, POSE } from '../../world/theo.js';
import { makeTicket, makeLint } from '../../world/props.js';
import { lensRain } from '../../world/weather.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hdr = (c, k) => new THREE.Color(c).multiplyScalar(k);
const X3 = LM.dryerX(3), X6 = LM.dryerX(6), X7 = LM.dryerX(7);

export async function addScene1(S, TL, cues, q, shared = {}) {
  const lm = makeLaundromat(), th = makeTheo(), bis = makeBiscuit(), ticket = makeTicket({ px: 2048 }), lint = makeLint();
  const st = shared.st || (shared.st = makeStreet());
  lm.scene.add(th.fig.root, bis.root, lint); th.fig.root.add(ticket.group);
  bis.root.position.set(X6 + 0.0, LM.top, -2.8);
  const camera = S.camera;

  // the inside of No. 7, for the one shot that looks out of it
  const drum = new THREE.Group(); drum.position.set(X7, LM.doorY, 0); lm.scene.add(drum);
  {
    const holes = new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 512, height: 256 })); const g = holes.image.getContext('2d');
    g.fillStyle = '#B98A5A'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#5A3A22'; for (let j = 0; j < 10; j++) for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(i * 20 + (j % 2) * 10 + 6, j * 26 + 12, 4.4, 0, TAU); g.fill(); }
    holes.colorSpace = THREE.SRGBColorSpace; holes.wrapS = THREE.RepeatWrapping; holes.repeat.set(2, 1);
    drum.userData.wall = new THREE.MeshBasicMaterial({ map: holes, side: THREE.BackSide, fog: false });
    const cylG = new THREE.CylinderGeometry(0.31, 0.31, 0.74, 40, 1, true); cylG.rotateX(Math.PI / 2);
    const wall = new THREE.Mesh(cylG, drum.userData.wall); wall.position.z = -2.79; drum.add(wall);
    drum.userData.back = new THREE.MeshBasicMaterial({ color: '#6E4A2C', fog: false });
    const back = new THREE.Mesh(new THREE.CircleGeometry(0.31, 40), drum.userData.back); back.position.z = -3.16; drum.add(back);
    const front = new THREE.Mesh(new THREE.RingGeometry(LM.doorR - 0.004, 1.6, 48), new THREE.MeshBasicMaterial({ color: '#160C08', side: THREE.DoubleSide, fog: false })); front.position.z = -2.425; drum.add(front);
    const lip = new THREE.Mesh(new THREE.RingGeometry(LM.doorR - 0.004, LM.doorR + 0.02, 48), new THREE.MeshBasicMaterial({ color: hdr('#FFB060', 1.5), side: THREE.DoubleSide, fog: false })); lip.position.z = -2.43; drum.add(lip);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.7), new THREE.MeshBasicMaterial({ color: '#8A5E3A', fog: false })); const a = i * TAU / 3 + 0.5; b.position.set(Math.cos(a) * 0.29, Math.sin(a) * 0.29, -2.79); b.rotation.z = a + Math.PI / 2; drum.add(b); }
  }

  // ---- poses (figure space) ---------------------------------------------------------------------------------------------
  const S0 = POSE.stand;
  const fold = (y, sx = 0.14, z = 0.44) => ({ ...S0, hip: [0, 0.785, -0.03], chest: [15, 0, 0], head: [16, 0, 0], handL: [sx, y, z], handR: [-sx, y, z], elbowL: [1, -0.5, -0.2], elbowR: [-1, -0.5, -0.2],
    fingersL: [-0.16, 0.04, 1], fingersR: [0.16, 0.04, 1], palmL: [0, -1, 0.06], palmR: [0, -1, 0.06], curlL: [0.3, 0.1, 0.1, 0.12, 0.14], curlR: [0.3, 0.1, 0.1, 0.12, 0.14] });
  const crouch = { ...S0, hip: [0, 0.4, -0.06], hipRot: [18, 0, 0], chest: [40, 0, 0], head: [-18, 0, 0], footL: [0.12, 0.065, 0.06], footR: [-0.12, 0.065, 0.0], footRotL: [0, 16, 0], footRotR: [0, -16, 0], kneeL: [0.35, 0.3, 1], kneeR: [-0.35, 0.3, 1],
    handL: [0.19, 0.42, 0.26], handR: [-0.19, 0.42, 0.26], elbowL: [1, -0.3, -0.3], elbowR: [-1, -0.3, -0.3], curlL: 0.5, curlR: 0.5 };
  const sit = { ...S0, hip: [0, 0.13, 0], hipRot: [-6, 0, 0], chest: [14, 0, 0], head: [-4, 0, 0], footL: [-0.1, 0.07, 0.34], footR: [0.12, 0.07, 0.3], footRotL: [0, -50, 0], footRotR: [0, 50, 0], kneeL: [1, 0.35, 0.5], kneeR: [-1, 0.35, 0.5],
    handL: [0.075, 0.36, 0.3], handR: [-0.075, 0.36, 0.3], elbowL: [1, -0.4, -0.2], elbowR: [-1, -0.4, -0.2], fingersL: [-0.5, 0.1, 0.9], fingersR: [0.5, 0.1, 0.9], palmL: [-0.6, 0.6, -0.3], palmR: [0.6, 0.6, -0.3], curlL: 0.6, curlR: 0.6 };
  const AT_TABLE = V(-1.6, 0, 1.24), AT_7 = V(X7 + 0.03, 0, -1.48), AT_TV = V(3.7, 0, 1.0);
  const BASE_DRAWER = LM.front + 0.012;

  // ---- staging shared by the shots -----------------------------------------------------------------------------------
  let fx = {};
  function begin(c, mode = 'on') {
    S.use(lm); lm.setLights(mode);
    fx = { d7: 0, ding: 0, open: 0, eye: 0, ear: 0, look: 0, shade: mode === 'on' ? 1 : 0.5, tint: null, blink: ((c.t * 0.31 + 0.2) % 1) < 0.035 ? 1 : 0 };
    th.fig.root.visible = true; th.fig.head.visible = true; th.holdBag(null); th.setFace(THEO.sleepy);
    th.fig.root.position.copy(AT_TABLE); th.fig.root.rotation.set(0, Math.PI, 0); th.fig.pose(fold(1.128));
    lm.towel.visible = true; lm.towel.position.copy(lm.stackTop(3)); lm.towel.scale.set(1, 1, 1); lm.towel.rotation.set(0, 0.03, 0);
    th.fig.root.add(ticket.group); ticket.group.visible = false; ticket.glow(0); lint.visible = false; drum.visible = false; bis.root.visible = true;
    lm.dryers.forEach(d => { d.g.visible = true; d.drawer.position.z = BASE_DRAWER; });
    lm.d7L.position.set(X7, LM.doorY + 0.12, LM.front + 0.95); lm.tvL.intensity = lm.tvBase; th.headMat.color.setScalar(1);
  }
  function end(c, post = {}, overlay = null) {
    if (th.fig.root.visible) { th.update(c.t, { shade: fx.shade, blink: fx.blink }); if (fx.tint) th.face.mat.color.setRGB(...fx.tint); }
    bis.update(c.t, { eye: fx.eye, ear: fx.ear, look: fx.look });
    lm.update(c.t, camera, { d7: fx.d7, ding: fx.ding, open: fx.open });
    return { post: { blur: 0, bloom: [0.4, 0.65, 0.9], exposure: 1.0, vig: 0.34, sat: 1.06, time: c.t, ...post }, overlay };
  }
  const shake = (c, a, f = 19) => V(noise1(c.t * f, 1) * a, noise1(c.t * f * 1.13, 2) * a, noise1(c.t * f * 0.9, 3) * a);
  function lookUp(pos, tgt, fov, up) { camera.position.copy(pos); camera.up.copy(up); camera.fov = fov; camera.lookAt(tgt); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); }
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
  // the ticket in his left hand, held up to read (same grip as in the cold open)
  const TK = { pos: V(0.02, 1.0, 0.36), x: V(-1, 0, 0), y: V(0, 0.5, 0.866) };
  function holdTicket(state, { headPitch = 34, raise = 0 } = {}) {
    const z = TK.x.clone().cross(TK.y).normalize();
    th.fig.root.add(ticket.group); ticket.group.visible = true; ticket.group.scale.setScalar(1); ticket.group.position.copy(TK.pos).add(V(0, raise, 0)); ticket.group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(TK.x, TK.y, z));
    ticket.set({ stamp: 0, wear: 0, wet: 0, loads: 0, ...state });
    const tp = ticket.group.position, wr = [tp.x + 0.122, tp.y - 0.078, tp.z - 0.055];
    th.fig.pose({ ...S0, handL: wr, elbowL: [1, -0.6, -0.3], fingersL: [-0.85, 0.28, 0.44], palmL: [-0.05, 0.85, -0.5], curlL: [0.72, 0.1, 0.12, 0.14, 0.18], head: [headPitch, 0, 0], chest: [8, 0, 0] });
    th.fig.root.updateMatrixWorld(true);
  }
  const ticketPoint = (u, v) => ticket.group.localToWorld(V((u - 0.5) * ticket.TW, (0.5 - v) * ticket.TH, 0.002));
  const place = (pos, ry) => { th.fig.root.position.copy(pos); th.fig.root.rotation.set(0, ry, 0); th.fig.root.updateMatrixWorld(true); };
  const atSeven = () => place(AT_7, Math.PI);
  const NOROWS = [0, 0, 0, 0, 0, 0];

  // ---- l10 "Your name is Theo. You're sixteen." ---------------------------------------------------------------------------
  function yawn(c) {
    begin(c, 'on');
    const a = env(c.lt, 0.12, 1.3, 0.38, 0.28);
    th.setFace(lerpE(THEO.sleepy, THEO.yawn, smooth(a)));
    th.fig.pose({ ...fold(1.128), head: [16 - 30 * a, 3 * a, 4 * a], chest: [15 - 9 * a, 0, 0], shrugL: 0.022 * a, shrugR: 0.022 * a });
    const k = ease.out(c.u), hd = V(AT_TABLE.x, 1.4, AT_TABLE.z);
    look(camera, V(-1.22 + 0.05 * k, 1.44, lerp(-0.55, -0.32, k)), hd.clone().add(V(0.06, -0.06, 0)), 30, 1);
    return end(c, { focus: 1.65, blur: 6, range: 0.1, bloom: [0.35, 0.65, 0.92], vig: 0.36 }, g => grain(g, c.f, 0.035));
  }
  function idcard(c) {   // his school pass on the folding table
    begin(c, 'on'); th.fig.root.visible = false;
    const cd = V(...LM.card), k = ease.out(c.u), a = 0.16 - 0.1 + 0.05 * k;
    lookUp(cd.clone().add(V(0.006, lerp(0.25, 0.2, k), 0.012)), cd.clone().add(V(0.004, 0, 0.002)), 24, V(Math.sin(a), 0, -Math.cos(a)));
    return end(c, { focus: lerp(0.25, 0.2, k), blur: 7, range: 0.04, bloom: [0.3, 0.6, 0.95], vig: 0.42 }, g => {
      const x = lerp(-400, W + 400, clamp((c.lt - 0.15) / 0.55)); const gr = g.createLinearGradient(x - 220, 0, x + 220, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.save(); g.transform(1, 0, -0.35, 1, 180, 0); g.fillStyle = gr; g.fillRect(-600, 0, W + 1200, H); g.restore(); grain(g, c.f, 0.035);
    });
  }

  // ---- l11 "You live above your grandma June's laundromat." ----------------------------------------------------------------
  function neon(c) {   // the sign from the street, in the rain
    S.use(st); st.setMood(true); if (shared.clearStreet) shared.clearStreet();
    st.focus(0, 5); const k = ease.inOut(c.u);
    look(camera, V(-7.6 + 0.5 * k, 1.1, -1.9), V(0.7, lerp(3.3, 4.7, k), 6.5), 31, -3);
    st.update(c.t, camera, { rainAmt: 1, sheen: 0.2 });
    st.neonMat.color.setScalar(1.3 * (0.94 + 0.06 * Math.sin(c.t * 37)));      // dimmer than the street's night setting: at 2.3 the bloom eats the word LAUNDROMAT
    return { post: { blur: 0, bloom: [0.3, 0.6, 0.96], exposure: 0.88, vig: 0.42, sat: 1.1, time: c.t }, overlay: g => { lensRain(g, c.t, { alpha: 0.2 }); grain(g, c.f, 0.04); } };
  }
  function row(c) {   // along the dryers
    begin(c, 'on');
    const x = lerp(-4.35, -3.35, c.u);
    look(camera, V(x, 0.74, -1.68), V(x + 2.5, 0.72, -2.42), 36, -2);
    return end(c, { focus: 1.5, blur: 5, range: 0.3, bloom: [0.4, 0.65, 0.9], vig: 0.36 }, g => grain(g, c.f, 0.035));
  }

  // ---- l12 "Your job is folding towels and emptying lint traps." ------------------------------------------------------------
  function towels(c) {
    begin(c, 'on');
    const top = lm.stackTop(3), drop = ease.out(clamp(c.lt / 0.28)), sq = pulse(c.lt, 0.3, 0.2), pat = pulse(c.lt, 0.66, 0.22) + pulse(c.lt, 0.98, 0.2), slide = smooth(clamp((c.lt - 1.2) / 0.5));
    const y = top.y + 0.22 * (1 - drop) - 0.004 * pat;
    lm.towel.position.set(top.x, y, top.z); lm.towel.scale.set(1 + 0.06 * sq, 1 - 0.22 * sq - 0.08 * pat, 1 + 0.06 * sq);
    th.fig.pose({ ...fold(y + 0.046 - 0.012 * pat - 0.01 * sq, 0.11 + 0.07 * slide, 0.44), head: [22, 0, 0] });
    const k = ease.out(c.u);
    look(camera, V(lerp(-0.98, -1.06, k), 1.13, lerp(0.3, 0.38, k)), V(-1.58, 1.07, 0.8), 30, -3);
    return end(c, { focus: 0.72, blur: 8, range: 0.06, bloom: [0.35, 0.65, 0.92], vig: 0.4 }, g => grain(g, c.f, 0.035));
  }
  function lintShot(c) {
    begin(c, 'on');
    const dr = lm.dryers[LM.lintDryer - 1], pull = 0.3; dr.drawer.position.z = BASE_DRAWER + pull;
    place(V(X3 + 0.25, 0, -1.9), Math.PI);
    const up = ease.out(clamp((c.lt - 0.22) / 0.55)), w = V(X3 + 0.01 + 0.05 * up, 0.21 + 0.22 * up, BASE_DRAWER + pull - 0.17 + 0.03 * up);
    lint.visible = true; lint.position.copy(w); lint.rotation.set(0.15 * up, 0.4 + 0.5 * up, -0.2 * up); lint.scale.set(1, 1 + 0.25 * pulse(c.lt, 0.4, 0.3), 1);
    const loc = th.fig.root.worldToLocal(w.clone().add(V(0.0, 0.135, 0.05)));
    th.fig.pose({ ...crouch, handL: [loc.x, loc.y, loc.z], elbowL: [1, 0.2, -0.4], fingersL: [-0.1, -1, 0.25], palmL: [-0.2, -0.2, 1], curlL: [0.55, 0.42, 0.45, 0.5, 0.55] });
    th.setFace(THEO.deadpan);
    look(camera, V(X3 - 0.62, 0.66, -1.42), V(X3 + 0.04, 0.3, BASE_DRAWER + pull - 0.2), 34, 3);
    return end(c, { focus: 1.05, blur: 7, range: 0.08, bloom: [0.35, 0.65, 0.92], vig: 0.4 }, g => {
      const [x, y] = project(w, camera), r = srand(6);      // fluff comes off it
      for (let i = 0; i < 16; i++) { const t0 = 0.3 + r() * 0.5, dt = c.lt - t0; if (dt < 0) { r(); r(); r(); continue; } const px = x + rr(r, -150, 150) + Math.sin(dt * 5 + i) * 14, py = y + rr(r, -40, 60) + dt * rr(r, 110, 240); g.fillStyle = `rgba(214,212,226,${0.75 * clamp(1 - dt / 0.9)})`; g.beginPath(); g.ellipse(px, py, 5, 3.4, i, 0, TAU); g.fill(); }
      grain(g, c.f, 0.035);
    });
  }

  // ---- l13 "Her dog, Biscuit, supervises." --------------------------------------------------------------------------------------
  function biscuit(c) {
    begin(c, 'on'); const k = ease.out(c.u);
    fx.ear = pulse(c.lt, 0.5, 0.16) - 0.5 * pulse(c.lt, 0.7, 0.14);
    look(camera, V(X6 - lerp(0.66, 0.54, k), 1.52, -1.6), V(X6 + 0.07, 1.3, -2.78), 30, 1.5);
    return end(c, { focus: 1.3, blur: 6, range: 0.1, bloom: [0.35, 0.65, 0.92], vig: 0.38 }, g => grain(g, c.f, 0.035));
  }
  function snore(c) {
    begin(c, 'on'); const k = ease.out(c.u);
    look(camera, V(X6 + lerp(0.84, 0.78, k), 1.345, -2.16), V(X6 + 0.3, 1.3, -2.77), 21, -2);
    return end(c, { focus: 0.76, blur: 8, range: 0.05, bloom: [0.35, 0.65, 0.92], vig: 0.4 }, g => {
      const [nx, ny] = project(bis.head.localToWorld(V(0.16, 0.0, 0.03)), camera), br = 0.5 + 0.5 * Math.sin(c.t * 1.9 - 0.6), R = 34 + 56 * br;      // the bubble breathes with him
      const bx = nx + 34 + R * 0.95, by = ny + 30 + R * 0.25;
      g.fillStyle = 'rgba(206,232,255,0.3)'; g.strokeStyle = 'rgba(27,21,36,0.9)'; g.lineWidth = 6; g.beginPath(); g.arc(bx, by, R, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(bx - R * 0.36, by - R * 0.4, R * 0.2, R * 0.12, -0.6, 0, TAU); g.fill();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < 3; i++) { const ph = (c.lt * 0.6 + i * 0.33) % 1, x = nx + 210 + ph * 250 + Math.sin(ph * 7 + i) * 26, y = ny - 150 - ph * 330, s = 70 + ph * 90; g.save(); g.translate(x, y); g.rotate(-0.2 + 0.3 * Math.sin(ph * 5)); g.font = `700 ${Math.round(s)}px Caveat`; g.lineWidth = 12; g.strokeStyle = `rgba(27,21,36,${0.85 * Math.sin(ph * Math.PI)})`; g.fillStyle = `rgba(255,255,255,${Math.sin(ph * Math.PI)})`; g.strokeText('Z', 0, 0); g.fillText('Z', 0, 0); g.restore(); }
      grain(g, c.f, 0.035);
    });
  }

  // ---- l14 "Dryer number seven has been broken since before you were born." --------------------------------------------------
  function seven(c) {
    begin(c, 'on'); const k = ease.inOut(c.u);
    look(camera, V(X7 - 0.16 + 0.12 * k, lerp(0.98, 0.84, k), lerp(-0.72, -1.3, k)), V(X7 - 0.02, lerp(0.84, 0.72, k), -2.4), 32, -2.5);
    return end(c, { focus: lerp(1.7, 1.1, k), blur: 6, range: 0.1, bloom: [0.35, 0.65, 0.92], vig: 0.4 }, g => grain(g, c.f, 0.035));
  }
  function june(c) {   // tape gone brown, then her handwriting
    begin(c, 'on'); const k = ease.inOut(clamp(c.u * 1.15));
    const tg = V(X7 - 0.19, 0.775, LM.front + 0.07).lerp(V(X7 + 0.04, 0.5, LM.front + 0.07), k);
    look(camera, tg.clone().add(V(-0.07 + 0.13 * k, 0.03, 0.33)), tg, 26, 4 - 7 * k);
    return end(c, { focus: 0.34, blur: 9, range: 0.04, bloom: [0.3, 0.65, 0.95], vig: 0.45 }, g => {
      const r = srand(3); for (let i = 0; i < 22; i++) { const x = (r() * W + c.t * rr(r, -14, 14)) % W, y = (r() * H - c.t * rr(r, 6, 22) + H * 4) % H, a = rr(r, 0.15, 0.5) * (0.5 + 0.5 * Math.sin(c.t * rr(r, 1, 3) + i)); g.fillStyle = `rgba(255,244,214,${a})`; g.beginPath(); g.arc(x, y, rr(r, 1.5, 4.5), 0, TAU); g.fill(); }   // dust in the light
      grain(g, c.f, 0.035);
    });
  }

  // ---- l15 "Tonight, it dings." --------------------------------------------------------------------------------------------------
  function ding(c) {   // closing time: he is on the floor by the TV; behind him one window lights up
    begin(c, 'dim'); lm.towel.visible = false;
    const td = c.word('dings') + 0.04, dt = c.lt - td, on = dt < 0 ? 0 : dt < 0.07 ? 1 : dt < 0.13 ? 0.25 : clamp(0.6 + dt * 1.5, 0, 1);
    fx.d7 = on; fx.ding = pulse(c.lt, td, 0.3); fx.eye = 0;
    const turn = ease.inOut(clamp((dt - 0.22) / 0.4));
    place(V(4.0, 0, 1.25), Math.PI / 2);
    th.fig.pose({ ...sit, head: [-4 + 6 * turn, 78 * turn, 0], chest: [14, 26 * turn, 0] }); th.setFace(turn > 0.3 ? THEO.curious : THEO.deadpan); fx.shade = 0.5; fx.tint = [0.55, 0.66, 0.95];
    lm.tvL.intensity = 0.16; th.headMat.color.setRGB(0.3, 0.33, 0.46);      // from behind his head is a dark shape, not a lamp in the foreground
    look(camera, V(4.1, 0.76, 2.42).add(shake(c, 0.004 * fx.ding, 23)), V(X7 + 0.1, 0.76, -2.4), lerp(34, 32.5, ease.out(c.u)));
    return end(c, { focus: 5.2, blur: 6, range: 0.2, nearGain: 1.6, bloom: [0.6, 0.7, 0.82], vig: 0.46, exposure: 1.02 }, g => {
      if (dt > 0 && dt < 0.6) {      // a small drawn "ding" at the dryer
        const [x, y] = project(V(X7 + 0.31, 1.045, LM.front + 0.03), camera), a = clamp(1 - dt / 0.6), R = 30 + dt * 260;
        g.strokeStyle = `rgba(255,214,150,${0.9 * a})`; g.lineWidth = 5 * a + 1.5; g.lineCap = 'round';
        for (let i = 0; i < 9; i++) { const an = i / 9 * TAU + 0.3; g.beginPath(); g.moveTo(x + Math.cos(an) * R * 0.55, y + Math.sin(an) * R * 0.55); g.lineTo(x + Math.cos(an) * R, y + Math.sin(an) * R); g.stroke(); }
        glint(g, x, y, 40 + 60 * a, a);
      }
      grain(g, c.f, 0.045);
    });
  }
  function eyeOpen(c) {
    begin(c, 'dim'); fx.d7 = 1; lm.towel.visible = false; th.fig.root.visible = false;
    const o = ease.out(clamp((c.lt - 0.16) / 0.16)); fx.eye = o; fx.look = smooth(clamp((c.lt - 0.3) / 0.25)); fx.ear = pulse(c.lt, 0.22, 0.2);
    look(camera, V(X6 + lerp(0.8, 0.76, c.u), 1.33, -2.14), V(X6 + 0.31, 1.3, -2.77), 20, -2);
    return end(c, { focus: 0.78, blur: 8, range: 0.05, bloom: [0.45, 0.7, 0.88], vig: 0.46, tint: [1.04, 1, 0.94] }, g => grain(g, c.f, 0.045));
  }

  // ---- l16 "Inside: one laundry ticket. Still warm." ----------------------------------------------------------------------------
  function inside(c) {   // from the drum: his face in the round door, the ticket in front
    begin(c, 'dim'); fx.d7 = 0.42; lm.towel.visible = false;
    lm.dryers[6].g.visible = false; drum.visible = true; bis.root.visible = false;
    const gl = 0.85 + 0.15 * noise1(c.t * 9, 4); drum.userData.wall.color.copy(hdr('#FFB070', 1.25 * gl)); drum.userData.back.color.copy(hdr('#FF9A4A', 0.9 * gl));
    lm.d7L.position.set(X7, LM.doorY + 0.2, -2.46);
    const k = ease.out(clamp(c.u * 1.2)), reach = ease.inOut(clamp((c.lt - 0.45) / 0.7));
    place(V(X7 + 0.07, 0, lerp(-1.6, -1.72, k)), Math.PI);
    const hand = th.fig.root.worldToLocal(V(X7 - 0.05 - 0.02 * reach, lerp(0.56, 0.5, reach), lerp(-2.02, -2.36, reach)));
    th.fig.pose({ ...crouch, hip: [0, 0.36, -0.1], chest: [34 + 8 * k, 0, 0], head: [-26 - 6 * k, 0, 0], handL: [hand.x, hand.y, hand.z], elbowL: [1, -0.4, 0], fingersL: [0, -0.25, 1], palmL: [0, -1, -0.2], curlL: [0.2, 0.08 + 0.2 * reach, 0.1 + 0.2 * reach, 0.12 + 0.2 * reach, 0.16 + 0.2 * reach] });
    th.setFace(lerpE(THEO.curious, THEO.skeptic, 0.3)); fx.shade = 0.92; fx.tint = [1.0, 0.82, 0.62];
    lm.scene.add(ticket.group); ticket.group.visible = true; ticket.set({ rev: NOROWS, loads: 0 }); ticket.glow(0.1 + 0.04 * gl);
    ticket.group.position.set(X7 + 0.035, LM.doorY - 0.215, -2.6); ticket.group.rotation.set(0.95, Math.PI, 0.16); ticket.group.scale.setScalar(1);
    look(camera, V(X7 + 0.01, LM.doorY - 0.04, -3.07).add(shake(c, 0.002)), V(X7 + 0.01, LM.doorY + 0.02 - 0.05 * k, -2.0), lerp(60, 56, k), 0);
    return end(c, { focus: 1.2, blur: 4, range: 0.3, nearGain: 0.6, bloom: [0.5, 0.7, 0.9], vig: 0.5, exposure: 1.0 }, g => { steam(g, W * 0.52, H * 0.86, c.t, 0.55, 3, 1.3); grain(g, c.f, 0.045); });
  }
  function grab(c) {   // from the side: his arm in the light, and out comes the ticket
    begin(c, 'dim'); lm.towel.visible = false; fx.open = 1; fx.eye = 1; fx.look = 1;
    const out = ease.inOut(clamp((c.lt - 0.12) / 0.5)); fx.d7 = lerp(0.5, 0.4, out); lm.d7L.position.set(X7 + 0.75, 1.15, -1.2);
    place(V(X7 - 0.27, 0, -1.78), Math.PI - 0.5);
    const hw = V(X7 + 0.0, 0.52, -2.5).lerp(V(X7 + 0.1, 0.82, -1.98), out), hand = th.fig.root.worldToLocal(hw.clone());
    th.fig.pose({ ...crouch, chest: [34 - 10 * out, -18, 0], head: [-10 + 8 * out, -24, 0], handR: [hand.x, hand.y, hand.z], elbowR: [-1, -0.5, 0.1], fingersR: [0.1, 0.7, 0.7], palmR: [0.9, 0, 0.4], curlR: [0.6, 0.35, 0.4, 0.45, 0.5] });
    th.setFace(THEO.curious); fx.shade = 0.9; fx.tint = [1.0, 0.8, 0.6];
    lm.scene.add(ticket.group); ticket.group.visible = true; ticket.set({ rev: NOROWS, loads: 0 }); ticket.glow(0.4); ticket.group.scale.setScalar(1);
    ticket.group.position.copy(hw).add(V(0.02, 0.105, 0.0)); ticket.group.rotation.set(-0.1, 0.72, 0.08 - 0.25 * (1 - out));
    look(camera, V(X7 + 0.98, 0.86, -1.22), V(X7 + 0.04, lerp(0.62, 0.72, out), -2.2), 30, 2);
    return end(c, { focus: 1.25, blur: 6, range: 0.12, bloom: [0.35, 0.65, 0.95], vig: 0.46 }, g => { const [x, y] = project(ticket.group.position, camera); steam(g, x, y - 20, c.t, 0.5 * out, 5, 0.6); grain(g, c.f, 0.045); });
  }
  function warm(c) {   // in his hand: a form with nothing typed on it yet
    begin(c, 'dim'); atSeven(); fx.d7 = 0.3; fx.open = 1; th.fig.head.visible = false; lm.d7L.position.set(X7, 0.5, -2.2);
    holdTicket({ rev: NOROWS }); ticket.glow(0.4);
    const tg = ticketPoint(0.5, 0.5), cp = th.fig.root.localToWorld(V(0.02 + noise1(c.t * 0.9, 4) * 0.008, 1.42 - 0.07 * ease.out(c.u), 0.13 + 0.04 * ease.out(c.u)));
    look(camera, cp, tg, 22, noise1(c.t * 0.7, 6) * 0.8 - 3);
    return end(c, { focus: cp.distanceTo(tg), blur: 9, range: 0.03, bloom: [0.4, 0.65, 0.93], vig: 0.5 }, g => { const [x, y] = project(ticketPoint(0.5, 0.2), camera); steam(g, x, y, c.t, 0.75, 7, 1.4); grain(g, c.f, 0.045); });
  }

  // ---- l17-l19: the dryer types the ticket in his hand ---------------------------------------------------------------------------
  // rows(c) -> reveal of the six typed rows; uv / uv2: where the camera looks at the start and the end of the shot
  function typing(c, { rows, uv, uv2 = uv, crop, dist = [0.2, 0.17], roll = -4, fov = 20, tick = null }) {
    begin(c, 'dim'); atSeven(); fx.d7 = 0.3; fx.open = 1; th.fig.head.visible = false; lm.d7L.position.set(X7, 0.5, -2.2);
    holdTicket({ rev: rows, hot: 1, crop }); ticket.glow(0.42);
    const k = ease.inOut(c.u), tg = ticketPoint(lerp(uv[0], uv2[0], k), lerp(uv[1], uv2[1], k)), n = V(0, 0, 1).applyQuaternion(ticket.group.getWorldQuaternion(new THREE.Quaternion()));
    const kick = tick ? tick(c) : 0, d = lerp(dist[0], dist[1], ease.out(c.u)) - 0.004 * kick;
    const cp = tg.clone().addScaledVector(n, d).add(V(0, 0.012, 0)).add(shake(c, 0.0005 + 0.0012 * kick, 31));
    look(camera, cp, tg, fov, roll + noise1(c.t * 0.6, 9) * 0.6);
    return end(c, { focus: cp.distanceTo(tg), blur: 8, range: 0.02, bloom: [0.4, 0.62, 0.94], vig: 0.52 }, g => grain(g, c.f, 0.045));
  }
  // a row types itself between two moments of the shot (seconds from its start)
  const typed = (c, t0, t1) => clamp((c.lt - t0) / Math.max(0.01, t1 - t0));
  const keyKick = (c, t0, t1, n) => { const u = typed(c, t0, t1); return u <= 0 || u >= 1 ? 0 : 1 - ((u * n) % 1); };
  function no001(c) { const a = c.word('zero') - 0.02, b = c.word('one') + 0.3; return typing(c, { rows: [typed(c, a, b), 0, 0, 0, 0, 0], uv: [0.74, 0.19], uv2: [0.8, 0.17], crop: [0.3, 0, 1, 0.5], dist: [0.2, 0.15], roll: -5, tick: c => keyKick(c, a, b, 3) }); }
  function customer(c) { const a = c.word('theo') - 0.12, b = c.word('theo') + 0.45; return typing(c, { rows: [1, typed(c, a, b), 0, 0, 0, 0], uv: [0.44, 0.3], uv2: [0.5, 0.31], crop: [0.1, 0.08, 0.9, 0.58], dist: [0.2, 0.17], roll: 3, tick: c => keyKick(c, a, b, 4) }); }
  function slot(c) { const a = c.word('one') - 0.02, b = c.word('slot') + 0.4; return typing(c, { rows: [1, 1, typed(c, a, b), 0, 0, 0], uv: [0.42, 0.46], uv2: [0.5, 0.47], crop: [0.08, 0.22, 0.92, 0.74], dist: [0.235, 0.2], roll: -3, tick: c => keyKick(c, a, b, 11) }); }
  function saySave(c) { const a = c.word('say') - 0.02, b = c.word('save#3') + 0.36; return typing(c, { rows: [1, 1, 1, typed(c, a, b), 0, 0], uv: [0.36, 0.6], uv2: [0.48, 0.6], crop: [0.08, 0.36, 0.92, 0.88], dist: [0.19, 0.165], roll: 4, tick: c => keyKick(c, a, b, 19) }); }
  function sayLoad(c) { const a = c.word('say#2') - 0.02, b = c.word('return') + 0.5; return typing(c, { rows: [1, 1, 1, 1, typed(c, a, b), 0], uv: [0.38, 0.685], uv2: [0.52, 0.69], crop: [0.08, 0.42, 0.92, 0.94], dist: [0.19, 0.165], roll: -4, tick: c => keyKick(c, a, b, 21) }); }
  function finePrint(c) { const a = c.word('a') - 0.02, b = c.word('no') + 0.12; return typing(c, { rows: [1, 1, 1, 1, 1, typed(c, a, b)], uv: [0.32, 0.77], uv2: [0.6, 0.775], crop: [0.06, 0.52, 0.94, 1], dist: [0.14, 0.125], roll: 2, tick: c => keyKick(c, a, b, 42) }); }
  function brow(c) {
    begin(c, 'dim'); atSeven(); fx.d7 = 0.27; fx.open = 1; lm.d7L.position.set(X7 - 0.25, 1.25, -2.3);
    holdTicket({ rev: [1, 1, 1, 1, 1, 1] }, { headPitch: 20 }); ticket.glow(0.42);
    const k = ease.out(clamp((c.lt - 0.12) / 0.22));
    th.setFace(lerpE(THEO.deadpan, THEO.skeptic, k)); fx.shade = 0.9; fx.tint = [0.98, 0.84, 0.7]; fx.blink = 0;
    th.fig.pose({ ...S0, handL: [0.142, 0.922, 0.305], elbowL: [1, -0.6, -0.3], fingersL: [-0.85, 0.28, 0.44], palmL: [-0.05, 0.85, -0.5], curlL: [0.72, 0.1, 0.12, 0.14, 0.18], head: [lerp(20, 12, k), 0, -3 * k], chest: [8, 0, 0] });
    const hd = th.fig.root.localToWorld(V(0, 1.425, 0.02));
    look(camera, hd.clone().add(V(-0.2, -0.1, -lerp(0.74, 0.68, ease.out(c.u)))), hd, 30, 2);
    return end(c, { focus: 0.62, blur: 8, range: 0.06, bloom: [0.35, 0.65, 0.93], vig: 0.48 }, g => grain(g, c.f, 0.045));
  }

  // ---- l20 "You've played enough games to know what that means." ---------------------------------------------------------------
  function consoleShot(c) {
    begin(c, 'dim'); lm.towel.visible = false; th.fig.root.visible = false; fx.d7 = 0.2;
    const k = ease.inOut(clamp(c.u * 1.15));
    look(camera, V(lerp(4.02, 3.92, k), lerp(0.3, 0.5, k), lerp(0.98, 1.02, k)), V(4.95, lerp(0.36, 0.86, k), 1.28), 36, -2);
    return end(c, { focus: 1.0, blur: 6, range: 0.12, bloom: [0.4, 0.65, 0.92], vig: 0.46 }, g => grain(g, c.f, 0.045));
  }
  function tvFace(c) {   // the ticket, then the screen
    begin(c, 'dim'); lm.towel.visible = false; fx.d7 = 0.2;
    place(AT_TV, Math.PI / 2 - 0.18);
    lm.tvL.intensity = 0.55;
    holdTicket({ rev: [1, 1, 1, 1, 1, 1] }, { headPitch: 26, raise: 0.2 }); ticket.glow(0.5);
    const k = ease.inOut(clamp((c.lt - 0.3) / 0.32));
    th.fig.pose({ ...S0, handL: [0.142, 1.122, 0.305], elbowL: [1, -0.6, -0.3], fingersL: [-0.85, 0.28, 0.44], palmL: [-0.05, 0.85, -0.5], curlL: [0.72, 0.1, 0.12, 0.14, 0.18], head: [lerp(26, 3, k), lerp(0, -9, k), 0], chest: [8 - 4 * k, 0, 0] });
    th.setFace(lerpE(THEO.skeptic, THEO.deadpan, k)); fx.shade = 0.8; fx.tint = [0.74, 0.82, 1.0];
    const hd = th.fig.root.localToWorld(V(0, 1.42, 0));
    look(camera, V(4.66, 1.32, 1.46), hd.clone().add(V(0, -0.13, 0.03)), lerp(33, 31, ease.out(c.u)), -1.5);
    return end(c, { focus: 1.0, blur: 7, range: 0.08, bloom: [0.4, 0.65, 0.92], vig: 0.48 }, g => grain(g, c.f, 0.045));
  }

  // ---- l21 "And enough to know it can't be real." -------------------------------------------------------------------------------
  function pocket(c) {
    begin(c, 'dim'); lm.towel.visible = false; fx.d7 = 0.15;
    place(AT_TV, Math.PI / 2 - 0.18); lm.tvL.intensity = 0.55;
    const k = ease.inOut(clamp((c.lt - 0.08) / 0.5)), inn = ease.in(clamp((c.lt - 0.52) / 0.34));
    holdTicket({ rev: [1, 1, 1, 1, 1, 1] }, { headPitch: 12 }); ticket.glow(0.5 * (1 - inn));
    const A = { handL: [0.142, 0.922, 0.305], fingersL: [-0.85, 0.28, 0.44], palmL: [-0.05, 0.85, -0.5] }, B = { handL: [0.2, 0.86, 0.1], fingersL: [-0.2, -0.9, 0.3], palmL: [-1, 0, 0.1] };
    const m = (a, b) => a.map((x, i) => lerp(x, b[i], k));
    th.fig.pose({ ...S0, handL: m(A.handL, B.handL).map((x, i) => (i === 1 ? x - 0.07 * inn : x)), elbowL: [1, -0.3, -0.6], fingersL: m(A.fingersL, B.fingersL), palmL: m(A.palmL, B.palmL), curlL: [0.72, 0.1, 0.12, 0.14, 0.18], head: [12 + 8 * k, 14 * k, 0], chest: [6, 4 * k, 0] });
    th.fig.root.updateMatrixWorld(true);
    // the ticket turns down with the hand and goes into the jacket pocket
    const wr = th.fig.J.wrL, q0 = ticket.group.quaternion.clone(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, -1.2, 1.45));
    ticket.group.position.set(wr.x - 0.03 - 0.02 * k, wr.y + lerp(0.078, -0.05, k) - 0.05 * inn, wr.z + lerp(0.055, 0.05, k) - 0.035 * inn); ticket.group.quaternion.copy(q0).slerp(q1, k); ticket.group.scale.setScalar(1 - 0.45 * inn); ticket.group.visible = inn < 0.98;
    th.setFace(THEO.deadpan); fx.shade = 0.8; fx.tint = [0.72, 0.8, 1.0];
    const hip = th.fig.root.localToWorld(V(0.16, 0.9, 0.08));
    look(camera, hip.clone().add(V(0.62, 0.1, 0.52)), hip.clone().add(V(0, 0.02 - 0.05 * k, 0)), 30, 3);
    return end(c, { focus: 0.8, blur: 7, range: 0.08, bloom: [0.4, 0.65, 0.92], vig: 0.48 }, g => grain(g, c.f, 0.045));
  }
  function lightSwitch(c) {
    const tc = c.say1 + 0.02, off = c.lt >= tc;
    begin(c, off ? 'off' : 'dim'); lm.towel.visible = false; fx.d7 = 0;
    place(V(4.98, 0, -1.15), Math.PI / 2);
    const press = ease.out(clamp((c.lt - (tc - 0.16)) / 0.14)), back = ease.inOut(clamp((c.lt - tc - 0.1) / 0.3));
    const tip = V(LM.sw[0] - 0.05 - 0.05 * (1 - press) - 0.08 * back, LM.sw[1] + 0.022 - 0.04 * press + 0.02 * back, LM.sw[2] + 0.004), w = th.fig.root.worldToLocal(tip.clone().add(V(-0.172, -0.012, 0)));
    th.fig.pose({ ...S0, handR: [w.x, w.y, w.z], elbowR: [-1, -0.7, -0.2], fingersR: [0, 0.06, 1], palmR: [1, -0.1, 0], curlR: [0.7, 0.04, 0.95, 0.97, 0.97], head: [4, 0, 0] });
    lm.lever.rotation.z = lerp(-0.42, 0.42, off ? 1 : press * 0.25);
    fx.shade = off ? 0.42 : 0.6; fx.tint = off ? [0.9, 0.62, 0.4] : null;
    look(camera, V(5.12, 1.31, -0.66).add(shake(c, 0.003 * pulse(c.lt, tc, 0.15), 29)), V(LM.sw[0] - 0.03, LM.sw[1] - 0.005, LM.sw[2]), 24, -3);
    return end(c, { focus: 0.4, blur: 8, range: 0.05, bloom: [0.4, 0.65, 0.92], vig: 0.5, flash: [1, 1, 1, 0.1 * pulse(c.lt, tc, 0.08)] }, g => grain(g, c.f, 0.045));
  }
  function lastLook(c) {   // dark hall; he is on the stairs; No. 7 is not quite done
    begin(c, 'off'); lm.towel.visible = false;
    const p = Math.sin(clamp((c.lt - 0.38) / 0.75) * Math.PI); fx.d7 = 0.55 * p * p; fx.eye = 1; fx.look = 1;
    const wk = c.lt * 1.5; th.fig.root.position.set(5.15 + 0.25 * c.u, 0.0 + 0.12 * c.u, -1.8); th.fig.root.rotation.set(0, Math.PI / 2, 0);
    th.fig.pose({ ...S0, hip: [0, 0.785 + 0.012 * Math.sin(wk * TAU * 2), 0], footL: [0.085, 0.065 + 0.05 * Math.max(0, Math.sin(wk * TAU)), 0.14 * Math.cos(wk * TAU)], footR: [-0.085, 0.065 + 0.05 * Math.max(0, -Math.sin(wk * TAU)), -0.14 * Math.cos(wk * TAU)], handL: [0.2, 0.7, -0.08 * Math.cos(wk * TAU)], handR: [-0.2, 0.7, 0.08 * Math.cos(wk * TAU)] });
    fx.shade = 0.35; fx.tint = [0.5, 0.36, 0.26];
    const k = ease.out(c.u);
    look(camera, V(lerp(-1.3, -1.1, k), 1.25, 2.55), V(2.9, 0.95, -2.3), 40, -1);
    return end(c, { focus: 5, blur: 3, range: 0.4, bloom: [0.6, 0.7, 0.82], vig: 0.52, exposure: 1.04 }, g => grain(g, c.f, 0.05));
  }

  TL.line('l10', yawn, "you're", idcard);
  TL.line('l11', neon, "june's", row);
  TL.line('l12', towels, 'emptying', lintShot);
  TL.line('l13', biscuit, 'supervises', snore);
  TL.line('l14', seven, 'broken', june);
  TL.line('l15', ding, { after: 0.02 }, eyeOpen);
  TL.line('l16', inside, 'one', grab, 'still', warm);
  TL.line('l17', no001, 'customer', customer);
  TL.line('l18', slot, 'say', saySave, 'say#2', sayLoad);
  TL.line('l19', finePrint, 'refunds', brow);
  TL.line('l20', consoleShot, 'know', tvFace);
  TL.line('l21', pocket, 'it', lightSwitch, { after: 0.36 }, lastLook);

  // ---- sound cues (tools/sound.py plays them) --------------------------------------------------------------------------------------
  const at = (n, dt = 0) => TL.at(n, dt), wd = (id, spec, dt = 0) => TL.wordTime(id, spec) + dt, cue = (t, sfx, o = {}) => cues.push({ t: +t.toFixed(3), sfx, ...o });
  cue(at('yawn'), 'room', { to: at('neon'), gain: 1 }); cue(at('row'), 'room', { to: at('ding'), gain: 1 });
  cue(at('yawn'), 'music', { id: 'lofi', to: at('ding') - 0.15 });
  cue(at('idcard', 0.02), 'tap');
  cue(at('neon'), 'rain', { to: at('row'), gain: 0.9 }); cue(at('neon'), 'neon', { to: at('row') }); cue(at('neon', 0.25), 'thunder');
  cue(at('row'), 'whoosh', { gain: 0.35 });
  cue(at('towels', 0.27), 'fwump'); cue(at('towels', 0.66), 'pat'); cue(at('towels', 0.98), 'pat');
  cue(at('lintShot', 0.24), 'lint');
  cue(at('biscuit', 0.1), 'snore'); cue(at('snore', 0.12), 'whistle'); 
  cue(at('seven'), 'pad', { to: at('ding'), note: 45, gain: 0.5 });      // A: the root of the loop's last chord, the fifth of its first
  for (let t = Math.ceil(at('june')); t < at('ding'); t += 1) cue(t, 'tick');
  cue(at('ding'), 'night', { to: at('lightSwitch') + 1.37 }); cue(at('ding'), 'chip', { to: wd('l15', 'dings', 0.04), gain: 0.5 });
  cue(wd('l15', 'dings', 0.04), 'ding'); cue(wd('l15', 'dings', 0.1), 'drumhum', { to: at('consoleShot'), gain: 1 });
  cue(at('eyeOpen', 0.16), 'blip');
  cue(at('inside'), 'music', { id: 'mystery', to: wd('l19', 'no', 0.1) });
  cue(at('inside', 0.02), 'creak'); cue(at('grab', 0.2), 'paper'); cue(at('warm', 0.05), 'steam', { dur: 1.3 });
  // one key per typed character, at the moment it appears
  const keys = (shot, id, w0, d0, w1, d1, n) => { const a = wd(id, w0, d0), b = wd(id, w1, d1); for (let i = 0; i < n; i++) cue(a + (i + 0.5) / n * (b - a), 'key', { v: i % 5 }); };
  keys('no001', 'l17', 'zero', -0.02, 'one', 0.3, 3); keys('customer', 'l17', 'theo', -0.12, 'theo', 0.45, 4); keys('slot', 'l18', 'one', -0.02, 'slot', 0.4, 9);
  keys('saySave', 'l18', 'say', -0.02, 'save#3', 0.36, 16); keys('sayLoad', 'l18', 'say#2', -0.02, 'return', 0.5, 17); keys('finePrint', 'l19', 'a', -0.02, 'no', 0.12, 34);
  cue(at('brow', 0.12), 'pluck');
  cue(at('consoleShot'), 'chip', { to: at('pocket'), gain: 1 }); cue(at('pocket'), 'chip', { to: at('lightSwitch') + 1.37, gain: 0.4 });
  cue(at('pocket', 0.35), 'paper'); cue(at('lightSwitch') + 1.37, 'switch');
  cue(at('lastLook'), 'dark', { to: TL.duration }); cue(at('lastLook', 0.15), 'step'); cue(at('lastLook', 0.62), 'step'); cue(at('lastLook', 0.4), 'hum7', { dur: 0.8 });
}
