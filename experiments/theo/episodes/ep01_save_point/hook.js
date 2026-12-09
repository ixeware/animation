// Cold open: the three seconds of the loop as Theo knows them after 611 tries. Gull Street, Friday 4:07 PM, rain.
// Loop time `tau` runs from the save (0) to the hit (3 s): the van and Dev are placed from it, so every shot of the
// loop, here and later in the episode, shows the same event.
import * as THREE from 'three';
import { look, project } from '../../engine/stage.js';
import { W, H, DEG, TAU, clamp, lerp, smooth, ease, seg, env, pulse, noise1, srand, rr } from '../../engine/util.js';
import { speedLines, burstStar, inkBurst, grain } from '../../engine/overlay.js';
import { lerpE } from '../../engine/faces.js';
import { mixPose } from '../../engine/rig.js';
import { makeStreet, ST } from '../../world/street.js';
import { makeVan } from '../../world/van.js';
import { makeTheo, makeGhost, THEO, POSE, runPose, ORANGE } from '../../world/theo.js';
import * as P from '../../world/people.js';
import { makeTicket, makeSpot, makeChalk, makeSplash } from '../../world/props.js';
import { lensRain } from '../../world/weather.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const LOOP = { hit: [24.3, -2.3], vanV: 14, vanFront: 2.85, devV: 1.25, run: 107.4 * DEG, runV: 7.4 };
const INK = '#1B1524', SKIN = '#F7ECE4';

export async function addHook(S, TL, cues, q, shared = {}) {
  const st = shared.st || (shared.st = makeStreet()), van = makeVan(), th = makeTheo(), dev = P.makeDev(), brick = P.makeBrick(), mia = P.makeMia();
  const ghosts = [...Array(7)].map(() => { const g = makeGhost('#FF6A10'); g.mat.blending = THREE.NormalBlending; return g; });   // daylight: plain see-through orange reads better than added light
  const ticket = makeTicket({ px: 2048 }), spot = makeSpot('DEV'), chalk = makeChalk(26, ''), splash = makeSplash();
  const b1 = P.makeBurrito(), b2 = P.makeBurrito('THEO (sorry)');
  b1.position.set(0.045, 0.066, 0.047); dev.fig.handR.add(b1); b2.position.set(-0.045, 0.066, 0.047); b2.rotation.set(-1.9, 0, Math.PI); dev.fig.handL.add(b2);
  st.scene.add(van.root, th.fig.root, dev.fig.root, brick.fig.root, mia.fig.root, spot, splash.mesh, ...ghosts.map(g => g.fig.root));
  const chalkG = new THREE.Group(); chalkG.add(chalk); chalkG.position.set(LOOP.hit[0], 0, LOOP.hit[1]); chalkG.rotation.y = -162.6 * DEG; st.scene.add(chalkG);
  spot.position.set(LOOP.hit[0], 0.016, LOOP.hit[1]);
  th.fig.root.add(ticket.group);
  const camera = S.camera, TH0 = V(...ST.theo), RUN = V(Math.sin(LOOP.run), 0, Math.cos(LOOP.run));
  // other scenes that use the street empty it of the loop's cast first
  shared.clearStreet = () => { for (const o of [van.root, th.fig.root, dev.fig.root, brick.fig.root, mia.fig.root, spot, chalkG]) o.visible = false; splash.update(-1); ghosts.forEach(g => g.setAlpha(0)); st.hydrant.position.x = ST.hydrant[0]; st.hemi.intensity = 0.42; st.shelterL.intensity = 6; };

  // ---- staging shared by the shots ------------------------------------------------------------------------------------------
  const carry = (d, ph, bite = 0) => {   // Dev walks with a burrito in each hand; bite lifts his own to his mouth
    const w = P.walkPose(d, ph, { stride: 0.25, swing: 0, lean: 2 }), y = d.hipH + d.spine - 0.02, c = [0.5, 0.74, 0.76, 0.78, 0.8], bob = 0.012 * Math.cos(2 * TAU * ph);
    return { ...w, handL: [0.15, y - 0.05 + bob, 0.25], handR: [-0.13 + 0.07 * bite, y + 0.05 + 0.2 * bite + bob, 0.25 - 0.03 * bite], elbowL: [0.9, -0.7, -0.3], elbowR: [-0.9, -0.7, -0.3],
      fingersL: [-0.3, 0.12, 1], fingersR: [0.3 + 0.2 * bite, 0.12 + 0.5 * bite, 1], palmL: [-1, 0, 0.1], palmR: [1, 0, 0.1], curlL: c, curlR: c, head: [10 + 6 * bite, 6 * Math.sin(TAU * ph), 0] };
  };
  const firm = { ...POSE.stand, hip: [0, 0.79, 0], chest: [4, 0, 0], handL: [0.215, 0.7, 0.02], handR: [-0.215, 0.7, 0.02], footL: [0.115, 0.065, 0.03], footR: [-0.115, 0.065, -0.03], footRotL: [0, 14, 0], footRotR: [0, -14, 0], curlL: 0.9, curlR: 0.95 };
  const brickPose = d => ({ ...P.standPose(d, { armOut: 0.02, lean: -2 }), hip: [0.02, d.hipH - 0.012, 0], handL: [0.17, 0.99, 0.1], handR: [-0.17, 0.99, 0.1], elbowL: [1, -0.1, -0.7], elbowR: [-1, -0.1, -0.7], curlL: 0.9, curlR: 0.9, footL: [0.14, d.ankleH, 0.05], footRotL: [0, 24, 0] });
  const miaPose = d => ({ ...P.standPose(d), handR: [-0.08, 0.98, 0.16], elbowR: [-0.9, -0.5, -0.3], fingersR: [0.4, 0.9, 0.1], palmR: [0.3, 0, 1], curlR: 0.7, head: [0, 0, 0] });
  let rainAmt = 1, focusAt = [10, 0];

  // everything to its place at loop time tau; a shot then changes what it needs and calls end()
  function begin(c, { tau = 0, bite = 0 } = {}) {
    S.use(st); st.setMood(false); rainAmt = 1;
    const vx = LOOP.hit[0] + LOOP.vanFront + LOOP.vanV * (3 - tau);
    van.root.visible = true; van.root.position.set(vx, 0, ST.vanZ); van.root.rotation.y = -Math.PI / 2; van.update(c.t, { dist: LOOP.vanV * tau, speed: LOOP.vanV });
    const dz = LOOP.hit[1] - LOOP.devV * (3 - tau);
    dev.fig.root.visible = true; dev.fig.root.position.set(LOOP.hit[0], dz < -ST.ROAD - 0.05 ? ST.CURB : 0, dz); dev.fig.root.rotation.y = 0;
    dev.setFace(P.DEV.hum); dev.fig.pose(carry(dev.fig.dim, (((dz / 1.0) % 1) + 1) % 1, bite));
    th.fig.root.visible = true; th.fig.head.visible = true; th.fig.root.position.copy(TH0); th.fig.root.rotation.y = LOOP.run; th.holdBag('R'); th.setFace(THEO.dread); th.fig.pose(firm);
    st.hemi.intensity = 1.5; st.shelterL.intensity = 6; mia.fig.root.visible = true; mia.fig.root.position.set(-2.2, ST.CURB, 6.0); mia.fig.root.rotation.y = 109 * DEG; mia.setFace(P.MIA.ask); mia.fig.pose(miaPose(mia.fig.dim));
    brick.fig.root.visible = true; brick.fig.root.position.set(25.9, ST.CURB, -5.25); brick.fig.root.rotation.y = -62 * DEG; brick.setFace(P.BRICK.bored); brick.fig.pose(brickPose(brick.fig.dim));
    st.hydrant.position.x = ST.hydrant[0]; spot.visible = false; chalkG.visible = false; ticket.group.visible = false; splash.update(-1); ghosts.forEach(g => g.setAlpha(0));
    focusAt = [10, 0];
    return { vx, dz };
  }
  function end(c, post = {}, overlay = null, o = {}) {
    const sh = o.shade ?? 0.86;
    if (th.fig.root.visible) th.update(c.t, { wind: o.wind ?? 0.12, shade: sh, swing: o.swing ?? 0, blink: o.blink ?? 0 });
    if (dev.fig.root.visible) dev.update(c.t, { shade: sh });
    if (mia.fig.root.visible) mia.update(c.t, { shade: sh });
    if (brick.fig.root.visible) brick.update(c.t, { shade: o.brickShade ?? sh });
    st.focus(focusAt[0], focusAt[1]); st.update(c.t, camera, { rainAmt, sheen: o.sheen ?? 0.12 });
    return { post: { blur: 0, bloom: [0.4, 0.65, 0.9], exposure: 1.0, vig: 0.32, sat: 1.08, time: c.t, ...post }, overlay };
  }
  const shake = (c, a, f = 19) => V(noise1(c.t * f, 1) * a, noise1(c.t * f * 1.13, 2) * a, noise1(c.t * f * 0.9, 3) * a);
  function lookUp(pos, tgt, fov, up) { camera.position.copy(pos); camera.up.copy(up); camera.fov = fov; camera.lookAt(tgt); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); }
  const rainFx = (g, c, a = 0.14) => { lensRain(g, c.t, { alpha: a }); grain(g, c.f, 0.04); };

  // ---- l01 "Three seconds." ---------------------------------------------------------------------------------------------------
  // drawn insert: his eye fills the frame, the headlights are already in it
  function eye(c) {
    return { blank: SKIN, overlay: g => {
      const u = c.u, k = 1.02 + 0.1 * ease.out(u), near = 1 / lerp(3.0, 1.15, Math.pow(u, 1.5));    // the lights grow as 1 / distance
      g.save(); g.translate(W / 2 + noise1(c.t * 21, 1) * 5, H / 2 + noise1(c.t * 25, 2) * 5); g.scale(k, k); g.translate(-W / 2, -H / 2);
      const sk = g.createRadialGradient(1180, 420, 100, 960, 540, 1250); sk.addColorStop(0, '#FCF5EF'); sk.addColorStop(0.6, '#EFE0D8'); sk.addColorStop(1, '#C9B6B8'); g.fillStyle = sk; g.fillRect(-300, -300, W + 600, H + 600);
      const gl = g.createLinearGradient(0, -100, 0, 520); gl.addColorStop(0, 'rgba(70,62,110,0.62)'); gl.addColorStop(1, 'rgba(70,62,110,0)'); g.fillStyle = gl; g.fillRect(-300, -300, W + 600, 900);
      g.strokeStyle = 'rgba(70,62,110,0.5)'; g.lineWidth = 7; g.lineCap = 'round'; const r = srand(4);
      for (let i = 0; i < 44; i++) { const x = (i + r()) / 44 * (W + 300) - 150; g.beginPath(); g.moveTo(x, -120); g.lineTo(x + rr(r, -14, 14), rr(r, 40, 330)); g.stroke(); }
      const ex = 990, ey = 640, rx = 318, ry = 392;
      g.strokeStyle = 'rgba(120,96,128,0.55)'; g.lineWidth = 12; g.beginPath(); g.ellipse(ex, ey + ry + 60, rx * 0.9, 70, 0, Math.PI * 0.12, Math.PI * 0.88); g.stroke();     // he never sleeps enough
      g.fillStyle = INK; g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, TAU); g.fill();
      g.save(); g.beginPath(); g.ellipse(ex, ey, rx - 16, ry - 16, 0, 0, TAU); g.clip();
      const sky = g.createLinearGradient(0, ey - ry, 0, ey + ry); sky.addColorStop(0, '#0E1424'); sky.addColorStop(0.52, '#27324C'); sky.addColorStop(0.56, '#10141F'); sky.addColorStop(1, '#05060A'); g.fillStyle = sky; g.fillRect(ex - rx, ey - ry, rx * 2, ry * 2);
      const hy = ey + 26, sep = 520 * near * 0.5, rad = 150 * near * 0.5, cx = ex - 26 + 40 * near;
      g.fillStyle = '#05060A'; g.beginPath(); g.roundRect(cx - sep * 1.45, hy - sep * 2.5, sep * 2.9, sep * 2.9, sep * 0.3); g.fill();       // the van, a dark box
      for (const s of [-1, 1]) {
        const x = cx + s * sep, gr = g.createRadialGradient(x, hy, 0, x, hy, rad * 5.2);
        gr.addColorStop(0, 'rgba(255,244,214,1)'); gr.addColorStop(0.16, 'rgba(255,196,110,0.95)'); gr.addColorStop(0.45, 'rgba(255,150,60,0.32)'); gr.addColorStop(1, 'rgba(255,150,60,0)');
        g.fillStyle = gr; g.fillRect(x - rad * 6, hy - rad * 6, rad * 12, rad * 12);
        g.fillStyle = 'rgba(255,190,110,0.5)'; g.fillRect(x - rad * 4.4, hy - rad * 0.09, rad * 8.8, rad * 0.18);                               // lens streak
        const rf = g.createLinearGradient(0, hy, 0, hy + rad * 9); rf.addColorStop(0, 'rgba(255,190,110,0.5)'); rf.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = rf; g.fillRect(x - rad * 0.55, hy + rad * 0.6, rad * 1.1, rad * 9);   // on the wet road
      }
      g.strokeStyle = 'rgba(210,225,255,0.3)'; g.lineWidth = 3; const rr2 = srand(9);
      for (let i = 0; i < 40; i++) { const x = ex - rx + rr2() * rx * 2, y0 = ((rr2() + c.t * rr(rr2, 1.6, 2.6)) % 1) * ry * 2.4 + ey - ry * 1.2, L = rr(rr2, 40, 110); g.beginPath(); g.moveTo(x, y0); g.lineTo(x + L * 0.12, y0 + L); g.stroke(); }
      g.restore();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex - 118, ey - 196, 74, 92, -0.3, 0, TAU); g.fill(); g.beginPath(); g.ellipse(ex + 150, ey + 250, 24, 30, 0, 0, TAU); g.fill();
      const bi = 122 - 30 * ease.out(u);     // the brow: its inner end climbs
      g.strokeStyle = INK; g.lineWidth = 92; g.lineCap = 'round'; g.beginPath(); g.moveTo(ex - 560, bi - 28); g.quadraticCurveTo(ex - 60, bi - 190, ex + 620, bi + 118); g.stroke();
      const sy = 300 + 520 * u; g.fillStyle = 'rgba(190,225,255,0.92)'; g.strokeStyle = INK; g.lineWidth = 9;                                // a drop of sweat on its way down
      g.beginPath(); g.moveTo(1580, sy - 82); g.quadraticCurveTo(1640, sy + 10, 1580, sy + 34); g.quadraticCurveTo(1520, sy + 10, 1580, sy - 82); g.closePath(); g.fill(); g.stroke();
      g.restore();
      const vg = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05); vg.addColorStop(0, 'rgba(20,12,30,0)'); vg.addColorStop(1, 'rgba(20,12,30,0.5)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
      const fl = pulse(c.lt, c.word('seconds'), 0.3); if (fl > 0.01) { g.fillStyle = `rgba(255,220,170,${0.3 * fl})`; g.fillRect(0, 0, W, H); }
      grain(g, c.f, 0.05);
    } };
  }

  // ---- l02 "That's how much of your life you get to keep." ---------------------------------------------------------------------
  function lights(c) {
    const { vx } = begin(c, { tau: lerp(0.95, 1.75, c.u) });
    dev.fig.root.visible = false; focusAt = [34, -2];
    const cp = V(31.5, 0.42, -1.55).add(shake(c, 0.012)), tg = V(vx - 2.6, 1.15, ST.vanZ);
    look(camera, cp, tg, lerp(13, 15, c.u));
    return end(c, { focus: cp.distanceTo(tg), blur: 5, range: 0.1, bloom: [0.55, 0.7, 0.86], exposure: 0.96, vig: 0.42 }, g => {
      const [x, y] = project(V(vx - 2.8, 1.0, ST.vanZ), camera);
      speedLines(g, x, y, { n: 70, inner: 0.5, reach: 0.7, alpha: 0.5, seed: 1 + (c.f >> 1), color: '235,240,255' });
      rainFx(g, c, 0.2);
    });
  }
  // his sneaker comes down in the gutter (one of the 611 runs), at 0.4x
  function sneaker(c) {
    begin(c, { tau: 1.0 });
    const land = V(6.35, 0, 3.32), T0 = 0.3, ph = (c.lt - T0) * 0.4 / 0.42, lf = runPose(0).footL;
    const off = V(lf[0], 0, lf[2]).applyAxisAngle(V(0, 1, 0), LOOP.run), root = land.clone().sub(off).addScaledVector(RUN, 1.853 * ph); root.y = clamp(-ph * 0.6) * 0.15;
    th.fig.root.position.copy(root); th.fig.pose(runPose(((ph % 1) + 1) % 1)); th.setFace(THEO.resolve);
    mia.fig.root.visible = false; dev.fig.root.visible = false; brick.fig.root.visible = false; van.root.visible = false;
    splash.mesh.position.copy(land); splash.update((c.lt - T0) * 0.42, { dir: [0.7, -0.2], k: 1 });
    focusAt = [6, 3];
    const cp = V(7.9, 0.07, 1.95), tg = V(6.3, 0.16, 3.36);
    look(camera, cp, tg, 26, -3);
    return end(c, { focus: cp.distanceTo(tg), blur: 6.5, range: 0.05, bloom: [0.45, 0.65, 0.88], vig: 0.4 }, g => {
      const dt = c.lt - T0, [x, y] = project(land.clone().setY(0.03), camera);
      if (dt > 0) { inkBurst(g, x, y, 60 + dt * 900, 150 + dt * 1500, 5, { n: 16, alpha: 0.9 * clamp(1 - dt / 0.22), color: '#F2F6FF', lw: 8 }); }
      rainFx(g, c, 0.12);
    }, { swing: Math.sin(ph * TAU) * 0.8, wind: 0.6 });
  }

  // ---- l03 "You've lived them six hundred and eleven times." ---------------------------------------------------------------------
  // his own view of the ticket in his hand; the counter turns on "times"
  const TK = { pos: V(0.02, 1.0, 0.36), x: V(-1, 0, 0), y: V(0, 0.5, 0.866) };
  function holdTicket(state, raise = 0) {
    const z = TK.x.clone().cross(TK.y).normalize();
    ticket.group.visible = true; ticket.group.position.copy(TK.pos).add(V(0, raise, 0)); ticket.group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(TK.x, TK.y, z));
    ticket.set({ stamp: 1, wear: 1, wet: 0.7, ...state });
    const tp = ticket.group.position, wr = [tp.x + 0.122, tp.y - 0.062 - 0.016, tp.z - 0.066 + 0.011];        // the left hand has it by the stub, fingers behind
    th.fig.pose({ ...firm, handL: wr, elbowL: [1, -0.6, -0.3], fingersL: [-0.85, 0.28, 0.44], palmL: [-0.05, 0.85, -0.5], curlL: [0.72, 0.1, 0.12, 0.14, 0.18], head: [34, 0, 0], chest: [8, 0, 0] });
    return z;
  }
  const ticketPoint = (u, v) => ticket.group.localToWorld(V((u - 0.5) * ticket.TW, (0.5 - v) * ticket.TH, 0.002));
  function fist(c) {
    begin(c, { tau: 0.2 });
    th.fig.root.rotation.y = -71 * DEG; th.fig.head.visible = false;
    const loads = 611;
    holdTicket({ loads }); th.fig.root.updateMatrixWorld(true);
    const tg = ticketPoint(0.52, 0.52), cp = th.fig.root.localToWorld(V(0.02 + noise1(c.t * 0.9, 4) * 0.01, 1.47 - 0.05 * ease.out(c.u), 0.1 + 0.03 * ease.out(c.u)));
    look(camera, cp, tg, 21, noise1(c.t * 0.7, 6) * 1.0 - 3);
    focusAt = [-0.6, 5.5];
    return end(c, { focus: cp.distanceTo(tg), blur: 9, range: 0.03, bloom: [0.25, 0.6, 0.97], vig: 0.45, exposure: 0.97 }, g => rainFx(g, c, 0.05), { swing: 0.1 });
  }
  function counter(c) {
    begin(c, { tau: 0.2 });
    th.fig.root.rotation.y = -71 * DEG; th.fig.head.visible = false;
    const tc = c.word('times') + 0.1, roll = clamp((c.lt - tc) / 0.16), loads = 611 + roll + 0.06 * Math.sin(clamp((c.lt - tc - 0.16) / 0.22) * Math.PI) * (roll >= 1 ? -1 : 0);
    holdTicket({ loads, crop: [0.36, 0.5, 1, 1] }); th.fig.root.updateMatrixWorld(true);
    const tg = ticketPoint(0.8, 0.865), n = V(0, 0, 1).applyQuaternion(ticket.group.getWorldQuaternion(new THREE.Quaternion()));
    const kick = pulse(c.lt, tc, 0.25), d = lerp(0.205, 0.17, ease.out(c.u)) - 0.012 * kick;
    const cp = tg.clone().addScaledVector(n, d).add(V(0, 0.012, 0)).add(shake(c, 0.0006 + 0.002 * kick, 31));
    look(camera, cp, tg, 20, -5);
    focusAt = [-0.6, 5.5];
    return end(c, { focus: cp.distanceTo(tg), blur: 8, range: 0.02, bloom: [0.35, 0.6, 0.95], vig: 0.5, flash: [1, 0.62, 0.2, 0.22 * kick] }, g => {
      const dt = c.lt - tc, [x, y] = project(ticketPoint(0.975, 0.888), camera);
      if (dt > 0 && dt < 0.5) { g.strokeStyle = `rgba(255,150,50,${0.85 * (1 - dt / 0.5)})`; g.lineWidth = 10 * (1 - dt / 0.5) + 2; g.beginPath(); g.arc(x, y, 60 + dt * 1500, 0, TAU); g.stroke(); }
      grain(g, c.f, 0.04);
    });
  }

  // ---- l04 "You know the van. The puddle. The burrito." ----------------------------------------------------------------------------
  function grille(c) {
    const { vx } = begin(c, { tau: lerp(2.0, 2.3, c.u) });
    dev.fig.root.visible = false; focusAt = [vx - 6, -2];
    const gx = vx - LOOP.vanFront, d = lerp(2.3, 1.15, ease.in(c.u));
    look(camera, V(gx - d, 0.62, ST.vanZ + 0.32).add(shake(c, 0.014, 23)), V(gx, 0.98, ST.vanZ - 0.02), 38, 4);
    return end(c, { focus: d, blur: 5, range: 0.2, bloom: [0.6, 0.7, 0.84], exposure: 0.95, vig: 0.45 }, g => {
      speedLines(g, W * 0.5, H * 0.52, { n: 60, inner: 0.62, reach: 0.6, alpha: 0.55, seed: 3 + (c.f >> 1), color: '240,244,255' });
      rainFx(g, c, 0.22);
    });
  }
  function puddle(c) {   // straight down on it: rings, the zebra, and the beams arriving
    begin(c, { tau: lerp(2.3, 2.62, c.u) });
    dev.fig.root.visible = false; focusAt = [24, -1]; van.update(c.t, { dist: 30, speed: LOOP.vanV, lights: lerp(0.25, 0.6, c.u) });
    lookUp(V(23.3, lerp(3.6, 3.1, ease.out(c.u)), -0.95), V(23.3, 0, -0.95), 40, V(0, 0, -1));
    camera.rotateZ((8 - 5 * c.u) * DEG); camera.updateMatrixWorld();
    return end(c, { blur: 0, bloom: [0.45, 0.65, 0.88], vig: 0.45 }, g => rainFx(g, c, 0.1), { sheen: 0.2 });
  }
  function burrito(c) {
    const { dz } = begin(c, { tau: lerp(2.5, 2.68, c.u), bite: smooth(clamp(c.u * 1.3)) * 0.55 });
    focusAt = [24, -2]; dev.setFace(P.DEV.happy); van.update(c.t, { dist: 30, speed: LOOP.vanV, lights: 0.3 });
    const hand = dev.fig.root.localToWorld(dev.fig.J.wrR.clone().add(V(0.02, 0.1, 0.04)));
    look(camera, hand.clone().add(V(0.3, -0.06, 0.62)).add(shake(c, 0.002)), hand, 30, -4);
    return end(c, { focus: 0.62, blur: 9, range: 0.04, bloom: [0.35, 0.65, 0.93], vig: 0.42, exposure: 0.95 }, g => rainFx(g, c, 0.1));
  }

  // ---- l05 "You know exactly where your best friend is standing." ------------------------------------------------------------------
  function topdown(c) {
    begin(c, { tau: lerp(2.05, 2.4, c.u) });
    spot.visible = true; focusAt = [25, -1.5];
    const k = ease.out(c.u), cx = lerp(25.2, 24.9, k);
    lookUp(V(cx, lerp(17, 15.4, k), -1.1), V(cx, 0, -1.1), 38, V(0, 0, -1));
    camera.rotateZ((-4 + 3 * k) * DEG); camera.updateMatrixWorld();
    return end(c, { blur: 0, bloom: [0.45, 0.65, 0.88], vig: 0.36, exposure: 1.02 }, g => {
      const [x, y] = project(V(LOOP.hit[0], 0, LOOP.hit[1]), camera), a = env(c.lt, 0.1, c.dur, 0.12, 0);
      g.strokeStyle = `rgba(255,255,255,${0.9 * a})`; g.lineWidth = 5; const s = 150 + 40 * (1 - ease.out(clamp(c.lt / 0.3)));    // a frame closes on the spot
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(x + sx * s, y + sy * (s - 46)); g.lineTo(x + sx * s, y + sy * s); g.lineTo(x + sx * (s - 46), y + sy * s); g.stroke(); }
      rainFx(g, c, 0.06);
    });
  }
  function devmid(c) {
    const { dz } = begin(c, { tau: lerp(2.5, 2.74, c.u), bite: 0.3 }); van.update(c.t, { dist: 30, speed: LOOP.vanV, lights: 0.45 });
    focusAt = [24, -2];
    const n = smooth(clamp((c.u - 0.55) / 0.3));       // the light reaches him: he starts to look
    dev.setFace(lerpE(P.DEV.hum, P.DEV.look, n));
    const p0 = carry(dev.fig.dim, (((dz / 1.0) % 1) + 1) % 1, 0.3 * (1 - n)); p0.head = [lerp(12, 0, n), lerp(4, 44, n), 0]; dev.fig.pose(p0);
    const hd = V(LOOP.hit[0], 1.47, dz);
    look(camera, V(LOOP.hit[0] - 0.55, 1.42, dz + lerp(2.1, 1.75, ease.out(c.u))), hd.clone().add(V(0.1, -0.08, 0)), 30, 1.5);
    return end(c, { focus: 1.95, blur: 7, range: 0.08, bloom: [0.5, 0.7, 0.86], vig: 0.4, tint: [1 + 0.05 * n, 1, 1 - 0.05 * n] }, g => {
      if (n > 0.02) { const gr = g.createLinearGradient(W, 0, W * 0.35, 0); gr.addColorStop(0, `rgba(255,196,120,${0.42 * n})`); gr.addColorStop(1, 'rgba(255,196,120,0)'); g.fillStyle = gr; g.globalCompositeOperation = 'screen'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
      rainFx(g, c, 0.12);
    });
  }

  // ---- l06 "And you know you can't reach him." -------------------------------------------------------------------------------------
  // from the road at Dev's feet: the chalk line to Theo, and a dolly zoom that pushes Theo away
  function reach(c) {
    begin(c, { tau: 2.75 });
    chalkG.visible = true; dev.fig.root.visible = false; van.root.visible = false; brick.fig.root.visible = false; focusAt = [12, 2]; st.hydrant.position.x = 5.6;
    th.fig.root.rotation.y = LOOP.run; th.setFace(THEO.dread);
    const dir = V(-0.954, 0, 0.299), k = ease.inOut(clamp(c.u / 0.8)), base = V(LOOP.hit[0], 0, LOOP.hit[1]);
    const cp = base.clone().addScaledVector(dir, -2.4 + 6.2 * k).add(V(0.12, lerp(0.42, 0.6, k), 0.42));
    const tg = TH0.clone().add(V(0, 1.0, 0)), dist = cp.distanceTo(tg), fov = 2 * Math.atan(lerp(2.3, 4.4, k) / dist) / DEG;   // Theo shrinks while the camera runs at him
    look(camera, cp.add(shake(c, 0.006)), tg, fov, 0);
    return end(c, { focus: 9, blur: 3.5, range: 0.5, bloom: [0.3, 0.65, 0.93], vig: 0.42 }, g => {
      rainFx(g, c, 0.14);
      // the distance, written beside the line where it stays readable: on the road itself the camera squashes it flat
      const p0 = project(base.clone().addScaledVector(dir, 8.5), camera), p1 = project(base.clone().addScaledVector(dir, 15), camera);
      const a = clamp((c.lt - 0.22) / 0.14), pop = 1 + 0.22 * pulse(c.lt, 0.22, 0.3), x = (p0[0] + p1[0]) / 2 + 300, y = (p0[1] + p1[1]) / 2 + 18;
      if (a <= 0) return;
      g.save(); g.translate(x, y); g.rotate(-0.05); g.scale(pop, pop); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.font = '210px Marker'; g.strokeStyle = 'rgba(10,12,22,0.62)'; g.lineWidth = 26; g.strokeText('25 m', 0, 0); g.fillStyle = '#F6F2E6'; g.fillText('25 m', 0, 0);
      // a tick from the label to the line
      g.strokeStyle = 'rgba(246,242,230,0.9)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-262, 8); g.lineTo(-262 - 150 * a, 14); g.stroke();
      g.restore();
    });
  }

  // ---- l07 "So this time, you don't run." ------------------------------------------------------------------------------------------
  function runners(c, lt0, { near = 0 } = {}) {
    ghosts.forEach((gh, i) => {
      // near: slow motion at his feet, the earlier runs peel off him one after another
      const s = near ? LOOP.runV * 0.42 * (lt0 - i * 0.2) : LOOP.runV * (lt0 + 1.25 - i * 0.2), reach = [22, 12, 17, 8, 20, 14, 10][i], lat = near ? [0.1, -0.16, 0.2, -0.06, 0.14, -0.2, 0.04][i] : (i - 3) * 0.3;
      if (s < (near ? 0.12 : 0.4)) { gh.setAlpha(0); return; }
      const p = TH0.clone().addScaledVector(RUN, s).add(V(-RUN.z * lat, 0, RUN.x * lat)); p.y = p.z > ST.ROAD + 0.1 ? ST.CURB : 0;
      gh.fig.root.position.copy(p); gh.fig.root.rotation.y = LOOP.run; gh.fig.pose(runPose(((s / 3.7 + i * 0.37) % 1 + 1) % 1));
      gh.setAlpha(near ? 0.85 * clamp((s - 0.12) / 0.3) : 0.8 * clamp(1 - s / reach) * clamp(s / 1.2));
    });
  }
  function ghostsShot(c) {
    begin(c, { tau: lerp(0.15, 0.6, c.u) });
    focusAt = [6, 3]; th.setFace(THEO.resolve);
    runners(c, c.lt);
    mia.fig.root.visible = false;
    const cp = V(-3.1, 1.52, 4.75).add(V(0.15 * c.u, 0, 0));
    look(camera, cp, V(9, 1.0, 2.9), 36, -1.5);
    return end(c, { focus: 2.4, blur: 3.5, range: 0.35, bloom: [0.5, 0.7, 0.86], vig: 0.4 }, g => rainFx(g, c, 0.08), { wind: 0.3 });
  }
  function planted(c) {
    begin(c, { tau: lerp(0.6, 0.85, c.u) });
    focusAt = [0, 5]; mia.fig.root.visible = false;
    runners(c, c.lt + 0.3, { near: 1 });
    // from the gutter, square to his run: his legs stay, the runs leave to the left
    const cp = TH0.clone().add(V(RUN.z, 0, -RUN.x).multiplyScalar(2.05)).addScaledVector(RUN, 0.8), tg = TH0.clone().addScaledVector(RUN, 0.62);
    cp.y = 0.27 + 0.02 * c.u; tg.y = 0.52;
    look(camera, cp, tg, 30, 2);
    return end(c, { focus: 2.05, blur: 7, range: 0.06, bloom: [0.4, 0.7, 0.9], vig: 0.42 }, g => rainFx(g, c, 0.05));
  }

  // ---- l08 "You turn to the one person who hates you most. And you scream." ---------------------------------------------------------
  const TO_BRICK = 112 * DEG, TB = V(Math.sin(TO_BRICK), 0, Math.cos(TO_BRICK));
  function turn(c) {
    begin(c, { tau: 0.9 });
    focusAt = [0, 5];
    const k = ease.inOut(clamp((c.lt - 0.15) / 0.75));
    th.fig.root.rotation.y = lerp(LOOP.run - 6 * DEG, TO_BRICK, k);
    th.setFace(lerpE(THEO.dread, THEO.resolve, k));
    th.fig.pose({ ...firm, head: [lerp(24, -2, k), lerp(-38, 0, k), 0], chest: [lerp(8, 2, k), lerp(-12, 0, k), 0] });
    const cp = TH0.clone().addScaledVector(TB, lerp(1.75, 1.45, ease.out(c.u))).add(V(0, 1.44, 0));
    look(camera, cp, TH0.clone().add(V(0, 1.4, 0)), 26, lerp(-4, 0, k));
    return end(c, { focus: lerp(1.75, 1.45, ease.out(c.u)) - 0.12, blur: 9, range: 0.05, bloom: [0.25, 0.6, 0.97], exposure: 0.95, vig: 0.42 }, g => rainFx(g, c, 0.06), { wind: 0.25, blink: pulse(c.lt, 0.5, 0.12) > 0.3 ? 1 : 0 });
  }
  function brickShot(c) {
    begin(c, { tau: 1.2 });
    focusAt = [25, -4]; dev.fig.root.visible = false; van.root.visible = false; st.hemi.intensity = 0.75; st.shelterL.intensity = 1.5;
    const k = smooth(clamp((c.lt - 0.55) / 0.35));      // he feels the stare and lifts his head
    const bp = brickPose(brick.fig.dim); bp.head = [lerp(16, 0, k), lerp(-34, 0, k), 0]; brick.fig.pose(bp); brick.setFace(k > 0.5 ? P.BRICK.blank : P.BRICK.bored);
    const tg = V(25.9, 1.55, -5.25), cp = tg.clone().addScaledVector(TB, -lerp(15.5, 14, ease.out(c.u))); cp.y = 1.5;
    look(camera, cp.add(shake(c, 0.01, 7)), tg, 7.2, 0);
    return end(c, { focus: cp.distanceTo(tg), blur: 6, range: 0.08, bloom: [0.6, 0.75, 0.8], exposure: 0.9, vig: 0.5, contrast: 1.12 }, g => rainFx(g, c, 0.16), { brickShade: 0.34 });
  }
  function inhale(c) {
    begin(c, { tau: 1.5 });
    focusAt = [0, 5]; th.fig.root.rotation.y = TO_BRICK;
    const k = ease.in(c.u);
    th.setFace(lerpE(THEO.resolve, THEO.scream, smooth(clamp(c.u * 1.5 - 0.3))));
    th.fig.pose({ ...firm, head: [lerp(-2, -12, k), 0, 0], chest: [lerp(2, -9, k), 0, 0], hip: [0, 0.79, -0.02 * k] });
    const d = lerp(1.3, 0.72, k), cp = TH0.clone().addScaledVector(TB, d).add(V(0, lerp(1.43, 1.4, k), 0));
    look(camera, cp.add(shake(c, 0.004 * k, 29)), TH0.clone().add(V(0, 1.38, 0)), 26, 0);
    return end(c, { focus: d - 0.12, blur: 9, range: 0.05, bloom: [0.25, 0.6, 0.97], exposure: 0.95, vig: 0.45 }, g => {
      speedLines(g, W / 2, H * 0.55, { n: 50, inner: 0.7, reach: 0.5, alpha: 0.6 * k, seed: 2 + c.f, color: '255,255,255' });
      rainFx(g, c, 0.05);
    }, { wind: 0.5 });
  }
  // drawn insert: the mouth, then the freeze
  function scream(c) {
    const hold = c.say1 + 0.12, frozen = c.lt >= hold, tt = frozen ? hold : c.lt, f2 = frozen ? Math.round(hold * 30) : c.f;
    return { blank: SKIN, overlay: g => {
      const amp = frozen ? 0 : 16 * (1 - 0.4 * clamp(tt / hold)), k = 1.0 + 0.12 * ease.out(clamp(tt / 0.25)) + (frozen ? 0.05 * ease.out(clamp((c.lt - hold) / 0.9)) : 0);
      g.save(); g.translate(W / 2 + noise1(tt * 31, 1) * amp, H / 2 + noise1(tt * 37, 2) * amp); g.scale(k, k); g.translate(-W / 2, -H / 2);
      const sk = g.createRadialGradient(960, 420, 120, 960, 540, 1250); sk.addColorStop(0, '#FCF5EF'); sk.addColorStop(0.62, '#EBD9D2'); sk.addColorStop(1, '#C2ABB0'); g.fillStyle = sk; g.fillRect(-300, -300, W + 600, H + 600);
      // the lower halves of his eyes, squeezed, and the brows driving down
      g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 60;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(960 + s * 250, 40); g.quadraticCurveTo(960 + s * 520, -30, 960 + s * 800, 96); g.stroke(); }
      g.lineWidth = 16; g.strokeStyle = 'rgba(120,96,128,0.6)'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(960 + s * 330, 190); g.quadraticCurveTo(960 + s * 560, 250, 960 + s * 780, 176); g.stroke(); }
      // band-aid on his cheek
      g.save(); g.translate(1520, 470); g.rotate(-0.5); g.fillStyle = '#EBC9A4'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(-110, -38, 220, 76, 30); g.fill(); g.stroke(); g.fillStyle = '#D9AE84'; g.fillRect(-36, -34, 72, 68); g.restore();
      // mouth
      const mx = 960, my = 640, mw = 470, mh = 345 + 14 * Math.sin(tt * 40) * (frozen ? 0 : 1);
      g.beginPath(); g.moveTo(mx - mw, my - mh * 0.5); g.bezierCurveTo(mx - mw * 0.5, my - mh * 1.02, mx + mw * 0.5, my - mh * 1.02, mx + mw, my - mh * 0.5);
      g.bezierCurveTo(mx + mw * 1.02, my + mh * 0.7, mx + mw * 0.45, my + mh * 1.12, mx, my + mh * 1.12); g.bezierCurveTo(mx - mw * 0.45, my + mh * 1.12, mx - mw * 1.02, my + mh * 0.7, mx - mw, my - mh * 0.5); g.closePath();
      g.fillStyle = '#4A1220'; g.fill(); g.save(); g.clip();
      const th2 = g.createRadialGradient(mx, my + 40, 30, mx, my + 40, 420); th2.addColorStop(0, '#1A0610'); th2.addColorStop(1, 'rgba(74,18,32,0)'); g.fillStyle = th2; g.fillRect(mx - mw, my - mh, mw * 2, mh * 2.3);
      g.fillStyle = '#E65C6C'; g.beginPath(); g.ellipse(mx, my + mh * 1.02, mw * 0.62, mh * 0.56, 0, 0, TAU); g.fill();                         // tongue
      g.strokeStyle = '#B93A50'; g.lineWidth = 10; g.beginPath(); g.moveTo(mx, my + mh * 0.6); g.lineTo(mx, my + mh * 1.1); g.stroke();
      g.fillStyle = '#C9485C'; g.beginPath(); g.ellipse(mx, my - mh * 0.34, 34, 66, 0, 0, TAU); g.fill();                                     // uvula
      g.fillStyle = '#FDFBF4'; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(mx - mw * 0.86, my - mh * 0.8); g.lineTo(mx + mw * 0.86, my - mh * 0.8); g.lineTo(mx + mw * 0.8, my - mh * 0.47); g.quadraticCurveTo(mx, my - mh * 0.36, mx - mw * 0.8, my - mh * 0.47); g.closePath(); g.fill(); g.stroke();
      g.lineWidth = 5; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(mx + i * mw * 0.22, my - mh * 0.8); g.lineTo(mx + i * mw * 0.215, my - mh * 0.42); g.stroke(); }
      g.restore();
      g.strokeStyle = INK; g.lineWidth = 30; g.lineJoin = 'round'; g.stroke();
      g.lineWidth = 12; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(mx + s * (mw + 60), my - mh * 0.62); g.quadraticCurveTo(mx + s * (mw + 130), my - mh * 0.2, mx + s * (mw + 70), my + mh * 0.3); g.stroke(); }
      for (const [x, y, rdx, s] of [[330, 250, 34, 1], [1650, 210, 28, 1], [250, 700, 22, 0.8]]) { g.fillStyle = 'rgba(190,225,255,0.92)'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(x, y - rdx * 2.4 * s); g.quadraticCurveTo(x + rdx * 1.6, y + rdx * 0.2, x, y + rdx); g.quadraticCurveTo(x - rdx * 1.6, y + rdx * 0.2, x, y - rdx * 2.4 * s); g.closePath(); g.fill(); g.stroke(); }
      g.restore();
      // white strokes of the hit all round the frame
      speedLines(g, W / 2, H * 0.6, { n: 64, inner: 0.74, reach: 0.4, alpha: 0.95, seed: frozen ? 7 : 7 + (f2 >> 1), color: '255,255,255', width: 2.4 });
      speedLines(g, W / 2, H * 0.6, { n: 40, inner: 0.82, reach: 0.3, alpha: 0.9, seed: frozen ? 9 : 9 + (f2 >> 1), color: '27,21,36', width: 1.2 });
      const fl = pulse(c.lt, 0, 0.16); if (fl > 0.02) { g.fillStyle = `rgba(255,255,255,${0.85 * fl})`; g.fillRect(0, 0, W, H); }
      if (frozen) {   // the stop: one white frame, then the picture holds, colder
        const w2 = pulse(c.lt, hold, 0.14); g.fillStyle = `rgba(30,24,60,${0.2 * clamp((c.lt - hold) / 0.25)})`; g.fillRect(0, 0, W, H);
        if (w2 > 0.02) { g.fillStyle = `rgba(255,255,255,${w2})`; g.fillRect(0, 0, W, H); }
      }
      grain(g, f2, 0.06);
    } };
  }

  // ---- l09 "Two weeks earlier." ----------------------------------------------------------------------------------------------------
  // the counter on the ticket runs back to zero
  function title(c) {
    return { blank: '#07060A', overlay: g => {
      const a = clamp(c.lt / 0.12), back = ease.inOut(clamp((c.lt - 0.1) / Math.max(0.3, c.dur - 0.45))), loads = 612 * (1 - back);
      g.save(); g.translate(W / 2, H / 2 - 70); const k = 1.22 + 0.04 * c.u; g.scale(k, k); g.globalAlpha = a;
      g.fillStyle = '#F4ECD8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '168px Bebas';
      let x = -640; const txt = 'TWO WEEKS EARLIER'; const wd = [...txt].map(ch => g.measureText(ch).width + 14), tot = wd.reduce((s, v) => s + v, 0); x = -tot / 2; g.textAlign = 'left';
      [...txt].forEach((ch, i) => { g.fillText(ch, x, 0); x += wd[i]; });
      g.fillStyle = ORANGE; g.fillRect(-tot / 2, 104, tot * ease.out(clamp(c.lt / 0.35)), 8);
      // odometer
      const cw = 70, ch2 = 110, x0 = -3 * (cw + 7) + 86, y0 = 160;
      g.fillStyle = 'rgba(244,236,216,0.75)'; g.font = '62px Bebas'; g.textAlign = 'right'; g.fillText('LOADS', x0 - 24, y0 + ch2 / 2 + 2);
      for (let i = 0; i < 6; i++) {
        const p = 5 - i, xx = x0 + i * (cw + 7), v = loads / Math.pow(10, p), d = Math.floor(v) % 10, fr = p === 0 ? v % 1 : 0;
        g.fillStyle = '#2B2432'; g.beginPath(); g.roundRect(xx, y0, cw, ch2, 7); g.fill();
        g.save(); g.beginPath(); g.rect(xx, y0 + 3, cw, ch2 - 6); g.clip(); g.fillStyle = '#F4ECD8'; g.font = '90px Anton'; g.textAlign = 'center';
        const blur = back > 0.02 && back < 0.98 && p < 2 ? 0.45 : 1; g.globalAlpha = a * blur;
        g.fillText(String(d), xx + cw / 2, y0 + ch2 / 2 + 5 + fr * ch2); g.fillText(String((d + 1) % 10), xx + cw / 2, y0 + ch2 / 2 + 5 - ch2 + fr * ch2); g.restore();
      }
      g.restore();
      grain(g, c.f, 0.05);
    } };
  }

  TL.line('l01', eye);
  TL.line('l02', lights, 'you', sneaker);
  TL.line('l03', fist, 'eleven', counter);
  TL.line('l04', grille, 'the#2', puddle, 'the#3', burrito);
  TL.line('l05', topdown, 'your', devmid);
  TL.line('l06', reach);
  TL.line('l07', ghostsShot, 'you', planted);
  TL.line('l08', turn, 'who', brickShot, 'and', inhale, 'scream', scream);
  TL.line('l09', title);

  // ---- sound cues (tools/sound.py plays them) --------------------------------------------------------------------------------------
  const at = (n, dt = 0) => TL.at(n, dt), wd = (id, spec, dt = 0) => TL.wordTime(id, spec) + dt, cue = (t, sfx, o = {}) => cues.push({ t: +t.toFixed(3), sfx, ...o });
  cue(0, 'rain', { to: at('scream'), gain: 0.6 }); cue(0, 'music', { id: 'hook', to: at('scream') });
  cue(0.06, 'heart'); cue(0.62, 'heart'); cue(1.18, 'heart');
  cue(at('lights'), 'van', { dur: at('sneaker') - at('lights'), gain: 0.7 });
  cue(at('sneaker', 0.3), 'splash');
  cue(at('fist', 0.04), 'paper');
  cue(wd('l03', 'times', 0.1), 'odometer');
  cue(at('grille'), 'van', { dur: at('puddle') - at('grille'), gain: 1, close: 1 }); cue(at('grille', 0.04), 'horn');
  cue(at('puddle', 0.05), 'drops');
  cue(at('burrito', 0.08), 'foil');
  cue(at('topdown', 0.12), 'lock');
  cue(at('devmid', 0.78), 'whoosh', { gain: 0.45 });
  cue(at('reach'), 'riser', { dur: at('ghostsShot') - at('reach') });
  cue(at('ghostsShot'), 'ghosts', { dur: at('turn') - at('ghostsShot') });
  cue(at('planted'), 'thud', { gain: 0.7 });
  cue(at('turn', 0.15), 'whoosh', { gain: 0.6 });
  cue(at('brickShot'), 'boom', { gain: 0.8 });
  cue(at('inhale'), 'inhale', { dur: at('scream') - at('inhale') });
  cue(at('scream'), 'impact'); cue(at('scream') + (TL.byId.get('l08').t1 - at('scream')) + 0.12, 'freeze');
  cue(at('title', 0.02), 'thud', { gain: 0.9 }); cue(at('title', 0.1), 'rewind', { dur: TL.byId.get('l10').cutIn - at('title') - 0.45 }); cue(TL.byId.get('l10').cutIn - 0.33, 'click');
}
